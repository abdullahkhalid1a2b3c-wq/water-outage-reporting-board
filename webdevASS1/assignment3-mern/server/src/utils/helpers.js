/**
 * Business logic helpers for reports.
 * Mirrors Assignment 2's duplicate detection, stale logic, and status transitions.
 */

import { Report } from '../models/Report.js';
import { Confirmation } from '../models/Confirmation.js';
import {
  STALE_HOURS,
  VERIFY_THRESHOLD,
  DUPLICATE_WINDOW_SECONDS,
  ALLOWED_TRANSITIONS,
  SOURCE_TYPES,
  STATUS_VALUES,
} from '../constants/index.js';

/**
 * Check if a report is stale (not updated for STALE_HOURS and not resolved).
 */
export function isReportStale(report) {
  if (report.status === 'resolved') return false;
  const updatedAt = report.updatedAt || report.createdAt;
  const hoursSinceUpdate = (Date.now() - updatedAt.getTime()) / (1000 * 60 * 60);
  return hoursSinceUpdate >= STALE_HOURS;
}

/**
 * Check if a status transition is allowed.
 */
export function isAllowedTransition(fromStatus, toStatus) {
  if (fromStatus === toStatus) return false;
  return ALLOWED_TRANSITIONS[fromStatus]?.includes(toStatus) ?? false;
}

/**
 * Find potential duplicate report within the time window.
 * Returns the most recent matching unresolved report or null.
 */
export async function findDuplicateReport(area, issueType, excludeId = null) {
  const cutoff = new Date(Date.now() - DUPLICATE_WINDOW_SECONDS * 1000);

  const query = {
    area,
    issueType,
    status: { $ne: 'resolved' },
    createdAt: { $gte: cutoff },
  };

  if (excludeId) {
    query._id = { $ne: excludeId };
  }

  return Report.findOne(query).sort({ createdAt: -1 }).lean();
}

/**
 * Compute new verification status and status after a confirmation.
 */
export function computeVerificationState(currentReportCount, currentVerified, currentStatus) {
  const newCount = currentReportCount + 1;
  const newVerified = newCount >= VERIFY_THRESHOLD || currentVerified;
  let newStatus = currentStatus;

  if (newVerified && currentStatus === 'reported') {
    newStatus = 'verified';
  }

  return { newCount, newVerified, newStatus };
}

/**
 * Escape special regex characters for safe MongoDB $regex search.
 */
export function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Format a report for API response, including owner info and confirmation status.
 */
export async function formatReportForResponse(reportDoc, currentUser, confirmedReportIds = new Set()) {
  const ownerIdStr = (reportDoc.owner?._id || reportDoc.owner).toString();
  const isAdmin = currentUser?.role === 'admin';
  const isOwner = Boolean(currentUser && ownerIdStr === (currentUser.id || currentUser._id)?.toString());

  // Populate owner if not already populated
  const owner = reportDoc.owner?.displayName
    ? reportDoc.owner
    : await import('../models/User.js').then(m => m.User.findById(ownerIdStr).select('displayName').lean());

  const formatted = {
    id: reportDoc._id.toString(),
    area: reportDoc.area,
    issue_type: reportDoc.issueType,
    description: reportDoc.description,
    contact: (isAdmin || isOwner) ? (reportDoc.contact || '') : undefined,
    time_noticed: new Date(reportDoc.timeNoticed).toISOString(),
    status: reportDoc.status,
    verified: reportDoc.verified,
    owner_id: ownerIdStr,
    owner_name: owner?.displayName || '',
    source: reportDoc.source,
    report_count: reportDoc.reportCount,
    created_at: new Date(reportDoc.createdAt).toISOString(),
    updated_at: new Date(reportDoc.updatedAt).toISOString(),
    stale: isReportStale(reportDoc),
    can_edit: isAdmin || isOwner,
    confirmed_by_me: currentUser ? confirmedReportIds.has(reportDoc._id.toString()) : false,
    history: (reportDoc.history || []).map(h => ({
      status: h.status,
      verified: h.verified,
      changed_by: (h.changedBy?._id || h.changedBy).toString(),
      changed_at: new Date(h.changedAt).toISOString(),
      reason: h.reason,
    })),
  };

  return formatted;
}

/**
 * Get set of report IDs confirmed by a user.
 */
export async function getUserConfirmedReportIds(userId) {
  if (!userId) return new Set();
  const confirmations = await Confirmation.find({ user: userId }).select('report').lean();
  return new Set(confirmations.map(c => c.report.toString()));
}

/**
 * Compute board-wide summary counts.
 */
export async function computeSummaryCounts() {
  const allReports = await Report.find().select('status verified updatedAt').lean();

  const counts = {
    total: allReports.length,
    confirmed: 0,
    unverified: 0,
    resolved: 0,
    stale: 0,
  };

  for (const report of allReports) {
    if (report.verified) {
      counts.confirmed++;
    } else {
      counts.unverified++;
    }
    if (report.status === 'resolved') {
      counts.resolved++;
    }
    if (isReportStale(report)) {
      counts.stale++;
    }
  }

  return counts;
}