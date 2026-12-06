const jwt = require('jsonwebtoken');

let warnedAboutSecret = false;

/**
 * JWT secret resolution. Production must supply a real secret; development
 * falls back to a clearly-labelled insecure value so `npm run dev` works
 * before the student fills in .env.
 */
const getSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }
  if (!warnedAboutSecret) {
    warnedAboutSecret = true;
    console.warn(
      '[auth] JWT_SECRET is not set - using an insecure development secret. Set it in .env before deploying.'
    );
  }
  return 'dev-only-insecure-secret-change-me';
};

/** Signs a JWT whose payload identifies the user. */
const generateToken = (userId) =>
  jwt.sign({ id: String(userId) }, getSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

/** Verifies a JWT and returns its payload. Throws on invalid/expired tokens. */
const verifyToken = (token) => jwt.verify(token, getSecret());

module.exports = { generateToken, verifyToken, getSecret };
