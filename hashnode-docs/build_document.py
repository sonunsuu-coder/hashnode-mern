"""Builds the Hashnode project documentation (DOCX).

Run with the workspace Python:
    python build_document.py

Output: Hashnode-Project-Documentation.docx in this folder.
"""

from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

HERE = Path(__file__).parent
SHOTS = HERE.parent / "hashnode-screens"
OUT = HERE / "Hashnode-Project-Documentation.docx"

ACCENT = RGBColor(0x25, 0x63, 0xEB)
MUTED = RGBColor(0x5B, 0x6B, 0x81)
DARK = RGBColor(0x0F, 0x17, 0x2A)


# --------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------
def shade(cell_or_paragraph, fill):
    """Apply background shading to a table cell or paragraph."""
    element = cell_or_paragraph._tc if hasattr(cell_or_paragraph, "_tc") else cell_or_paragraph._p
    properties = element.get_or_add_tcPr() if hasattr(cell_or_paragraph, "_tc") else element.get_or_add_pPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    properties.append(shd)


def add_page_number(paragraph):
    run = paragraph.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = "PAGE"
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    run._r.append(begin)
    run._r.append(instr)
    run._r.append(end)


def code_block(doc, text):
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.space_before = Pt(4)
    paragraph.paragraph_format.space_after = Pt(10)
    paragraph.paragraph_format.left_indent = Inches(0.12)
    paragraph.paragraph_format.keep_together = True
    paragraph.paragraph_format.keep_with_next = False
    shade(paragraph, "F1F5F9")
    lines = text.split("\n")
    for index, line in enumerate(lines):
        run = paragraph.add_run(line)
        run.font.name = "Consolas"
        run.font.size = Pt(8.5)
        run.font.color.rgb = RGBColor(0x1E, 0x29, 0x3B)
        if index < len(lines) - 1:
            run.add_break()
    return paragraph


def caption(doc, text):
    paragraph = doc.add_paragraph()
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = paragraph.add_run(text)
    run.italic = True
    run.font.size = Pt(8.5)
    run.font.color.rgb = MUTED
    return paragraph


def picture(doc, filename, text, width=4.7):
    path = SHOTS / filename
    if not path.exists():
        return
    doc.add_picture(str(path), width=Inches(width))
    image_paragraph = doc.paragraphs[-1]
    image_paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    image_paragraph.paragraph_format.space_after = Pt(2)
    image_paragraph.paragraph_format.keep_with_next = True
    caption(doc, text)


def _row_flags(row):
    """Keep a row on one page and repeat the header row after a page break."""
    tr_pr = row._tr.get_or_add_trPr()
    tr_pr.append(OxmlElement("w:cantSplit"))


def table(doc, headers, rows, widths=None):
    tbl = doc.add_table(rows=1, cols=len(headers))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    try:
        tbl.style = "Light Grid Accent 1"
    except KeyError:
        tbl.style = "Table Grid"

    header_cells = tbl.rows[0].cells
    for index, header in enumerate(headers):
        header_cells[index].text = ""
        paragraph = header_cells[index].paragraphs[0]
        paragraph.paragraph_format.space_after = Pt(1)
        run = paragraph.add_run(header)
        run.bold = True
        run.font.size = Pt(8.5)
        shade(header_cells[index], "E8EFFF")

    # Repeat the header on every page the table spans.
    header_flag = OxmlElement("w:tblHeader")
    tbl.rows[0]._tr.get_or_add_trPr().append(header_flag)
    _row_flags(tbl.rows[0])

    for row in rows:
        cells = tbl.add_row().cells
        _row_flags(tbl.rows[-1])
        for index, value in enumerate(row):
            cells[index].text = ""
            paragraph = cells[index].paragraphs[0]
            paragraph.paragraph_format.space_after = Pt(1)
            run = paragraph.add_run(str(value))
            run.font.size = Pt(8.5)

    if widths:
        for row in tbl.rows:
            for index, width in enumerate(widths):
                row.cells[index].width = Inches(width)

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_after = Pt(2)
    spacer.paragraph_format.space_before = Pt(0)
    spacer_run = spacer.add_run("")
    spacer_run.font.size = Pt(2)
    return tbl


def bullets(doc, items, style="List Bullet"):
    for item in items:
        paragraph = doc.add_paragraph(item, style=style)
        paragraph.paragraph_format.space_after = Pt(2)


def body(doc, text, bold_prefix=None):
    paragraph = doc.add_paragraph()
    if bold_prefix:
        run = paragraph.add_run(bold_prefix)
        run.bold = True
    paragraph.add_run(text)
    return paragraph


def page_break(doc):
    doc.add_page_break()


# --------------------------------------------------------------------------
# document setup
# --------------------------------------------------------------------------
doc = Document()

section = doc.sections[0]
section.top_margin = Inches(0.9)
section.bottom_margin = Inches(0.9)
section.left_margin = Inches(1.0)
section.right_margin = Inches(1.0)

styles = doc.styles
normal = styles["Normal"]
normal.font.name = "Calibri"
normal.font.size = Pt(10.5)
normal.paragraph_format.space_after = Pt(6)
normal.paragraph_format.line_spacing = 1.12

for level, size in (("Heading 1", 18), ("Heading 2", 13.5), ("Heading 3", 11.5)):
    style = styles[level]
    style.font.name = "Calibri"
    style.font.size = Pt(size)
    style.font.color.rgb = ACCENT if level == "Heading 1" else DARK
    style.font.bold = True

footer = section.footer.paragraphs[0]
footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
footer_run = footer.add_run("Hashnode - Project Documentation  |  page ")
footer_run.font.size = Pt(8)
footer_run.font.color.rgb = MUTED
add_page_number(footer)

# --------------------------------------------------------------------------
# cover
# --------------------------------------------------------------------------
spacer = doc.add_paragraph()
spacer.paragraph_format.space_before = Pt(90)

title = doc.add_paragraph()
title.alignment = WD_ALIGN_PARAGRAPH.LEFT
run = title.add_run("HASHNODE")
run.bold = True
run.font.size = Pt(44)
run.font.color.rgb = ACCENT

subtitle = doc.add_paragraph()
run = subtitle.add_run("A developer-first blogging and publishing platform")
run.font.size = Pt(16)
run.font.color.rgb = DARK

tagline = doc.add_paragraph()
run = tagline.add_run("Project Documentation - MERN Stack Capstone")
run.font.size = Pt(12)
run.font.color.rgb = MUTED

rule = doc.add_paragraph()
run = rule.add_run("_" * 66)
run.font.color.rgb = RGBColor(0xE2, 0xE8, 0xF0)

cover_rows = [
    ("Project", "Hashnode - developer blogging platform"),
    ("Type", "Individual capstone project, full-stack web development"),
    ("Stack", "MongoDB, Express.js, React.js, Node.js (pure MERN)"),
    ("Deliverables", "Express + MongoDB REST API, React client, this document"),
    ("Document status", "Final - as built"),
]
table(doc, ["Field", "Detail"], cover_rows, widths=[1.6, 4.9])

doc.add_paragraph()
body(
    doc,
    "This document describes the application that was built against the Hashnode "
    "product requirement document. It covers the architecture, the data model, the "
    "complete API surface, how each must-have requirement is satisfied, the "
    "verification that was performed, and the steps to run and deploy the project.",
)


# --------------------------------------------------------------------------
# 1. summary
# --------------------------------------------------------------------------
doc.add_page_break()
doc.add_heading("1. Executive summary", level=1)

body(
    doc,
    "Hashnode is a full-stack publishing platform for developers. Authors write posts "
    "in Markdown, attach technology tags, and publish them to a public feed. Visitors - "
    "signed in or not - can browse the feed, search it by title, open a post, filter by "
    "tag, and view author profiles. Every account gets a private dashboard where drafts "
    "and published posts are managed.",
)

body(
    doc,
    "The build is split into two independent applications that share one contract:",
)

bullets(
    doc,
    [
        "hashnode-server - an Express 4 + Mongoose 8 REST API. It owns validation, "
        "authentication, authorization, and every read/write to MongoDB. It never "
        "renders HTML.",
        "hashnode-client - a Vite + React 18 single-page application. It owns routing, "
        "state, and presentation, and talks to the API exclusively over JSON.",
    ],
)

body(
    doc,
    "Both halves are implemented in plain JavaScript, as required: no TypeScript, no "
    "server-side rendering, no Redux. The React Context API plus local state covers all "
    "client state, and the Express controllers are separated from the routes, the "
    "models, and the middleware.",
)

doc.add_heading("1.1 Scope delivered", level=2)

table(
    doc,
    ["Area", "Status", "Notes"],
    [
        ("Authentication", "Complete", "Register, login, JWT session restore, protected routes"),
        ("Post CRUD", "Complete", "Create, read, update, delete with server-side ownership"),
        ("Markdown", "Complete", "Raw Markdown stored; rendered with GFM + Prism highlighting"),
        ("Tags", "Complete", "Create on the fly, counts, tag feeds"),
        ("Public feed", "Complete", "Published only, newest first, title search"),
        ("Profiles", "Complete", "Public author page, self-service profile editing"),
        ("Dashboard", "Complete", "Drafts and published posts, filter tabs, edit/delete"),
        ("Stretch goals", "Not attempted", "Likes, comments, follows, uploads, dark mode, bookmarks"),
    ],
    widths=[1.5, 1.1, 3.9],
)


# --------------------------------------------------------------------------
# 2. architecture
# --------------------------------------------------------------------------
doc.add_heading("2. System architecture", level=1)

body(
    doc,
    "The system is a standard decoupled MERN architecture. The browser never talks to "
    "MongoDB; every request passes through the Express API, which is the single source "
    "of truth for validation, authorization, and data access.",
)

code_block(
    doc,
    "Browser (React SPA)\n"
    "   |  fetch/axios -> JSON over HTTP, JWT in the Authorization header\n"
    "   v\n"
    "Express REST API  (routes -> middleware -> controllers)\n"
    "   |  Mongoose ODM\n"
    "   v\n"
    "MongoDB  (users, posts, tags)",
)

body(
    doc,
    "In development the client dev server proxies /api to the API, so the browser uses "
    "a single origin and no CORS configuration is required. In production the client is "
    "a static bundle served by a CDN and points at the API origin through an environment "
    "variable.",
)

doc.add_heading("2.1 Request lifecycle", level=2)

bullets(
    doc,
    [
        "The client sends a JSON request, attaching Authorization: Bearer <token> when "
        "the user is signed in.",
        "Express parses the body, applies the route, and runs middleware: the auth guard "
        "verifies the JWT and loads the user; the error handler catches everything else.",
        "The controller validates input, applies authorization rules (for example, only "
        "the author may edit a post), and calls Mongoose.",
        "Mongoose validates against the schema and persists to MongoDB. Populated author "
        "and tag fields are returned so the client never needs a second request.",
        "The controller responds with JSON; failures are normalized to { message, details? } "
        "with a meaningful status code.",
    ],
)

doc.add_heading("2.2 Authentication flow", level=2)

code_block(
    doc,
    "POST /api/auth/login  { email, password }\n"
    "  -> find user by email (+password field, normally hidden)\n"
    "  -> bcrypt.compare(password, hash)\n"
    "  -> jwt.sign({ id }, JWT_SECRET, { expiresIn })\n"
    "  -> { token, user }\n"
    "\n"
    "client: store token in localStorage, send on every protected request\n"
    "server: authMiddleware.verify(token) -> req.user -> controller\n"
    "\n"
    "on page load: GET /api/auth/me with the stored token\n"
    "  -> 200: session restored      -> 401: token cleared, user is a guest",
)


# --------------------------------------------------------------------------
# 3. stack
# --------------------------------------------------------------------------
doc.add_heading("3. Technology stack", level=1)

doc.add_heading("3.1 Backend", level=2)
table(
    doc,
    ["Package", "Version", "Purpose"],
    [
        ("express", "4.21", "HTTP server and routing"),
        ("mongoose", "8.9", "Schemas, validation, population, indexes"),
        ("jsonwebtoken", "9.x", "Signing and verifying JWTs"),
        ("bcryptjs", "2.4", "Password hashing (salt + 10 rounds)"),
        ("cors", "2.8", "Cross-origin access for the client"),
        ("dotenv", "16.x", "Environment variables"),
        ("helmet", "8.x", "Security-related HTTP headers"),
        ("express-rate-limit", "7.x", "Brute-force protection on auth routes"),
        ("nodemon (dev)", "3.x", "Auto-restart while developing"),
        ("mongodb-memory-server (dev)", "10.x", "Throwaway database for tests and demos"),
    ],
    widths=[2.0, 0.9, 3.6],
)

doc.add_heading("3.2 Frontend", level=2)
table(
    doc,
    ["Package", "Version", "Purpose"],
    [
        ("react / react-dom", "18.3", "User interface"),
        ("react-router-dom", "6.28", "Client-side routing, protected routes"),
        ("axios", "1.7", "HTTP client with an interceptor-free token header"),
        ("react-markdown + remark-gfm", "9.x / 4.x", "Markdown rendering, GFM tables and lists"),
        ("react-syntax-highlighter", "15.x", "Prism highlighting for fenced code blocks"),
        ("vite", "5.4", "Dev server, HMR, production build"),
    ],
    widths=[2.2, 0.9, 3.4],
)

doc.add_heading("3.3 Repository layout", level=2)

code_block(
    doc,
    "hashnode-server/\n"
    "  config/db.js            connection + in-memory fallback\n"
    "  controllers/            auth, post, tag, user\n"
    "  middleware/             auth guard, error handler, rate limiter\n"
    "  models/                 User, Post, Tag\n"
    "  routes/                 four routers mounted under /api\n"
    "  utils/                  slugs, excerpts, JWT, validation, async wrapper\n"
    "  tests/api.test.js       19 integration tests\n"
    "  server.js               app assembly + bootstrap\n"
    "\n"
    "hashnode-client/\n"
    "  src/api/axios.js        configured client + error helper\n"
    "  src/components/         layout, post, editor, auth, common\n"
    "  src/context/            AuthContext (user, token, status)\n"
    "  src/pages/              one file per route\n"
    "  src/styles/global.css   design tokens + responsive rules\n"
    "  vite.config.js          dev proxy and dual-stack host",
)


# --------------------------------------------------------------------------
# 4. data model
# --------------------------------------------------------------------------
doc.add_heading("4. Data model", level=1)

body(
    doc,
    "Three collections cover the MVP. Posts reference their author and their tags by "
    "ObjectId, giving one-to-many (User to Posts) and many-to-many (Posts to Tags) "
    "relationships without duplicating data.",
)

doc.add_heading("4.1 User", level=2)
table(
    doc,
    ["Field", "Type", "Rules"],
    [
        ("name", "String", "Required, trimmed, max 60"),
        ("email", "String", "Required, unique, lowercase, validated format"),
        ("password", "String", "Required, min 8, bcrypt hash, never selected by default"),
        ("bio", "String", "Max 200, default empty"),
        ("avatarUrl", "String", "Default empty, http(s) URL validated at the API"),
        ("createdAt / updatedAt", "Date", "Automatic (timestamps)"),
    ],
    widths=[1.6, 0.9, 4.0],
)

doc.add_heading("4.2 Post", level=2)
table(
    doc,
    ["Field", "Type", "Rules"],
    [
        ("title", "String", "Required, max 150"),
        ("slug", "String", "Required, unique, generated from the title"),
        ("content", "String", "Required, raw Markdown"),
        ("excerpt", "String", "Max 250, generated from the first paragraph if omitted"),
        ("coverImage", "String", "Optional http(s) URL"),
        ("status", "Enum", "draft (default) or published"),
        ("author", "ObjectId -> User", "Required, indexed"),
        ("tags", "ObjectId[] -> Tag", "Optional, at most 10 per post"),
        ("createdAt / updatedAt", "Date", "Automatic; updatedAt moves on every edit"),
    ],
    widths=[1.6, 1.5, 3.4],
)

doc.add_heading("4.3 Tag", level=2)
table(
    doc,
    ["Field", "Type", "Rules"],
    [
        ("name", "String", "Required, unique, lowercase, max 30"),
        ("slug", "String", "Required, unique, derived from the name"),
        ("createdAt / updatedAt", "Date", "Automatic"),
    ],
    widths=[1.6, 0.9, 4.0],
)

doc.add_heading("4.4 Indexes", level=2)

bullets(
    doc,
    [
        "users.email unique - one account per address, enforced by the database as well as the controller.",
        "posts.slug unique - stable URLs such as /post/building-a-rest-api-with-express.",
        "posts {status, createdAt} - the public feed query; posts {author, updatedAt} - the dashboard query.",
        "posts.author - profile pages and ownership lookups; tags.name and tags.slug unique.",
    ],
)


# --------------------------------------------------------------------------
# 5. API
# --------------------------------------------------------------------------
doc.add_heading("5. API reference", level=1)

body(
    doc,
    "Base path: /api. All bodies are JSON. Protected routes require "
    "Authorization: Bearer <token>. Success responses are always objects; errors are "
    "always { message } with an optional details array.",
)

doc.add_heading("5.1 Authentication - /api/auth", level=2)
table(
    doc,
    ["Method", "Route", "Access", "Body / purpose"],
    [
        ("POST", "/register", "Public", "{ name, email, password } -> 201 { token, user }"),
        ("POST", "/login", "Public", "{ email, password } -> { token, user }"),
        ("GET", "/me", "Protected", "Current user (used to restore the session)"),
    ],
    widths=[0.7, 1.2, 0.9, 3.7],
)

doc.add_heading("5.2 Posts - /api/posts", level=2)
table(
    doc,
    ["Method", "Route", "Access", "Body / purpose"],
    [
        ("GET", "/", "Public", "?search=&tag=&page=&limit= -> { posts, total, page, pages }"),
        ("GET", "/:slug", "Public*", "One post; *authors may open their own draft"),
        ("GET", "/mine", "Protected", "All of my posts, drafts included"),
        ("GET", "/id/:id", "Public*", "One post by id, for the editor page"),
        ("POST", "/", "Protected", "{ title, content, coverImage?, excerpt?, tags?, status? }"),
        ("PUT", "/:id", "Protected (owner)", "Any of the create fields"),
        ("DELETE", "/:id", "Protected (owner)", "Delete a post"),
    ],
    widths=[0.7, 1.2, 1.3, 3.3],
)

doc.add_heading("5.3 Tags - /api/tags", level=2)
table(
    doc,
    ["Method", "Route", "Access", "Body / purpose"],
    [
        ("GET", "/", "Public", "All tags with published post counts"),
        ("GET", "/:slug/posts", "Public", "Published posts under one tag"),
    ],
    widths=[0.7, 1.4, 0.8, 3.6],
)

doc.add_heading("5.4 Users - /api/users", level=2)
table(
    doc,
    ["Method", "Route", "Access", "Body / purpose"],
    [
        ("GET", "/:id", "Public", "Public profile + published posts"),
        ("PUT", "/me", "Protected", "{ name, bio, avatarUrl }"),
    ],
    widths=[0.7, 1.0, 0.9, 3.9],
)

doc.add_heading("5.5 Status codes", level=2)
table(
    doc,
    ["Code", "Meaning in this API"],
    [
        ("200 / 201", "Success / resource created"),
        ("400", "Invalid body, bad ObjectId, invalid URL, malformed JSON"),
        ("401", "Missing, malformed, or expired token; wrong credentials"),
        ("403", "Authenticated, but not the owner of the post"),
        ("404", "Unknown route, post, tag or user (also used for other people's drafts)"),
        ("409", "Duplicate email or other unique-key conflict"),
        ("429", "More than 20 auth attempts per IP in 15 minutes"),
        ("500", "Unexpected failure; the message is hidden in production"),
    ],
    widths=[1.0, 5.5],
)

# --------------------------------------------------------------------------
# 6. requirements
# --------------------------------------------------------------------------
doc.add_heading("6. Requirements coverage", level=1)

body(
    doc,
    "Every must-have item from the requirement document is implemented and, where it "
    "is behavioural, covered by an automated test or a live check.",
)

table(
    doc,
    ["Requirement", "Implementation"],
    [
        ("Register with name, email, password", "POST /api/auth/register; schema validation; 409 on duplicates"),
        ("Log in and receive a JWT", "POST /api/auth/login; bcrypt compare; signed token with expiry"),
        ("Password never stored in plain text", "bcryptjs hash in a pre-save hook; field excluded from queries"),
        ("Stay signed in across refreshes", "Token in localStorage; /auth/me restores the session on load"),
        ("Log out", "Client clears the token and context; guarded routes redirect"),
        ("Protected pages redirect to login", "ProtectedRoute wraps dashboard, editor and settings"),
        ("Create post with title, Markdown, cover, tags", "POST /api/posts; slug + excerpt generated server-side"),
        ("Markdown rendering, including code blocks", "react-markdown + remark-gfm; raw Markdown stored by the API"),
        ("Syntax highlighting", "react-syntax-highlighter (Prism) in the same preview component"),
        ("Save as draft or publish", "status enum, default draft; draft banner on the post page"),
        ("Edit own posts", "PUT /api/posts/:id, owner enforced in the controller"),
        ("Delete own posts with confirmation", "DELETE /api/posts/:id; window.confirm in the UI"),
        ("Cannot edit or delete others' posts", "Ownership check returns 403 even when the id is guessed"),
        ("Automatic author, created and updated dates", "Mongoose schema refs and timestamps"),
        ("Attach existing tags or create new ones", "Tag names or ids accepted; unknown names are created"),
        ("Tag filter page", "GET /api/tags/:slug/posts and GET /api/posts?tag="),
        ("Tags page with per-tag counts", "Aggregation counts published posts only"),
        ("Public feed, newest first", "GET /api/posts sorted by createdAt desc, published only"),
        ("Feed card fields", "Title, excerpt, cover, author, date and tags are all in the payload"),
        ("Search by title", "Case-insensitive, regex-escaped search parameter"),
        ("Posts open on their own page", "/post/:slug route with full rendering"),
        ("Drafts never public", "Filtered in every public query; direct draft reads return 404"),
        ("Public profiles", "GET /api/users/:id returns profile + published posts"),
        ("Edit own profile", "PUT /api/users/me (name, bio, avatar); email/password rejected"),
        ("Private dashboard", "GET /api/posts/mine lists drafts and published posts"),
    ],
    widths=[2.7, 3.8],
)


# --------------------------------------------------------------------------
# 7. frontend
# --------------------------------------------------------------------------
doc.add_heading("7. Frontend", level=1)

doc.add_heading("7.1 Routes", level=2)
table(
    doc,
    ["Route", "Page", "Access"],
    [
        ("/", "Feed - published posts + title search", "Public"),
        ("/post/:slug", "Post detail - Markdown, code, author, actions", "Public"),
        ("/tag/:slug", "Tag feed", "Public"),
        ("/profile/:id", "Author profile and their published posts", "Public"),
        ("/login, /register", "Authentication forms", "Public"),
        ("/dashboard", "Own posts with All / Published / Drafts tabs", "Protected"),
        ("/editor/new, /editor/:id", "Markdown editor with live preview", "Protected (owner)"),
        ("/settings", "Edit name, bio, avatar", "Protected"),
    ],
    widths=[1.7, 3.9, 0.9],
)

doc.add_heading("7.2 State management", level=2)

body(
    doc,
    "Global state is deliberately small: AuthContext holds the user, the JWT, and a "
    "status of loading, authenticated, or guest. Everything else - feed results, the "
    "current post, form fields, loading and error flags - lives in the page that uses "
    "it. That matches the requirement document's expectation of Context plus local "
    "state, with no external state library.",
)

body(
    doc,
    "ProtectedRoute shows a spinner while the stored token is being validated instead "
    "of redirecting immediately, which avoids a login flash on every refresh.",
)

doc.add_heading("7.3 Markdown pipeline", level=2)

bullets(
    doc,
    [
        "The API stores the raw Markdown and never returns HTML, so the client is the "
        "only place that renders it.",
        "react-markdown parses the document; remark-gfm adds tables, task lists and "
        "strikethrough.",
        "Fenced code blocks are replaced with a Prism highlighter using the language "
        "from the fence info string.",
        "Because React renders text nodes, there is no dangerouslySetInnerHTML in the "
        "codebase and post content cannot inject markup.",
    ],
)


# --------------------------------------------------------------------------
# 8. security
# --------------------------------------------------------------------------
doc.add_heading("8. Security and authorization", level=1)

table(
    doc,
    ["Control", "Where", "Detail"],
    [
        ("Password hashing", "models/User.js", "bcryptjs, 10 salt rounds, pre-save hook"),
        ("Password exposure", "schema + serializers", "select: false, plus toSelf/toPublic whitelists"),
        ("JWT signing", "utils/generateToken.js", "HS256, configurable expiry (7d default)"),
        ("Token verification", "middleware/authMiddleware.js", "protect for private routes, optionalAuth for public reads"),
        ("Ownership", "controllers/postController.js", "403 when the caller is not the author"),
        ("Draft privacy", "post/tag/user controllers", "query-level filtering; 404 instead of 403 for drafts"),
        ("Input validation", "utils/validate.js + schemas", "types, lengths, URL protocols, ObjectId checks"),
        ("Search input", "postController", "regex metacharacters escaped"),
        ("Brute force", "middleware/rateLimiter.js", "20 attempts per IP per 15 minutes"),
        ("Headers", "server.js", "helmet defaults; x-powered-by disabled"),
        ("Production guards", "config/db.js, server.js", "refuses to start without JWT_SECRET or MONGODB_URI"),
    ],
    widths=[1.5, 2.0, 3.0],
)

body(
    doc,
    "The deliberate choice worth calling out: reading someone else's draft returns 404, "
    "not 403. A 403 would confirm that a draft exists; a 404 makes drafts indistinguishable "
    "from posts that were never written.",
)

# --------------------------------------------------------------------------
# 9. verification
# --------------------------------------------------------------------------
doc.add_heading("9. Verification", level=1)

doc.add_heading("9.1 Automated API tests", level=2)

body(
    doc,
    "Nineteen integration tests run against a real MongoDB instance (in memory) through "
    "supertest, using Node's built-in test runner. They exercise the HTTP surface, not "
    "the controllers directly, so routing and middleware are covered too.",
)

bullets(
    doc,
    [
        "Health endpoint responds.",
        "Registration validates inputs; stores a bcrypt hash; rejects duplicate email with 409.",
        "Login returns a JWT for valid credentials and 401 otherwise.",
        "Protected routes reject missing and invalid tokens.",
        "/auth/me returns the current user and never the password.",
        "Creating a post derives a slug and an excerpt (code fences excluded).",
        "Titles that slugify identically produce unique slugs.",
        "Drafts are readable by their author and invisible to everyone else.",
        "Published posts appear in the feed, in search, and on tag pages; tag counts update.",
        "An unknown tag name is created on the fly.",
        "Only the author can update or delete a post - tested with a second account and a direct id.",
        "Authors can rename (slug follows), publish, and delete their posts.",
        "/posts/mine returns drafts and published posts for the owner only.",
        "Public profiles expose published posts only, with no email.",
        "Profile updates work; email and password changes are rejected; bio length is validated.",
        "Unknown routes return a JSON 404.",
    ],
)

code_block(doc, "$ npm test\n...\ntests 19\npass 19\nfail 0")

doc.add_heading("9.2 Live checks", level=2)

body(
    doc,
    "A separate smoke run against the running server (29 assertions) confirmed the "
    "end-to-end flow through real HTTP: register, log in, create and publish, feed, "
    "search, tag page, profile, draft isolation, cross-user 403s, update with slug "
    "change, delete, and profile editing.",
)

doc.add_heading("9.3 Visual verification", level=2)

body(
    doc,
    "Every page was rendered in headless Chrome against the running applications with "
    "seeded data. The screenshots in the appendix are those renders, not mockups: the "
    "feed shows the seeded posts, the post page shows real highlighted JavaScript, and "
    "the dashboard shows the same account's drafts and published posts.",
)


# --------------------------------------------------------------------------
# 10. running
# --------------------------------------------------------------------------
doc.add_heading("10. Running the project locally", level=1)

doc.add_heading("10.1 Prerequisites", level=2)
bullets(doc, ["Node.js 18 or newer (developed on Node 20+)", "npm", "A MongoDB instance (optional for a first run)"])

doc.add_heading("10.2 Start the API", level=2)
code_block(
    doc,
    "cd hashnode-server\n"
    "npm install\n"
    "copy .env.example .env\n"
    "npm start            # http://localhost:5000\n"
    "\n"
    "npm run seed         # optional: demo author + posts\n"
    "# demo@hashnode.dev / Password123",
)

body(
    doc,
    "With MONGODB_URI empty in development the server starts a throwaway in-memory "
    "database, so the API runs with no external setup. Point MONGODB_URI at MongoDB "
    "Atlas or a local mongod for persistent data. Production refuses to start without a "
    "real URI and a JWT secret.",
)

doc.add_heading("10.3 Start the client", level=2)
code_block(
    doc,
    "cd hashnode-client\n"
    "npm install\n"
    "npm run dev          # http://localhost:5173\n"
    "\n"
    "npm run build        # production bundle in dist/",
)

doc.add_heading("10.4 Environment variables", level=2)
table(
    doc,
    ["Variable", "Where", "Purpose"],
    [
        ("PORT", "server", "HTTP port (default 5000)"),
        ("MONGODB_URI", "server", "Atlas or local MongoDB connection string"),
        ("JWT_SECRET", "server", "Signing key; required in production"),
        ("JWT_EXPIRES_IN", "server", "Token lifetime (default 7d)"),
        ("CLIENT_ORIGIN", "server", "Allowed browser origins for CORS"),
        ("VITE_API_URL", "client", "API base URL in production"),
        ("VITE_PROXY_TARGET", "client", "Dev proxy target (default http://localhost:5000)"),
    ],
    widths=[1.6, 0.9, 4.0],
)


# --------------------------------------------------------------------------
# 11. deployment
# --------------------------------------------------------------------------
doc.add_heading("11. Deployment", level=1)

body(doc, "The two applications deploy independently.")

table(
    doc,
    ["Component", "Suggested host", "Configuration"],
    [
        ("Database", "MongoDB Atlas (free M0)", "Create a cluster, add a database user, copy the connection string"),
        ("API", "Render or Railway", "Root: hashnode-server. Build: npm install. Start: npm start. Set MONGODB_URI, JWT_SECRET, CLIENT_ORIGIN"),
        ("Client", "Vercel or Netlify", "Root: hashnode-client. Build: npm run build. Output: dist. Set VITE_API_URL to the API origin + /api"),
    ],
    widths=[1.1, 1.8, 3.6],
)

body(
    doc,
    "Two details decide whether the deployed site works. First, the API must allow the "
    "deployed client origin through CLIENT_ORIGIN, otherwise the browser blocks every "
    "request. Second, the client needs a single-page-application fallback so that a "
    "direct visit to /post/:slug serves index.html instead of a 404 from the static host.",
)

# --------------------------------------------------------------------------
# 12. limitations
# --------------------------------------------------------------------------
doc.add_heading("12. Known limitations and next steps", level=1)

table(
    doc,
    ["Item", "Current state", "Next step"],
    [
        ("Likes, comments, follows", "Not implemented", "Stretch goals; require new collections and endpoints"),
        ("Image upload", "Cover is a URL", "Cloudinary unsigned upload from the editor"),
        ("Feed pagination", "API supports page/limit; UI loads the first 50", "Infinite scroll or pager"),
        ("Client tests", "Visual checks + API tests only", "Vitest + React Testing Library for components"),
        ("Bundle size", "~1 MB (366 kB gzipped) due to Prism languages", "Register only the needed languages"),
        ("Password reset", "Not implemented", "Email token flow; out of MVP scope"),
    ],
    widths=[1.8, 2.4, 2.3],
)


# --------------------------------------------------------------------------
# appendix A - screenshots
# --------------------------------------------------------------------------
doc.add_heading("Appendix A - Screenshots", level=1)

body(doc, "Rendered from the running applications with seeded demo content.")
picture(doc, "feed.png", "Figure 1 - Public feed with search, tags, covers and excerpts.")
picture(doc, "post.png", "Figure 2 - Post detail with Markdown and Prism syntax highlighting.")
picture(doc, "dashboard.png", "Figure 3 - Dashboard: the signed-in author's drafts and published posts.")
picture(doc, "editor.png", "Figure 4 - Markdown editor with split preview and formatting toolbar.")


picture(doc, "mobile.png", "Figure 5 - Feed at mobile width (500 px).", width=2.2)

# --------------------------------------------------------------------------
# appendix B - examples
# --------------------------------------------------------------------------
doc.add_heading("Appendix B - Example requests", level=1)

body(doc, "Register and capture the token:")
code_block(
    doc,
    "curl -X POST http://localhost:5000/api/auth/register \\\n"
    "  -H \"Content-Type: application/json\" \\\n"
    "  -d '{\"name\":\"Ada\",\"email\":\"ada@example.com\",\"password\":\"Password123\"}'",
)

body(doc, "Publish a post with Markdown and tags:")
code_block(
    doc,
    "curl -X POST http://localhost:5000/api/posts \\\n"
    "  -H \"Content-Type: application/json\" \\\n"
    "  -H \"Authorization: Bearer $TOKEN\" \\\n"
    "  -d '{\"title\":\"My first post\",\"content\":\"# Hello\",\"tags\":[\"javascript\"],\"status\":\"published\"}'",
)

body(doc, "Read the public feed and filter it:")
code_block(
    doc,
    "curl http://localhost:5000/api/posts\n"
    "curl \"http://localhost:5000/api/posts?search=express\"\n"
    "curl \"http://localhost:5000/api/posts?tag=javascript\"\n"
    "curl http://localhost:5000/api/tags\n"
    "curl http://localhost:5000/api/tags/javascript/posts",
)

# --------------------------------------------------------------------------
# appendix C - rubric
# --------------------------------------------------------------------------
doc.add_heading("Appendix C - Mapping to the grading rubric", level=1)

table(
    doc,
    ["Category", "Points", "How it is satisfied"],
    [
        ("Authentication & security", "20", "bcrypt hashing, JWT with expiry, protected routes on client and server, no password in any response"),
        ("Post CRUD & ownership", "20", "Full CRUD; ownership enforced in the controller and verified with a second account"),
        ("Markdown & code rendering", "15", "GFM Markdown rendered client-side; Prism highlighting for fenced blocks; no raw HTML injection"),
        ("Tags & public feed", "15", "Create-on-the-fly tags, counts, tag feeds, drafts excluded at query level, title search"),
        ("API design & code quality", "15", "RESTful routes, controllers separated from routes, one error-handling path, small focused utilities"),
        ("UI/UX & responsiveness", "10", "Readable typography, responsive layout, loading/empty/error states on every data page"),
        ("Deployment", "5", "Independent deploy steps for API and client documented in section 11"),
    ],
    widths=[1.7, 0.7, 4.1],
)

body(doc, "Total: 100 points.")

doc.core_properties.title = "Hashnode - Project Documentation"
doc.core_properties.subject = "MERN stack capstone project"
doc.core_properties.author = "Hashnode project"
doc.core_properties.keywords = "MERN, Express, MongoDB, React, JWT, documentation"
doc.core_properties.comments = "Generated by hashnode-docs/build_document.py"

doc.save(OUT)
print(f"wrote {OUT}")
