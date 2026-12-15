# SQLite crash course (learn by doing)

Short sentences, plain English. Read this while looking at `apps/api/src/db.ts`.

## The 10 ideas you need

| Idea | Simple meaning | Our project |
| --- | --- | --- |
| Database | A set of organized spreadsheets | one file: `apps/api/data/boutique.db` |
| Table | One spreadsheet | `orders`, `products`, `users` |
| Row | One line in the sheet | one order |
| Column | One field in the line | `status`, `price`, `created_at` |
| Primary key | Unique ID for a row | `id` — never repeats |
| Foreign key | A column that points to another table | `orders.customer_id` → `customers.id` |
| SQL | The language for asking the database | `SELECT * FROM orders` |
| Index | A book index: faster lookup | `orders(status)` |
| Transaction | All steps succeed, or none do | status change + audit event |
| Seed | Fake starting data | admin, customers, products, game state |

## The four SQL verbs

```sql
SELECT * FROM orders WHERE status = 'new';              -- read
INSERT INTO orders (customer_id, product_id, qty) VALUES (1, 2, 3); -- create
UPDATE orders SET status = 'confirmed' WHERE id = 5;    -- change
DELETE FROM orders WHERE id = 5;                        -- remove
```

You will write these inside TypeScript, not by hand in a terminal — but knowing them makes the code readable.

## Why a database and not a JSON file?

A JSON file is fine for one user and tiny data. A database gives you:
- rules (a status cannot be arbitrary text),
- links between tables (an order belongs to a customer),
- fast questions across thousands of rows (reports),
- safety when two actions happen at once (transactions).

## Our tables, in one sentence each

- `users` — staff who log in (admin / manager).
- `sessions` — login tokens, so you stay logged in.
- `customers` — people who place orders.
- `products` — items with cost, price and stock.
- `orders` — the заявки: who, what, how many, at which price, current status.
- `order_events` — audit trail: every status change with time and actor.
- `game_state` — one row: day, cash, reputation, stores, automation, learned weights (JSON).
- `game_days` — history: one row per simulated day.
- `adaptation_log` — one row per weight change: what data changed the model.
- `integrations` — CSV and webhook events.
- `settings` — key/value config (learning rate, thresholds).

## Relationships to remember

```
customers 1 ──── * orders * ──── 1 products
users     1 ──── * order_events * ──── 1 orders
```

One customer has many orders. One order has many events. This is why we need foreign keys.

## Lesson order

1. **Lesson 1 (now):** create the file, write the schema, seed fake data, run a few `SELECT`s.
2. **Lesson 2:** the Express API reads with `SELECT` and writes with `INSERT`/`UPDATE`.
3. **Lesson 3:** reports use `JOIN` and `GROUP BY` to combine tables.
4. **Lesson 4:** a status change uses a transaction so the order and its audit event always agree.

## Safety rules for this repository

- Never commit the `.db` file (it is in `.gitignore`).
- Never put real personal data in the seed — use invented names.
- Passwords are hashed with `scrypt`, never stored as plain text.
- Deleting `apps/api/data/boutique.db` is a full reset; `npm run seed` recreates it.