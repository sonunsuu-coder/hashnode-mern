# Hashnode - developer blogging platform (MERN)

A full-stack publishing platform for developers: Markdown posts with
syntax-highlighted code, technology tags, a public feed with search, author
profiles, and a private dashboard for drafts.

| Folder | What it is |
| --- | --- |
| `hashnode-server/` | Express 4 + Mongoose 8 REST API - auth, posts, tags, users |
| `hashnode-client/` | Vite + React 18 single-page app |
| `hashnode-docs/` | Project report (DOCX + PDF) and the script that builds it |
| `screenshots/` | Rendered pages of the running app |

Plain JavaScript throughout - no TypeScript, no server-side rendering, no Redux.
Global client state is React Context; everything else is local component state.

---

## Quick start

Requirements: Node.js 18+ and npm. A MongoDB instance is optional for the first
run - with `MONGODB_URI` empty in development the API starts a throwaway
in-memory database.

### 1. API

```bash
cd hashnode-server
npm install
npm start                 # http://localhost:5000
```

Health check: <http://localhost:5000/api/health>

Optional demo content (author, three published posts, one draft):

```bash
npm run seed
```

Demo account:

```
demo@hashnode.dev / Password123
```

### 2. Client

In a second terminal:

```bash
cd hashnode-client
npm install
npm run dev               # http://localhost:5173
```

The dev server proxies `/api` to port 5000, so no CORS setup is needed locally.
For a production build run `npm run build` (output in `dist/`) and set
`VITE_API_URL` to the deployed API origin.

### 3. Persistent database

Copy `hashnode-server/.env.example` to `hashnode-server/.env` and set:

```
MONGODB_URI=mongodb://127.0.0.1:27017/hashnode     # or a MongoDB Atlas URI
JWT_SECRET=<a long random string>
```

Production requires both variables; the server refuses to start without them.

---

## Try it

1. Browse the feed - published posts only, newest first, title search.
2. Open a post - Markdown rendering with Prism-highlighted code blocks.
3. Log in with the demo account - the navbar switches to Dashboard / Write.
4. Write a post, save it as a draft, then publish it and find it on the feed.
5. Open that draft's URL while logged out - it returns "Post not found".
6. Edit your profile under Settings and check the public profile page.

---

## Tests

```bash
cd hashnode-server
npm test
```

19 integration tests run against an in-memory MongoDB through supertest:
registration and validation, bcrypt hashing, login, token handling, draft
privacy, ownership enforcement (403 on another user's post), slug generation,
tag counts, feed search, and profile rules.

---

## API surface

| Resource | Routes |
| --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Posts | `GET /api/posts`, `GET /api/posts/:slug`, `GET /api/posts/mine`, `POST /api/posts`, `PUT /api/posts/:id`, `DELETE /api/posts/:id` |
| Tags | `GET /api/tags`, `GET /api/tags/:slug/posts` |
| Users | `GET /api/users/:id`, `PUT /api/users/me` |

Protected routes expect `Authorization: Bearer <token>`. Errors are always
`{ message }` with an optional `details` array. The full contract is in the
project report and in `hashnode-server/README.md`.

---

## Documentation

- `hashnode-docs/Hashnode-Project-Documentation.pdf` - 14-page report: architecture,
  data model, API reference, requirement traceability, security, verification,
  deployment, and rubric mapping.
- `hashnode-docs/Hashnode-Project-Documentation.docx` - the editable source.
- `hashnode-server/README.md` and `hashnode-client/README.md` - per-app guides.

Regenerate the report after edits:

```bash
python hashnode-docs/build_document.py
```

---

## Project structure

```
hashnode-server/
  config/  controllers/  middleware/  models/  routes/  utils/
  scripts/seed.js  tests/api.test.js  server.js  .env.example
hashnode-client/
  src/api  src/components  src/context  src/hooks  src/pages  src/styles  src/utils
  index.html  vite.config.js  .env.example
hashnode-docs/      report + build script
screenshots/        feed, post, dashboard, editor, mobile
```

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `EADDRINUSE` on 5000 / 5173 | Stop the other process or change `PORT` / `server.port` |
| Client loads but requests fail | Is the API on port 5000? Check `/api/health` |
| `ERR_CONNECTION_REFUSED` on 5173 | The client dev server is not running - `npm run dev` |
| Data disappears after restart | Expected with the in-memory database; set `MONGODB_URI` |
| `MONGODB_URI must be set in production` | Use `NODE_ENV=development`, or provide a real URI |
