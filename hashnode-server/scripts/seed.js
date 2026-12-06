/**
 * Seeds the running API with a demo author and a few published posts, so the
 * feed, tag pages, and profiles have something to show.
 *
 * Usage:
 *   npm start                 # in one terminal
 *   npm run seed              # in another
 *
 * Talks to the API over HTTP (not to MongoDB directly), so it works against the
 * in-memory dev database, a local mongod, or Atlas. Safe to run twice: existing
 * posts are skipped by slug.
 */

const BASE_URL = process.env.API_URL || 'http://localhost:5000/api';

const DEMO = {
  name: 'Demo Dev',
  email: 'demo@hashnode.dev',
  password: 'Password123',
};

const POSTS = [
  {
    title: 'Getting Started with Express and MongoDB',
    coverImage: 'https://picsum.photos/seed/express/1200/630',
    tags: ['express', 'mongodb', 'nodejs'],
    content: [
      '# Why Express',
      '',
      'Express is a minimal Node.js framework - perfect for REST APIs.',
      '',
      '## Connecting MongoDB',
      '',
      'Use Mongoose to model your documents:',
      '',
      '```js',
      "const mongoose = require('mongoose');",
      'await mongoose.connect(process.env.MONGODB_URI);',
      '```',
    ].join('\n'),
  },
  {
    title: 'Understanding JWT Authentication',
    coverImage: 'https://picsum.photos/seed/jwt/1200/630',
    tags: ['javascript', 'security'],
    content: [
      '# Tokens, not sessions',
      '',
      'A JWT has three parts: header, payload, and signature.',
      '',
      '- **Header** - the algorithm',
      '- **Payload** - the claims',
      '- **Signature** - the integrity check',
      '',
      '```js',
      "jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });",
      '```',
    ].join('\n'),
  },
  {
    title: 'Writing Better Markdown for Developer Blogs',
    coverImage: 'https://picsum.photos/seed/markdown/1200/630',
    tags: ['markdown', 'writing'],
    content: [
      '# Readability first',
      '',
      'Use short paragraphs, descriptive headings, and fenced code blocks with a',
      'language tag so syntax highlighting works.',
      '',
      '> Code is read far more often than it is written.',
    ].join('\n'),
  },
  {
    title: 'Draft: Scaling the Public Feed',
    tags: ['nodejs'],
    status: 'draft',
    content: 'Work in progress: indexes, pagination, and caching.',
  },
];

const api = async (path, { method = 'GET', token, body } = {}) => {
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : {};

  if (!response.ok) {
    const error = new Error(`${method} ${path} -> ${response.status}: ${data.message}`);
    error.status = response.status;
    throw error;
  }

  return data;
};

const signIn = async () => {
  try {
    const { token, user } = await api('/auth/register', {
      method: 'POST',
      body: DEMO,
    });
    console.log(`created demo author ${user.email}`);
    return token;
  } catch (error) {
    if (error.status !== 409) throw error;
    const { token } = await api('/auth/login', {
      method: 'POST',
      body: { email: DEMO.email, password: DEMO.password },
    });
    console.log(`reused demo author ${DEMO.email}`);
    return token;
  }
};

/**
 * Drafts are private, so `/posts/:slug` would 404 for them. Ask for the
 * author's own posts instead, which includes drafts and published posts.
 */
const existingTitles = async (token) => {
  const { posts } = await api('/posts/mine', { token });
  return new Set(posts.map((post) => post.title));
};

const main = async () => {
  console.log(`Seeding ${BASE_URL}`);

  const token = await signIn();
  const titles = await existingTitles(token);
  let created = 0;

  for (const post of POSTS) {
    if (titles.has(post.title)) {
      console.log(`skipped (exists): ${post.title}`);
      continue;
    }

    const { post: saved } = await api('/posts', {
      method: 'POST',
      token,
      body: { ...post, status: post.status || 'published' },
    });

    created += 1;
    console.log(`created [${saved.status}] /post/${saved.slug}`);
  }

  const feed = await api('/posts');
  const tags = await api('/tags');

  console.log('');
  console.log(`Feed now has ${feed.total} published post(s):`);
  for (const post of feed.posts) {
    const tagList = post.tags.map((tag) => tag.slug).join(', ');
    console.log(`  - ${post.title}  by ${post.author.name}  [${tagList}]`);
  }

  const tagSummary = tags.tags.map((tag) => `${tag.slug}(${tag.postCount})`).join(' ');
  console.log(`Tags: ${tagSummary}`);
  console.log('');
  console.log(`Done. ${created} new post(s). Log in as ${DEMO.email} / ${DEMO.password}`);
};

main().catch((error) => {
  console.error('Seed failed:', error.message);
  if (error.message.includes('ECONNREFUSED')) {
    console.error('Is the API running? Start it with `npm start` first.');
  }
  process.exitCode = 1;
});
