# Hashnode API — Backend

The Express + MongoDB REST API for the **Hashnode** developer-blogging capstone project
(see the accompanying PRD). This repository is the `server/` half of the MERN stack:
the React client consumes it over JSON, and the API is the single source of truth for
validation, authorization, and data access.

Pure JavaScript — Express 4, Mongoose 8, JWT, bcryptjs. No TypeScript, no SSR.

---

## 1. What is implemented

| PRD requirement | Where |
| --- | --- |
| Register / login with JWT | `controllers/authController.js`, `utils/generateToken.js` |
| Passwords hashed with bcryptjs, never returned | `models/User.js` (`select: false` + `pre('save')` hash) |
| `GET /api/auth/me` for session restore | `controllers/authController.js` |
| Protected routes via bearer-token middleware | `middleware/authMiddleware.js` |
| Post CRUD with server-side ownership checks | `controllers/postController.js` |
| Slug generation, unique per post | `utils/slugify.js` |
| Draft vs published; drafts excluded everywhere public | `controllers/postController.js`, `tagController.js`, `userController.js` |
| Markdown-friendly posts (raw Markdown stored, excerpt derived) | `utils/excerpt.js` |
| Tags: attach existing, create on the fly, counts, tag feed | `controllers/tagController.js` |
| Public feed with title search, newest first | `GET /api/posts` |
| Public profiles + self-service profile editing | `controllers/userController.js` |
| Consistent JSON errors, 404 handler | `middleware/errorMiddleware.js` |
| Auth brute-force protection | `middleware/rateLimiter.js` |

Stretch goals (likes, comments, follows, pagination UI, image upload, dark mode,
bookmarks) are intentionally **not** included: the PRD asks for every Must-Have item
first. The feed endpoint already supports `page`/`limit`, so client-side pagination
can be added without an API change.

---

## 2. Quick start

```bash
cd server
npm install
cp .env.example .env      # Windows: copy .env.example .env
npm run dev               # nodemon, http://localhost:5000
```

`npm start` runs the server without nodemon.

### Database options

* **MongoDB Atlas (recommended for deployment)** — put the connection string in
  `MONGODB_URI`, e.g. `mongodb+srv://user:pass@cluster0.mongodb.net/hashnode`.
* **Local MongoDB** — `mongodb://127.0.0.1:27017/hashnode`.
* **No database installed?** Leave `MONGODB_URI` empty while `NODE_ENV` is not
  `production` and the server starts a throwaway in-memory MongoDB
  (`mongodb-memory-server`). Great for a first run or a demo; data disappears when
  the process stops, so use Atlas for real work.

Health check: `GET http://localhost:5000/api/health`.

### Demo data (optional)

With the server running, seed a demo author and a handful of posts:

```bash
npm run seed
```

This creates `demo@hashnode.dev` / `Password123` with three published posts and
one draft. It talks to the API over HTTP, so it works against the in-memory dev
database, a local mongod, or Atlas, and it skips posts that already exist. Set
`API_URL` to target a different host (e.g. the deployed API).

### Environment variables

| Variable | Required | Default | Notes |
| --- | --- | --- | --- |
| `PORT` | no | `5000` | HTTP port |
| `NODE_ENV` | no | `development` | `production` disables dev fallbacks |
| `MONGODB_URI` | production | in-memory in dev | Atlas or local MongoDB URI |
| `JWT_SECRET` | production | insecure dev value | Long random string |
| `JWT_EXPIRES_IN` | no | `7d` | Any `jsonwebtoken` duration |
| `CLIENT_ORIGIN` | no | all origins | Comma-separated Vite/Netlify origins for CORS |

> Production refuses to start without `MONGODB_URI` and `JWT_SECRET` — that is
> deliberate, so a deployed API can never fall back to the in-memory database or a
> public dev signing key.

---

## 3. API reference

Base URL: `http://localhost:5000/api`

All bodies are JSON. Protected routes require
`Authorization: Bearer <token>`.

### 3.1 Auth — `/api/auth`

| Method | Route | Access | Body | Purpose |
| --- | --- | --- | --- | --- |
| POST | `/register` | Public | `{ name, email, password }` | Create account, returns `{ token, user }` |
| POST | `/login` | Public | `{ email, password }` | Returns `{ token, user }` |
| GET | `/me` | Protected | — | Returns `{ user }` |

`password` must be at least 8 characters. Email uniqueness returns `409`. Login
failures always return the same `401 Invalid email or password` message, so accounts
cannot be enumerated.

### 3.2 Posts — `/api/posts`

| Method | Route | Access | Body | Purpose |
| --- | --- | --- | --- | --- |
| GET | `/` | Public | — (`?search=&tag=&page=&limit=`) | Published posts, newest first |
| GET | `/:slug` | Public (author sees own draft) | — | Single post by slug |
| GET | `/mine` | Protected | — (`?status=draft|published`) | All of my posts |
| GET | `/id/:id` | Public (author sees own draft) | — | Single post by id — convenience for the editor page |
| POST | `/` | Protected | `{ title, content, coverImage?, excerpt?, tags?, status? }` | Create (defaults to `draft`) |
| PUT | `/:id` | Protected (owner) | any of the create fields | Update |
| DELETE | `/:id` | Protected (owner) | — | Delete |

Feed response: `{ posts, total, page, pages }`. Default page size is 20 (max 50).

`tags` may be an array of tag **names** (`["react", "mongodb"]`) or tag **ids**;
unknown names are created automatically. Duplicate names are ignored.

`excerpt` is generated from the Markdown body when omitted (max 250 chars), with
fenced code blocks stripped out. Every post stores `author`, `createdAt`, and
`updatedAt` automatically; `updatedAt` moves on every edit.

Draft visibility: a draft returns `404` to everyone except its author — not `403` —
so drafts cannot be probed by id or slug. It never appears in the feed, a tag page,
or a public profile.

### 3.3 Tags — `/api/tags`

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/` | Public | All tags with `postCount` (published posts only) |
| GET | `/:slug/posts` | Public | Published posts under one tag |

### 3.4 Users — `/api/users`

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/:id` | Public | Public profile (`name`, `bio`, `avatarUrl`, `joinedAt`) + published posts |
| PUT | `/me` | Protected | Update `name`, `bio` (≤ 200 chars), `avatarUrl` |

`PUT /me` rejects `email` and `password` with `400` — those need their own
verified flow and are outside the MVP.

### 3.5 Response and error shapes

Success responses are objects, never bare arrays:

```json
{ "posts": [], "total": 0, "page": 1, "pages": 0 }
{ "post": { "_id": "...", "title": "...", "slug": "..." } }
{ "token": "...", "user": { "_id": "...", "email": "..." } }
```

Errors always use `{ "message": "..." }`, optionally with `details`:

```json
{
  "message": "Validation failed",
  "details": [{ "field": "title", "message": "Title is required" }]
}
```

| Status | When |
| --- | --- |
| 400 | Bad body, bad ObjectId, invalid URL, invalid JSON |
| 401 | Missing/expired/invalid token, bad credentials |
| 403 | Authenticated but not the owner (update/delete) |
| 404 | Unknown route, post, tag, or user |
| 409 | Duplicate email, duplicate key |
| 429 | More than 20 auth attempts per IP per 15 minutes |
| 500 | Unexpected server error (message hidden in production) |

Passwords are never present in any response: the schema marks `password`
`select: false` and the public/self serializers only expose whitelisted fields.

---

## 4. Project structure

```text
server/
├── config/db.js               # Mongoose connection (+ in-memory dev fallback)
├── controllers/
│   ├── authController.js
│   ├── postController.js
│   ├── tagController.js
│   └── userController.js
├── middleware/
│   ├── authMiddleware.js      # protect + optionalAuth
│   ├── errorMiddleware.js     # notFound + errorHandler
│   └── rateLimiter.js
├── models/
│   ├── User.js
│   ├── Post.js
│   └── Tag.js
├── routes/
│   ├── authRoutes.js
│   ├── postRoutes.js
│   ├── tagRoutes.js
│   └── userRoutes.js
├── utils/
│   ├── asyncHandler.js
│   ├── excerpt.js
│   ├── generateToken.js
│   ├── httpError.js
│   ├── populate.js
│   ├── slugify.js
│   └── validate.js
├── tests/api.test.js          # node:test + supertest integration suite
├── server.js                  # app + HTTP bootstrap
├── .env.example
└── package.json
```

Production start: `npm start` (respects `PORT` from the host, e.g. Render).

---

## 5. Data model

**User** — `name`, `email` (unique, lowercase), `password` (bcrypt hash, hidden),
`bio` (max 200), `avatarUrl`, timestamps.

**Post** — `title`, `slug` (unique), `content` (raw Markdown), `excerpt` (max 250),
`coverImage`, `status` (`draft` | `published`), `author` → `User`, `tags` → `[Tag]`,
timestamps. Indexes: `slug` unique, `{status, createdAt}`, `{author, updatedAt}`.

**Tag** — `name` (unique, lowercase), `slug` (unique), timestamps.

Relationships: one User → many Posts (`Post.author`); many Posts ↔ many Tags
(`Post.tags`). `Post.slug` powers `/post/:slug` URLs like
`/post/building-a-rest-api-with-express`.

---

## 6. Testing

```bash
npm test
```

Uses Node's built-in test runner with `supertest` against a real (in-memory)
MongoDB, so no database needs to be running. The suite covers:

* registration validation, bcrypt hashing, duplicate email
* login success/failure, token issuance
* protected routes with missing/invalid tokens
* post creation defaults, slug uniqueness, excerpt generation
* draft privacy (owner vs. public vs. other users)
* feed order, title search, tag filtering, tag counts, on-the-fly tags
* ownership enforcement on update and delete (403 + data unchanged)
* profile updates and rejection of email/password changes
* JSON 404 for unknown routes

First run downloads a MongoDB binary for `mongodb-memory-server`; later runs are
offline.

### Manual smoke test

```bash
curl -s http://localhost:5000/api/health

curl -s -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Ada","email":"ada@example.com","password":"Password123"}'

# then, with TOKEN from the response:
curl -s -X POST http://localhost:5000/api/posts \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"title":"My first post","content":"# Hello\n\n```js\nconsole.log(1)\n```","tags":["javascript"],"status":"published"}'

curl -s "http://localhost:5000/api/posts?search=first"
```

`postman/Hashnode-API.postman_collection.json` contains the same flow as a
ready-to-import collection (it stores the token automatically after login).

---

## 7. Security checklist (maps to the PRD baseline pass rules)

* Passwords are bcrypt-hashed; plaintext never touches the database and never
  appears in a response (`select: false`).
* Ownership is checked in the controller on `PUT /api/posts/:id` and
  `DELETE /api/posts/:id`, so calling the API directly cannot modify someone else's
  post.
* Drafts are filtered out at the query level for the feed, tag pages, and profiles;
  direct draft reads return 404 to non-owners.
* Invalid ObjectIds are rejected before hitting MongoDB.
* Search input is regex-escaped (no regex injection).
* Auth endpoints are rate-limited; Helmet sets standard security headers.
* Production requires `JWT_SECRET` and a real `MONGODB_URI`.

---

## 8. Notes for the client (React) integration

* Store the JWT in `localStorage` and send it as `Authorization: Bearer <token>`;
  `GET /api/auth/me` on app load restores the session (401 → clear token).
* Feed: `GET /api/posts?search=&tag=` returns `{ posts, total, page, pages }`.
* Editor: `POST /api/posts` to create, `PUT /api/posts/:id` to update, and
  `GET /api/posts/id/:id` to load an existing post for editing.
* Dashboard: `GET /api/posts/mine`.
* Tag pages and pills: `GET /api/tags` and `GET /api/tags/:slug/posts`.
* Markdown is stored raw, so render it on the client with `react-markdown` +
  `react-syntax-highlighter`; the API never sanitizes HTML because it never
  produces HTML.
