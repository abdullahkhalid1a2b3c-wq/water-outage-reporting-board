/**
 * Centralized error handling middleware.
 * Handles mongoose validation errors, JWT errors, and custom application errors.
 */

import mongoose from 'mongoose';
import { ZodError } from 'zod';

/**
 * Custom application error class
 */
export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Format mongoose validation errors into user-friendly format
 */
function formatMongooseErrors(err) {
  const errors = {};
  for (const [field, error] of Object.entries(err.errors)) {
    errors[field] = error.message;
  }
  return errors;
}

/**
 * Format Zod validation errors
 */
function formatZodErrors(err) {
  const errors = {};
  for (const issue of err.issues) {
    const path = issue.path.join('.');
    errors[path] = issue.message;
  }
  return errors;
}

/**
 * Main error handler middleware
 */
export function errorHandler(err, req, res, next) {
  // Log error for debugging (in production, use proper logging)
  console.error('Error:', {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString(),
  });

  // Mongoose validation error
  if (err instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: formatMongooseErrors(err),
    });
  }

  // Mongoose duplicate key error (unique index violation)
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    let message = 'Duplicate value';

    if (field === 'email') {
      message = 'Email already registered';
    } else if (field === 'report' || field === 'user') {
      message = 'Already confirmed this report';
    }

    return res.status(409).json({
      error: message,
      code: 'DUPLICATE_ENTRY',
    });
  }

  // Mongoose CastError (invalid ObjectId)
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({
      error: 'Invalid ID format',
      code: 'INVALID_ID',
    });
  }

  // Zod validation error
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: formatZodErrors(err),
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      error: 'Invalid token',
      code: 'INVALID_TOKEN',
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: 'Token expired',
      code: 'TOKEN_EXPIRED',
    });
  }

  // Custom application error
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
  }

  // Default: internal server error
  const statusCode = err.statusCode || 500;
  const message = statusCode === 500 ? 'Internal server error' : err.message;

  return res.status(statusCode).json({
    error: message,
    code: err.code || 'INTERNAL_ERROR',
  });
}

/**
 * 404 handler for unmatched routes
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'Not found',
    code: 'NOT_FOUND',
    path: req.path,
  });
}

/**
 * Async wrapper to catch errors in async route handlers
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}