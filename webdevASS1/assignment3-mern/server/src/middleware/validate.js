/**
 * Zod validation middleware for request bodies and query params.
 */

import { z } from 'zod';
import {
  AREAS,
  ISSUE_TYPE_VALUES,
  STATUS_VALUES,
  SOURCE_TYPES,
  MAX_DESCRIPTION_LENGTH,
  MAX_CONTACT_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_MESSAGE_LENGTH,
  MIN_TITLE_LENGTH,
  MIN_MESSAGE_LENGTH,
  MIN_DESCRIPTION_LENGTH,
  MIN_CONTACT_LENGTH,
} from '../constants/index.js';

const SOURCE_VALUES = Object.values(SOURCE_TYPES);

/**
 * Middleware factory to validate request body against a zod schema.
 */
export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      return res.status(422).json({ error: 'Validation failed', fields: errors, details: errors });
    }

    req.body = result.data;
    next();
  };
}

/**
 * Middleware factory to validate query params against a zod schema.
 */
export function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      return res.status(422).json({ error: 'Invalid query parameters', fields: errors, details: errors });
    }

    req.query = result.data;
    next();
  };
}

/**
 * Middleware factory to validate params against a zod schema.
 */
export function validateParams(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.params);

    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      return res.status(400).json({ error: 'Invalid parameters', details: errors });
    }

    req.params = result.data;
    next();
  };
}

/**
 * Common validation schemas.
 */

// MongoDB ObjectId validation
export const objectIdSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format'),
});

// Registration schema
export const registerSchema = z.object({
  email: z.string().email('Invalid email format').max(254),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  display_name: z.string().min(2, 'Display name must be at least 2 characters').max(50).trim(),
});

// Login schema
export const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

// Report creation schema (matches Assignment 2 validation)
export const createReportSchema = z.object({
  area: z.enum(AREAS, { errorMap: () => ({ message: 'Invalid area' }) }),
  issue_type: z.enum(ISSUE_TYPE_VALUES, { errorMap: () => ({ message: 'Invalid issue type' }) }),
  description: z.string()
    .trim()
    .min(MIN_DESCRIPTION_LENGTH, `Description must be at least ${MIN_DESCRIPTION_LENGTH} characters`)
    .max(MAX_DESCRIPTION_LENGTH, `Description must not exceed ${MAX_DESCRIPTION_LENGTH} characters`),
  contact: z.string()
    .trim()
    .regex(/^\d{11}$/, 'Contact must be empty or exactly 11 digits')
    .optional()
    .or(z.literal('')),
  time_noticed: z.string().refine(
    (val) => {
      const ts = Date.parse(val);
      return !Number.isNaN(ts) && ts <= Date.now() + 60000;
    },
    { message: 'Time noticed must be a valid non-future datetime' }
  ),
  source: z.enum(SOURCE_VALUES, { errorMap: () => ({ message: 'Invalid source' }) }).optional().default('resident'),
  onDuplicate: z.enum(['merge', 'new']).optional(),
});

// Report update schema (status transitions by admin, or field edits by owner/admin)
export const updateReportSchema = z.object({
  area: z.enum(AREAS).optional(),
  issue_type: z.enum(ISSUE_TYPE_VALUES).optional(),
  description: z.string()
    .trim()
    .min(MIN_DESCRIPTION_LENGTH, `Description must be at least ${MIN_DESCRIPTION_LENGTH} characters`)
    .max(MAX_DESCRIPTION_LENGTH, `Description must not exceed ${MAX_DESCRIPTION_LENGTH} characters`)
    .optional(),
  contact: z.string()
    .trim()
    .regex(/^\d{11}$/, 'Contact must be empty or exactly 11 digits')
    .optional()
    .or(z.literal('')),
  time_noticed: z.string().refine(
    (val) => {
      const ts = Date.parse(val);
      return !Number.isNaN(ts) && ts <= Date.now() + 60000;
    },
    { message: 'Time noticed must be a valid non-future datetime' }
  ).optional(),
  status: z.enum(STATUS_VALUES, { errorMap: () => ({ message: 'Invalid status' }) }).optional(),
  verified: z.boolean().optional(),
  reconfirm: z.boolean().optional(),
  reason: z.string().max(500, 'Reason must not exceed 500 characters').optional(),
}).refine(data => Object.keys(data).length > 0, {
  message: 'At least one field must be provided',
});

// Confirmation schema
export const confirmReportSchema = z.object({
  // Empty body - confirmation is implicit from auth
}).strict();

// Notice schemas
export const createNoticeSchema = z.object({
  title: z.string()
    .min(MIN_TITLE_LENGTH, `Title must be at least ${MIN_TITLE_LENGTH} characters`)
    .max(MAX_TITLE_LENGTH, `Title must not exceed ${MAX_TITLE_LENGTH} characters`)
    .trim(),
  message: z.string()
    .min(MIN_MESSAGE_LENGTH, `Message must be at least ${MIN_MESSAGE_LENGTH} characters`)
    .max(MAX_MESSAGE_LENGTH, `Message must not exceed ${MAX_MESSAGE_LENGTH} characters`)
    .trim(),
});

export const updateNoticeSchema = z.object({
  title: z.string()
    .min(MIN_TITLE_LENGTH, `Title must be at least ${MIN_TITLE_LENGTH} characters`)
    .max(MAX_TITLE_LENGTH, `Title must not exceed ${MAX_TITLE_LENGTH} characters`)
    .trim()
    .optional(),
  message: z.string()
    .min(MIN_MESSAGE_LENGTH, `Message must be at least ${MIN_MESSAGE_LENGTH} characters`)
    .max(MAX_MESSAGE_LENGTH, `Message must not exceed ${MAX_MESSAGE_LENGTH} characters`)
    .trim()
    .optional(),
}).refine(data => Object.keys(data).length > 0, {
  message: 'At least one field (title or message) must be provided',
});

// Query parameters for reports list
export const reportsQuerySchema = z.object({
  area: z.enum(AREAS).optional(),
  issue_type: z.enum(ISSUE_TYPE_VALUES).optional(),
  status: z.enum(STATUS_VALUES).optional(),
  verified: z.enum(['true', 'false', 'confirmed', 'unverified']).optional(),
  stale: z.enum(['true', 'false']).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  sort: z.enum(['newest', 'oldest', 'most-reports', 'created_at', 'updated_at', 'report_count']).default('newest'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

// Query parameters for notices list
export const noticesQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(10),
});