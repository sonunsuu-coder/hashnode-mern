/**
 * URL-safe slug generation, plus a helper that appends -2, -3, ... until the
 * slug is free. Works for both posts (/post/:slug) and tags (/tag/:slug).
 */

const slugify = (value = '') =>
  String(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // strip accents
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '') // keep letters, digits, spaces, hyphens
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

/**
 * @param {import('mongoose').Model} Model
 * @param {string} source      text to slugify (post title / tag name)
 * @param {*} [excludeId]      current document id, so edits keep their slug
 * @param {string} [fallback]  slug when the source has no usable characters
 */
const uniqueSlug = async (Model, source, excludeId = null, fallback = 'post') => {
  const base = slugify(source) || fallback;
  const query = { slug: base };
  if (excludeId) query._id = { $ne: excludeId };

  if (!(await Model.exists(query))) return base;

  for (let i = 2; i <= 50; i += 1) {
    const candidate = `${base}-${i}`;
    const taken = await Model.exists({
      slug: candidate,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    });
    if (!taken) return candidate;
  }

  return `${base}-${Date.now().toString(36)}`;
};

module.exports = { slugify, uniqueSlug };
