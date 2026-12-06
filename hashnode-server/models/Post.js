const mongoose = require('mongoose');

const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [150, 'Title must be at most 150 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    content: {
      type: String,
      required: [true, 'Content is required'],
    },
    excerpt: {
      type: String,
      maxlength: [250, 'Excerpt must be at most 250 characters'],
      default: '',
    },
    coverImage: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: ['draft', 'published'],
        message: 'Status must be either draft or published',
      },
      default: 'draft',
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    tags: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tag',
      },
    ],
  },
  { timestamps: true }
);

// Public feed, tag pages, and author profiles all read "published, newest first".
postSchema.index({ status: 1, createdAt: -1 });
// Dashboard reads "my posts, newest first".
postSchema.index({ author: 1, updatedAt: -1 });

/** True when the given user id authored this post. Compares as strings. */
postSchema.methods.isOwnedBy = function isOwnedBy(userId) {
  if (!userId) return false;
  const authorId = this.author && this.author._id ? this.author._id : this.author;
  return String(authorId) === String(userId);
};

module.exports = mongoose.model('Post', postSchema);
