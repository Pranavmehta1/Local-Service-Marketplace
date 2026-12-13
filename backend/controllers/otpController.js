const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const Otp = require('../models/Otp');
const User = require('../models/User');
const Worker = require('../models/Worker');
const { sendOtpEmail } = require('../utils/emailService');
const { sendOtpSms, normalizePhoneNumber } = require('../utils/smsService');

const OTP_SECRET = process.env.OTP_SECRET || process.env.JWT_SECRET || 'localfix-otp-secret-salt';
const OTP_EXPIRY_MINUTES = Number(process.env.OTP_EXPIRE_MINUTES) || 5;
const OTP_COOLDOWN_SECONDS = Number(process.env.OTP_COOLDOWN_SECONDS) || 60;
const MAX_ATTEMPTS = 5;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const inFlightSendKeys = new Set();

function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim());
}

function isValidPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

/**
 * Hash an OTP with server-side secret
 * Always treats OTP as 6-character zero-padded string and lowercase identifier
 */
function hashOtp(otp, identifier) {
  const cleanOtp = String(otp || '').trim().padStart(6, '0');
  const cleanId = String(identifier || '').trim().toLowerCase();
  return crypto
    .createHmac('sha256', OTP_SECRET)
    .update(`${cleanId}:${cleanOtp}`)
    .digest('hex');
}

/**
 * Generate cryptographically secure 6-digit OTP string
 */
function generateSecureOtp() {
  return crypto.randomInt(100000, 1000000).toString();
}

/**
 * Sign JWT token for user session
 */
const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

/**
 * Sanitize user object for client response
 */
const sanitizeUser = (user) => ({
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

/**
 * POST /api/otp/send
 * Body: { identifier, type: 'email'|'phone', purpose: 'login'|'register', role?: 'customer'|'worker' }
 */
const sendOtp = async (req, res, next) => {
  let lockKey = null;
  try {
    const { identifier: rawIdentifier, type = 'email', purpose: rawPurpose = 'login', role, email: extraEmail } = req.body;

    if (!rawIdentifier) {
      return res.status(400).json({ message: 'Email address or phone number is required' });
    }

    const purpose = rawPurpose === 'register' ? 'register' : 'login';
    const identifierType = type === 'phone' ? 'phone' : 'email';

    if (identifierType === 'email' && !isValidEmail(rawIdentifier)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (identifierType === 'phone' && !isValidPhone(rawIdentifier)) {
      return res.status(400).json({ message: 'Please enter a valid 10-digit phone number.' });
    }

    const identifier = identifierType === 'email'
      ? rawIdentifier.trim().toLowerCase()
      : normalizePhoneNumber(rawIdentifier);

    lockKey = `${identifier}:${purpose}`;
    if (inFlightSendKeys.has(lockKey)) {
      return res.status(429).json({
        message: 'A verification code request is already in progress. Please wait a moment.',
      });
    }
    inFlightSendKeys.add(lockKey);

    let user = null;

    // Check account status if logging in
    if (purpose === 'login') {
      const query = identifierType === 'email' ? { email: identifier } : { phone: { $in: [rawIdentifier.trim(), identifier] } };
      user = await User.findOne(query);

      if (!user) {
        return res.status(404).json({
          message: `No account found with this ${identifierType}. Please check your details or register.`,
        });
      }

      if (user.isSuspended) {
        return res.status(403).json({ message: 'This account has been suspended. Please contact support.' });
      }

      if (role && user.role !== role && user.role !== 'admin') {
        return res.status(400).json({
          message: `This account is registered as a ${user.role}. Please select the correct account type.`,
        });
      }
    } else if (purpose === 'register') {
      // Check if user is already registered and verified (check both email and phone properly)
      let existingUser = null;
      if (identifierType === 'email') {
        existingUser = await User.findOne({ email: identifier });
      } else {
        const checks = [{ phone: rawIdentifier.trim() }, { phone: identifier }];
        if (extraEmail && isValidEmail(extraEmail)) {
          checks.push({ email: extraEmail.trim().toLowerCase() });
        }
        existingUser = await User.findOne({ $or: checks });
      }

      if (existingUser && existingUser.isVerified) {
        return res.status(409).json({
          message: 'An account with this email or phone is already registered and verified. Please sign in.',
        });
      }
    }

    // Rate Limiting & Cooldown check against the newest challenge
    const existingOtp = await Otp.findOne({ identifier, purpose }).sort({ createdAt: -1 });
    const now = new Date();

    if (existingOtp && existingOtp.resendAvailableAt > now) {
      const waitSeconds = Math.ceil((existingOtp.resendAvailableAt - now) / 1000);
      return res.status(429).json({
        message: `Please wait ${waitSeconds} seconds before requesting a new verification code.`,
        cooldownRemaining: waitSeconds,
      });
    }

    // Generate secure 6-digit OTP
    const rawOtp = generateSecureOtp();
    const otpHash = hashOtp(rawOtp, identifier);

    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
    const resendAvailableAt = new Date(Date.now() + OTP_COOLDOWN_SECONDS * 1000);

    // Dispatch delivery through configured provider
    try {
      if (identifierType === 'email') {
        await sendOtpEmail({
          email: identifier,
          otp: rawOtp,
          expiryMinutes: OTP_EXPIRY_MINUTES,
          purpose,
        });
      } else {
        await sendOtpSms({
          phone: identifier,
          otp: rawOtp,
          expiryMinutes: OTP_EXPIRY_MINUTES,
        });
      }
    } catch (deliveryError) {
      const isConfigError =
        deliveryError.code === 'EMAIL_NOT_CONFIGURED' ||
        deliveryError.code === 'SMS_NOT_CONFIGURED';

      return res.status(isConfigError ? 503 : 500).json({
        success: false,
        message: deliveryError.message,
        code: deliveryError.code || 'DELIVERY_FAILED',
        identifierType,
        identifier: identifierType === 'email' ? maskEmail(identifier) : maskPhone(identifier),
      });
    }

    // Invalidate ALL prior challenges for this identifier + purpose, then persist the new one
    await Otp.deleteMany({ identifier, purpose });
    await Otp.create({
      identifier,
      identifierType,
      otpHash,
      purpose,
      userId: user ? user._id : null,
      attempts: 0,
      maxAttempts: MAX_ATTEMPTS,
      expiresAt,
      resendAvailableAt,
    });

    res.json({
      success: true,
      message: `Verification code sent to your ${identifierType}`,
      identifierType,
      maskedIdentifier: identifierType === 'email' ? maskEmail(identifier) : maskPhone(identifier),
      cooldownSeconds: OTP_COOLDOWN_SECONDS,
      expiryMinutes: OTP_EXPIRY_MINUTES,
    });
  } catch (err) {
    next(err);
  } finally {
    if (lockKey) inFlightSendKeys.delete(lockKey);
  }
};

/**
 * POST /api/otp/verify
 * Body: { identifier, otp, purpose: 'login'|'register', userData?: object }
 */
const verifyOtp = async (req, res, next) => {
  try {
    const { identifier: rawIdentifier, otp, purpose: rawPurpose = 'login', type = 'email', userData } = req.body;

    if (!rawIdentifier || otp === undefined || otp === null || String(otp).trim() === '') {
      return res.status(400).json({ message: 'Identifier and 6-digit OTP code are required' });
    }

    const rawOtpStr = String(otp).trim();
    if (!/^\d{6}$/.test(rawOtpStr)) {
      return res.status(400).json({ message: 'Invalid format. OTP must be exactly 6 digits.' });
    }
    const cleanOtp = rawOtpStr;

    const purpose = rawPurpose === 'register' ? 'register' : 'login';
    const identifier = type === 'phone'
      ? normalizePhoneNumber(rawIdentifier)
      : rawIdentifier.trim().toLowerCase();

    const challenge = await Otp.findOne({ identifier, purpose }).sort({ createdAt: -1 });
    const now = new Date();

    if (!challenge) {
      return res.status(400).json({
        message: 'No active verification code found or it has expired. Please request a new code.',
      });
    }

    if (challenge.expiresAt <= now) {
      await Otp.deleteMany({ identifier, purpose });
      return res.status(400).json({
        message: 'Verification code has expired. Please request a new code.',
      });
    }

    if (challenge.attempts >= challenge.maxAttempts) {
      await Otp.deleteMany({ identifier, purpose });
      return res.status(429).json({
        message: 'Too many incorrect attempts. This code has been invalidated for security. Please request a new code.',
      });
    }

    // Timing-safe comparison of OTP hashes
    const incomingHash = hashOtp(cleanOtp, identifier);
    let isMatch = false;
    try {
      isMatch = crypto.timingSafeEqual(
        Buffer.from(incomingHash, 'hex'),
        Buffer.from(challenge.otpHash, 'hex')
      );
    } catch {
      isMatch = false;
    }

    if (!isMatch) {
      const updated = await Otp.findByIdAndUpdate(
        challenge._id,
        { $inc: { attempts: 1 } },
        { new: true }
      );
      const attemptsUsed = updated ? updated.attempts : challenge.attempts + 1;
      const remaining = challenge.maxAttempts - attemptsUsed;

      if (remaining <= 0) {
        await Otp.deleteMany({ identifier, purpose });
        return res.status(429).json({
          message: 'Too many incorrect attempts. This code has been invalidated. Please request a new code.',
          attemptsRemaining: 0,
        });
      }

      return res.status(400).json({
        message: `Incorrect verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
        attemptsRemaining: remaining,
      });
    }

    // ── Handle Login verification: complete session ─────────────────────────
    if (purpose === 'login') {
      const query = challenge.identifierType === 'email'
        ? { email: identifier }
        : { phone: { $in: [rawIdentifier.trim(), identifier] } };
      const user = await User.findOne(query);

      if (!user) {
        return res.status(404).json({ message: 'User account not found' });
      }

      user.isVerified = true;
      if (challenge.identifierType === 'email') user.isEmailVerified = true;
      if (challenge.identifierType === 'phone') user.isPhoneVerified = true;
      await user.save();

      // Invalidate OTP challenge only after user is updated successfully
      await Otp.deleteMany({ identifier, purpose });

      const token = signToken(user);
      return res.json({
        success: true,
        verified: true,
        message: 'Verification successful',
        token,
        user: sanitizeUser(user),
      });
    }

    // ── Handle Register verification ────────────────────────────────────────
    let finalUser = null;
    let finalToken = null;
    let createdNewUser = false;

    if (userData) {
      const role = userData.role === 'worker' ? 'worker' : 'customer';
      const name = (userData.name || '').trim();
      const email = challenge.identifierType === 'email'
        ? identifier
        : (userData.email || '').trim().toLowerCase();
      const phone = (userData.phone || (challenge.identifierType === 'phone' ? rawIdentifier : '')).trim();
      const password = userData.password || '';
      const location = (userData.location || userData.serviceArea || userData.area || 'Model Town, Ludhiana').trim();

      if (!name || !isValidEmail(email) || !isValidPhone(phone) || password.length < 6) {
        return res.status(400).json({
          message: 'Valid full name, email, phone number, and password (min 6 characters) are required.',
        });
      }

      let existing = await User.findOne({ email });
      if (existing && existing.isVerified) {
        await Otp.deleteMany({ identifier, purpose });
        return res.status(409).json({
          message: 'An account with this email is already registered and verified. Please sign in.',
        });
      }

      if (existing) {
        existing.name = name;
        existing.phone = phone;
        existing.password = password;
        existing.location = location;
        existing.role = role;
        existing.isVerified = true;
        if (challenge.identifierType === 'email') existing.isEmailVerified = true;
        if (challenge.identifierType === 'phone') existing.isPhoneVerified = true;
        finalUser = await existing.save();
      } else {
        finalUser = await User.create({
          name,
          email,
          phone,
          password,
          location,
          role,
          isVerified: true,
          isEmailVerified: challenge.identifierType === 'email',
          isPhoneVerified: challenge.identifierType === 'phone',
        });
        createdNewUser = true;
      }

      if (role === 'worker') {
        const allowedCategories = Worker.SERVICE_CATEGORIES || [
          'electrician', 'plumber', 'ac_repair', 'ro_repair', 'carpenter', 'cleaning', 'appliance_repair',
        ];
        const rawCategory = userData.serviceCategory || userData.category || 'electrician';
        const serviceCategory = allowedCategories.includes(rawCategory) ? rawCategory : 'electrician';
        const serviceArea = (userData.serviceArea || userData.area || location).trim();
        const experience = Math.max(0, Number(userData.experience) || 1);
        const startingPrice = userData.startingPrice != null && userData.startingPrice !== ''
          ? Math.max(0, Number(userData.startingPrice))
          : (userData.price != null && userData.price !== '' ? Math.max(0, Number(userData.price)) : 200);
        const skills = Array.isArray(userData.skills)
          ? userData.skills
          : String(userData.skills || '').split(',').map((s) => s.trim()).filter(Boolean);

        try {
          let worker = await Worker.findOne({ userId: finalUser._id });
          if (worker) {
            worker.serviceCategory = serviceCategory;
            worker.experience = experience;
            worker.skills = skills;
            worker.serviceArea = serviceArea;
            worker.pricing = { startingPrice };
            await worker.save();
          } else {
            await Worker.create({
              userId: finalUser._id,
              serviceCategory,
              experience,
              skills,
              serviceArea,
              pricing: { startingPrice },
              verificationStatus: 'pending',
            });
          }
        } catch (workerErr) {
          if (createdNewUser && finalUser && finalUser._id) {
            await User.deleteOne({ _id: finalUser._id }).catch(() => {});
          }
          throw workerErr;
        }
      }

      finalToken = signToken(finalUser);
    }

    // Invalidate OTP challenge strictly after registration succeeds (single-use guarantee)
    await Otp.deleteMany({ identifier, purpose });

    if (finalUser && finalToken) {
      return res.json({
        success: true,
        verified: true,
        message: 'Registration and verification successful',
        token: finalToken,
        user: sanitizeUser(finalUser),
      });
    }

    const verificationToken = jwt.sign(
      {
        identifier,
        email: challenge.identifierType === 'email' ? identifier : undefined,
        identifierType: challenge.identifierType,
        purpose: 'register',
        verified: true,
        jti: crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString('hex'),
      },
      OTP_SECRET,
      { expiresIn: '15m' }
    );

    return res.json({
      success: true,
      verified: true,
      message: 'Verification successful',
      verificationToken,
      identifier,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Mask email for privacy display (e.g., p***h@example.com)
 */
function maskEmail(email) {
  const parts = email.split('@');
  if (parts.length !== 2) return email;
  const [user, domain] = parts;
  if (user.length <= 2) return `${user[0]}*@${domain}`;
  return `${user[0]}${'*'.repeat(Math.max(1, user.length - 2))}${user[user.length - 1]}@${domain}`;
}

/**
 * Mask phone number for privacy display
 */
function maskPhone(phone) {
  const cleaned = String(phone).replace(/\D/g, '');
  if (cleaned.length < 4) return phone;
  const last4 = cleaned.slice(-4);
  return `••••••${last4}`;
}

module.exports = {
  sendOtp,
  verifyOtp,
  hashOtp,
  maskEmail,
  maskPhone,
};
