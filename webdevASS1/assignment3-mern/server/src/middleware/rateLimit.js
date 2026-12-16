/**
 * Rate limiting middleware using express-rate-limit.
 * Configures different limits for different endpoint types.
 */

import rateLimit from 'express-rate-limit';

const skipInTest = () => process.env.NODE_ENV === 'test';

/**
 * General API rate limiter (stricter for auth endpoints)
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 requests per window
  message: { error: 'Too many authentication attempts, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip,
  skip: skipInTest,
  skipSuccessfulRequests: false,
  skipFailedRequests: false,
});

/**
 * General API rate limiter for report operations
 */
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // 60 requests per minute
  message: { error: 'Too many requests, please slow down' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip,
  skip: skipInTest,
});

/**
 * Stricter rate limiter for report creation
 */
export const createReportLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // 5 reports per minute
  message: { error: 'Too many reports created, please wait before submitting another' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip,
  skip: skipInTest,
});

/**
 * Rate limiter for confirmation (prevent spam)
 */
export const confirmLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 confirmations per minute
  message: { error: 'Too many confirmations, please wait' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip,
  skip: skipInTest,
});

/**
 * Admin endpoints rate limiter (more generous)
 */
export const adminLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  message: { error: 'Too many admin requests' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip,
  skip: skipInTest,
});