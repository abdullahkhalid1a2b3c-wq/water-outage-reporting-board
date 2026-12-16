/**
 * JWT utilities for signing and verifying tokens.
 */

import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { JWT_EXPIRY, JWT_EXPIRY_SECONDS } from '../constants/index.js';

export function signToken(payload) {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: JWT_EXPIRY,
    issuer: 'water-outage-board',
    audience: 'water-outage-board-client',
  });
}

export function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret, {
    issuer: 'water-outage-board',
    audience: 'water-outage-board-client',
  });
}

export function decodeToken(token) {
  return jwt.decode(token);
}

export function getTokenExpiry() {
  return JWT_EXPIRY_SECONDS;
}