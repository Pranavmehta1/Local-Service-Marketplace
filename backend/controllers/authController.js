const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Worker = require('../models/Worker');

const OTP_SECRET = process.env.OTP_SECRET || process.env.JWT_SECRET || 'localfix-otp-secret-salt';
const usedVerificationTokens = new Set();

/**
 * Enforce OTP verification before direct registration endpoints succeed.
 * Prevents bypassing email OTP verification via direct API calls.
 */
function verifySignupOtpToken(token, email) {
  if (!token || typeof token !== 'string') {
    return { ok: false, message: 'Email verification is required before creating an account. Please complete OTP verification first.' };
  }
  try {
    const decoded = jwt.verify(token, OTP_SECRET);
    if (!decoded || decoded.verified !== true || decoded.purpose !== 'register') {
      return { ok: false, message: 'Invalid verification token. Please verify your email with OTP again.' };
    }
    const tokenEmail = (decoded.email || decoded.identifier || '').trim().toLowerCase();
    if (decoded.identifierType === 'email' && tokenEmail !== email) {
      return { ok: false, message: 'Verification token does not match the submitted email address.' };
    }
    if (decoded.jti && usedVerificationTokens.has(decoded.jti)) {
      return { ok: false, message: 'This verification session has already been used. Please request a new OTP.' };
    }
    return { ok: true, decoded };
  } catch (err) {
    return { ok: false, message: 'Verification session expired or invalid. Please verify your email again.' };
  }
}

function markSignupTokenUsed(decoded) {
  if (decoded && decoded.jti) {
    if (usedVerificationTokens.size > 5000) usedVerificationTokens.clear();
    usedVerificationTokens.add(decoded.jti);
  }
}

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
  isVerified: !!user.isVerified,
  isEmailVerified: !!user.isEmailVerified,
  isPhoneVerified: !!user.isPhoneVerified,
});

// POST /api/auth/register/customer
const registerCustomer = async (req, res, next) => {
  try {
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const phone = (req.body.phone || '').trim();
    const password = req.body.password;
    const location = (req.body.location || req.body.area || req.body.city || 'Model Town, Ludhiana').trim();
    const verificationToken = req.body.verificationToken;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const tokenCheck = verifySignupOtpToken(verificationToken, email);
    if (!tokenCheck.ok) {
      return res.status(403).json({ message: tokenCheck.message, verificationRequired: true });
    }

    let existing = await User.findOne({ email });
    if (existing && existing.isVerified) {
      return res.status(409).json({ message: 'Email already registered. Please sign in.' });
    }

    let user;
    if (existing) {
      existing.name = name;
      existing.phone = phone;
      existing.password = password;
      existing.location = location;
      existing.role = 'customer';
      existing.isVerified = true;
      existing.isEmailVerified = true;
      user = await existing.save();
    } else {
      user = await User.create({
        name,
        email,
        phone,
        password,
        location,
        role: 'customer',
        isVerified: true,
        isEmailVerified: true,
      });
    }

    markSignupTokenUsed(tokenCheck.decoded);
    res.status(201).json({ token: signToken(user), user: sanitize(user) });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/register/worker
const registerWorker = async (req, res, next) => {
  try {
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const phone = (req.body.phone || '').trim();
    const password = req.body.password;
    const location = (req.body.location || req.body.area || req.body.serviceArea || 'Model Town, Ludhiana').trim();
    const serviceArea = (req.body.serviceArea || req.body.area || req.body.location || 'Model Town, Ludhiana').trim();
    const serviceCategory = req.body.serviceCategory || req.body.category || 'electrician';
    const experience = Number(req.body.experience) || 1;
    const startingPrice = req.body.startingPrice != null
      ? Number(req.body.startingPrice)
      : (req.body.price != null ? Number(req.body.price) : 200);
    const skills = req.body.skills || '';
    const workingHours = req.body.workingHours;
    const verificationToken = req.body.verificationToken;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'Missing required worker fields' });
    }

    const tokenCheck = verifySignupOtpToken(verificationToken, email);
    if (!tokenCheck.ok) {
      return res.status(403).json({ message: tokenCheck.message, verificationRequired: true });
    }

    let existing = await User.findOne({ email });
    if (existing && existing.isVerified) {
      return res.status(409).json({ message: 'Email already registered. Please sign in.' });
    }

    let user;
    if (existing) {
      existing.name = name;
      existing.phone = phone;
      existing.password = password;
      existing.location = location;
      existing.role = 'worker';
      existing.isVerified = true;
      existing.isEmailVerified = true;
      user = await existing.save();
    } else {
      user = await User.create({
        name,
        email,
        phone,
        password,
        location,
        role: 'worker',
        isVerified: true,
        isEmailVerified: true,
      });
    }

    let worker = await Worker.findOne({ userId: user._id });
    const parsedSkills = Array.isArray(skills)
      ? skills
      : String(skills || '').split(',').map((s) => s.trim()).filter(Boolean);

    if (worker) {
      worker.serviceCategory = serviceCategory;
      worker.experience = experience;
      worker.skills = parsedSkills;
      worker.serviceArea = serviceArea;
      worker.pricing = { startingPrice };
      if (workingHours) worker.workingHours = workingHours;
      await worker.save();
    } else {
      worker = await Worker.create({
        userId: user._id,
        serviceCategory,
        experience,
        skills: parsedSkills,
        serviceArea,
        pricing: { startingPrice },
        workingHours: workingHours || undefined,
        verificationStatus: 'pending',
      });
    }

    markSignupTokenUsed(tokenCheck.decoded);
    res.status(201).json({
      token: signToken(user),
      user: sanitize(user),
      worker,
      notice: 'Registration received. Your profile will be visible to customers once an admin verifies your account.',
    });
  } catch (err) {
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

    // Block unverified accounts from logging in
    if (!user.isVerified && user.role !== 'admin') {
      return res.status(403).json({
        message: 'Your account is not verified yet. Please complete signup email verification to activate your account.',
        isUnverified: true,
      });
    }

    // Normal sign-in: immediate session generation without OTP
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
