// src/utils/counter.js
const Counter = require('../models/Counter');

async function getNextSequence(name) {
  const r = await Counter.findByIdAndUpdate(
    name,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return r.seq;
}

module.exports = { getNextSequence };
