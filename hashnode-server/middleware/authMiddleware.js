const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { verifyToken } = require('../utils/generateToken');

/** Reads "Authorization: Bearer <token>" and returns the raw token, if any. */
const readBearerToken = (req) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token || null;
};

/**
 * Strict guard for protected routes. Rejects with 401 when the token is
 * missing, malformed, expired, or no longer maps to a user.
 */
const protect = asyncHandler(async (req, res, next) => {
  const token = readBearerToken(req);
  if (!token) {
    throw httpError(401, 'Not authorized: a bearer token is required');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (error) {
    const expired = error.name === 'TokenExpiredError';
    throw httpError(
      401,
      expired
        ? 'Session expired, please log in again'
        : 'Not authorized: the token is invalid'
    );
  }

  const user = await User.findById(payload.id);
  if (!user) {
    throw httpError(401, 'Not authorized: this account no longer exists');
  }

  req.user = user;
  next();
});

/**
 * Lenient variant used on public post routes: it attaches req.user when a
 * valid token is present, but never blocks the request. This is what lets an
 * author preview their own draft at /api/posts/:slug while visitors get 404.
 */
const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = readBearerToken(req);
  if (!token) return next();

  try {
    const payload = verifyToken(token);
    const user = await User.findById(payload.id);
    if (user) req.user = user;
  } catch {
    // Invalid or expired token on a public route: continue as a guest.
  }

  next();
});

module.exports = { protect, optionalAuth };
