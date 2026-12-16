/**
 * JWT authentication middleware.
 * Verifies Authorization: Bearer <token> header and attaches user to request.
 */

import { verifyToken } from '../utils/jwt.js';
import { User } from '../models/User.js';

/**
 * Middleware to require valid JWT authentication.
 * Attaches req.user with { id, email, role, displayName }.
 */
export async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const token = authHeader.slice(7);

  try {
    const decoded = verifyToken(token);

    // Fetch user from database to ensure they still exist
    const user = await User.findById(decoded.sub).select('_id email role displayName').lean();

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    req.user = {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      displayName: user.displayName,
    };

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    return res.status(500).json({ error: 'Authentication error' });
  }
}

/**
 * Middleware to optionally authenticate (doesn't fail if no token).
 * Attaches req.user if valid token present.
 */
export async function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice(7);

  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.sub).select('_id email role displayName').lean();

    if (user) {
      req.user = {
        id: user._id.toString(),
        email: user.email,
        role: user.role,
        displayName: user.displayName,
      };
    }
  } catch (err) {
    // Ignore invalid tokens for optional auth
  }

  next();
}

/**
 * Middleware to require admin role.
 * Must be used after requireAuth.
 */
export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  next();
}

/**
 * Middleware to require ownership or admin.
 * Checks if req.user owns the resource (via req.params.id or req.body.owner).
 * Must be used after requireAuth.
 */
export function requireOwnership(getResourceOwnerId) {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Admin can access everything
    if (req.user.role === 'admin') {
      return next();
    }

    const ownerId = await getResourceOwnerId(req);

    if (ownerId && ownerId.toString() === req.user.id) {
      return next();
    }

    return res.status(403).json({ error: 'Access denied' });
  };
}