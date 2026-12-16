/**
 * Password utilities using bcryptjs.
 */

import bcrypt from 'bcryptjs';
import { BCRYPT_COST } from '../constants/index.js';

export async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}