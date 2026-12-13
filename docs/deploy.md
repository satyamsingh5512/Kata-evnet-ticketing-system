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

The repo includes a Render blueprint, `render.yaml`. The quickest path on Render:

1. **New → Blueprint**, point it at this repo. Render reads `render.yaml` and creates the
   `boxoffice-api` web service with the right build, start and health-check settings.
2. It prompts for the env vars marked `sync: false`. Paste the values (the same ones in your local
   `backend/.env`):

| Key | Value to paste |
| --- | --- |
| `DATABASE_URL` | Your Aiven URL, keeping `?sslmode=no-verify`. |
| `JWT_SECRET` | A long random string (`openssl rand -hex 32`). |
| `ADMIN_EMAIL` | The admin login email. |
| `ADMIN_PASSWORD` | At least 8 characters. |
| `CORS_ORIGIN` | Your Vercel URL(s), comma-separated. See below. |
| `GEMINI_API_KEY` | Optional; blank disables the assistant. |

The non-secret defaults (`ADMIN_NAME`, `GEMINI_MODEL`, cache TTL, rate limits) are already in
`render.yaml`. `PORT` is set by Render automatically.

### Setting it up by hand instead (no blueprint)

| Setting | Value |
| --- | --- |
| Root directory | leave as repo root |
| Build command | `npm install && npm run build -w backend` |
| Start command | `npm run start -w backend` |
| Health check path | `/api/health` |
| Node version | 22 or newer |

Add the same env vars as above in the service's Environment tab.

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
3. If sign-in fails with a CORS error in the browser console, or shows "Could not reach the server",
   set the backend `CORS_ORIGIN` to the exact domain you open in the browser and redeploy.

### Which URL goes in CORS_ORIGIN

Use the domain shown in the browser's address bar when you use the app, not the per-deployment URL.

- **Do not use** the deployment-specific URL like `kata-...-mopc466gx-....vercel.app`. Vercel mints a
  new one every deploy, so it would break on the next push.
- **Use a stable domain**: your custom domain (e.g. `https://kata.satym.in`) and/or the project's
  production alias (e.g. `https://kata-evnet-ticketing-system.vercel.app`).
- `CORS_ORIGIN` accepts a comma-separated list, so set both if you use both, for example:
  `https://kata.satym.in,https://kata-evnet-ticketing-system.vercel.app`
- No trailing slashes (the app strips them anyway), and each must be `https://`.

## 4. Keep the backend awake (Render free tier)

Render's free tier sleeps a service after ~15 minutes with no traffic, so the first request after a
quiet spell waits ~50 seconds for a cold start. The repo includes a scheduled GitHub Action,
`.github/workflows/keep-backend-awake.yml`, that pings the public health endpoint every 10 minutes
from outside Render, which keeps it warm. (A ping from inside the app cannot work: Render freezes the
process when it sleeps, timers and all.)

To turn it on, after the backend is live:

1. GitHub repo → **Settings → Secrets and variables → Actions → Variables → New repository variable**.
2. Name `BACKEND_HEALTH_URL`, value `https://your-backend.onrender.com/api/health`.

Until the variable is set, the workflow runs but does nothing. Once set, check the **Actions** tab:
each run should log `-> 200`. You can also trigger it by hand there with "Run workflow".

Worth knowing:
- Keeping it always awake uses roughly 720 of Render's 750 free instance-hours per month, which fits
  one service. A second always-on free service would exceed the allowance.
- GitHub pauses scheduled workflows after 60 days without repo activity; any push resets that.
- A hosted uptime pinger (UptimeRobot, cron-job.org) pointed at the same `/api/health` URL is a fine
  alternative or backup.
