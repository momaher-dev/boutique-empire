# TODO — Boutique Empire

Actionable checklist mirroring [docs/ISSUES.md](docs/ISSUES.md). Tick items as they land; each epic maps to one issue in the plan.

## Foundation (P1)
- [ ] Root `package.json` with npm workspaces (`apps/api`, `apps/web`)
- [ ] Shared strict `tsconfig.base.json` + per-workspace configs
- [ ] Scripts: `dev`, `build`, `test`, `typecheck`, `seed`
- [ ] `npm install` works with free packages only

## Database (P1)
- [ ] SQLite schema: users, sessions, customers, products, orders, order_events, game_state, game_days, adaptation_log, integrations, settings
- [ ] Foreign keys, indexes, constraints
- [ ] Deterministic `npm run seed` with admin + sample data

## API & auth (P1)
- [ ] Express bootstrap, validation, consistent errors
- [ ] scrypt + session tokens in SQLite
- [ ] Roles admin/manager, protected routes
- [ ] `GET /api/health`

## Business processes (P2)
- [ ] Orders CRUD with status workflow + audit events
- [ ] Customers and products endpoints
- [ ] Filters on list endpoints

## Adaptive game engine (P1)
- [ ] Day simulation: price / restock / marketing → demand, sales, cash, reputation, profit
- [ ] Four weights, gradient update, clamp [0,3], persistence
- [ ] Automation: −8% overhead, +5% demand per level
- [ ] Expansion rule and reset to weights 1.00

## Next.js UI (P2)
- [ ] Layout, design system, typed API client
- [ ] Dashboard with KPIs and predicted vs observed chart
- [ ] Orders, customers, products pages
- [ ] Admin weights panel + reset
- [ ] Login page

## Reports & integrations (P3)
- [ ] SQL report endpoints + SVG charts
- [ ] CSV import/export
- [ ] Webhook event log

## Verification & portfolio (P2)
- [ ] Engine + HTTP integration tests
- [ ] `npm test` and `npm run typecheck` pass
- [ ] README finalised
- [ ] `docs/AI_WORKLOG.md`
- [ ] Screenshots committed
- [ ] Native GitHub Issues created once token has Issues write permission