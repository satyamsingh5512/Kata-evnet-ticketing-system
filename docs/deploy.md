# Deploying Box Office

The app is two parts that deploy separately:

- **Frontend** (React/Vite static site) → Vercel.
- **Backend** (NestJS + PostgreSQL) → a host that runs a long-lived Node process (Render or Railway).
  Vercel is not used for the backend: the API holds a live Postgres connection pool and keeps
  rate-limit state in memory, which do not fit a serverless model.
- **Database** → Aiven managed PostgreSQL (already set up).

The frontend and backend are wired together at build time by one variable, `VITE_API_URL`. There is
no code change to deploy; it is all configuration.

## 1. Backend (Render or Railway)

Create a new Web Service from this repo with:

| Setting | Value |
| --- | --- |
| Root directory | `backend` |
| Build command | `npm install && npm run build` |
| Start command | `npm run start` |
| Node version | 22 or newer |

Environment variables (copy from your local `backend/.env`):

| Key | Notes |
| --- | --- |
| `DATABASE_URL` | The Aiven URL. Keep `?sslmode=no-verify` (or use the CA cert for `verify-full`). |
| `JWT_SECRET` | A long random string (`openssl rand -hex 32`). |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The admin account the seed creates. |
| `CORS_ORIGIN` | Your Vercel URL, e.g. `https://your-app.vercel.app`. Must match exactly. |
| `GEMINI_API_KEY` | Optional. Enables the booking assistant. |
| `PORT` | Leave unset; the host provides it and the app reads `process.env.PORT`. |

The database schema and seed data already live on Aiven from local setup. If you ever use a fresh
database, run once against it: `npm run db:migrate -w backend` then `npm run seed -w backend`
(and optionally `npm run seed:demo` / `npm run seed:discover`).

Confirm it is live: open `https://your-backend-url/api/health`. It should return
`{"status":"ok","database":"up"}`.

## 2. Frontend (Vercel)

| Setting | Value |
| --- | --- |
| Root directory | `frontend` |
| Framework preset | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |

Environment variable:

| Key | Value |
| --- | --- |
| `VITE_API_URL` | Your backend URL from step 1, e.g. `https://your-backend-url` (no trailing slash, no `/api`). |

`frontend/vercel.json` sends all routes to `index.html`, so deep links like `/events` or
`/movies/m-01` work on refresh instead of 404ing.

After setting `VITE_API_URL`, trigger a redeploy so the value is baked into the build. Vite inlines
`VITE_*` variables at build time, so changing it later needs another deploy.

## 3. Check it end to end

1. Open the Vercel URL and sign in with the admin email and password.
2. If sign-in shows "Something went wrong (error 404)", the frontend cannot reach the backend:
   check `VITE_API_URL` is set and that you redeployed, and that `https://your-backend-url/api/health`
   responds.
3. If sign-in fails with a CORS error in the browser console, set the backend `CORS_ORIGIN` to the
   exact Vercel URL and restart the backend.
