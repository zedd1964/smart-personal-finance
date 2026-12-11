# FinSmart — Smart Personal Finance and Expense Prediction

Full-stack personal finance app: React + Vite, Node.js + Express, MongoDB.

## Features
- **Auth** — register / login with JWT, bcrypt-hashed passwords.
- **Transactions** — add, list, delete income and expenses.
- **Dashboard** — balance, income, expenses, net savings, 6-month income-vs-expense chart (real data), recent transactions, forecast.
- **Budgets** — per-category monthly limits, live spent/remaining, on-track / near-limit (80%) / over-budget status, month switcher, copy last month's budgets, list of spending that has no budget yet.
- **Analytics** — 3/6/12-month range; income vs expenses, category breakdown (donut), savings trend, daily spend for the month, this-vs-last-month category comparison, largest expenses, savings rate and auto-generated insights.
- **Savings Goals** — create goals with target and deadline, add or withdraw money (with history), progress bars, days left, suggested monthly saving, completion/overdue status.
- **Predictions** — 3-month moving-average expense forecast (a baseline, not a trained ML model).

## Requirements
Node.js 18+ and MongoDB (local or Atlas).

## Run locally
```bash
# Backend
cd backend
cp .env.example .env      # set MONGODB_URI and JWT_SECRET
npm install
npm run seed              # optional: demo data (demo@finsmart.test / Demo@12345)
npm run dev               # http://localhost:5000

# Frontend (new terminal)
cd frontend
npm install
npm run dev               # http://localhost:5173
```
The Vite dev server proxies `/api` to `http://localhost:5000`, so no frontend env vars are needed locally.

## Deploy to Vercel
The frontend and the API deploy together as **one Vercel project**: the React app is served as static files and the Express API runs as a serverless function at `/api` (`api/index.js` → `backend/app.js`).

1. **Create a MongoDB Atlas database** (a local MongoDB won't work from Vercel). In Atlas → *Network Access*, allow `0.0.0.0/0`, since Vercel functions don't have fixed IPs. Copy the connection string and include a database name, e.g. `mongodb+srv://user:pass@cluster.mongodb.net/finsmart`.
2. **Push this folder to GitHub** (the folder containing `vercel.json` must be the repo root, or set it as *Root Directory* in Vercel).
3. **Import the repo in Vercel.** Leave Framework Preset as *Other*; build settings come from `vercel.json`.
4. **Add environment variables** (Project → Settings → Environment Variables):
   | Name | Value |
   |---|---|
   | `MONGODB_URI` | your Atlas connection string |
   | `JWT_SECRET` | a long random string, e.g. output of `openssl rand -hex 32` |
5. **Deploy**, then open `https://<your-app>.vercel.app/api/health` — it should return `{"status":"ok"}`.
6. *(Optional)* seed demo data into Atlas from your machine: `cd backend && MONGODB_URI="<atlas uri>" npm run seed`.

`CLIENT_URL` and `VITE_API_URL` are not needed on Vercel because the frontend and API share one domain. Set them only if you host the frontend somewhere else.

## API overview (all except auth require `Authorization: Bearer <token>`)
| Method | Route | Purpose |
|---|---|---|
| POST | /api/auth/register, /login | Auth |
| GET/POST/PUT/DELETE | /api/transactions | Transactions CRUD |
| GET | /api/dashboard/summary, /prediction | Dashboard + forecast |
| GET | /api/budgets?month=YYYY-MM | Budgets with live spending and totals |
| POST | /api/budgets | Create or update a category budget `{category, limit, month}` |
| POST | /api/budgets/copy | Copy budgets `{from, to}` |
| PUT/DELETE | /api/budgets/:id | Edit limit / delete |
| GET | /api/analytics?months=6 | Analytics bundle |
| GET/POST | /api/goals | List / create goals |
| PUT/DELETE | /api/goals/:id | Edit / delete |
| POST | /api/goals/:id/contribute | `{amount, note}`; negative amount withdraws |

## Notes
- Budget spending is matched to expense transactions by category name (case-insensitive), so use the same category names in both places.
- Do not use the example JWT secret in production.
