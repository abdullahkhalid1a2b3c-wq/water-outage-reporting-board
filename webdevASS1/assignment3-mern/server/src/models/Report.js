/**
 * Report model with embedded history array for audit trail.
 * Mirrors Assignment 2's reports table with added history.
 */

import mongoose from 'mongoose';
import {
  AREAS,
  ISSUE_TYPE_VALUES,
  STATUS_VALUES,
  SOURCE_TYPES,
} from '../constants/index.js';

const historyEntrySchema = new mongoose.Schema({
  status: {
    type: String,
    enum: STATUS_VALUES,
    required: true,
  },
  verified: {
    type: Boolean,
    required: true,
  },
  changedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  changedAt: {
    type: Date,
    default: Date.now,
  },
  reason: {
    type: String,
    trim: true,
    maxlength: 200,
  },
}, { _id: false, versionKey: false });

const reportSchema = new mongoose.Schema({
  area: {
    type: String,
    required: true,
    enum: AREAS,
    trim: true,
  },
  issueType: {
    type: String,
    required: true,
    enum: ISSUE_TYPE_VALUES,
  },
  description: {
    type: String,
    required: true,
    minlength: 15,
    maxlength: 300,
    trim: true,
  },
  contact: {
    type: String,
    default: '',
    trim: true,
    match: /^\d{11}$/,
  },
  timeNoticed: {
    type: Date,
    required: true,
  },
  status: {
    type: String,
    enum: STATUS_VALUES,
    default: 'reported',
  },
  verified: {
    type: Boolean,
    default: false,
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  source: {
    type: String,
    enum: Object.values(SOURCE_TYPES),
    required: true,
  },
  reportCount: {
    type: Number,
    default: 1,
    min: 1,
  },
  history: {
    type: [historyEntrySchema],
    default: [],
  },
}, {
  timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  versionKey: false,
});

// Indexes for query performance
reportSchema.index({ area: 1 });
reportSchema.index({ status: 1 });
reportSchema.index({ owner: 1 });
reportSchema.index({ createdAt: -1 });
reportSchema.index({ updatedAt: -1 });
reportSchema.index({ area: 1, issueType: 1, status: 1, createdAt: -1 }); // for duplicate detection

// Virtual for stale computation (not stored, computed on read)
reportSchema.virtual('stale').get(function() {
  if (this.status === 'resolved') return false;
  const updatedAt = this.updatedAt || this.createdAt;
  const hoursSinceUpdate = (Date.now() - updatedAt.getTime()) / (1000 * 60 * 60);
  return hoursSinceUpdate >= 24; // STALE_HOURS
});

// Ensure virtuals are included in JSON
reportSchema.set('toJSON', { virtuals: true });
reportSchema.set('toObject', { virtuals: true });

// Instance method to add history entry
reportSchema.methods.addHistoryEntry = function(status, verified, changedBy, reason) {
  this.history.push({
    status,
    verified,
    changedBy,
    changedAt: new Date(),
    reason,
  });
};

export const Report = mongoose.model('Report', reportSchema);