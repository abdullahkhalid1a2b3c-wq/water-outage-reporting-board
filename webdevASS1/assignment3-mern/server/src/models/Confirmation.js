/**
 * Confirmation model with unique compound index (report + user).
 * Mirrors Assignment 2's report_confirmations table.
 */

import mongoose from 'mongoose';

const confirmationSchema = new mongoose.Schema({
  report: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Report',
    required: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
}, {
  timestamps: { createdAt: 'createdAt', updatedAt: false },
  versionKey: false,
});

// Unique compound index: one confirmation per user per report
confirmationSchema.index({ report: 1, user: 1 }, { unique: true });

// Index for querying user's confirmations
confirmationSchema.index({ user: 1, createdAt: -1 });

export const Confirmation = mongoose.model('Confirmation', confirmationSchema);