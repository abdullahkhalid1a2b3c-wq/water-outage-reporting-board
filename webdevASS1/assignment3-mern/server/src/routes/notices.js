/**
 * Notices routes: CRUD for admin announcements.
 * Mirrors Assignment 2's notices API.
 */

import express from 'express';
import { Notice } from '../models/Notice.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validateBody, validateQuery, validateParams } from '../middleware/validate.js';
import {
  createNoticeSchema,
  updateNoticeSchema,
  noticesQuerySchema,
  objectIdSchema,
} from '../middleware/validate.js';
import { apiLimiter, adminLimiter } from '../middleware/rateLimit.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';

const router = express.Router();

/**
 * GET /api/notices
 * List notices (public access)
 */
router.get('/', apiLimiter, validateQuery(noticesQuerySchema), asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;

  const skip = (page - 1) * limit;
  const [notices, total] = await Promise.all([
    Notice.find()
      .populate('author', 'displayName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notice.countDocuments(),
  ]);

  const formatted = notices.map(n => ({
    id: n._id.toString(),
    title: n.title,
    message: n.message,
    author_id: n.author._id.toString(),
    author_name: n.author.displayName,
    created_at: n.createdAt.toISOString(),
  }));

  res.json({
    notices: formatted,
    pagination: {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    },
  });
}));

/**
 * GET /api/notices/:id
 * Get single notice by ID
 */
router.get('/:id', apiLimiter, validateParams(objectIdSchema), asyncHandler(async (req, res) => {
  const notice = await Notice.findById(req.params.id).populate('author', 'displayName').lean();

  if (!notice) {
    throw new AppError('Notice not found', 404, 'NOT_FOUND');
  }

  res.json({
    id: notice._id.toString(),
    title: notice.title,
    message: notice.message,
    author_id: notice.author._id.toString(),
    author_name: notice.author.displayName,
    created_at: notice.createdAt.toISOString(),
  });
}));

/**
 * POST /api/notices
 * Create a new notice (admin only)
 */
router.post('/', requireAuth, requireAdmin, adminLimiter, validateBody(createNoticeSchema), asyncHandler(async (req, res) => {
  const { title, message } = req.body;

  const notice = await Notice.create({
    title,
    message,
    author: req.user.id,
  });

  await notice.populate('author', 'displayName');

  res.status(201).json({
    id: notice._id.toString(),
    title: notice.title,
    message: notice.message,
    author_id: notice.author._id.toString(),
    author_name: notice.author.displayName,
    created_at: notice.createdAt.toISOString(),
  });
}));

/**
 * PATCH /api/notices/:id
 * Update a notice (admin only)
 */
router.patch('/:id', requireAuth, requireAdmin, adminLimiter, validateParams(objectIdSchema), validateBody(updateNoticeSchema), asyncHandler(async (req, res) => {
  const notice = await Notice.findById(req.params.id);

  if (!notice) {
    throw new AppError('Notice not found', 404, 'NOT_FOUND');
  }

  if (req.body.title !== undefined) notice.title = req.body.title;
  if (req.body.message !== undefined) notice.message = req.body.message;

  await notice.save();
  await notice.populate('author', 'displayName');

  res.json({
    id: notice._id.toString(),
    title: notice.title,
    message: notice.message,
    author_id: notice.author._id.toString(),
    author_name: notice.author.displayName,
    created_at: notice.createdAt.toISOString(),
  });
}));

/**
 * DELETE /api/notices/:id
 * Delete a notice (admin only)
 */
router.delete('/:id', requireAuth, requireAdmin, adminLimiter, validateParams(objectIdSchema), asyncHandler(async (req, res) => {
  const notice = await Notice.findByIdAndDelete(req.params.id);

  if (!notice) {
    throw new AppError('Notice not found', 404, 'NOT_FOUND');
  }

  res.status(204).send();
}));

export default router;