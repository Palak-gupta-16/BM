// src/models/ActivityLog.js
const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  action: String,
  resourceType: String,
  resourceId: mongoose.Schema.Types.ObjectId,
  payload: mongoose.Schema.Types.Mixed,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ActivityLog', activitySchema);
