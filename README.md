# FarmIQ — AI-Powered Agriculture Marketplace

FarmIQ connects farmers directly with consumers. Farmers list products and
manage incoming orders; customers browse the marketplace, request products,
and ask an AI assistant about farming methods, harvests, and product origin.

## Stack

| Layer | Technologies |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS |
| Backend | FastAPI, Python 3.11, Uvicorn, Pydantic |
| Database & auth | Supabase (PostgreSQL + Supabase Auth) |
| AI | Google Gemini (free tier) via the Gemini API |

## Features

- Farmer dashboard: add products, view incoming orders, accept or reject them
- Marketplace: browse products, request a product as a customer
- Orders: pending / accepted / rejected flow between farmer and customer
- AI chat: farmer mode (crop, soil, pest, irrigation advice) and customer mode
  (how a product was grown, harvest date, farming method)
- Authentication: sign up / log in with Supabase Auth

## Project structure

```
├── src/                    # Next.js frontend
│   ├── app/                # Pages: home, market, farmer, ai, login, signup
│   └── lib/                # API client (api.ts) and Supabase client
├── backend/                # FastAPI backend
│   ├── app/
│   │   ├── config.py       # Settings from environment
│   │   ├── database.py     # Supabase connection
│   │   ├── models.py       # Pydantic models
│   │   └── routes/         # products, orders, ai endpoints
│   ├── main.py             # App entry point
│   ├── requirements.txt
│   └── test_api.py         # Manual API smoke test (see below)
├── supabase/
│   └── schema.sql          # products and orders tables
├── Dockerfile              # Backend container (Railway)
└── DEPLOYMENT_GUIDE.md     # Deploying the frontend and backend
```

## Getting started

### Prerequisites

- Node.js 20+ and npm
- Python 3.11+
- A Supabase project, and a Google Gemini API key (free tier) for the AI chat

### 1. Set up the database

Run `supabase/schema.sql` in Supabase Dashboard → SQL Editor. It creates
the `products` and `orders` tables.

### 2. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # fill in SUPABASE_URL, SUPABASE_KEY, GEMINI_API_KEY
uvicorn main:app --reload --port 8000
```

API docs: http://localhost:8000/docs — health check: `GET /health`

### 3. Frontend

```bash
# from the repo root
npm install
cp .env.example .env.local   # fill in NEXT_PUBLIC_SUPABASE_URL / ANON_KEY
npm run dev
```

Open http://localhost:3000. The frontend talks to the backend at
`NEXT_PUBLIC_API_URL` (defaults to `http://localhost:8000/api`).

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/health` | Backend health check |
| GET | `/api/products` | List products |
| GET | `/api/products/{id}` | Get one product |
| POST | `/api/products` | Create a product (farmer) |
| DELETE | `/api/products/{id}` | Delete a product |
| GET | `/api/orders` | List orders |
| POST | `/api/orders` | Create an order (customer) |
| PUT | `/api/orders/{id}` | Accept or reject an order |
| POST | `/api/ai/chat` | Chat with the farm AI assistant |

## Smoke test

`backend/test_api.py` hits a running backend on `http://localhost:8000`
and exercises the endpoints above. It writes test data to the database,
so run it against a dev project only:

```bash
cd backend
python test_api.py
```

## Deployment

See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md): frontend on Vercel,
backend on Railway (Dockerfile). Set the same environment variables
there as in `.env.example` / `backend/.env.example`.

## License

MIT — see [LICENSE](LICENSE).

## Author

**Pranav Gadde** — AI Engineer

[LinkedIn](https://www.linkedin.com/in/pranav-gadde12) ·
[GitHub](https://github.com/pranavgadde12) ·
[Portfolio](https://pranavgadde12.github.io/pranavgadde12/)
