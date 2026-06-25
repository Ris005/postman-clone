# Run Commands — API Client Platform (Postman Clone)

All commands to set up, run, test, and build the project locally.
Project root: `postman-clone/` (contains `backend/` and `frontend/`).

## Prerequisites
- **Python** 3.11+ (3.12 recommended)
- **Node.js** 18.17+ (20 recommended) and npm

---

## 1. One-time setup

### Backend
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### Frontend
```bash
cd frontend
npm install
```

---

## 2. Run the app (two terminals)

**Terminal 1 — backend** (http://localhost:8000, API docs at /docs)
```bash
cd backend
source .venv/bin/activate           # Windows: .venv\Scripts\activate
uvicorn app.main:app --reload --port 8000
```
> The SQLite DB is created and seeded automatically on first run.

**Terminal 2 — frontend** (http://localhost:3000)
```bash
cd frontend
npm run dev
```

Then open **http://localhost:3000**.

---

## 3. Run backend tests
```bash
cd backend
source .venv/bin/activate
pip install -r requirements-dev.txt   # first time only (installs pytest)
pytest -q
```

---

## 4. Production build / start

### Frontend
```bash
cd frontend
npm run build      # production build (do NOT run while `npm run dev` is active)
npm run start      # serve the production build on http://localhost:3000
```

### Backend (production-style, no --reload)
```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

---

## 5. Useful extras

**Reset the database** (wipes data; re-seeds on next start)
```bash
rm -f backend/postman_clone.db
```

**Point the frontend at a different backend URL**
```bash
# frontend/.env.local
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

**Run the backend in Docker** (optional)
```bash
cd backend
docker build -t api-client-backend .
docker run -p 8000:8000 api-client-backend
```

---

## 6. Deploy

See **[RENDER_DEPLOY.md](RENDER_DEPLOY.md)** for full Render instructions
(`render.yaml` Blueprint deploys both services in a few clicks).

---

## ⚠️ Gotcha
Don't run `npm run build` while `npm run dev` is running — they share the
`.next` folder and the dev page will lose its styles. If that happens:
```bash
cd frontend
rm -rf .next
npm run dev
```
