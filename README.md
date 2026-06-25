# API Client Platform — a Postman Clone

A functional clone of the Postman API client. Organize requests into collections,
build and send **real** HTTP requests, inspect responses, manage environments with
`{{variables}}`, and keep a searchable history — all persisted to a database.

The backend acts as a **proxy/runner**: it executes outbound HTTP requests on
behalf of the browser (sidestepping CORS) and persists collections, environments
and history.

---

## Tech Stack

| Layer     | Technology                                                                          |
| --------- | ----------------------------------------------------------------------------------- |
| Frontend  | Next.js 14 (App Router) · TypeScript · Tailwind CSS · Zustand · CodeMirror 6 · Framer Motion |
| Backend   | Python · FastAPI · SQLAlchemy 2.0 · httpx (request runner) · pytest                 |
| Database  | SQLite                                                                              |

CodeMirror 6 powers the request-body and response editors (syntax highlighting,
line numbers, folding); Framer Motion handles modal/toast micro-animations. Icons,
the resizable panes and the key/value editors are hand-built.

---

## Features

### Core (all implemented)

- **Workspace shell** — left sidebar (Collections / History tabs), tabbed request
  builder, top bar with method + URL + Send, environment selector, resizable panes.
- **Request builder** — methods `GET POST PUT PATCH DELETE HEAD OPTIONS`; URL bar
  with a query-param editor kept in sync with the URL; headers editor; body editor
  (`none` / `raw` JSON·text·XML·HTML / `form-data` / `x-www-form-urlencoded`);
  authorization (`None` / `Bearer` / `Basic`).
- **Send & response viewer** — real requests via the backend runner; status code,
  time and size; Pretty/Raw body views with JSON syntax highlighting; response
  headers table; graceful handling of timeouts, connection errors and invalid URLs.
- **Collections (CRUD)** — create / rename / delete collections, nest **folders**,
  save / edit / delete requests; everything persisted.
- **Environments & variables** — manage environments with key/value variables,
  reference them anywhere with `{{variable}}`, resolved at send time against the
  active environment.
- **History** — every sent request is recorded; click an entry to repopulate the
  builder; clear or delete entries.
- **Postman UX** — left activity rail, tabs, resizable panes, bottom status bar,
  key/value tables, modals, search/filter, toast notifications, status pills, a live
  `{{variable}}` resolution preview under the URL bar, and "Coming soon" placeholders.

### Bonus implemented

- 🧩 **Code generation** — cURL, JavaScript (fetch), Python (requests)
- 📦 **Import / Export** Postman Collection v2.1 JSON
- ⌨️ **Keyboard shortcuts** — ⌘/Ctrl+Enter to send, ⌘/Ctrl+S to save, Enter in URL bar
- 🌙 **Dark mode** (persisted)
- 💾 **Tab drafts persist** across refresh
- 📋 One-click **copy** of the response body · ✨ **Beautify** for raw JSON

### Mocked / placeholder (per spec)

Team workspaces, Mock servers, API documentation generation, Monitors — surfaced
as a "Coming soon" modal. Authentication is intentionally omitted (single default
user assumed).

---

## Project Structure

```
postman-clone/
├── backend/                  # FastAPI proxy/runner + persistence
│   ├── app/
│   │   ├── main.py           # app factory, CORS, lifespan (create tables + seed)
│   │   ├── database.py       # engine / session / Base
│   │   ├── models.py         # SQLAlchemy ORM models (the schema)
│   │   ├── schemas.py        # Pydantic request/response contracts
│   │   ├── runner.py         # variable resolution + httpx execution
│   │   ├── seed.py           # sample collections / environments / history
│   │   └── routers/          # collections, folders, requests, environments, history, run
│   └── requirements.txt
└── frontend/                 # Next.js workspace UI
    ├── app/                  # layout, page (workspace), globals.css, icon
    ├── components/           # TopBar, Sidebar, RequestBuilder, ResponseViewer, editors, modals…
    └── lib/                  # types, api client, Zustand store, utils
```

---

## Getting Started

### 1. Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

On first boot the SQLite file (`backend/postman_clone.db`) is created and seeded
automatically. Interactive API docs are available at **http://localhost:8000/docs**.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.local.example .env.local   # optional — defaults to http://localhost:8000
npm run dev
```

Open **http://localhost:3000**. The app is immediately usable thanks to seeded data
(two collections pointing at JSONPlaceholder and httpbin, two environments, history).

---

## Architecture Overview

```
Browser (Next.js)  ──HTTP──▶  FastAPI backend  ──HTTP──▶  Target API
   request builder              /api/run                  (jsonplaceholder, …)
        ▲                       1. resolve {{vars}} from active environment
        │                       2. build url+query, headers, auth, body
        └───── response ◀────── 3. execute with httpx (timeout, redirects)
                                4. record to history, return result
```

- **Why a proxy/runner?** Browsers block cross-origin requests. Routing through the
  backend removes CORS limits and lets us measure timing/size server-side and log
  history centrally.
- **Variable resolution** lives entirely in the backend (`runner.resolve_variables`)
  so `{{token}}`, `{{base_url}}`, etc. resolve consistently in URL, params, headers
  and body using the **active** environment at send time.
- **URL ⇄ query-param sync** (frontend): typing in the URL bar parses the query into
  the params table; editing the params table rewrites the URL — the table is the
  source of truth the backend rebuilds the query from.
- **State** is held in a single Zustand store; the API layer (`lib/api.ts`) is a thin
  typed `fetch` wrapper whose field names mirror the backend JSON exactly (no mapping).

---

## Database Schema

Relational structure handles ownership and lifecycle (cascading deletes); the
inherently variadic parts of a request (params, headers, body, auth, response
snapshot) are stored as JSON columns.

```
collections ──1:N──▶ folders        (folders self-nest via parent_id)
collections ──1:N──▶ requests        (a request may belong to a folder)
environments ─1:N──▶ variables
history                              (flat log; snapshots request + response)
```

| Table          | Key columns                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------------- |
| `collections`  | `id`, `name`, `description`, timestamps                                                                       |
| `folders`      | `id`, `collection_id → collections`, `parent_id → folders` (nullable), `name`                                 |
| `requests`     | `id`, `collection_id`, `folder_id` (nullable), `name`, `method`, `url`, `params`/`headers` (JSON), `auth_type`, `auth` (JSON), `body_mode`, `body_raw`, `body_raw_language`, `body_form_data`/`body_urlencoded` (JSON), `sort_order`, timestamps |
| `environments` | `id`, `name`, `is_active` (≤ 1 active at a time)                                                               |
| `variables`    | `id`, `environment_id → environments`, `key`, `value`, `enabled`                                              |
| `history`      | `id`, `method`, `url`, `request` (JSON snapshot), `success`, `status_code`, `status_text`, `error`, `response_time_ms`, `response_size`, `response` (JSON), `created_at` |

All foreign keys cascade on delete (deleting a collection removes its folders and
requests; deleting an environment removes its variables).

---

## API Overview

Base URL: `http://localhost:8000`

| Method · Path                     | Description                                  |
| --------------------------------- | -------------------------------------------- |
| `GET    /api/collections`         | List collections (with folders + requests)   |
| `POST   /api/collections`         | Create a collection                          |
| `PATCH  /api/collections/{id}`    | Rename / update a collection                 |
| `DELETE /api/collections/{id}`    | Delete a collection (cascade)                |
| `POST   /api/folders`             | Create a folder                              |
| `PATCH  /api/folders/{id}`        | Rename / move a folder                       |
| `DELETE /api/folders/{id}`        | Delete a folder                              |
| `POST   /api/requests`            | Save a request into a collection             |
| `GET    /api/requests/{id}`       | Get a saved request                          |
| `PATCH  /api/requests/{id}`       | Update a saved request                       |
| `DELETE /api/requests/{id}`       | Delete a saved request                       |
| `GET    /api/environments`        | List environments                            |
| `POST   /api/environments`        | Create an environment                        |
| `PATCH  /api/environments/{id}`   | Update env / set active / replace variables  |
| `DELETE /api/environments/{id}`   | Delete an environment                        |
| `GET    /api/history`             | List history (most recent first)             |
| `DELETE /api/history`             | Clear all history                            |
| `DELETE /api/history/{id}`        | Delete one history entry                     |
| `POST   /api/run`                 | **Resolve vars, send the real request, log** |

Full interactive reference (request/response schemas) at `/docs`.

---

## Design Decisions & Assumptions

- **Single default user** — no authentication, per the spec.
- **Params table is authoritative** for the query string and is kept in sync with the
  URL bar both ways.
- **`form-data`** sends text fields as `multipart/form-data` (no file-upload UI in scope).
- **Variables resolve server-side at send time** against the active environment;
  unknown `{{tokens}}` are left untouched (Postman's behaviour).
- **Body size guards** — the runner returns up to 5 MB of body to the browser and
  stores up to 100 KB per history entry to keep the DB lean.
- **CORS** is open (`*`) for easy local/dev use; tighten `allow_origins` for production.

---

## Deployment

This repo ships a one-shot **Render Blueprint** ([`render.yaml`](render.yaml)) that
deploys both services and auto-wires the frontend to the backend. Full click-through
instructions are in **[RENDER_DEPLOY.md](RENDER_DEPLOY.md)**.

TL;DR: push to a Git repo → Render ▸ **New ▸ Blueprint** ▸ pick the repo ▸ **Apply**.

> SQLite is file-based and ephemeral on Render's free plan (re-seeds on cold start).
> For durable storage, add a disk on a paid instance and set `DATABASE_PATH`
> (already honored by `app/database.py`). A `backend/Dockerfile` is included for the
> Docker route. CORS is open (`*`) for convenience — tighten it for production.
