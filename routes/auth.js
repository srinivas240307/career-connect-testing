const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const User = require('../models/User');
const { isFallback, getFallbackData, saveFallback } = require('../config/db');
const { authenticate, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// Configure multer for resume uploads
const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) return cb(null, true);
    cb(new Error('Only PDF, DOC, and DOCX files are allowed'));
  }
});

function sanitizeUser(user) {
  const obj = user.toObject ? user.toObject() : { ...user };
  delete obj.password;
  obj.id = obj._id || obj.id;
  return obj;
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, companyName, companyIndustry, location, title } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: 'Name, email, password, and role are required.' });
    }
    if (!['seeker', 'recruiter'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role selected.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const hashedPassword = await bcrypt.hash(password, 10);

    if (isFallback()) {
      const db = getFallbackData();
      if (db.users.find(u => u.email === normalizedEmail)) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }
      const newUser = {
        _id: crypto.randomUUID(),
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role,
        phone: '',
        location: location || '',
        title: title || '',
        skills: [],
        experience: '',
        bio: '',
        resumeUrl: '',
        resumeName: '',
        savedJobs: [],
        companyName: companyName || '',
        companyWebsite: '',
        companyIndustry: companyIndustry || '',
        companyDescription: '',
        createdAt: new Date().toISOString()
      };
      db.users.push(newUser);
      saveFallback();

      const token = jwt.sign({ id: newUser._id, role: newUser.role, email: newUser.email }, JWT_SECRET, { expiresIn: '7d' });
      return res.status(201).json({ token, user: sanitizeUser(newUser) });
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role,
      location: location || '',
      title: title || '',
      companyName: companyName || '',
      companyIndustry: companyIndustry || ''
    });

    const token = jwt.sign({ id: user._id.toString(), role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Registration failed.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const normalizedEmail = email.toLowerCase().trim();

    let user;
    if (isFallback()) {
      user = getFallbackData().users.find(u => u.email === normalizedEmail);
    } else {
      user = await User.findOne({ email: normalizedEmail });
    }

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const userId = user._id.toString();
    const token = jwt.sign({ id: userId, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: 'Login failed.' });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  try {
    const { email, newPassword } = req.body;
    if (!email || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'Valid email and new password (min 6 chars) are required.' });
    }
    const normalizedEmail = email.toLowerCase().trim();
    const hashed = await bcrypt.hash(newPassword, 10);

    if (isFallback()) {
      const db = getFallbackData();
      const user = db.users.find(u => u.email === normalizedEmail);
      if (!user) return res.status(404).json({ error: 'No account found with that email.' });
      user.password = hashed;
      saveFallback();
      return res.json({ message: 'Password reset successful. You can now log in.' });
    }

    const user = await User.findOneAndUpdate({ email: normalizedEmail }, { password: hashed });
    if (!user) return res.status(404).json({ error: 'No account found with that email.' });
    res.json({ message: 'Password reset successful. You can now log in.' });
  } catch (err) {
    res.status(500).json({ error: 'Password reset failed.' });
  }
});

// GET /api/auth/profile
router.get('/profile', authenticate, async (req, res) => {
  try {
    let user;
    if (isFallback()) {
      user = getFallbackData().users.find(u => u._id === req.user.id);
    } else {
      user = await User.findById(req.user.id);
    }
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load profile.' });
  }
});

// PUT /api/auth/profile
router.put('/profile', authenticate, async (req, res) => {
  try {
    const allowedFields = [
      'name', 'phone', 'location', 'title', 'skills', 'experience', 'bio',
      'companyName', 'companyWebsite', 'companyIndustry', 'companyDescription'
    ];
    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    if (isFallback()) {
      const db = getFallbackData();
      const idx = db.users.findIndex(u => u._id === req.user.id);
      if (idx === -1) return res.status(404).json({ error: 'User not found.' });
      db.users[idx] = { ...db.users[idx], ...updates };
      saveFallback();
      return res.json({ user: sanitizeUser(db.users[idx]) });
    }

    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true });
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

// POST /api/auth/resume
router.post('/resume', authenticate, upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please select a resume file (PDF, DOC, or DOCX).' });
    }
    const resumeUrl = `/uploads/${req.file.filename}`;
    const resumeName = req.file.originalname;

    if (isFallback()) {
      const db = getFallbackData();
      const user = db.users.find(u => u._id === req.user.id);
      if (!user) return res.status(404).json({ error: 'User not found.' });
      user.resumeUrl = resumeUrl;
      user.resumeName = resumeName;
      saveFallback();
      return res.json({ user: sanitizeUser(user), message: 'Resume uploaded successfully.' });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { resumeUrl, resumeName },
      { new: true }
    );
    res.json({ user: sanitizeUser(user), message: 'Resume uploaded successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Resume upload failed.' });
  }
});

module.exports = router;
