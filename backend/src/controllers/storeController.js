// src/controllers/storeController.js
const StoreIssuance = require('../models/StoreIssuance');

const issueItem = async (req, res) => {
  const { issuedTo, item } = req.body; // item: { name, quantity, unit }
  const record = await StoreIssuance.create({ issuedBy: req.user._id, issuedTo, item, dateIssued: new Date() });
  res.status(201).json({ message: 'Item issued', record });
};

module.exports = { issueItem };
