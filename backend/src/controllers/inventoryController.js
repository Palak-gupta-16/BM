// src/controllers/inventoryController.js
const Inventory = require('../models/Inventory');

const getInventory = async (req, res) => {
  const items = await Inventory.find().sort({ name: 1 });
  res.json(items);
};

const addItem = async (req, res) => {
  const { sku, type, name, dimensions, quantity = 0, unit, location } = req.body;
  const item = await Inventory.create({ sku, type, name, dimensions, quantity, unit, location });
  res.status(201).json({ message: 'Item added', item });
};

const adjustItem = async (req, res) => {
  const { id } = req.params;
  const { quantity } = req.body;
  const item = await Inventory.findByIdAndUpdate(id, { quantity }, { new: true });
  res.json({ message: 'Inventory adjusted', item });
};

module.exports = { getInventory, addItem, adjustItem };
