# Issue plan — Boutique Empire

Tracking mirror of the planned GitHub Issues. Format follows the existing `paris-chic-theme` issues:
`[Area][P#] Short description`, body with **Goal / Evidence / Acceptance criteria / Needs / Do not touch / Priority**.
Once the GitHub token has Issues write permission, each section below becomes a real issue.

---

## [Foundation][P1] Set up npm workspaces and TypeScript config
**Goal:** Create the runnable TypeScript monorepo skeleton.

**Evidence:** README defines `apps/api` (Express + SQLite) and `apps/web` (Next.js) plus scripts `dev`, `build`, `test`, `typecheck`, `seed`. Only README and .gitignore exist today.

**Acceptance criteria:**
- [ ] Root `package.json` declares both workspaces and the five scripts
- [ ] Shared strict `tsconfig.base.json`; one `tsconfig.json` per workspace
- [ ] Each workspace has a minimal startable entry point
- [ ] `npm install` succeeds with free public packages only
- [ ] `npm run typecheck` and `npm test` run

**Needs from developer:** none — greenfield local project.
**Do not touch:** paris-chic-theme or any Shopify files.
**Priority:** P1 — blocks everything else.

Child tasks: npm workspaces + configs + scripts; git hygiene + documented startup.

---

## [Database][P1] SQLite schema and deterministic seed
**Goal:** Real SQL backing for every business process.

**Evidence:** README data model lists 11 tables. No DB code exists yet.

**Acceptance criteria:**
- [ ] Tables: users, sessions, customers, products, orders, order_events, game_state, game_days, adaptation_log, integrations, settings
- [ ] Foreign keys, indexes, constraints
- [ ] `npm run seed` recreates a DB with admin user, sample customers/products, game weights 1.00
- [ ] Seed is deterministic

**Needs from developer:** none.
**Do not touch:** real customer data; seed data must be fictional.
**Priority:** P1.

Child tasks: schema with constraints/indexes; deterministic seed script.

---

## [API][P1] Express REST API and session auth
**Goal:** Typed REST API — the only component touching SQL.

**Evidence:** README lists ~17 endpoints. No server code exists yet.

**Acceptance criteria:**
- [ ] Express bootstrap, JSON body parsing, validation, consistent error format
- [ ] scrypt password hashes and random session tokens stored in SQLite
- [ ] Roles admin/manager, protected routes, `GET /api/health`
- [ ] Unauthenticated calls rejected; seeded admin can log in

**Needs from developer:** none.
**Do not touch:** auth secrets in git; credentials must be seeded/documented only.
**Priority:** P1.

Child tasks: bootstrap + middleware + errors; session auth + role guards.

---

## [Orders][P2] Orders, customers and products (заявки)
**Goal:** Demonstrate заявки, statuses, users and inventory.

**Evidence:** Requirements list business processes: requests, statuses, users, reports, integrations, admin panels.

**Acceptance criteria:**
- [ ] Status workflow new → confirmed → packed → shipped → delivered, plus cancelled
- [ ] Illegal transitions rejected; every change recorded in order_events
- [ ] Customers and products CRUD; stock updates reflected in the game
- [ ] Filters on list endpoints

**Needs from developer:** none.
**Do not touch:** external payment/shipping services.
**Priority:** P2.

Child tasks: orders CRUD + workflow + audit; customers/products endpoints.

---

## [Engine][P1] Adaptive game engine (challenge #5)
**Goal:** Playable stall → chain simulation with observable adaptation.

**Evidence:** Four weights start at 1.00; hidden truths are 1.45 / 0.85 / 0.95 / 1.15. Update rule `w += 0.18 * (ln observed − ln predicted) * feature`, clamped [0,3].

**Acceptance criteria:**
- [ ] Day simulation: price/restock/marketing → demand, sales, cash, reputation, profit
- [ ] Online gradient learning for all four weights + persistence of deltas
- [ ] Automation: −8% overhead and +5% latent demand per level
- [ ] Expansion: cash ≥ 4500, reputation ≥ 62, every third day, max 5 boutiques
- [ ] Reset restores day 0 and all weights to 1.00

**Needs from developer:** none.
**Do not touch:** the adaptive rule without updating README and tests.
**Priority:** P1 — this is the core challenge requirement.

Child tasks: pure day simulation + finance rules; adaptive weights + automation + reset.

---

## [UI][P2] Next.js admin panel
**Goal:** Polished responsive UI where every action is understandable.

**Evidence:** "Reviewer must understand what happens after each action" and "product for my profile".

**Acceptance criteria:**
- [ ] App Router layout, Paris Chic inspired design system, typed API client
- [ ] Dashboard: KPIs, last-day outcome, predicted vs observed chart
- [ ] Orders: table, filters, status actions, audit history
- [ ] Customers and products pages
- [ ] Admin: weights initial/current/truth, deltas, reset button
- [ ] Login page with clear errors

**Needs from developer:** design direction optional; default is cream/charcoal/gold serif.
**Do not touch:** paid UI kits or font services.
**Priority:** P2.

Child tasks: layout + design system + API client; dashboard + orders + catalog + adaptation pages.

---

## [Reports][P3] Reports and integrations
**Goal:** SQL-backed reports and local integrations.

**Evidence:** Requirements mention reports and integrations; challenge requires showing which data changed behaviour.

**Acceptance criteria:**
- [ ] Report endpoints: revenue by day, orders by status, top products, model error over time
- [ ] SVG charts, no chart library
- [ ] CSV import/export of orders
- [ ] Local webhook endpoint with logged events

**Needs from developer:** none.
**Do not touch:** real external webhook endpoints by default.
**Priority:** P3.

Child tasks: report endpoints + SVG charts; CSV + webhook log.

---

## [Docs][P2] Verification and portfolio packaging
**Goal:** Prove it works and make it reviewable for a profile.

**Acceptance criteria:**
- [ ] Engine unit tests + HTTP integration tests; `npm test` and `npm run typecheck` pass
- [ ] README final: run, verify, data, logic, services, limits, adaptation signals, reset
- [ ] `docs/AI_WORKLOG.md` with readable prompts and tool outputs
- [ ] Screenshots of main screens committed
- [ ] No keys, tokens or personal data in the repository

**Needs from developer:** none.
**Do not touch:** real credentials in the work log.
**Priority:** P2 — required for the review.

Child tasks: engine + HTTP tests; README final + AI work log + screenshots.