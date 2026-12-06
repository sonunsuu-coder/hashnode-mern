/**
 * Every endpoint that returns posts populates exactly these fields, so the
 * client never receives password hashes and always gets a usable author + tag
 * summary.
 */
const POST_POPULATE = [
  { path: 'author', select: 'name avatarUrl bio' },
  { path: 'tags', select: 'name slug' },
];

module.exports = { POST_POPULATE };
