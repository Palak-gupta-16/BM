// src/models/User.js
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },       // full name
  alias: { type: String },                      // display alias
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  role: { 
    type: String, 
    enum: [ "Guard", "Weighbridge", "Loading", "Unloading",
  "Mill_Supervisor", "Accounting",
  "Stocks", "General_Manager", "Director", "Store_Keeper"], 
    default: 'guard' 
  }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);


