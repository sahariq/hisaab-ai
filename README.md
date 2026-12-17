# HisaabAI

**A Shariah-compliant portfolio tracker for the Pakistan Stock Exchange (PSX).**
Track your holdings, screen each stock against the six PSX KMI Shariah criteria, and work out how much dividend income has to be purified (donated) every year.

[![CI](https://github.com/sahariq/hisaab-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/sahariq/hisaab-ai/actions/workflows/ci.yml)

**Live demo:** [hisaabai-web.onrender.com](https://hisaabai-web.onrender.com). Click *Explore with the demo account*. Free hosting sleeps when idle, so the first load can take about a minute.

![Dashboard](docs/screenshots/dashboard.png)

## Why

Muslim investors on the PSX have to answer three questions that ordinary portfolio trackers don't:

1. **Is this company permissible?** Its core business can't be conventional banking, insurance, alcohol, tobacco or gambling.
2. **Are its finances compliant?** Debt, non-compliant investments and income, liquidity and net liquid assets have to pass the KMI index thresholds.
3. **How much do I purify?** The impure share of every dividend has to be given to charity.

HisaabAI answers all three from your real holdings and shows the result next to normal portfolio metrics.

## Features

| | |
|---|---|
| **Portfolio** | Add/remove PSX holdings, live P&L, sector allocation, CSV and PDF reports |
| **Shariah screening** | All six PSX KMI screens with a per-criterion pass/fail breakdown; screen any ticker on demand |
| **Purification** | Per-holding calculation: 100% of dividends from haram stocks, interest-income share for doubtful ones, a charity list and history |
| **Market data** | Markets table with every PSX stock, its KMI status and a 30-day sparkline; KMI-30 index chart (1M to 1Y); live ticker tape; top movers and sector performance |
| **AI analyst** | Chat grounded in your own portfolio data. Works with any OpenAI-compatible LLM (OpenAI, or free tiers such as Groq) via `OPENAI_API_KEY` + `OPENAI_BASE_URL`; without a key it gives rule-based answers, clearly labelled as demo mode |
| **Real-time** | Socket.io channels for price, portfolio and compliance alerts; cron jobs for price refresh, weekly re-screening and quarterly purification reminders |

<table>
  <tr>
    <td><img src="docs/screenshots/markets.png" alt="Markets: every PSX stock with its KMI screening result" /></td>
    <td><img src="docs/screenshots/login.png" alt="Sign in" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/shariah-check.png" alt="Shariah compliance check" /></td>
    <td><img src="docs/screenshots/portfolio.png" alt="Portfolio" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/ai-analyst.png" alt="AI analyst" /></td>
    <td align="center"><img src="docs/screenshots/mobile.png" alt="Mobile layout" width="260" /></td>
  </tr>
</table>

## Shariah screening methodology

Screening follows the six criteria of the [PSX KMI index](https://www.psx.com.pk/psx/themes/psx/documents/BrochureKMI_Idx.pdf). A stock is compliant only if it passes all of them:

| # | Screen | Threshold |
|---|---|---|
| 1 | Core business | Permissible (no conventional banking, insurance, alcohol, tobacco, gambling; Islamic banks pass) |
| 2 | Interest-bearing debt / total assets | < 37% |
| 3 | Non-compliant investments / total assets | < 33% |
| 4 | Non-compliant income / total revenue | < 5% |
| 5 | Illiquid assets / total assets | ≥ 25% |
| 6 | Market price per share | ≥ net liquid assets per share |

The app maps results to three statuses. **Haram** means the business screen failed (sell, and purify any dividends in full). **Doubtful** means the business is permissible but a financial screen failed or data is missing (purify the non-compliant income share of dividends). **Halal** means every screen passed.

The rules live in one pure function (`screenCompany` in `backend/utils/shariahEngine.js`) with unit tests at every threshold boundary. The demo data never stores a status: the seed runs each company through the engine, so what you see is always what the rules produce.

<img src="docs/screenshots/kmi-screener.png" alt="Screening PSO against the six KMI tests" width="720" />

## Tech stack

- **Frontend:** React 19, Vite, React Router, Tailwind CSS, Radix UI (shadcn/ui), Axios
- **Backend:** Node.js, Express, PostgreSQL, Redis, Socket.io, Joi, JWT, node-cron, PDFKit, Winston, Swagger/OpenAPI
- **Quality:** Jest and Supertest (unit plus integration against real Postgres and Redis), ESLint, GitHub Actions, Docker Compose

## Architecture

```mermaid
flowchart LR
  UI[React SPA<br/>Vite] -- REST + JWT --> API[Express API]
  UI -- Socket.io --> API
  API --> PG[(PostgreSQL<br/>portfolios, holdings,<br/>screening, dividends)]
  API --> R[(Redis<br/>cache, rate limits,<br/>export tokens)]
  API -. optional .-> OAI[OpenAI]
  Jobs[node-cron jobs<br/>prices · re-screening ·<br/>purification reminders] --> PG
  Jobs --> API
```

```
backend/
  app.js              Express app (middleware, routes); imported by tests
  server.js           HTTP server, Socket.io, background jobs
  routes/ controllers/ Request handling
  utils/              Domain logic: shariahEngine, purificationCalculator, aiService, exportService
  migrations/         Numbered SQL migrations, applied once each by scripts/migrate-db.js
  data/               Demo PSX dataset shared by the price feed and the seed
  tests/unit/         Screening rules, purification math, validators, auth, AI intent routing
  tests/integration/  Full HTTP flows against a real database
src/
  pages/              Dashboard, Portfolio, Shariah Check, AI Insights, Login
  api/                One module per backend resource
  auth/               Session context and route guard
```

## Quick start

Requires Docker and Node 20+.

```bash
git clone https://github.com/sahariq/hisaab-ai.git && cd hisaab-ai

# API + Postgres + Redis (migrates and seeds a demo account automatically)
docker compose up --build -d

# Frontend
npm install
npm run dev            # http://localhost:5173
```

Click **Try the demo account** on the login page, or sign in with `demo@hisaabai.com` / `Demo@1234`.

### Deploy your own

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/sahariq/hisaab-ai)

`render.yaml` provisions Postgres, Redis, the API (Docker) and the static frontend, and wires their URLs and secrets together. On the free plan the API sleeps when idle (the first request takes about a minute) and the free database expires after 30 days.
API docs (Swagger UI) are at <http://localhost:5000/api/docs>.

### Running the API outside Docker

```bash
docker compose up -d db redis       # Postgres on 5433, Redis on 6380
cd backend
cp .env.example .env
npm install
npm run migrate && npm run seed
npm run dev
```

## Testing

```bash
cd backend
npm test                   # unit tests, no services needed
npm run test:integration   # needs Postgres + Redis (docker compose up -d db redis && npm run migrate)
cd .. && npm run lint      # frontend + backend
```

CI runs lint, the production build, unit tests and the integration suite against Postgres and Redis service containers on every push and pull request.

## Engineering notes

- **Screening is pure and tested.** The KMI rules are a side-effect-free function, tested at each threshold boundary (37% fails, 36.99% passes). Missing data is reported as missing rather than counted as a violation. Keywords match whole words, so "riba" doesn't flag "Tribal Foods".
- **One status vocabulary.** The database stores `Halal | Doubtful | Haram` and the domain code uses uppercase. `utils/shariahStatus.js` converts at the boundary.
- **Money arithmetic.** The pg driver is configured to return `NUMERIC` values as numbers, so totals are added rather than string-concatenated.
- **Security.** Parameterized SQL everywhere (with a regression test for injection through query params), Joi validation, Helmet, rate limiting on credential endpoints, and no internal error details in responses. Export downloads use single-use Redis tokens bound to the requesting user.
- **Prompt-injection defences** (`backend/utils/promptGuard.js`). Layered, because no single check is enough: length limits and control-character stripping; a screen for common override and prompt-extraction phrasings (refused before the model is called, and never stored in history); account data such as portfolio names sent only as delimited, length-capped data in the user turn, never in the system prompt; and an output check with a canary token that replaces any reply that leaks the instructions. The model only ever sees the signed-in user's own data, and replies render as plain text, so links and images in a reply can't be used to exfiltrate data.
- **Honest demo data.** There is no free real-time PSX API, so prices and indices come from a labelled demo dataset (`backend/data/psxDemoData.js`) that is used consistently by both the price feed and the seed.

## Limitations and next steps

- Plug in a licensed PSX market-data feed in place of the demo dataset.
- Source the screening ratios from published financial statements instead of the illustrative demo values.
- Support multiple portfolios in the UI (the API already does).

> HisaabAI is an educational project, not a fatwa or investment advice. Consult a qualified Shariah advisor before making investment decisions.

## Authors

Built by Sahar Iqbal and Yahya Hassan.
