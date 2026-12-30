import { pool } from '../config/db.js';
import { seedDatabase } from './seedData.js';

async function runSeed() {
  const conn = await pool.getConnection();
  try {
    await seedDatabase(conn);
  } finally {
    conn.release();
    await pool.end();
  }
}

runSeed().catch((err) => {
  console.error('Seeding failed:', err.message);
  process.exit(1);
});
