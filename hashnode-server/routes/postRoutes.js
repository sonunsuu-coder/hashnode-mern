const express = require('express');
const {
  getPosts,
  getPostBySlug,
  getPostById,
  getMyPosts,
  createPost,
  updatePost,
  deletePost,
} = require('../controllers/postController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

// Literal paths must be registered before "/:slug".
router.get('/mine', protect, getMyPosts);
router.get('/id/:id', optionalAuth, getPostById);

router.route('/').get(getPosts).post(protect, createPost);

// Public read; optionalAuth lets an author open their own draft by slug.
router.get('/:slug', optionalAuth, getPostBySlug);

router.route('/:id').put(protect, updatePost).delete(protect, deletePost);

module.exports = router;
