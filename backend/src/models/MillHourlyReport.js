// src/models/MillHourlyReport.js
const mongoose = require('mongoose');

const millHourlySchema = new mongoose.Schema({
  date: Date,
  hour: Number,
  billetSize: String,
  piecesProduced: Number,
  missRolls: Number,
  breakdowns: [String],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('MillHourlyReport', millHourlySchema);
