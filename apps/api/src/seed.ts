import { initDb, seedDb, countRows, DB_PATH } from './db.js';

initDb();
seedDb();

console.log('Seeded database:', DB_PATH);
for (const table of ['users', 'customers', 'products', 'orders', 'order_events', 'game_state', 'settings']) {
  console.log(`  ${table.padEnd(14)} ${countRows(table)} rows`);
}
console.log('\nLogin: admin@boutique.local / admin123  (manager@boutique.local / manager123)');