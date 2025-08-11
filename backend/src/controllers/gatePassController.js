// src/controllers/gatePassController.js
const GatePass = require('../models/GatePass');

const createGatePass = async (req, res) => {
  const { vehicle, purpose } = req.body;
  const gp = await GatePass.create({ requestBy: req.user._id, vehicle, purpose });
  res.status(201).json({ message: 'Gate pass requested', gp });
};

const approveGatePass = async (req, res) => {
  const gp = await GatePass.findById(req.params.id);
  if (!gp) return res.status(404).json({ message: 'Not found' });
  gp.status = 'approved';
  gp.approvedBy = req.user._id;
  await gp.save();
  res.json({ message: 'Gate pass approved', gp });
};

module.exports = { createGatePass, approveGatePass };
