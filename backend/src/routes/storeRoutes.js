// src/routes/storeRoutes.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/storeController');
const { protect, authorize } = require('../middlewares/auth');

router.post('/issue', protect, authorize('Store_Keeper','General_Manager','Director'), ctrl.issueItem);

module.exports = router;
