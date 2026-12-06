const Post = require('../models/Post');
const Tag = require('../models/Tag');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { POST_POPULATE } = require('../utils/populate');

/**
 * GET /api/tags
 * Every tag with the number of *published* posts using it. A tag that only
 * labels drafts shows postCount 0 rather than leaking draft activity.
 */
const getTags = asyncHandler(async (req, res) => {
  const tags = await Tag.aggregate([
    {
      $lookup: {
        from: Post.collection.name,
        localField: '_id',
        foreignField: 'tags',
        as: 'taggedPosts',
        pipeline: [{ $match: { status: 'published' } }, { $project: { _id: 1 } }],
      },
    },
    {
      $project: {
        _id: 1,
        name: 1,
        slug: 1,
        postCount: { $size: '$taggedPosts' },
      },
    },
    { $sort: { postCount: -1, name: 1 } },
  ]);

  res.json({ tags, total: tags.length });
});

/** GET /api/tags/:slug/posts - published posts under one tag, newest first. */
const getPostsByTag = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  if (!slug) throw httpError(400, 'A tag slug is required');

  const tag = await Tag.findOne({ slug });
  if (!tag) throw httpError(404, 'Tag not found');

  const posts = await Post.find({ tags: tag._id, status: 'published' })
    .sort({ createdAt: -1 })
    .populate(POST_POPULATE);

  res.json({ tag, posts, total: posts.length });
});

module.exports = { getTags, getPostsByTag };
