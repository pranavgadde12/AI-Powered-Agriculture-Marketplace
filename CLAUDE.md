# FarmIQ — agent notes

## Stack

- Frontend: Next.js 16, React 19, TypeScript, Tailwind CSS (`src/`)
- Backend: FastAPI, Python 3.11, Pydantic (`backend/`, entry point `backend/main.py`)
- Database & auth: Supabase (PostgreSQL + Supabase Auth); schema in `supabase/schema.sql`
- AI: Google Gemini (free tier, `gemini-2.0-flash`), via `POST /api/ai/chat`

## Commands

```bash
npm install && npm run dev        # frontend, http://localhost:3000
npm run lint && npm run build     # frontend checks (lint must pass)

cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env              # SUPABASE_URL, SUPABASE_KEY, GEMINI_API_KEY
uvicorn main:app --reload --port 8000   # backend, http://localhost:8000/docs
python test_api.py                # manual smoke test against a running backend
```

## Conventions

- Do not commit secrets: `backend/.env` and `.env.local` are gitignored;
  use `.env.example` / `backend/.env.example` as templates.
- The frontend API base URL comes from `NEXT_PUBLIC_API_URL`
  (defaults to `http://localhost:8000/api`).
- Keep the README honest about what the code actually does — no
  Pinecone/RAG, Node backend, or OpenAI claims unless implemented.
- Run `npm run lint` and `npm run build` before committing frontend changes.
