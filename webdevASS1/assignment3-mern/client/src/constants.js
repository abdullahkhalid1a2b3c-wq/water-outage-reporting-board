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

export const STATUSES = {
  'reported': 'Reported',
  'verified': 'Verified',
  'in-progress': 'In Progress',
  'resolved': 'Resolved',
  'stale': 'Stale',
};

export const ALLOWED_TRANSITIONS = {
  'reported': ['verified', 'in-progress', 'stale'],
  'verified': ['in-progress'],
  'in-progress': ['resolved', 'stale'],
  'resolved': ['reported'],
  'stale': ['reported', 'in-progress'],
};

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'most-reports', label: 'Most Reports' },
];

export const MIN_DESCRIPTION_LENGTH = 15;
export const MAX_DESCRIPTION_LENGTH = 300;
export const MIN_TITLE_LENGTH = 3;
export const MAX_TITLE_LENGTH = 80;
export const MIN_MESSAGE_LENGTH = 5;
export const MAX_MESSAGE_LENGTH = 500;
