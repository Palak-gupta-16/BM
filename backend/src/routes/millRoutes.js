// src/routes/millRoutes.js (replace)
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/millController');
const { protect, authorize } = require('../middlewares/auth');

router.post('/hourly', protect, authorize('Mill_Supervisor'), ctrl.createHourly);
router.post('/daily', protect, authorize('Mill_Supervisor'), ctrl.createDaily);
router.post('/stock-take', protect, authorize('Mill_Supervisor'), ctrl.stockTake);

module.exports = router;
