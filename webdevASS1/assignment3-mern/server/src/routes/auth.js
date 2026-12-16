/**
 * Authentication routes: register, login, get current user.
 */

import express from 'express';
import { User } from '../models/User.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signToken, getTokenExpiry } from '../utils/jwt.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { registerSchema, loginSchema } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { USER_ROLES } from '../constants/index.js';

const router = express.Router();

/**
 * POST /api/auth/register
 * Register a new user (always role: resident)
 */
router.post('/register', authLimiter, validateBody(registerSchema), asyncHandler(async (req, res) => {
  const { email, password, display_name } = req.body;

  // Check if email already exists
  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new AppError('Email already registered', 409, 'EMAIL_EXISTS');
  }

  // Generate unique username from email (at least 3 chars)
  let baseUsername = email.split('@')[0].replace(/[^a-zA-Z0-9_-]/g, '');
  if (baseUsername.length < 3) {
    baseUsername = baseUsername.padEnd(3, '_');
  }
  let username = baseUsername.slice(0, 40);
  if (await User.exists({ username })) {
    username = `${username.slice(0, 32)}_${Date.now().toString(36)}`;
  }

  // Hash password and create user
  const passwordHash = await hashPassword(password);
  const user = await User.create({
    username,
    email,
    passwordHash,
    displayName: display_name,
    role: USER_ROLES.RESIDENT,
  });

  // Generate JWT
  const token = signToken({
    sub: user._id.toString(),
    email: user.email,
    role: user.role,
  });

  res.status(201).json({
    user: {
      id: user._id.toString(),
      email: user.email,
      display_name: user.displayName,
      role: user.role,
    },
    token,
    expires_in: getTokenExpiry(),
  });
}));

/**
 * POST /api/auth/login
 * Login and return JWT
 */
router.post('/login', authLimiter, validateBody(loginSchema), asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Find user with password hash
  const user = await User.findOne({ email });
  if (!user) {
    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  // Verify password
  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  // Generate JWT
  const token = signToken({
    sub: user._id.toString(),
    email: user.email,
    role: user.role,
  });

  res.json({
    user: {
      id: user._id.toString(),
      email: user.email,
      display_name: user.displayName,
      role: user.role,
    },
    token,
    expires_in: getTokenExpiry(),
  });
}));

/**
 * GET /api/auth/me
 * Get current authenticated user
 */
router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  // req.user is attached by requireAuth middleware
  res.json({
    user: {
      id: req.user.id,
      email: req.user.email,
      display_name: req.user.displayName,
      role: req.user.role,
    },
  });
}));

export default router;