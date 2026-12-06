const rateLimit = require('express-rate-limit');

/**
 * Brute-force protection for register/login. Disabled under NODE_ENV=test so
 * the automated suite can hammer the auth endpoints.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // per IP per window
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    message: 'Too many authentication attempts, please try again in 15 minutes',
  },
});

module.exports = { authLimiter };
