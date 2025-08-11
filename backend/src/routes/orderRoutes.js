// src/routes/orderRoutes.js
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/auth');
const ctrl = require('../controllers/orderController');
const validate = require('../middlewares/validateReq');
const { createOrder, weightRecord, loadingComplete, generateInvoice } = require('../validators/orderValidators');

// Create order (dispatch / purchase)
router.post('/', protect, authorize('Store_Keeper', 'Purchasing', 'General_Manager', 'Director'), validate(createOrder), ctrl.createOrder);

// Guard approves entry
router.patch('/:id/guard-approve', protect, authorize('Guard'), ctrl.guardApprove);

// Record empty weight
router.post('/:id/weight/empty', protect, authorize('Weighbridge'), validate(weightRecord), ctrl.recordEmptyWeight);

// Ready for loading
router.patch('/:id/ready-loading', protect, authorize('Weighbridge', 'Loading', 'General_Manager'), ctrl.readyForLoading);

// Accept for loading
router.patch('/:id/accept-loading', protect, authorize('Loading'), ctrl.acceptForLoading);

// Complete loading
router.post('/:id/loading-complete', protect, authorize('Loading'), validate(loadingComplete), ctrl.completeLoading);

// Record final weight
router.post('/:id/weight/final', protect, authorize('Weighbridge'), validate(weightRecord), ctrl.recordFinalWeight);

// Generate invoice
router.post('/:id/generate-invoice', protect, authorize('Accounting'), validate(generateInvoice), ctrl.generateInvoice);

// Mark exited
router.patch('/:id/exit', protect, authorize('Guard'), ctrl.markExited);

// Get orders — allow GM to view
router.get('/', protect, authorize('General_Manager', 'Director', 'Store_Keeper', 'Purchasing'), ctrl.getOrders);

module.exports = router;
