/**
 * Environment configuration with validation.
 * All required env vars validated at startup.
 */

import dotenv from 'dotenv';
dotenv.config();

// In test environment, skip strict validation
const isTest = process.env.NODE_ENV === 'test';

const requiredVars = [
  'MONGODB_URI',
  'JWT_SECRET',
  'PORT',
  'NODE_ENV',
  'CLIENT_ORIGIN',
];

if (!isTest) {
  for (const varName of requiredVars) {
    if (!process.env[varName]) {
      throw new Error(`Missing required environment variable: ${varName}`);
    }
  }
}

// Use getters to read env vars at runtime (important for tests where setup runs after import)
export const env = {
  get mongodbUri() {
    return process.env.MONGODB_URI || 'mongodb://localhost:27017/test';
  },
  get jwtSecret() {
    return process.env.JWT_SECRET || 'test-secret-key';
  },
  get port() {
    return parseInt(process.env.PORT || '3001', 10);
  },
  get nodeEnv() {
    return process.env.NODE_ENV || 'development';
  },
  get clientOrigin() {
    return process.env.CLIENT_ORIGIN || '*';
  },
};