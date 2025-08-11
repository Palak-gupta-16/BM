// src/routes/inventoryRoutes.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/inventoryController');
const { protect, authorize } = require('../middlewares/auth');

router.get('/', protect, ctrl.getInventory);
router.post('/', protect, authorize('General_Manager','Director','Store_Keeper'), ctrl.addItem);
router.patch('/:id', protect, authorize('General_Manager','Director','Store_Keeper'), ctrl.adjustItem);

module.exports = router;
