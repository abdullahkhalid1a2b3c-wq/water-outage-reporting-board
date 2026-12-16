/**
 * Reports routes: full CRUD + confirm with duplicate detection.
 * Mirrors Assignment 2's reports API.
 */

import express from 'express';
import mongoose from 'mongoose';
import { Report } from '../models/Report.js';
import { Confirmation } from '../models/Confirmation.js';
import { requireAuth, requireAdmin, requireOwnership, optionalAuth } from '../middleware/auth.js';
import { validateBody, validateQuery, validateParams } from '../middleware/validate.js';
import {
  createReportSchema,
  updateReportSchema,
  confirmReportSchema,
  reportsQuerySchema,
  objectIdSchema,
} from '../middleware/validate.js';
import { apiLimiter, createReportLimiter, confirmLimiter, adminLimiter } from '../middleware/rateLimit.js';
import {
  findDuplicateReport,
  computeVerificationState,
  formatReportForResponse,
  getUserConfirmedReportIds,
  isAllowedTransition,
  isReportStale,
  computeSummaryCounts,
  escapeRegex,
} from '../utils/helpers.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { STATUS_VALUES, VERIFY_THRESHOLD, STALE_HOURS } from '../constants/index.js';

const router = express.Router();

/**
 * GET /api/reports
 * List reports with filtering, pagination, and sorting
 */
router.get('/', apiLimiter, optionalAuth, validateQuery(reportsQuerySchema), asyncHandler(async (req, res) => {
  const {
    area,
    issue_type,
    status,
    verified,
    stale,
    q,
    page = 1,
    limit = 20,
    sort = 'newest',
    order = 'desc',
  } = req.query;

  // Build query
  const query = {};
  if (area) query.area = area;
  if (issue_type) query.issueType = issue_type;

  if (status === 'stale') {
    const staleCutoff = new Date(Date.now() - STALE_HOURS * 3600 * 1000);
    query.status = { $ne: 'resolved' };
    query.updatedAt = { $lt: staleCutoff };
  } else if (status) {
    query.status = status;
  }

  if (verified !== undefined) {
    query.verified = verified === 'true' || verified === 'confirmed';
  }

  if (q) {
    const regex = new RegExp(escapeRegex(q), 'i');
    query.$or = [
      { area: regex },
      { description: regex },
      { issueType: regex },
    ];
  }

  // Build sort
  let sortObj = { createdAt: -1, _id: -1 };
  if (sort === 'oldest') {
    sortObj = { createdAt: 1, _id: 1 };
  } else if (sort === 'most-reports' || sort === 'report_count') {
    sortObj = { reportCount: order === 'asc' ? 1 : -1, createdAt: -1 };
  } else if (sort === 'updated_at') {
    sortObj = { updatedAt: order === 'asc' ? 1 : -1 };
  } else if (sort === 'created_at') {
    sortObj = { createdAt: order === 'asc' ? 1 : -1 };
  }

  // Get user's confirmed reports for confirmed_by_me flag
  const confirmedReportIds = await getUserConfirmedReportIds(req.user?.id);

  // Execute query with pagination
  const skip = (page - 1) * limit;
  const [reports, total] = await Promise.all([
    Report.find(query)
      .populate('owner', 'displayName')
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .lean(),
    Report.countDocuments(query),
  ]);

  // Format reports
  const formattedReports = await Promise.all(
    reports.map(report => formatReportForResponse(report, req.user, confirmedReportIds))
  );

  // Apply stale filter if requested
  let filteredReports = formattedReports;
  if (stale !== undefined) {
    const wantStale = stale === 'true';
    filteredReports = formattedReports.filter(r => r.stale === wantStale);
  }

  res.json({
    reports: filteredReports,
    pagination: {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    },
  });
}));

/**
 * GET /api/reports/summary
 * Get board-wide summary counts
 */
router.get('/summary', apiLimiter, optionalAuth, asyncHandler(async (req, res) => {
  const counts = await computeSummaryCounts();
  res.json(counts);
}));

/**
 * GET /api/reports/:id
 * Get single report by ID
 */
router.get('/:id', apiLimiter, validateParams(objectIdSchema), optionalAuth, asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id).populate('owner', 'displayName').lean();

  if (!report) {
    throw new AppError('Report not found', 404, 'NOT_FOUND');
  }

  const confirmedReportIds = await getUserConfirmedReportIds(req.user?.id);
  const formatted = await formatReportForResponse(report, req.user, confirmedReportIds);

  res.json(formatted);
}));

/**
 * POST /api/reports
 * Create a new report with duplicate detection
 */
router.post('/', requireAuth, createReportLimiter, validateBody(createReportSchema), asyncHandler(async (req, res) => {
  const { area, issue_type, description, contact = '', time_noticed, source, onDuplicate } = req.body;
  const resolvedSource = req.user.role === 'admin' ? 'utility staff' : (source || 'resident');

  // Check for duplicate within 2 hours
  const duplicate = await findDuplicateReport(area, issue_type);

  if (duplicate && onDuplicate !== 'new') {
    if (onDuplicate === 'merge') {
      const dupDoc = await Report.findById(duplicate._id);
      const { newCount, newVerified, newStatus } = computeVerificationState(
        dupDoc.reportCount,
        dupDoc.verified,
        dupDoc.status
      );
      dupDoc.reportCount = newCount;
      dupDoc.verified = newVerified;
      if (newStatus !== dupDoc.status) {
        dupDoc.status = newStatus;
      }
      dupDoc.history.push({
        status: dupDoc.status,
        verified: dupDoc.verified,
        changedBy: req.user.id,
        reason: `Merged duplicate report (${dupDoc.reportCount} reports)`,
      });
      await dupDoc.save();

      const confirmedReportIds = await getUserConfirmedReportIds(req.user.id);
      const formatted = await formatReportForResponse(dupDoc, req.user, confirmedReportIds);

      return res.status(200).json({
        report: formatted,
        merged: true,
        duplicate: true,
        message: 'Duplicate report merged with existing report',
      });
    }

    const confirmedReportIds = await getUserConfirmedReportIds(req.user.id);
    const formattedDuplicate = await formatReportForResponse(duplicate, req.user, confirmedReportIds);
    return res.status(409).json({
      error: 'A similar unresolved report was submitted recently for this area.',
      duplicate: formattedDuplicate,
    });
  }

  // Create new report
  const report = await Report.create({
    area,
    issueType: issue_type,
    description,
    contact,
    timeNoticed: new Date(time_noticed),
    source: resolvedSource,
    owner: req.user.id,
    status: 'reported',
    verified: false,
    reportCount: 1,
    history: [{
      status: 'reported',
      verified: false,
      changedBy: req.user.id,
      reason: 'Initial report',
    }],
  });

  const confirmedReportIds = await getUserConfirmedReportIds(req.user.id);
  const formatted = await formatReportForResponse(report, req.user, confirmedReportIds);

  res.status(201).json({ report: formatted });
}));

/**
 * PATCH /api/reports/:id (and PUT alias)
 * Update report fields (owner while 'reported' or admin) or status/verify/reconfirm (admin only)
 */
const handleUpdateReport = asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);

  if (!report) {
    throw new AppError('Report not found', 404, 'NOT_FOUND');
  }

  const isAdmin = req.user.role === 'admin';
  const isOwner = report.owner.toString() === req.user.id;

  if (!isAdmin && !isOwner) {
    throw new AppError('Access denied', 403, 'FORBIDDEN');
  }

  const { area, issue_type, description, contact, time_noticed, status, verified, reconfirm, reason } = req.body;

  // Admin-only moderation fields
  if ((status !== undefined || verified !== undefined || reconfirm !== undefined) && !isAdmin) {
    throw new AppError('Admin access required for moderation actions', 403, 'FORBIDDEN');
  }

  // Residents can only edit their own reports while status === 'reported'
  if (!isAdmin && report.status !== 'reported') {
    throw new AppError('Residents can only edit reports while status is reported', 403, 'FORBIDDEN');
  }

  let changed = false;

  if (area !== undefined) { report.area = area; changed = true; }
  if (issue_type !== undefined) { report.issueType = issue_type; changed = true; }
  if (description !== undefined) { report.description = description; changed = true; }
  if (contact !== undefined) { report.contact = contact; changed = true; }
  if (time_noticed !== undefined) { report.timeNoticed = new Date(time_noticed); changed = true; }

  if (changed && status === undefined && verified === undefined && !reconfirm) {
    report.history.push({
      status: report.status,
      verified: report.verified,
      changedBy: req.user.id,
      reason: reason || `Report details updated by ${req.user.role}`,
    });
  }

  if (verified !== undefined) {
    report.verified = Boolean(verified);
    if (report.verified && report.status === 'reported' && status === undefined) {
      report.status = 'verified';
    }
    report.history.push({
      status: report.status,
      verified: report.verified,
      changedBy: req.user.id,
      reason: reason || 'Verified by admin',
    });
  }

  if (status !== undefined) {
    if (!isAllowedTransition(report.status, status)) {
      throw new AppError(
        `Invalid status transition from ${report.status} to ${status}`,
        409,
        'INVALID_TRANSITION'
      );
    }
    const oldStatus = report.status;
    report.status = status;
    report.history.push({
      status,
      verified: report.verified,
      changedBy: req.user.id,
      reason: reason || `Status changed from ${oldStatus} to ${status} by admin`,
    });
  }

  if (reconfirm) {
    report.markModified('updatedAt');
    report.updatedAt = new Date();
    report.history.push({
      status: report.status,
      verified: report.verified,
      changedBy: req.user.id,
      reason: reason || 'Re-confirmed active outage by admin',
    });
  }

  await report.save();

  const confirmedReportIds = await getUserConfirmedReportIds(req.user.id);
  const formatted = await formatReportForResponse(report, req.user, confirmedReportIds);

  res.json({ report: formatted });
});

router.patch('/:id', requireAuth, validateParams(objectIdSchema), validateBody(updateReportSchema), handleUpdateReport);
router.put('/:id', requireAuth, validateParams(objectIdSchema), validateBody(updateReportSchema), handleUpdateReport);

/**
 * POST /api/reports/:id/confirm
 * Confirm a report (adds user confirmation, increments count)
 */
router.post('/:id/confirm', requireAuth, confirmLimiter, validateParams(objectIdSchema), validateBody(confirmReportSchema), asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);

  if (!report) {
    throw new AppError('Report not found', 404, 'NOT_FOUND');
  }

  if (report.status === 'resolved') {
    throw new AppError('Cannot confirm a resolved report', 400, 'REPORT_RESOLVED');
  }

  // Try to create confirmation (unique index prevents duplicates)
  try {
    await Confirmation.create({
      report: report._id,
      user: req.user.id,
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError('Already confirmed this report', 409, 'ALREADY_CONFIRMED');
    }
    throw err;
  }

  // Increment report count and update verification
  report.reportCount += 1;
  const { newCount, newVerified, newStatus } = computeVerificationState(
    report.reportCount - 1,
    report.verified,
    report.status
  );
  report.reportCount = newCount;
  report.verified = newVerified;

  // Add history entry for confirmation
  report.history.push({
    status: report.status,
    verified: newVerified,
    changedBy: req.user.id,
    reason: `Confirmed by user (${report.reportCount} reports)`,
  });

  // Auto-transition to verified if threshold met
  if (newVerified && report.status === 'reported') {
    report.status = 'verified';
    report.history.push({
      status: 'verified',
      verified: true,
      changedBy: req.user.id,
      reason: `Auto-verified at ${VERIFY_THRESHOLD} confirmations`,
    });
  }

  await report.save();

  const confirmedReportIds = await getUserConfirmedReportIds(req.user.id);
  const formatted = await formatReportForResponse(report, req.user, confirmedReportIds);

  res.json(formatted);
}));

/**
 * DELETE /api/reports/:id/confirm
 * Remove user's confirmation from a report
 */
router.delete('/:id/confirm', requireAuth, confirmLimiter, validateParams(objectIdSchema), asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);

  if (!report) {
    throw new AppError('Report not found', 404, 'NOT_FOUND');
  }

  // Remove confirmation
  const result = await Confirmation.findOneAndDelete({
    report: report._id,
    user: req.user.id,
  });

  if (!result) {
    throw new AppError('Confirmation not found', 404, 'NOT_FOUND');
  }

  // Decrement report count (but not below 1)
  report.reportCount = Math.max(1, report.reportCount - 1);

  // Update verification status
  report.verified = report.reportCount >= VERIFY_THRESHOLD;

  // If status was verified and count dropped below threshold
  if (report.status === 'verified' && report.reportCount < VERIFY_THRESHOLD) {
    report.status = 'reported';
    report.history.push({
      status: 'reported',
      verified: false,
      changedBy: req.user.id,
      reason: 'Confirmation removed, dropped below verification threshold',
    });
  } else {
    report.history.push({
      status: report.status,
      verified: report.verified,
      changedBy: req.user.id,
      reason: 'Confirmation removed',
    });
  }

  await report.save();

  const confirmedReportIds = await getUserConfirmedReportIds(req.user.id);
  const formatted = await formatReportForResponse(report, req.user, confirmedReportIds);

  res.json(formatted);
}));

/**
 * DELETE /api/reports/:id
 * Delete a report (admin only, or owner if report is not verified/resolved)
 */
router.delete('/:id', requireAuth, validateParams(objectIdSchema), asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);

  if (!report) {
    throw new AppError('Report not found', 404, 'NOT_FOUND');
  }

  const isAdmin = req.user.role === 'admin';
  const isOwner = report.owner.toString() === req.user.id;

  if (!isAdmin && !isOwner) {
    throw new AppError('Access denied', 403, 'FORBIDDEN');
  }

  // Owners can only delete their own reports while status === 'reported'
  if (isOwner && !isAdmin && report.status !== 'reported') {
    throw new AppError('Residents can only delete reports while status is reported', 403, 'FORBIDDEN');
  }

  // Delete associated confirmations
  await Confirmation.deleteMany({ report: report._id });

  // Delete the report
  await Report.findByIdAndDelete(req.params.id);

  res.status(204).send();
}));

export default router;