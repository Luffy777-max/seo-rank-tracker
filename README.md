# Rank Pilot — SEO Rank Tracker

A full-stack SEO toolkit: run an AI-written SEO audit on any public page, and track where your site ranks on Google for the keywords you care about, every day.

| | |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS 4, React Router |
| **Backend** | Node.js, Express 5, MongoDB (Mongoose) |
| **Services** | [Browserbase](https://www.browserbase.com) cloud browsers (Playwright), Google Gemini |

## Features

- **SEO audits** — loads the page in a real browser, extracts titles, meta tags, headings, links, images and keywords, then asks Gemini for scores, issues and recommendations.
- **Rank tracking** — finds your domain in the first 5 pages of Google for a keyword, keeps the history, and records the competing pages.
- **Daily checks** — every active keyword is re-checked at 06:00 UTC.
- **History** — search, filter and sort every past audit (handled by the server, so it covers all pages).
- **CSV export** — audit issues, tracked keywords and ranking history.
- **Accounts** — email + password sign-up, with a free allowance of 5 audits per day that is enforced by the server.
- Light and dark themes, responsive layout.

## Project layout

```
client/                 React app
  src/pages/            Dashboard, Analyze, Report, History, RankTracker, RankDetail, Login, Home
  src/components/       Navbar, ScoreGauge, IssueCard, ErrorBoundary, landing page sections
  src/context/          AppContext (session + API client), ThemeContext
  src/lib/              CSV export, polling hook, chart drawing, shared helpers
server/                 Express API
  app.js                Express app (middleware + routes), no network listener — used by the tests
  server.js             Start-up: env checks, database, job recovery, cron, HTTP listener
  controllers/          Request handling and validation
  services/             Scraping, Gemini, rank checks, background jobs
  cron/                 Daily rank check
  middleware/           Auth, rate limits, error handling
  models/               User, Analysis, KeywordTracking
  tests/                API and unit tests (node:test + in-memory MongoDB)
```

## Getting started

You need Node.js 20 or newer and a MongoDB database (a free [Atlas](https://www.mongodb.com/atlas) cluster works).

```bash
# 1. API
cd server
npm install
cp .env.example .env        # then fill in the values
npm run dev                 # http://localhost:5000

# 2. Web app (second terminal)
cd client
npm install
cp .env.example .env
npm run dev                 # http://localhost:5173
```

`GET http://localhost:5000/health` reports whether the API is up and connected to the database.

### Server environment variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `MONGODB_URI` | yes | — | MongoDB connection string |
| `JWT_SECRET` | yes | — | Secret used to sign login tokens. Use a long random value. |
| `BROWSERBASE_API_KEY` | for audits and rank checks | — | Cloud browser sessions |
| `GEMINI_API_KEY` | for audits | — | AI analysis |
| `PORT` | no | `5000` | Port to listen on |
| `HOST` | no | all interfaces | Interface to bind to |
| `CORS_ORIGIN` | recommended in production | any origin | Comma-separated list of allowed web origins |
| `TRUST_PROXY` | no | `1` on Vercel, otherwise off | Number of reverse proxies in front of the API |
| `ENABLE_CRON` | no | `true` | Set to `false` to disable the daily rank check on this instance |
| `FREE_DAILY_ANALYSIS_LIMIT` | no | `5` | Audits per free account per UTC day |
| `AUTH_RATE_LIMIT` | no | `20` | Sign-up + login attempts per IP per 15 minutes |
| `ANALYZE_RATE_LIMIT` | no | `10` | Audits per account per 10 minutes |
| `RANK_CHECK_RATE_LIMIT` | no | `30` | Keyword adds + refreshes per account per 10 minutes |

The server refuses to start without `MONGODB_URI` and `JWT_SECRET`, and warns when the two API keys are missing.

### Client environment variables

| Variable | Purpose |
| --- | --- |
| `VITE_BACKEND_URL` | URL of the API, e.g. `http://localhost:5000` |

## Scripts

| Where | Command | What it does |
| --- | --- | --- |
| `server` | `npm run dev` | Start the API with auto-reload |
| `server` | `npm start` | Start the API |
| `server` | `npm test` | Run the test suite against a throwaway in-memory MongoDB |
| `client` | `npm run dev` | Start the Vite dev server |
| `client` | `npm run build` | Type-check and build for production |
| `client` | `npm run lint` | Lint the code |

The server tests never touch your real database or call Browserbase/Gemini. The first run downloads a MongoDB binary, which can take a few minutes.

## API

All responses are JSON in the form `{ "success": boolean, "message"?: string, ... }`. Every route except sign-up and login needs an `Authorization: Bearer <token>` header.

### Auth

| Method | Path | Notes |
| --- | --- | --- |
| `POST` | `/api/auth/register` | `{ name, email, password }` — password is 8+ characters. `409` if the email is taken. |
| `POST` | `/api/auth/login` | `{ email, password }` — `401` on wrong credentials. |
| `GET` | `/api/auth/user` | Current user, including today's usage. |

### Audits

| Method | Path | Notes |
| --- | --- | --- |
| `POST` | `/api/analysis/analyze` | `{ url }` — starts an audit and returns it with status `processing`. `429` with `code: "DAILY_LIMIT_REACHED"` when the daily allowance is used up. |
| `GET` | `/api/analysis/list` | Query: `page`, `limit` (max 50), `q` (URL search), `status`, `sort` (`newest`, `oldest`, `score_high`, `score_low`). |
| `GET` | `/api/analysis/stats` | Totals and average score across all audits. |
| `GET` | `/api/analysis/:id` | One audit. Poll this until `status` is `completed` or `failed`. |
| `DELETE` | `/api/analysis/:id` | `409` while the audit is still running. |

### Rank tracking

| Method | Path | Notes |
| --- | --- | --- |
| `POST` | `/api/rank/add` | `{ keyword, url }` — starts tracking and runs the first check. `409` for a duplicate. |
| `GET` | `/api/rank/list` | All tracked keywords. |
| `GET` | `/api/rank/:id` | One keyword with history and competitors. |
| `POST` | `/api/rank/:id/refresh` | Run a check now. `409` if one is already running. |
| `PUT` | `/api/rank/:id/toggle` | Pause or resume daily checks. |
| `DELETE` | `/api/rank/:id` | Stop tracking and delete the history. |

## How it works

**Audits.** `POST /analyze` validates the URL (public `http`/`https` addresses only), takes one audit from the user's daily allowance and answers straight away. The work continues in the background: Browserbase loads the page, the scraper collects the on-page data, and Gemini turns it into scores and issues. If anything fails, the audit is marked `failed` with a readable reason and the allowance is given back.

**Rank checks.** A Browserbase session searches Google and walks up to 5 result pages looking for the tracked domain. A check that cannot read any results counts as a failed check, so it never overwrites a real ranking with "not ranked".

**Interrupted jobs.** Audits and rank checks that have been running for more than 10 minutes (for example after a restart) are marked as failed at start-up and every 5 minutes, so nothing stays "processing" forever.

## Deployment notes

- Set `CORS_ORIGIN` to your web app's address and use a strong `JWT_SECRET`.
- Audits, rank checks and the daily cron run inside the API process after the response is sent. That needs a server that keeps running (Render, Railway, Fly.io, a VPS). On serverless platforms such as Vercel the process can be frozen as soon as the response is sent, so background work and the cron job are not reliable there — host the API on a long-running server, or move the work to a queue and a scheduled job.
- Run the daily cron on one instance only (`ENABLE_CRON=false` on the others). Rate limits are kept in memory per instance.

## Known limitations

- Scores are produced by an AI model from the scraped page data. They are a useful guide, not a measurement; they are not Lighthouse or Core Web Vitals results.
- Google results vary by location, device and personalisation, and Google may block automated searches. Rankings are a snapshot from the cloud browser's point of view.
- There is no password reset or email verification yet, and the "Pro" plan has no payment flow.

## License

See [client/LICENSE.md](client/LICENSE.md).
