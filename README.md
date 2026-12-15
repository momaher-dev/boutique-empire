# Boutique Empire

A full-stack TypeScript prototype for programming challenge **#5 — "From a stall to a retail chain"**.
You manage a fashion boutique: set prices, buy stock, run marketing, install automation, and grow from one
stall into a chain of five boutiques. Around the game sits a realistic operations layer: orders with
statuses, customers, products, reports, integrations and an admin panel.

**Status:** planning → implementation. This README is the authoritative plan; it is updated as milestones
close. Tracking lives in [GitHub Issues](https://github.com/momaher-dev/boutique-empire/issues).

---

## Why this project (portfolio goal)

It is built to demonstrate, in one reviewable repository:

| Required skill / understanding | Where it is shown |
| --- | --- |
| At least one programming language | TypeScript across API and web app |
| API, SQL, Git, web development | Express REST API, SQLite schema/queries, this git repo, Next.js UI |
| Run locally and debug errors | One-command scripts, seed data, documented error cases, `node --test` suite |
| AI tooling | OpenCode / Codex-style agent used for planning, code and review; readable AI work log in `docs/AI_WORKLOG.md` |
| Read and change others' code carefully | Small, isolated modules; changes made issue-by-issue with diffs |
| Ask specific questions when underspecified | Decisions recorded in issues and this README, with open questions marked |
| Business processes | **заявки** (orders) + statuses, users/roles, reports, integrations, admin panel |

No paid service, API key or account is required to run or verify the project.

---

## Scope

**In scope**
- Game loop: one "day" at a time — price, restock, marketing decision → predicted vs observed demand → cash, stock, reputation, profit.
- Growth: open a new boutique when cash and reputation thresholds are met (up to 5).
- Automation upgrades: permanent rule changes (lower overhead, higher latent demand).
- Orders (`заявки`) with a status workflow and audit events.
- Customers and staff users with roles (`admin`, `manager`) and session login.
- Products with stock and cost; inventory is shared with the game.
- Reports from SQL aggregates: revenue by day, orders by status, top products, model error over time.
- Integrations: CSV import/export of orders and a local webhook event log.
- Adaptive demand model with visible weights, change log and **reset**.
- Next.js admin UI for all of the above; responsive, accessible, clear after-action feedback.

**Out of scope (for now)**
- Real payment gateway, email/SMS, third-party AI API, multi-tenant auth, deployment pipeline.
- Real machine-learning training — the adaptation is an online, explainable weight update, not a retrained model.

---

## Architecture

```
boutique-empire/
├── package.json                 # npm workspaces + root scripts
├── tsconfig.base.json           # shared TypeScript config
├── README.md                    # this plan
├── apps/
│   ├── api/                     # Express + TypeScript + SQLite
│   │   ├── src/
│   │   │   ├── index.ts         # bootstrap, middleware, route mounting
│   │   │   ├── db.ts            # connection, schema, seed
│   │   │   ├── types.ts         # domain types
│   │   │   ├── engine/          # pure simulation + adaptive learning
│   │   │   ├── routes/          # auth, game, orders, customers, products, reports, integrations, admin
│   │   │   └── middleware/      # session auth, validation, errors
│   │   ├── test/                # node:test integration tests
│   │   └── data/                # SQLite file (gitignored)
│   └── web/                     # Next.js (App Router) + TypeScript
│       ├── app/                 # dashboard, orders, customers, products, reports, admin
│       ├── components/          # cards, tables, forms, charts (SVG, no chart lib)
│       └── lib/api.ts           # typed fetch client
├── docs/AI_WORKLOG.md           # readable AI collaboration history
├── scripts/seed.ts              # deterministic seed
└── screenshots/                 # committed UI screenshots
```

**Data flow:** Next.js → `fetch` via rewrite `/api/*` → Express REST API → SQLite. The API is the only
component that touches the database. The simulation engine is a pure module used by both the API and tests.

---

## Tech stack (all free)

- **Frontend:** Next.js (App Router), React, TypeScript, plain CSS modules/global CSS.
- **Backend:** Express.js, TypeScript, Node 22 built-in `crypto`.
- **Database:** SQLite (`better-sqlite3`, with a fallback to Node's built-in `node:sqlite` if native install is unavailable).
- **Tests:** `node:test` + `tsx` runner; HTTP tests use built-in `fetch`.
- **Tooling:** npm workspaces, `tsc --noEmit`, `tsx` for dev scripts.

No external API, hosted database, paid plan or secret is needed.

---

## Data model (SQLite)

| Table | Purpose |
| --- | --- |
| `users` | staff accounts, role `admin`/`manager`, scrypt password hash |
| `sessions` | random opaque token, user id, expiry |
| `customers` | name, email, segment |
| `products` | sku, name, unit cost, price, stock |
| `orders` | customer, product, qty, unit price, **status**, game day |
| `order_events` | audit trail of every status change |
| `game_state` | singleton row: day, cash, reputation, stores, automation, `model` JSON |
| `game_days` | one row per simulated day: decision, predicted/observed demand, finance, weights |
| `adaptation_log` | one row per weight change: factor, before, after, signal |
| `integrations` | CSV import/export and webhook events with status |
| `settings` | key/value config (e.g. learning rate, thresholds) |

Status workflow: `new → confirmed → packed → shipped → delivered`; `cancelled` is reachable from
`new`/`confirmed`. Illegal transitions are rejected by the API and reported to the UI.

---

## Adaptation: signals, parameters and rules

This is the part the challenge explicitly asks to make observable.

**Initial parameters** (stored in `settings` and in `game_state.model`):

| Factor | Initial | Hidden market truth | Meaning |
| --- | --- | --- | --- |
| `priceElasticity` | 1.00 | 1.45 | how strongly a price change moves demand |
| `marketingEffect` | 1.00 | 0.85 | return per 1000 AED of marketing |
| `reputationEffect` | 1.00 | 0.95 | pull from reputation above/below 50 |
| `trendEffect` | 1.00 | 1.15 | response to daily market trend |

Other starting values: cash 2500 AED, stock 0, reputation 50, stores 1, automation 0,
learning rate 0.18, expansion at cash ≥ 4500 **and** reputation ≥ 62 on every third day.

**Adaptation signal.** Each day the model predicts demand and the market reveals actual demand:
`e = ln(observed) − ln(predicted)`. In the model's log-space linear form, each factor has a feature
(`−ln(price/200)`, `ln(1+marketing/1000)`, `ln(reputation/50)`, `ln(trend)`). The online update is
`weight += learningRate × e × feature`, clamped to `[0, 3]`. A factor that did not move that day
(feature ≈ 0) is left alone — so flat decisions teach nothing, which is intentional and documented.

**Rule changes beyond weights.** Automation: −8% overhead and +5% latent demand per level; reputation:
marketing adds up to +2/day, stockouts −1.6, premium pricing −0.8; stockouts cap sales at available stock.

**How to see what changed behaviour.** The admin page shows, per day: decision, predicted, observed,
surprise, and the delta of each weight; plus model error `MSE(weights, truth)` before → after.
`adaptation_log` keeps the raw rows; `game_days` keeps the full history.

**Where state is stored and how to reset.** All of it is in the local SQLite file `apps/api/data/boutique.db`
(created by seed). `POST /api/game/reset` and the admin "Reset" button restore day 0, cash/reputation/stock,
all four weights to **1.00**, and clear `game_days` and `adaptation_log`. Seed data can be regenerated with
`npm run seed`. Deleting the SQLite file is also a full reset.

---

## REST API (planned)

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/login` · `/api/auth/logout` | session auth |
| `GET` | `/api/auth/me` | current user |
| `GET` | `/api/game/state` | full game state + weights + last day |
| `POST` | `/api/game/day` | run one day with `{price, restock, marketing}` |
| `POST` | `/api/game/automation` | buy next automation level |
| `POST` | `/api/game/reset` | reset game and learned weights |
| `GET`/`POST` | `/api/orders` | list (filter by status) / create order |
| `PATCH` | `/api/orders/:id/status` | status transition + audit event |
| `GET`/`POST` | `/api/customers` | list / create customer |
| `GET`/`POST` | `/api/products` | list / create product |
| `GET` | `/api/reports/summary` | KPI summary from SQL |
| `GET` | `/api/reports/revenue` · `/statuses` · `/model-error` | report series |
| `POST`/`GET` | `/api/integrations/import` · `/export` | CSV in/out |
| `GET`/`POST` | `/api/integrations/webhook` | local webhook event log |
| `GET`/`POST` | `/api/admin/adaptation` · `/reset` | inspect / reset weights |

---

## Milestones and tracking

Epics and tasks are created as GitHub Issues (labels: `epic`, `frontend`, `backend`, `database`,
`game-engine`, `reports`, `testing`, `docs`). Checkboxes close as work lands.

1. **Foundation** — monorepo, workspaces, TypeScript config, git, `.gitignore`, root scripts.
2. **Database** — schema, deterministic seed, typed queries.
3. **API & auth** — Express bootstrap, session auth, error/validation middleware.
4. **Business processes** — orders/statuses + audit, customers, products.
5. **Game engine** — day simulation, adaptive weights, automation, expansion, reset.
6. **Next.js UI** — dashboard, orders, customers, products, adaptation admin.
7. **Reports & integrations** — SQL report endpoints, CSV, webhook log.
8. **Verification & portfolio** — tests, this README, AI work log, screenshots.

---

## Run and verify (will be finalised with the code)

```bash
npm install
npm run seed          # create + seed apps/api/data/boutique.db
npm run dev           # API :4000 and Next.js :3000 together
npm test              # engine + API tests
npm run typecheck     # tsc --noEmit
```

Open `http://localhost:3000`, log in with the seeded admin (credentials documented in `docs/AI_WORKLOG.md`
and printed by `npm run seed`; no real personal data is included).

---

## External services

None. Everything is local: SQLite file, Express process, Next.js dev server. The webhook integration is a
local endpoint that records events; no outbound request is made by default.

## Known limitations (current)

- Planning stage — no implementation yet; commands above describe the intended final state.
- Adaptation is an online weight update, not retrained ML; search space is deliberately small and explainable.
- Single-user local demo auth; not hardened for production (no rate limiting, CSRF tokens, or HTTPS).
- SQLite file is local; concurrency beyond a single API process is out of scope.
- Webhook "integration" is simulated locally; real endpoints are documented as an optional extension.

## AI work log

See `docs/AI_WORKLOG.md` (created during implementation) for the readable history of prompts, decisions
and tool outputs from this session. No keys, tokens or personal data are stored in the repository.