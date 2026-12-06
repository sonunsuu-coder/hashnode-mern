process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-not-for-production';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');

const app = require('../server');
const { createMemoryServer, stopMemoryServer } = require('../config/db');
const User = require('../models/User');

let mongoServer;

before(async () => {
  mongoServer = await createMemoryServer();
  await mongoose.connect(mongoServer.getUri('hashnode_test'));
  await User.init(); // make sure unique indexes exist before duplicate tests
});

after(async () => {
  await mongoose.disconnect();
  await stopMemoryServer(mongoServer);
});

let seq = 0;
const uniqueEmail = (prefix = 'user') => `${prefix}-${Date.now()}-${seq += 1}@example.com`;

const signup = async (overrides = {}) => {
  const payload = {
    name: 'Ada Lovelace',
    email: uniqueEmail('ada'),
    password: 'Password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  assert.equal(res.status, 201, `signup failed: ${JSON.stringify(res.body)}`);
  return { ...res.body, password: payload.password };
};

const createPost = async (token, overrides = {}) => {
  const res = await request(app)
    .post('/api/posts')
    .set('Authorization', `Bearer ${token}`)
    .send({ title: 'Building a REST API with Express', content: 'Hello **world**', ...overrides });
  assert.equal(res.status, 201, `create post failed: ${JSON.stringify(res.body)}`);
  return res.body.post;
};

test('GET /api/health reports the API is up', async () => {
  const res = await request(app).get('/api/health').expect(200);
  assert.equal(res.body.status, 'ok');
});

test('registration validates its inputs', async () => {
  await request(app)
    .post('/api/auth/register')
    .send({ name: 'No Email', password: 'Password123' })
    .expect(400);

  await request(app)
    .post('/api/auth/register')
    .send({ name: 'Bad Email', email: 'not-an-email', password: 'Password123' })
    .expect(400);

  const shortPassword = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Short', email: uniqueEmail('short'), password: 'abc' })
    .expect(400);
  assert.match(shortPassword.body.message, /Password/i);
});

test('registration stores a bcrypt hash, never the plaintext password', async () => {
  const { user, password } = await signup();
  const stored = await User.findById(user._id).select('+password');
  assert.ok(stored.password.startsWith('$2'), 'password should be a bcrypt hash');
  assert.notEqual(stored.password, password);
});

test('registration rejects a duplicate email with 409', async () => {
  const { user } = await signup();
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Duplicate', email: user.email, password: 'Password123' })
    .expect(409);
  assert.match(res.body.message, /already exists/i);
});

test('login returns a JWT for valid credentials and 401 otherwise', async () => {
  const { user, password } = await signup();

  const ok = await request(app)
    .post('/api/auth/login')
    .send({ email: user.email, password })
    .expect(200);
  assert.ok(ok.body.token);
  assert.equal(ok.body.user.email, user.email);
  assert.equal(ok.body.user.password, undefined);

  await request(app)
    .post('/api/auth/login')
    .send({ email: user.email, password: 'WrongPassword1' })
    .expect(401);

  await request(app)
    .post('/api/auth/login')
    .send({ email: uniqueEmail('ghost'), password: 'Password123' })
    .expect(401);
});

test('protected routes reject missing and invalid tokens', async () => {
  await request(app).get('/api/auth/me').expect(401);
  await request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer not-a-real-token')
    .expect(401);
  await request(app)
    .post('/api/posts')
    .send({ title: 'Anonymous', content: 'nope' })
    .expect(401);
});

test('GET /api/auth/me returns the current user without the password', async () => {
  const { token, user } = await signup();
  const res = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${token}`)
    .expect(200);
  assert.equal(res.body.user._id, user._id);
  assert.equal(res.body.user.password, undefined);
});

test('creating a post derives a slug and an excerpt', async () => {
  const { token } = await signup();
  const post = await createPost(token, {
    title: 'Building a REST API with Express',
    content: '# Heading\n\nSome **bold** text and `inline code`.\n\n```js\nconst x = 1;\n```',
  });

  assert.equal(post.slug, 'building-a-rest-api-with-express');
  assert.equal(post.status, 'draft');
  assert.ok(post.excerpt.length > 0);
  assert.ok(!post.excerpt.includes('```'), 'code fences must not leak into the excerpt');
  assert.ok(post.author.name);
});

test('titles that slugify identically get unique slugs', async () => {
  const { token } = await signup();
  const first = await createPost(token, { title: 'Hello World' });
  const second = await createPost(token, { title: 'Hello World' });
  assert.notEqual(first.slug, second.slug);
  assert.match(second.slug, /^hello-world-\d+$/);
});

test('drafts stay private: owner can read them, the public cannot', async () => {
  const author = await signup();
  const stranger = await signup();

  const draft = await createPost(author.token, { title: 'Secret Draft', status: 'draft' });

  const feed = await request(app).get('/api/posts').expect(200);
  assert.equal(feed.body.posts.some((p) => p._id === draft._id), false);

  await request(app).get(`/api/posts/${draft.slug}`).expect(404);

  const ownerView = await request(app)
    .get(`/api/posts/${draft.slug}`)
    .set('Authorization', `Bearer ${author.token}`)
    .expect(200);
  assert.equal(ownerView.body.post._id, draft._id);

  await request(app)
    .get(`/api/posts/${draft.slug}`)
    .set('Authorization', `Bearer ${stranger.token}`)
    .expect(404);
});

test('published posts appear in the feed, search, tag page, and tag counts', async () => {
  const { token } = await signup();
  const post = await createPost(token, {
    title: 'Understanding MongoDB Indexes',
    content: 'A deep dive into indexes.',
    tags: ['mongodb', 'database'],
    status: 'published',
  });

  const feed = await request(app).get('/api/posts').expect(200);
  assert.ok(feed.body.posts.some((p) => p._id === post._id));
  assert.equal(feed.body.posts[0].status, 'published');

  const search = await request(app).get('/api/posts?search=mongodb').expect(200);
  assert.ok(search.body.posts.some((p) => p._id === post._id));

  const miss = await request(app).get('/api/posts?search=zzz-no-match').expect(200);
  assert.equal(miss.body.posts.length, 0);

  const tagPage = await request(app).get('/api/tags/mongodb/posts').expect(200);
  assert.ok(tagPage.body.posts.some((p) => p._id === post._id));

  const tags = await request(app).get('/api/tags').expect(200);
  const mongoTag = tags.body.tags.find((t) => t.slug === 'mongodb');
  assert.ok(mongoTag);
  assert.ok(mongoTag.postCount >= 1);

  const filteredFeed = await request(app).get('/api/posts?tag=mongodb').expect(200);
  assert.ok(filteredFeed.body.posts.every((p) => p.tags.some((t) => t.slug === 'mongodb')));

  await request(app).get('/api/tags/does-not-exist/posts').expect(404);
});

test('a tag is created on the fly when an unknown tag name is used', async () => {
  const { token } = await signup();
  const post = await createPost(token, {
    title: 'Career Advice for Developers',
    tags: ['career'],
    status: 'published',
  });
  assert.equal(post.tags[0].name, 'career');
  assert.equal(post.tags[0].slug, 'career');
});

test('only the author can update or delete a post, even with direct ids', async () => {
  const author = await signup();
  const attacker = await signup();
  const post = await createPost(author.token, { title: 'Owned Post' });

  const update = await request(app)
    .put(`/api/posts/${post._id}`)
    .set('Authorization', `Bearer ${attacker.token}`)
    .send({ title: 'Hijacked' })
    .expect(403);
  assert.match(update.body.message, /own posts/i);

  const remove = await request(app)
    .delete(`/api/posts/${post._id}`)
    .set('Authorization', `Bearer ${attacker.token}`)
    .expect(403);
  assert.match(remove.body.message, /own posts/i);

  // The post is still intact and still owned by the author.
  const stillThere = await request(app)
    .get(`/api/posts/${post.slug}`)
    .set('Authorization', `Bearer ${author.token}`)
    .expect(200);
  assert.equal(stillThere.body.post.title, 'Owned Post');
});

test('the author can update a post, rename it, and publish it', async () => {
  const { token } = await signup();
  const post = await createPost(token, { title: 'Old Title', content: 'old body' });

  const res = await request(app)
    .put(`/api/posts/${post._id}`)
    .set('Authorization', `Bearer ${token}`)
    .send({
      title: 'New Title',
      content: 'fresh content',
      status: 'published',
      coverImage: 'https://example.com/cover.png',
      tags: ['react'],
    })
    .expect(200);

  assert.equal(res.body.post.title, 'New Title');
  assert.equal(res.body.post.slug, 'new-title');
  assert.equal(res.body.post.status, 'published');
  assert.equal(res.body.post.coverImage, 'https://example.com/cover.png');
  assert.match(res.body.post.excerpt, /fresh content/);

  const feed = await request(app).get('/api/posts').expect(200);
  assert.ok(feed.body.posts.some((p) => p._id === post._id));
});

test('the author can delete their post', async () => {
  const { token } = await signup();
  const post = await createPost(token, { title: 'Delete Me', status: 'published' });

  await request(app)
    .delete(`/api/posts/${post._id}`)
    .set('Authorization', `Bearer ${token}`)
    .expect(200);

  await request(app).get(`/api/posts/${post.slug}`).expect(404);
  await request(app)
    .delete('/api/posts/not-an-object-id')
    .set('Authorization', `Bearer ${token}`)
    .expect(400);
});

test('GET /api/posts/mine returns drafts and published posts for the owner only', async () => {
  const { token } = await signup();
  await createPost(token, { title: 'Draft One', status: 'draft' });
  await createPost(token, { title: 'Published One', status: 'published' });

  const res = await request(app)
    .get('/api/posts/mine')
    .set('Authorization', `Bearer ${token}`)
    .expect(200);

  assert.equal(res.body.posts.length, 2);
  assert.deepEqual(
    res.body.posts.map((p) => p.status).sort(),
    ['draft', 'published']
  );
});

test('public profiles expose published posts only and never the email', async () => {
  const author = await signup();
  const published = await createPost(author.token, {
    title: 'Public Post',
    status: 'published',
  });
  await createPost(author.token, { title: 'Hidden Draft', status: 'draft' });

  const res = await request(app).get(`/api/users/${author.user._id}`).expect(200);
  const ids = res.body.posts.map((p) => p._id);
  assert.ok(ids.includes(published._id));
  assert.equal(res.body.posts.length, 1);
  assert.equal(res.body.user.email, undefined);
  assert.equal(res.body.user.password, undefined);

  await request(app).get('/api/users/not-an-id').expect(400);
});

test('the logged-in user can edit their own profile', async () => {
  const { token } = await signup();

  const res = await request(app)
    .put('/api/users/me')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Grace Hopper', bio: 'Compiler pioneer.', avatarUrl: 'https://example.com/a.png' })
    .expect(200);

  assert.equal(res.body.user.name, 'Grace Hopper');
  assert.equal(res.body.user.bio, 'Compiler pioneer.');

  await request(app)
    .put('/api/users/me')
    .set('Authorization', `Bearer ${token}`)
    .send({ email: 'new@example.com' })
    .expect(400);

  await request(app)
    .put('/api/users/me')
    .set('Authorization', `Bearer ${token}`)
    .send({ bio: 'x'.repeat(201) })
    .expect(400);
});

test('unknown routes return a JSON 404', async () => {
  const res = await request(app).get('/api/nope').expect(404);
  assert.match(res.body.message, /Route not found/i);
});
