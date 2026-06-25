# Deploying to Render — step by step

This repo is **deploy-ready**: a [`render.yaml`](render.yaml) Blueprint defines both
services and auto-wires the frontend to the backend, so the manual work is minimal.

> **Heads-up on Git.** Render can only pull code from a **Git repo** (GitHub / GitLab /
> Bitbucket) or a **container registry** — it cannot upload a local folder. The app
> already runs locally (see the bottom of this file). When you're ready to put it on
> the internet, you'll connect one Git repo to Render once; that's unavoidable with
> Render. Everything else below is click-through.

---

## What gets deployed

| Service               | Type             | URL after deploy                          |
| --------------------- | ---------------- | ----------------------------------------- |
| `api-client-backend`  | Python web (API) | `https://api-client-backend.onrender.com` |
| `api-client-frontend` | Node web (UI)    | `https://api-client-frontend.onrender.com`|

The Blueprint sets the frontend's `NEXT_PUBLIC_API_BASE_URL` to the backend host
automatically — no copy/paste.

---

## Option A — Blueprint (recommended, ~3 clicks)

1. **Put the code in a Git repo** and connect that Git provider to Render
   (Render dashboard ▸ **Account Settings ▸ Git providers**).
2. In Render: **New ▸ Blueprint**.
3. Select the repository. Render detects [`render.yaml`](render.yaml) and lists
   **two** services.
4. Click **Apply**. Render builds and deploys both. First build takes a few minutes
   (backend installs Python deps; frontend runs `npm ci && npm run build`).
5. Open the **frontend** URL. Done.

That's it — the API URL is already wired by the Blueprint.

---

## Option B — Create the two services manually (no render.yaml)

If you'd rather click through the dashboard:

### Backend
1. **New ▸ Web Service** ▸ connect repo.
2. **Root Directory:** `backend`
3. **Runtime:** Python 3
4. **Build Command:** `pip install -r requirements.txt`
5. **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
6. **Health Check Path:** `/api/health`
7. Create. Note the resulting URL, e.g. `https://api-client-backend.onrender.com`.

### Frontend
1. **New ▸ Web Service** ▸ same repo.
2. **Root Directory:** `frontend`
3. **Runtime:** Node
4. **Build Command:** `npm ci && npm run build`
5. **Start Command:** `npm run start -- -p $PORT`
6. **Environment Variable:** `NEXT_PUBLIC_API_BASE_URL` = the backend URL from above
   (e.g. `https://api-client-backend.onrender.com`).
   > This is read at **build time**, so set it before the first build (or redeploy
   > after adding it).
7. Create and open the URL.

---

## Verify the deploy

1. Backend health: visit `https://<backend>.onrender.com/api/health` → `{"status":"ok"}`.
2. Backend docs: `https://<backend>.onrender.com/docs`.
3. Open the frontend URL → the seeded collections load, and **Send** on
   `GET {{base_url}}/posts` returns a real `200`.

---

## Notes & gotchas

- **Free plan cold starts.** Free web services sleep after ~15 min idle and take
  ~30–60s to wake on the next request. Fine for a demo.
- **SQLite is ephemeral on free.** The DB resets (and re-seeds) on each cold start /
  redeploy. To persist data, upgrade the backend to a paid instance and add a disk:
  ```yaml
  # under the backend service in render.yaml
  disk:
    name: sqlite-data
    mountPath: /data
    sizeGB: 1
  envVars:
    - key: DATABASE_PATH
      value: /data/postman_clone.db
  ```
  (`DATABASE_PATH` is already honored by `app/database.py`.)
- **CORS.** The backend currently allows all origins (`allow_origins=["*"]`) for easy
  setup. To lock it down, edit `backend/app/main.py` and set `allow_origins` to your
  frontend URL.
- **Docker alternative.** A [`backend/Dockerfile`](backend/Dockerfile) is included if
  you prefer Render's Docker runtime or want to deploy a prebuilt image instead of
  using Git.

---

## Run locally (works right now — no deploy needed)

**Backend**
```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**Frontend** (new terminal)
```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:3000**.
