// src/models/StoreIssuance.js
const mongoose = require('mongoose');

const storeIssSchema = new mongoose.Schema({
  issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  issuedTo: String,
  item: {
    name: String,
    quantity: Number,
    unit: String
  },
  dateIssued: Date
}, { timestamps: true });

module.exports = mongoose.model('StoreIssuance', storeIssSchema);
