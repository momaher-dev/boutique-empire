import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

// The database is ONE local file. `mkdirSync` makes sure its folder exists.
const here = dirname(fileURLToPath(import.meta.url));
export const DB_PATH = join(here, '..', 'data', 'boutique.db');
mkdirSync(dirname(DB_PATH), { recursive: true });

export const db = new Database(DB_PATH);

// Foreign keys = "an order must point to a real customer". SQLite needs this ON.
db.pragma('foreign_keys = ON');
// WAL = safer writes, better for a small app with several readers.
db.pragma('journal_mode = WAL');

// Scrypt turns a plain password into a fixed-length hash.
// We store "salt:hash", never the password itself.
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hex] = stored.split(':');
  if (!salt || !hex) return false;
  const expected = Buffer.from(hex, 'hex');
  const actual = scryptSync(password, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

// SCHEMA = the structure of every spreadsheet. `CREATE TABLE IF NOT EXISTS`
// means "make it only if it is missing", so running twice is safe.
export function initDb(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'manager')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      segment TEXT NOT NULL DEFAULT 'regular',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      cost INTEGER NOT NULL CHECK (cost >= 0),
      price INTEGER NOT NULL CHECK (price >= 0),
      stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0)
    );

    -- CHECK is a rule: SQLite rejects any status outside this list.
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      product_id INTEGER NOT NULL REFERENCES products(id),
      qty INTEGER NOT NULL CHECK (qty > 0),
      unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
      status TEXT NOT NULL CHECK (status IN
        ('new', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled')),
      day INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Audit trail: one extra row for every status change.
    CREATE TABLE IF NOT EXISTS order_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      from_status TEXT,
      to_status TEXT NOT NULL,
      actor_id INTEGER REFERENCES users(id),
      note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Singleton row: id is always 1. The model column holds JSON of 4 weights.
    CREATE TABLE IF NOT EXISTS game_state (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      day INTEGER NOT NULL DEFAULT 0,
      cash REAL NOT NULL DEFAULT 2500,
      inventory INTEGER NOT NULL DEFAULT 0,
      reputation REAL NOT NULL DEFAULT 50,
      stores INTEGER NOT NULL DEFAULT 1,
      automation INTEGER NOT NULL DEFAULT 0,
      total_revenue REAL NOT NULL DEFAULT 0,
      total_cost REAL NOT NULL DEFAULT 0,
      total_profit REAL NOT NULL DEFAULT 0,
      model TEXT NOT NULL,
      observations INTEGER NOT NULL DEFAULT 0,
      seed INTEGER NOT NULL DEFAULT 20260628
    );

    CREATE TABLE IF NOT EXISTS game_days (
      day INTEGER PRIMARY KEY,
      decision TEXT NOT NULL,
      context TEXT NOT NULL,
      demand TEXT NOT NULL,
      finance TEXT NOT NULL,
      model TEXT NOT NULL,
      weight_deltas TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS adaptation_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      day INTEGER NOT NULL,
      factor TEXT NOT NULL,
      before REAL NOT NULL,
      after REAL NOT NULL,
      signal TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS integrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK (type IN ('csv_import', 'csv_export', 'webhook')),
      direction TEXT NOT NULL CHECK (direction IN ('in', 'out')),
      payload TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'ok',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    -- INDEX = a lookup shortcut. Reports filter orders by status often.
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_events_order ON order_events(order_id);
    CREATE INDEX IF NOT EXISTS idx_days_day ON game_days(day);
  `);
}

// SEED = invented starting data so the app is never empty.
// A transaction means: all inserts succeed, or none of them do.
export function seedDb(): void {
  initDb();
  const seed = db.transaction(() => {
    for (const table of ['sessions', 'order_events', 'orders', 'adaptation_log',
                         'game_days', 'integrations', 'products', 'customers',
                         'users', 'game_state', 'settings']) {
      db.prepare(`DELETE FROM ${table}`).run();
    }
    // DELETE keeps AUTOINCREMENT counters, so reset them too for determinism.
    db.exec(`DELETE FROM sqlite_sequence WHERE name IN
      ('users','customers','products','orders','order_events','adaptation_log','integrations')`);

    const addUser = db.prepare(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)');
    // Fixed salts here only because seed data must be deterministic.
    addUser.run('Amina Rahman', 'admin@boutique.local',
      `${'seed-admin-salt'}:${scryptSync('admin123', 'seed-admin-salt', 64).toString('hex')}`, 'admin');
    addUser.run('Manager', 'manager@boutique.local',
      `${'seed-manager-salt'}:${scryptSync('manager123', 'seed-manager-salt', 64).toString('hex')}`, 'manager');

    const addCustomer = db.prepare(
      'INSERT INTO customers (name, email, segment) VALUES (?, ?, ?)');
    const customers = [
      ['Lea Martin', 'lea@example.test', 'vip'],
      ['Yassine Ali', 'yassine@example.test', 'regular'],
      ['Clara Dupont', 'clara@example.test', 'regular'],
      ['Nour Salem', 'nour@example.test', 'new'],
      ['Sofia Karim', 'sofia@example.test', 'vip']
    ];
    customers.forEach(c => addCustomer.run(...(c as [string, string, string])));

    const addProduct = db.prepare(
      'INSERT INTO products (sku, name, cost, price, stock) VALUES (?, ?, ?, ?, ?)');
    const products = [
      ['PAR-001', 'Silk Blouse', 90, 220, 18],
      ['PAR-002', 'Wool Coat', 180, 420, 8],
      ['PAR-003', 'Leather Bag', 140, 340, 12],
      ['PAR-004', 'Linen Dress', 80, 200, 20],
      ['PAR-005', 'Cashmere Scarf', 60, 160, 25],
      ['PAR-006', 'Tailored Trousers', 100, 260, 14]
    ];
    products.forEach(p => addProduct.run(...(p as [string, string, number, number, number])));

    const addOrder = db.prepare(
      `INSERT INTO orders (customer_id, product_id, qty, unit_price, status, day)
       VALUES (?, ?, ?, ?, ?, 0)`);
    const addEvent = db.prepare(
      `INSERT INTO order_events (order_id, from_status, to_status, actor_id, note)
       VALUES (?, ?, ?, ?, ?)`);
    const statuses = ['new', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'] as const;
    statuses.forEach((status, i) => {
      const info = addOrder.run((i % 5) + 1, (i % 6) + 1, (i % 3) + 1, 220, status);
      const id = Number(info.lastInsertRowid);
      addEvent.run(id, null, 'new', 1, 'Order created by seed');
      if (status !== 'new') addEvent.run(id, 'new', status, 1, 'Seed history');
    });

    const model = {
      priceElasticity: 1, marketingEffect: 1, reputationEffect: 1, trendEffect: 1
    };
    db.prepare(`INSERT INTO game_state (id, model) VALUES (1, ?)`)
      .run(JSON.stringify(model));

    const addSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
    const settings: Record<string, string> = {
      learning_rate: '0.18',
      reference_price: '200',
      unit_cost: '90',
      overhead_per_store: '350',
      expansion_cash: '4500',
      expansion_reputation: '62',
      max_stores: '5',
      automation_overhead_cut: '0.08',
      automation_demand_boost: '0.05'
    };
    Object.entries(settings).forEach(([k, v]) => addSetting.run(k, v));
  });
  seed();
}

// A tiny example SELECT, used by seed.ts to prove the DB works.
export function countRows(table: string): number {
  // table names are internal constants only, never user input.
  const row = db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number };
  return row.n;
}