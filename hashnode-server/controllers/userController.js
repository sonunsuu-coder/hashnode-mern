const mongoose = require('mongoose');
const User = require('../models/User');
const Post = require('../models/Post');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { POST_POPULATE } = require('../utils/populate');
const { requireString, optionalString, optionalUrl } = require('../utils/validate');

/** GET /api/users/:id - public profile plus that author's published posts. */
const getUserProfile = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw httpError(400, 'Invalid user id');
  }

  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, 'User not found');

  // Drafts never appear on a public profile.
  const posts = await Post.find({ author: user._id, status: 'published' })
    .sort({ createdAt: -1 })
    .populate(POST_POPULATE);

  res.json({
    user: user.toPublic(),
    posts,
    total: posts.length,
  });
});

/** PUT /api/users/me - edit name, bio and avatar of the logged-in user. */
const updateMyProfile = asyncHandler(async (req, res) => {
  if (req.body.email !== undefined || req.body.password !== undefined) {
    throw httpError(
      400,
      'Email and password cannot be changed through this endpoint'
    );
  }

  const updates = {};

  if (req.body.name !== undefined) {
    updates.name = requireString(req.body.name, 'Name', { max: 60 });
  }
  if (req.body.bio !== undefined) {
    updates.bio = optionalString(req.body.bio, 'Bio', { max: 200 }) || '';
  }
  if (req.body.avatarUrl !== undefined) {
    updates.avatarUrl = optionalUrl(req.body.avatarUrl, 'Avatar URL') || '';
  }

  if (Object.keys(updates).length === 0) {
    throw httpError(400, 'Nothing to update: send name, bio, or avatarUrl');
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true, runValidators: true }
  );

  res.json({ user: user.toSelf() });
});

module.exports = { getUserProfile, updateMyProfile };
