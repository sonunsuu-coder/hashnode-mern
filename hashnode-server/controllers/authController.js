const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { generateToken } = require('../utils/generateToken');
const { requireString, isEmail } = require('../utils/validate');

/** POST /api/auth/register - create an account and return a JWT. */
const register = asyncHandler(async (req, res) => {
  const name = requireString(req.body.name, 'Name', { max: 60 });
  const email = requireString(req.body.email, 'Email', { max: 254 }).toLowerCase();
  const password = requireString(req.body.password, 'Password', { min: 8, max: 128 });

  if (!isEmail(email)) {
    throw httpError(400, 'Please provide a valid email address', { field: 'email' });
  }

  const existing = await User.findOne({ email }).select('_id');
  if (existing) {
    throw httpError(409, 'An account with this email already exists');
  }

  const user = await User.create({ name, email, password });

  res.status(201).json({
    token: generateToken(user._id),
    user: user.toSelf(),
  });
});

/** POST /api/auth/login - verify credentials and return a JWT. */
const login = asyncHandler(async (req, res) => {
  const email = requireString(req.body.email, 'Email', { max: 254 }).toLowerCase();
  const password = requireString(req.body.password, 'Password', { max: 128 });

  const user = await User.findOne({ email }).select('+password');

  // Same message for "unknown email" and "wrong password": no account probing.
  if (!user || !(await user.matchPassword(password))) {
    throw httpError(401, 'Invalid email or password');
  }

  res.json({
    token: generateToken(user._id),
    user: user.toSelf(),
  });
});

/** GET /api/auth/me - the authenticated user's own profile. */
const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toSelf() });
});

module.exports = { register, login, getMe };
