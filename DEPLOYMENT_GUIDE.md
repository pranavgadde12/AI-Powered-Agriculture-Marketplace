# Deployment Guide

Frontend: **Vercel**. Backend: **Railway** (Dockerfile). Database and auth:
**Supabase**. AI: **Google Gemini (free tier)**.

## 1. Database

1. Create a Supabase project.
2. Run `supabase/schema.sql` in Supabase Dashboard → SQL Editor.
3. Note the values from Project Settings → API:
   `SUPABASE_URL`, the service-role key (`SUPABASE_KEY` for the backend),
   and the anon key (`NEXT_PUBLIC_SUPABASE_ANON_KEY` for the frontend).

## 2. Backend — Railway

1. In Railway, create a project → Deploy from GitHub repo →
   select this repository.
2. Railway uses the `Dockerfile` at the repo root, which builds and runs
   only the FastAPI backend. It listens on `$PORT` (defaults to 8000).
3. Set these environment variables in Railway:
   - `SUPABASE_URL`
   - `SUPABASE_KEY`
   - `GEMINI_API_KEY` (free tier, create one at aistudio.google.com/apikey)
4. Generate a public domain for the service and note the URL,
   e.g. `https://farmiq-backend.up.railway.app`.

## 3. Frontend — Vercel

1. In Vercel, Add New → Project → import this repository.
   Vercel auto-detects Next.js.
2. Set these environment variables in Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_API_URL` — your Railway backend URL plus `/api`,
     e.g. `https://farmiq-backend.up.railway.app/api`
3. Deploy. Vercel redeploys automatically on every push to `main`.

## 4. Verify

- Open the Vercel URL: the home page should load.
- `GET https://<railway-url>/health` should return `{"status": "healthy"}`.
- Sign up, add a product as a farmer, see it in the marketplace,
  place an order, accept it, and ask the AI chat a question.
