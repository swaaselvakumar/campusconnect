import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { env } from '../config/env.js';
import { seedDatabase } from './seedData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function init() {
  console.log(`Connecting to MySQL at ${env.db.host}:${env.db.port} as ${env.db.user}...`);

  const conn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
  });

  try {
    const schemaPath = path.resolve(__dirname, '../../../database/schema.sql');
    const schemaSql = await fs.readFile(schemaPath, 'utf8');

    console.log('Applying database schema from database/schema.sql...');
    await conn.query(schemaSql);

    await conn.changeUser({ database: env.db.database });
    await seedDatabase(conn);

    console.log(`\nCampusConnect database "${env.db.database}" is ready!`);
  } finally {
    await conn.end();
  }
}

init().catch((err) => {
  console.error('Database initialization failed:', err.message);
  console.error(
    'Make sure MySQL is running and credentials in server/.env are correct before running db:init.'
  );
  process.exit(1);
});
