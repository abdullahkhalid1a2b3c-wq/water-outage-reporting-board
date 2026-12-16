/**
 * Notice model for admin announcements.
 * Mirrors Assignment 2's notices table.
 */

import mongoose from 'mongoose';

const noticeSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    minlength: 3,
    maxlength: 80,
    trim: true,
  },
  message: {
    type: String,
    required: true,
    minlength: 5,
    maxlength: 500,
    trim: true,
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
}, {
  timestamps: { createdAt: 'createdAt', updatedAt: false },
  versionKey: false,
});

noticeSchema.index({ createdAt: -1 });
noticeSchema.index({ author: 1 });

export const Notice = mongoose.model('Notice', noticeSchema);