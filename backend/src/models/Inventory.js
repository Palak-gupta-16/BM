// src/models/Inventory.js
const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema({
  sku: String,
  type: { type: String, enum: ['finished_product','raw_material','store_item','yard_stock'] },
  name: String,
  dimensions: String,
  quantity: Number,
  unit: String,
  location: String,
  updatedAt: Date
}, { timestamps: true });

module.exports = mongoose.model('Inventory', inventorySchema);
