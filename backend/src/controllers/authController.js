// src/controllers/authController.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/user');

const register = async (req, res) => {
  try {
    const { name, alias, email, password, role } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Missing fields' });

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already registered' });

    // If role provided and not basic role, ensure only GM/Director can create such user
    const privilegedRoles = ["Weighbridge","Loading","Unloading","Mill_Supervisor","Accounting","Stocks","General_Manager","Director","Store_Keeper","Purchasing"];
    let finalRole = 'Guard'; // default fallback
    if (role && privilegedRoles.includes(role)) {
      // must be creating user as admin (GM/Director)
      if (!req.user || !['General_Manager','Director'].includes(req.user.role)) {
        return res.status(403).json({ message: 'Cannot assign privileged role' });
      }
      finalRole = role;
    } else if (role) {
      finalRole = role; // allow benign roles if provided
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, alias, email, passwordHash, role: finalRole });

    res.status(201).json({ message: 'User created', user: { id: user._id, name: user.name, role: user.role, alias: user.alias } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Missing fields' });

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

    const token = jwt.sign({ id: user._id, role: user.role, alias: user.alias }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

    res.json({
      message: 'Login successful',
      user: { id: user._id, name: user.name, role: user.role, alias: user.alias },
      token
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { register, login };
