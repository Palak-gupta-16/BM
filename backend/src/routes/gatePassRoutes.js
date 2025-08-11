// src/routes/gatePassRoutes.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/gatePassController');
const { protect, authorize } = require('../middlewares/auth');

router.post('/', protect, authorize('Guard','Director','General_Manager'), ctrl.createGatePass);
router.patch('/:id/approve', protect, authorize('Director','General_Manager','Guard'), ctrl.approveGatePass);

module.exports = router;
