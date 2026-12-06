# Hashnode Client

The React single-page app for the **Hashnode** developer-blogging capstone project.
It consumes the Express API in `../hashnode-server` and implements the client half of
the PRD: public feed, post reading with Markdown + syntax highlighting, the
authenticated dashboard, the Markdown editor, and author profiles.

Vite + React 18 + React Router 6 + Axios + React Context. Plain JavaScript and one
global stylesheet - no TypeScript, no CSS framework, no Redux.

---

## 1. Quick start

```bash
# terminal 1 - API
cd ../hashnode-server
npm install
npm start                # http://localhost:5000

# terminal 2 - client
cd hashnode-client
npm install
npm run dev              # http://localhost:5173
```

Then open <http://localhost:5173>.

The dev server proxies `/api` to `http://localhost:5000`, so the browser only talks
to one origin and no CORS configuration is needed. Point the proxy elsewhere with
`VITE_PROXY_TARGET` if the API runs on a different port.

Demo account (after `npm run seed` in the server): `demo@hashnode.dev` /
`Password123`.

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with HMR on port 5173 |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the built `dist/` locally |

### Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | API base URL. Leave empty in dev (proxy handles it); set the deployed API origin in production. |
| `VITE_PROXY_TARGET` | `http://localhost:5000` | Dev-server proxy target. |

Copy `.env.example` to `.env` when you need to override them.

---

## 2. Pages and routes

| Route | Page | Access | What it does |
| --- | --- | --- | --- |
| `/` | `Feed.jsx` | Public | Published posts, newest first, title search |
| `/post/:slug` | `PostDetail.jsx` | Public | Full post, rendered Markdown + highlighted code |
| `/tag/:slug` | `TagPage.jsx` | Public | Feed filtered to one tag |
| `/login` | `Login.jsx` | Public | Email/password login |
| `/register` | `Register.jsx` | Public | Account creation |
| `/profile/:id` | `Profile.jsx` | Public | Author profile + published posts |
| `/dashboard` | `Dashboard.jsx` | Protected | Own drafts and published posts, filter tabs, edit/delete |
| `/editor/new` | `PostEditor.jsx` | Protected | Create a post |
| `/editor/:id` | `PostEditor.jsx` | Protected (owner) | Edit an existing post |
| `/settings` | `ProfileSettings.jsx` | Protected | Edit name, bio, avatar |

Unknown paths render `NotFound.jsx`.

---

## 3. Structure

```text
src/
├── api/axios.js               # Axios instance, token header, error helper
├── components/
│   ├── auth/AuthForm.jsx      # shared login/register shell
│   ├── common/                # Avatar, LoadingSpinner, ErrorMessage, EmptyState
│   ├── editor/                # MarkdownEditor (textarea + toolbar), MarkdownPreview
│   ├── layout/                # Layout, Navbar, Footer, ProtectedRoute
│   └── post/                  # PostCard, PostList, TagPill
├── context/AuthContext.jsx    # user, token, status, login/register/logout
├── hooks/useAuth.js           # typed access to the auth context
├── pages/                     # one file per route
├── styles/global.css          # single stylesheet (design tokens + responsive rules)
├── utils/format.js            # dates, initials, word count, reading time
├── App.jsx                    # route table
└── main.jsx                   # entry point (Router + AuthProvider)
```

### State management

Matches the PRD: **React Context for global state, local state for everything else.**

* `AuthContext` holds `user`, `status` (`loading | authenticated | guest`), and the
  auth actions. The JWT lives in `localStorage` and is validated through
  `GET /api/auth/me` on startup, so a refresh keeps you signed in and a bad token
  is discarded.
* Every page owns its own data: posts, loading flags, and errors are `useState`
  values inside that page. No global store, no Redux.

`ProtectedRoute` renders a spinner while the session is being restored rather than
redirecting immediately, which avoids a login flash for signed-in users.

### Markdown and code highlighting

Posts are stored as raw Markdown by the API. `MarkdownPreview` renders them with
`react-markdown` + `remark-gfm` and swaps fenced code blocks for
`react-syntax-highlighter` (Prism, `oneDark`). The same component powers the live
preview in the editor, so what you preview is exactly what readers get.

Because the API never returns HTML, there is no `dangerouslySetInnerHTML` anywhere
in the client - React escapes everything it renders.

### UX details

* Loading, empty, and error states on every data-fetching page, with retry buttons.
* Search submits on enter/button and can be cleared in one click.
* Drafts are visually marked on the post page and in the dashboard.
* Delete always asks for confirmation.
* Responsive down to ~360 px: single-column cards, stacked editor panes, wrapping
  navbar.
* Reading time and word count in the editor toolbar.

---

## 4. Deployment

**Vercel / Netlify** (static build):

1. Import the repository (root: `hashnode-client`).
2. Build command `npm run build`, output directory `dist`.
3. Set `VITE_API_URL=https://<your-api-host>/api` in the project's environment
   variables.
4. Make sure the API's `CLIENT_ORIGIN` includes the deployed client origin.

Because the app uses client-side routing, configure a SPA fallback (Vercel does this
for Vite automatically; on Netlify add a `_redirects` file with
`/*  /index.html  200`).

---

## 5. Known limitations

* **No client-side test suite.** Behaviour is covered end-to-end by the API tests
  in `../hashnode-server/tests` plus manual/visual checks of every page.
* The Prism languages are bundled together, so the JS bundle is ~1 MB (366 kB
  gzipped). Fine for a capstone; a production build could register only the needed
  languages with `prism-light`.
* Feed pagination is API-ready (`?page=&limit=`) but the UI loads the first 50 posts;
  infinite scroll is a PRD stretch goal, not an MVP requirement.
* No image upload: the editor takes a cover-image URL, as specified.
