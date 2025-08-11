// src/models/MillDailySummary.js
const mongoose = require('mongoose');

const dailySchema = new mongoose.Schema({
  date: Date,
  totalPieces: Number,
  totalWeight: Number,
  breakdownSummary: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('MillDailySummary', dailySchema);
