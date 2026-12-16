/**
 * Single source of truth for all constants.
 * Mirrors Assignment 2's validate.php constants exactly.
 */

export const AREAS = [
  'Block A',
  'Block B',
  'Block C',
  'Market Road',
  'Green Park',
  'Old Town',
  'Station Colony',
  'University Road',
];

export const ISSUE_TYPES = {
  'no-water': 'No Water',
  'low-pressure': 'Low Pressure',
  'dirty-water': 'Dirty Water',
  'pipe-burst': 'Pipe Burst',
};

export const ISSUE_TYPE_VALUES = Object.keys(ISSUE_TYPES);

export const STATUSES = {
  'reported': 'Reported',
  'verified': 'Verified',
  'in-progress': 'In Progress',
  'resolved': 'Resolved',
  'stale': 'Stale',
};

export const STATUS_VALUES = Object.keys(STATUSES);

export const ALLOWED_TRANSITIONS = {
  'reported': ['verified', 'in-progress', 'stale'],
  'verified': ['in-progress'],
  'in-progress': ['resolved', 'stale'],
  'resolved': ['reported'],
  'stale': ['reported', 'in-progress'],
};

export const VALID_VERIFIED_FILTERS = ['confirmed', 'unverified'];
export const VALID_SORT_OPTIONS = ['newest', 'oldest', 'most-reports'];

// Business rule thresholds
export const STALE_HOURS = 24;
export const VERIFY_THRESHOLD = 3;
export const DUPLICATE_WINDOW_SECONDS = 2 * 3600; // 2 hours

// Auth
export const JWT_EXPIRY = '2h';
export const JWT_EXPIRY_SECONDS = 2 * 60 * 60;
export const BCRYPT_COST = 12;

// Rate limiting
export const AUTH_RATE_LIMIT_WINDOW_MS = 30 * 1000; // 30 seconds
export const AUTH_RATE_LIMIT_MAX = 5; // 5 attempts

// Pagination
export const DEFAULT_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 100;
export const MAX_DESCRIPTION_LENGTH = 300;
export const MAX_CONTACT_LENGTH = 100;
export const MAX_TITLE_LENGTH = 80;
export const MAX_MESSAGE_LENGTH = 500;
export const MIN_TITLE_LENGTH = 3;
export const MIN_MESSAGE_LENGTH = 5;
export const MIN_DESCRIPTION_LENGTH = 15;
export const MIN_CONTACT_LENGTH = 11;

// Source types
export const SOURCE_TYPES = {
  RESIDENT: 'resident',
  UTILITY_STAFF: 'utility staff',
};

export const USER_ROLES = {
  RESIDENT: 'resident',
  ADMIN: 'admin',
};