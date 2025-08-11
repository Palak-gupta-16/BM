// src/models/GatePass.js
const mongoose = require('mongoose');

const gatePassSchema = new mongoose.Schema({
  requestBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  vehicle: { number: String, driverName: String },
  purpose: String,
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['pending','approved','rejected'], default: 'pending' },
  createdAt: Date
}, { timestamps: true });

module.exports = mongoose.model('GatePass', gatePassSchema);
