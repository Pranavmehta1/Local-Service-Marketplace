const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Worker = require('../models/Worker');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const isValidEmail = (email) => typeof email === 'string' && EMAIL_REGEX.test(email.trim());
const isValidPhone = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
};

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const sanitize = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  location: user.location,
  profileImage: user.profileImage,
  isVerified: user.isVerified !== false,
});

// POST /api/auth/register/customer
const registerCustomer = async (req, res, next) => {
  try {
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const phone = (req.body.phone || '').trim();
    const password = req.body.password || '';
    const location = (req.body.location || req.body.area || req.body.city || 'Model Town, Ludhiana').trim();

    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (!isValidPhone(phone)) {
      return res.status(400).json({ message: 'Please enter a valid 10-digit phone number.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'Email already registered. Please sign in.' });
    }

    const user = await User.create({
      name,
      email,
      phone,
      password,
      location,
      role: 'customer',
      isVerified: true,
    });

    res.status(201).json({ token: signToken(user), user: sanitize(user) });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/register/worker
const registerWorker = async (req, res, next) => {
  let createdUserId = null;
  try {
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const phone = (req.body.phone || '').trim();
    const password = req.body.password || '';
    const location = (req.body.location || req.body.area || req.body.serviceArea || 'Model Town, Ludhiana').trim();
    const serviceArea = (req.body.serviceArea || req.body.area || req.body.location || 'Model Town, Ludhiana').trim();

    const allowedCategories = Worker.SERVICE_CATEGORIES || [
      'electrician', 'plumber', 'ac_repair', 'ro_repair', 'carpenter', 'cleaning', 'appliance_repair',
    ];
    const rawCategory = req.body.serviceCategory || req.body.category || 'electrician';
    const serviceCategory = allowedCategories.includes(rawCategory) ? rawCategory : 'electrician';

    const experience = Math.max(0, Number(req.body.experience) || 1);
    const startingPrice = req.body.startingPrice != null && req.body.startingPrice !== ''
      ? Math.max(0, Number(req.body.startingPrice))
      : (req.body.price != null && req.body.price !== '' ? Math.max(0, Number(req.body.price)) : 200);
    const skills = req.body.skills || '';
    const workingHours = req.body.workingHours;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'Missing required worker fields' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (!isValidPhone(phone)) {
      return res.status(400).json({ message: 'Please enter a valid 10-digit phone number.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'Email already registered. Please sign in.' });
    }

    const user = await User.create({
      name,
      email,
      phone,
      password,
      location,
      role: 'worker',
      isVerified: true,
    });
    createdUserId = user._id;

    const parsedSkills = Array.isArray(skills)
      ? skills
      : String(skills || '').split(',').map((s) => s.trim()).filter(Boolean);

    const worker = await Worker.create({
      userId: user._id,
      serviceCategory,
      experience,
      skills: parsedSkills,
      serviceArea,
      pricing: { startingPrice },
      workingHours: workingHours || undefined,
      verificationStatus: 'pending',
    });

    res.status(201).json({
      token: signToken(user),
      user: sanitize(user),
      worker,
      notice: 'Registration received. Your profile will be visible to customers once an admin verifies your account.',
    });
  } catch (err) {
    if (createdUserId) {
      await User.deleteOne({ _id: createdUserId }).catch(() => {});
    }
    next(err);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password;

    if (!email || !password) return res.status(400).json({ message: 'Email and password required' });

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (user.isSuspended) return res.status(403).json({ message: 'This account has been suspended' });

    res.json({ token: signToken(user), user: sanitize(user) });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.json({ user: sanitize(req.user) });
};

module.exports = {
  registerCustomer,
  registerWorker,
  login,
  getMe,
  signToken,
  sanitize,
};
