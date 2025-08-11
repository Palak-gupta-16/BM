// src/controllers/millController.js (extend existing file)
const MillHourlyReport = require('../models/MillHourlyReport');
const MillDailySummary = require('../models/MillDailySummary');
const Inventory = require('../models/Inventory');

const createHourly = async (req, res) => {
  const { date, hour, billetSize, piecesProduced, missRolls, breakdowns } = req.body;
  const report = await MillHourlyReport.create({ date, hour, billetSize, piecesProduced, missRolls, breakdowns, createdBy: req.user._id });
  res.status(201).json({ message: 'Hourly report created', report });
};

const createDaily = async (req, res) => {
  const { date, totalPieces, totalWeight, breakdownSummary } = req.body;
  const summary = await MillDailySummary.create({ date, totalPieces, totalWeight, breakdownSummary, createdBy: req.user._id });
  res.status(201).json({ message: 'Daily summary created', summary });
};

// stockTake: mill supervisor reports finished product quantity produced from raw material
const stockTake = async (req, res) => {
  try {
    const { productName, quantity } = req.body;
    if (!productName || typeof quantity !== 'number') return res.status(400).json({ message: 'Missing fields' });

    // increment finished_product inventory
    const inv = await Inventory.findOneAndUpdate(
      { name: productName, type: 'finished_product' },
      { $inc: { quantity } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json({ message: 'Stock updated', inv });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

module.exports = { createHourly, createDaily, stockTake };
