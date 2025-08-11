// src/models/Order.js
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: String,
  dimensions: String,
  length: String,
  bundles: Number,      // used when loading
  weightPerBundle: Number,
  quantity: Number
}, { _id: false });

const weightSchema = new mongoose.Schema({
  emptyWeight: Number,
  finalWeight: Number,
  emptySlipUrl: String,
  finalSlipUrl: String
}, { _id: false });

const invoiceSchema = new mongoose.Schema({
  billNumber: Number,
  amount: Number,
  pdfUrl: String
}, { _id: false });

// history entry for audit trail
const historySchema = new mongoose.Schema({
  by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  at: { type: Date, default: Date.now },
  from: String,
  to: String,
  note: String
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderNumber: Number,
  type: { type: String, enum: ['dispatch','purchase'], required: true }, // renamed raw_material_receipt -> purchase
  status: {
    type: String,
    enum: [
      // common initial
      'pending_guard_approval',

      // dispatch flow
      'inside_factory_pending_empty_weight',
      'inside_factory_pending_loading',
      'inside_factory_pending_final_weight',
      'ready_for_billing',
      'ready_for_dispatch',
      'completed',

      // purchase flow
      'inside_factory_pending_empty_weight_purchase',
      'inside_factory_pending_unloading',       // ready for unloading
      'inside_factory_pending_unloaded',        // marked unloaded (after unload complete)
      'inside_factory_pending_final_weight_purchase',
      'ready_for_billing_purchase',
      'ready_for_exit_purchase'
    ],
    default: 'pending_guard_approval'
  },
  customerOrSupplier: String,
  vehicle: {
    number: String,
    driverName: String
  },
  products: [productSchema],
  weights: weightSchema,
  loadingDetails: {
    acceptedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    bundles: Number,
    totalLoadedWeight: Number
  },
  invoice: invoiceSchema,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  history: [historySchema],
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
