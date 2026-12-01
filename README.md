# Sudu Notes

A small, fast note-taking app built for the SuDu AI intern pre-task: **Vue 3** on the front end, **Express** on the back end, **SQLite** on disk.

Create, read, update and delete notes. Search across titles and content. Everything is persisted in a real database, so a refresh never loses anything.

**Live demo: <https://sudu-notes.onrender.com>**

> The demo runs on Render's free tier, which sleeps after 15 minutes of inactivity. The first request can take up to a minute while it wakes — after that it is instant.

<p align="center">
  <img src="docs/desktop.png" width="760" alt="Sudu Notes on a desktop browser — a grid of four note cards on a warm paper background" />
</p>

<p align="center">
  <img src="docs/mobile.png" width="260" alt="Sudu Notes on a 390px wide phone viewport" />
</p>

---

## Features

| | |
|---|---|
| **Create** | Modal editor with a live character counter and inline validation |
| **Read** | Responsive card grid, newest first, with relative timestamps |
| **Update** | Same editor, pre-filled; `Ctrl`/`Cmd` + `Enter` saves |
| **Delete** | Confirmation dialog that names the note before anything is lost |
| **Search** | Debounced server-side search over title *and* content |
| **Sort** | Recently updated, or title A–Z |
| **Feedback** | Toast notifications, optimistic-free state, explicit error banner with retry |
| **Polish** | Staggered card entrance, hover lift, focus rings, `prefers-reduced-motion` support |
| **Responsive** | One column on phones, two or three on tablets and desktops |
| **Accessible** | Real `<button>`/`<form>` elements, labelled inputs, `aria-invalid`, keyboard-only operation, focus moved into every dialog |

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | Vue 3 (Composition API, `<script setup>`) | Required by the brief; no UI framework so the CSS is mine |
| Build | Vite 7 | Instant HMR, tiny production bundle (~36 kB gzipped JS) |
| Backend | Node.js + Express 5 | Lightweight, and the brief's recommended path |
| Database | SQLite via Node's built-in `node:sqlite` | File-based, zero setup, synchronous API — and no native module to compile |
| Deploy | Render, Node runtime | One process serves both the API and the built SPA |

No state library, no CSS framework, no ORM, no native dependencies. The whole app is about 2,100 lines, more than half of it CSS.

## Quick start

```bash
git clone https://github.com/changvui/sudu-notes.git
cd sudu-notes
npm install
npm run dev
```

- UI with hot reload → <http://localhost:5173>
- API → <http://localhost:3000/api/notes>

`npm run dev` starts both processes: Vite on 5173 and Express on 3000, with `/api` proxied so the browser never runs into CORS.

### Production

```bash
npm run build   # emits dist/
npm start       # Express serves dist/ + the API on :3000
```

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | API + Vite dev server together |
| `npm run dev:server` | Express only, restarts on file changes |
| `npm run dev:client` | Vite only |
| `npm run build` | Builds the frontend into `dist/` |
| `npm start` | Runs the production server |
| `npm run serve` | Build, then start |

### Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | HTTP port |
| `DATABASE_PATH` | `./data/notes.db` | Where the SQLite file lives |
| `NODE_ENV` | — | `production` turns off request logging and enables asset caching |
| `SEED_ON_EMPTY` | — | `true` inserts a few demo notes when the notes table is empty. Used on the hosted demo, off everywhere else |

Requires **Node.js 24 or newer**. The app uses the built-in `node:sqlite` module, so there is nothing native to compile and `npm install` needs no C++ toolchain. On an older Node, `server/db.js` exits with an explicit message instead of a stack trace.

## Project structure

```
.
├── index.html                  Vite entry
├── vite.config.js              Dev proxy + build config
├── server/
│   ├── index.js                Express app, static hosting, error handler
│   ├── db.js                   SQLite connection, schema, prepared statements
│   └── routes/notes.js         REST routes + validation
└── src/
    ├── App.vue                 Page shell, listing, sort, dialog orchestration
    ├── main.js
    ├── api/notes.js            fetch wrapper, one function per endpoint
    ├── composables/
    │   ├── useNotes.js         Note state + all API calls
    │   └── useToasts.js        Toast queue with exit animation
    ├── components/
    │   ├── NoteCard.vue
    │   ├── NoteEditor.vue      Create/edit modal
    │   ├── ConfirmDialog.vue   Delete confirmation
    │   └── ToastStack.vue
    ├── utils/format.js         "3 minutes ago", full timestamps
    └── styles/main.css         Design tokens and every component style
```

## API

Base path `/api`. Every response is JSON. List and single-item responses are wrapped in `data`; errors are `{ "error": { "message": "…", "fields": {…} } }`.

| Method | Path | Body | Success | Notes |
|---|---|---|---|---|
| `GET` | `/api/notes?q=` | — | `200` | `q` is optional; searches title and content |
| `GET` | `/api/notes/:id` | — | `200` / `404` | |
| `POST` | `/api/notes` | `{ title, content }` | `201` / `422` | `title` required, ≤ 120 chars |
| `PUT` | `/api/notes/:id` | `{ title, content }` | `200` / `404` / `422` | Full replace |
| `DELETE` | `/api/notes/:id` | — | `204` / `404` | |
| `GET` | `/api/health` | — | `200` | Uptime probe for the host |

```bash
curl -X POST http://localhost:3000/api/notes \
  -H 'Content-Type: application/json' \
  -d '{"title":"Grocery list","content":"Eggs, oats, coffee"}'
```

```json
{
  "data": {
    "id": 1,
    "title": "Grocery list",
    "content": "Eggs, oats, coffee",
    "createdAt": "2026-12-02T02:14:59.096Z",
    "updatedAt": "2026-12-02T02:14:59.096Z"
  }
}
```

### Database schema

```sql
CREATE TABLE notes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT NOT NULL,
  content    TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,   -- ISO 8601, sorts lexicographically
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_notes_updated_at ON notes (updated_at DESC);
```

Statements are prepared once at module load and reused, so a request never builds SQL from strings. Timestamps are stored as ISO strings because they sort correctly in plain SQL and survive a JSON round-trip unchanged.

## Design decisions

**Warm paper, not dark glass.** The default "modern note app" look — dark background, neon gradient, glassmorphic cards — is everywhere and costs readability. This uses a cream canvas, near-black ink and a single violet accent, with Instrument Serif for headings and Inter for UI text. The result reads like a notebook rather than a dashboard.

**Search lives on the server.** Filtering an array in the component is three lines and would have been enough for a demo. Doing it in SQL exercises the whole stack, keeps the client dumb, and lets the `LIKE` pattern escape `%`, `_` and `\` — so searching for `50%` matches the literal text instead of everything.

**State lives in a composable, not a store.** `useNotes()` owns the array and the four API calls; components only render and emit. That is enough separation for an app this size, and adding Pinia would be ceremony without payoff.

**One deployable.** Express serves `dist/` and `/api` from the same origin. No CORS configuration, no second host, one URL to hand to a reviewer.

**No native modules.** SQLite comes from Node's built-in `node:sqlite`, so `npm install` needs no C++ toolchain and installs the same way on every machine. Example 1 below explains how that choice was forced.

## Development process (AI use)

I used an AI coding assistant throughout. The three examples below are the ones where its output did not survive contact with a real environment; each lists the prompt, what it produced, how I verified it, and what I changed.

### 1. The SQLite driver that would not install

**Prompt:** *"Build the data layer for a notes API on SQLite, with prepared statements."*

**Output:** a `server/db.js` using `better-sqlite3` — prepared statements, a WAL pragma, the schema created on boot. It worked on the machine it was written on.

**How I verified it:** I ran the documented install path in a clean directory, on the Node version I actually have (26). `npm ci` fell back to `node-gyp rebuild` and failed: `better-sqlite3` ships a compiled binding and there was no prebuilt binary for that release, so npm tried to build it from source and there is no C++ toolchain here.

**What I changed:** swapped it for Node's built-in `node:sqlite` (Node 24+), which exposes the same synchronous `prepare` / `run` / `get` / `all` API, and added a startup check that exits with a readable message on an older runtime instead of an obscure import error. A clean `npm ci` then finished in 7 seconds with no compiler involved.

**Why:** a reviewer cloning the repo would hit exactly the failure I hit. "Works on my machine" is not something I can ship, and a dependency that compiles C++ on install makes the install depend on the reviewer's machine.

### 2. The build command that would have failed on Render

**Prompt:** *"Write a `render.yaml` for a Node web service that builds with Vite, and set `NODE_ENV=production`."*

**Output:** `buildCommand: npm ci && npm run build`, plus the environment variable.

**How I verified it:** I reproduced it locally. With `NODE_ENV=production`, `npm ci` omits devDependencies — and Vite lives in devDependencies. Checking for `node_modules/vite/bin/vite.js` came back `false`, so the build would have died with `vite: not found`.

**What I changed:** `npm ci --include=dev && npm run build`. Re-ran the same check: `true`. I also left a comment in the YAML and a line in the README so the reason is not lost.

**Why:** Render exposes a service's environment variables during the build step, not only at runtime. Any Node project that builds with a devDependency has this exact trap, and it fails at the worst moment — after you have already told someone it is deployed.

### 3. The demo that would greet every visitor with a blank page

**Prompt:** *"Deploy this to Render's free tier."*

**Output:** a working deployment with a public URL and an empty notes table.

**How I verified it:** my local database had six notes; the live one answered `{"data":[],"meta":{"count":0}}`. Render's docs explain why: free instances have an ephemeral filesystem, and local changes are lost on every redeploy, restart *and* idle spin-down. The service also sleeps after 15 minutes without traffic, so the data would never outlive a quiet afternoon.

**What I changed:** added `SEED_ON_EMPTY`. On boot, if the notes table is empty, the server inserts four demo notes. It is off unless the environment variable is set, so `npm run dev` still starts blank. I checked two consecutive boots both ended with exactly four rows — no duplication — and confirmed the same four through the live API.

**Why:** without it every reviewer lands on a blank app and cannot tell whether the app works or the deploy is broken. Seeding decouples the first impression from the host's storage behaviour.

### What that means for the code

Every API route, the schema and the validation were read line by line and exercised with `curl` before I called them done — see the checks below. I also deleted a `Dockerfile` and a `docker-compose.yml` that I had drafted: Docker is not installed here, so I could not run `docker compose up --build` even once. An untested build file is a liability in a submission, so Render is the only deployment path I documented — and the one I actually ran.

## What I verified

- All five CRUD paths return the documented status codes, including `404` for a missing note and a non-numeric id, and `422` for a blank title.
- `DELETE` returns `204`, and deleting the same note twice returns `404`.
- Search matches title and body; a query of `100%` matches the literal text `100%` and nothing else; `_` is treated literally.
- `PUT` updates `updatedAt` and leaves `createdAt` untouched.
- A malformed JSON body returns `400` with a readable message, not a stack trace.
- The SPA fallback serves `index.html` for client-side routes but returns `404` for a missing `/assets/*` file.
- The documented install path (`npm ci && npm run build && npm start`) on Node 26 with no compiler installed. This is how the `better-sqlite3` problem above surfaced: the install fell back to `node-gyp` and failed.
- Layout checked at 1440 px and 390 px in Chrome, including the empty state and both dialogs.

## Deployment

### Render

The repo ships a `render.yaml` blueprint, so on Render you can pick **New → Blueprint**, select this repository, and accept the defaults. To set it up by hand instead:

1. Push the repository to GitHub.
2. Create a new **Web Service** and connect the repo.
3. Build command: `npm ci --include=dev && npm run build` — the `--include=dev` matters, because `NODE_ENV=production` is set below and npm would otherwise skip Vite.
4. Start command: `npm start`
5. Environment: `NODE_ENV=production`. The committed `.nvmrc` pins Node 24, which is the minimum this app needs; if your host ignores it, set `NODE_VERSION=24` explicitly or the server will refuse to start.
6. Optionally add `DATABASE_PATH=/data/notes.db` with a disk mounted at `/data` to keep notes across deploys.

> **Note on free tiers:** the filesystem is ephemeral, so a redeploy, restart or idle spin-down resets the notes. Attach a persistent disk and point `DATABASE_PATH` at it to keep data across deploys. This is a hosting limitation, not an application one. Free instances also sleep after a period of inactivity, so the first request can take half a minute to wake the app.
>
> Because of that wipe, the hosted demo runs with `SEED_ON_EMPTY=true`: on boot it inserts four demo notes if the table is empty. Without it every visitor would land on a blank app, since the database does not outlive the container. It is off by default, so `npm run dev` still starts empty.

## Known limitations

- Single-user by design; there is no authentication, so every visitor sees the same notes.
- No pagination. Search and rendering are fine for a few hundred notes, not a few hundred thousand.
- Note content is plain text, not Markdown.
- No optimistic UI — the list updates after the server confirms, which is one round trip slower but never shows state the database does not have.

## License

MIT
