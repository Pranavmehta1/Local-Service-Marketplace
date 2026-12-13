const express = require('express');
const router = express.Router();
const { sendOtp, verifyOtp } = require('../controllers/otpController');

// Lightweight sliding-window IP rate limiter for OTP endpoints
function createRateLimiter({ windowMs, maxRequests, message }) {
  const hits = new Map();
  return (req, res, next) => {
    const ip = (req.headers['x-forwarded-for'] || req.ip || 'unknown').split(',')[0].trim();
    const now = Date.now();
    const windowStart = now - windowMs;
    const timestamps = (hits.get(ip) || []).filter((ts) => ts > windowStart);

    if (timestamps.length >= maxRequests) {
      return res.status(429).json({ message });
    }

    timestamps.push(now);
    hits.set(ip, timestamps);

    // Periodic cleanup so map does not grow unbounded
    if (hits.size > 2000) {
      for (const [key, list] of hits.entries()) {
        if (!list.some((ts) => ts > windowStart)) hits.delete(key);
      }
    }
    next();
  };
}

const sendLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 25,
  message: 'Too many OTP requests from this network. Please try again after a few minutes.',
});

const verifyLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 40,
  message: 'Too many OTP verification attempts from this network. Please wait a few minutes.',
});

router.post('/send', sendLimiter, sendOtp);
router.post('/verify', verifyLimiter, verifyOtp);

module.exports = router;
