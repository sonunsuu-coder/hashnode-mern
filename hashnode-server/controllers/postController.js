const mongoose = require('mongoose');
const Post = require('../models/Post');
const Tag = require('../models/Tag');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { uniqueSlug } = require('../utils/slugify');
const toExcerpt = require('../utils/excerpt');
const { POST_POPULATE } = require('../utils/populate');
const { requireString, optionalString, optionalUrl } = require('../utils/validate');

const MAX_TAGS_PER_POST = 10;
const MAX_TAG_NAME = 30;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 50;
const PUBLISHED = 'published';
const DRAFT = 'draft';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parsePagination = (query) => {
  const parsedPage = Number.parseInt(query.page, 10);
  const parsedLimit = Number.parseInt(query.limit, 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const limit = Number.isFinite(parsedLimit) && parsedLimit > 0
    ? Math.min(parsedLimit, MAX_PAGE_SIZE)
    : DEFAULT_PAGE_SIZE;
  return { page, limit, skip: (page - 1) * limit };
};

/**
 * Turns client input into Tag ObjectIds. Accepts existing tag ids or tag
 * names; a name that does not exist yet is created on the fly, which is how
 * "create a new tag while writing" works.
 */
const resolveTagIds = async (rawTags) => {
  if (rawTags === undefined) return undefined;
  if (!Array.isArray(rawTags)) {
    throw httpError(400, 'Tags must be an array of tag names or ids', { field: 'tags' });
  }
  if (rawTags.length > MAX_TAGS_PER_POST) {
    throw httpError(400, `A post can have at most ${MAX_TAGS_PER_POST} tags`, { field: 'tags' });
  }

  const ids = [];
  const seen = new Set();

  for (const raw of rawTags) {
    if (typeof raw !== 'string') {
      throw httpError(400, 'Each tag must be a string (tag name or id)', { field: 'tags' });
    }

    const value = raw.trim();
    if (!value) continue;

    let tag;

    if (mongoose.isValidObjectId(value)) {
      tag = await Tag.findById(value);
      if (!tag) throw httpError(400, `Unknown tag id: ${value}`, { field: 'tags' });
    } else {
      const name = value.toLowerCase();
      if (name.length > MAX_TAG_NAME) {
        throw httpError(400, `Tag names must be at most ${MAX_TAG_NAME} characters`, { field: 'tags' });
      }

      tag = await Tag.findOne({ name });
      if (!tag) {
        const slug = await uniqueSlug(Tag, name, null, 'tag');
        try {
          tag = await Tag.create({ name, slug });
        } catch (error) {
          // Two concurrent writers can race on the unique name; reuse the winner.
          if (error.code === 11000) tag = await Tag.findOne({ name });
          else throw error;
        }
      }
    }

    const id = String(tag._id);
    if (!seen.has(id)) {
      seen.add(id);
      ids.push(tag._id);
    }
  }

  return ids;
};

/** Finds a post the caller is allowed to read (published, or their own draft). */
const findVisiblePost = async (filter, user) => {
  const post = await Post.findOne(filter).populate(POST_POPULATE);
  if (!post) throw httpError(404, 'Post not found');
  if (post.status !== PUBLISHED && !post.isOwnedBy(user && user._id)) {
    // 404 instead of 403 so drafts cannot be probed for existence.
    throw httpError(404, 'Post not found');
  }
  return post;
};

/** GET /api/posts?search=&tag=&page=&limit= - public feed, published only. */
const getPosts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { status: PUBLISHED };

  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) {
    filter.title = { $regex: escapeRegex(search), $options: 'i' };
  }

  const tagSlug = typeof req.query.tag === 'string' ? req.query.tag.trim().toLowerCase() : '';
  if (tagSlug) {
    const tag = await Tag.findOne({ slug: tagSlug }).select('_id');
    if (!tag) {
      return res.json({ posts: [], total: 0, page, pages: 0 });
    }
    filter.tags = tag._id;
  }

  const [total, posts] = await Promise.all([
    Post.countDocuments(filter),
    Post.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate(POST_POPULATE),
  ]);

  res.json({ posts, total, page, pages: Math.ceil(total / limit) });
});

/** GET /api/posts/:slug - a published post, or the author's own draft. */
const getPostBySlug = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  const post = await findVisiblePost({ slug }, req.user);
  res.json({ post });
});

/**
 * GET /api/posts/id/:id
 * Extension beyond the minimum route table: lets the editor page load one post
 * by id without going through the slug. Same visibility rules as above.
 */
const getPostById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw httpError(400, 'Invalid post id');
  }
  const post = await findVisiblePost({ _id: req.params.id }, req.user);
  res.json({ post });
});

/** GET /api/posts/mine - every post the caller authored (draft + published). */
const getMyPosts = asyncHandler(async (req, res) => {
  const filter = { author: req.user._id };
  if (req.query.status === DRAFT || req.query.status === PUBLISHED) {
    filter.status = req.query.status;
  }

  const posts = await Post.find(filter)
    .sort({ updatedAt: -1 })
    .populate(POST_POPULATE);

  res.json({ posts, total: posts.length });
});

/** POST /api/posts - create a draft or a published post. */
const createPost = asyncHandler(async (req, res) => {
  const title = requireString(req.body.title, 'Title', { max: 150 });
  const content = requireString(req.body.content, 'Content');

  const status = req.body.status === undefined ? DRAFT : String(req.body.status);
  if (![DRAFT, PUBLISHED].includes(status)) {
    throw httpError(400, "Status must be either 'draft' or 'published'", { field: 'status' });
  }

  const coverImage = optionalUrl(req.body.coverImage, 'Cover image') || '';
  const providedExcerpt = optionalString(req.body.excerpt, 'Excerpt', { max: 250 });
  const tags = await resolveTagIds(req.body.tags);

  const post = await Post.create({
    title,
    slug: await uniqueSlug(Post, title),
    content,
    excerpt: providedExcerpt || toExcerpt(content),
    coverImage,
    status,
    author: req.user._id,
    tags: tags || [],
  });

  await post.populate(POST_POPULATE);
  res.status(201).json({ post });
});

/** PUT /api/posts/:id - update a post the caller authored. */
const updatePost = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw httpError(400, 'Invalid post id');
  }

  const post = await Post.findById(req.params.id);
  if (!post) throw httpError(404, 'Post not found');

  // Ownership is enforced here, server-side, not just hidden in a UI.
  if (!post.isOwnedBy(req.user._id)) {
    throw httpError(403, 'You can only edit your own posts');
  }

  if (req.body.title !== undefined) {
    const title = requireString(req.body.title, 'Title', { max: 150 });
    if (title !== post.title) {
      post.title = title;
      post.slug = await uniqueSlug(Post, title, post._id);
    }
  }

  let regenerateExcerpt = false;

  if (req.body.content !== undefined) {
    post.content = requireString(req.body.content, 'Content');
    regenerateExcerpt = true;
  }

  if (req.body.excerpt !== undefined) {
    post.excerpt = optionalString(req.body.excerpt, 'Excerpt', { max: 250 });
    regenerateExcerpt = false;
  } else if (regenerateExcerpt) {
    post.excerpt = toExcerpt(post.content);
  }

  if (req.body.status !== undefined) {
    const status = String(req.body.status);
    if (![DRAFT, PUBLISHED].includes(status)) {
      throw httpError(400, "Status must be either 'draft' or 'published'", { field: 'status' });
    }
    post.status = status;
  }

  if (req.body.coverImage !== undefined) {
    post.coverImage = optionalUrl(req.body.coverImage, 'Cover image') || '';
  }

  if (req.body.tags !== undefined) {
    post.tags = await resolveTagIds(req.body.tags);
  }

  await post.save();
  await post.populate(POST_POPULATE);

  res.json({ post });
});

/** DELETE /api/posts/:id - delete a post the caller authored. */
const deletePost = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw httpError(400, 'Invalid post id');
  }

  const post = await Post.findById(req.params.id);
  if (!post) throw httpError(404, 'Post not found');

  if (!post.isOwnedBy(req.user._id)) {
    throw httpError(403, 'You can only delete your own posts');
  }

  await post.deleteOne();

  res.json({ message: 'Post deleted', id: post._id });
});

module.exports = {
  getPosts,
  getPostBySlug,
  getPostById,
  getMyPosts,
  createPost,
  updatePost,
  deletePost,
};
