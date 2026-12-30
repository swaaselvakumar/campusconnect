import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { env } from './env.js';
import { SQLITE_SCHEMA_SQL } from '../db/sqliteSchema.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const mysqlPool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: 12,
  queueLimit: 0,
  connectTimeout: 2500,
  namedPlaceholders: false,
  dateStrings: ['DATE'],
  timezone: 'Z',
});

let activeDriver = 'mysql'; // 'mysql' | 'sqlite'
let sqliteDb = null;
let lastMysqlError = null;
let sqliteDbPath = null;

function sanitizeParams(params = []) {
  return params.map((v) => {
    if (v === undefined) return null;
    if (typeof v === 'boolean') return v ? 1 : 0;
    return v;
  });
}

function adaptSqlForSqlite(sql) {
  let out = sql;
  // Remove MySQL row-level locking
  out = out.replace(/\bFOR\s+UPDATE\b/gi, '');
  // Replace NOW() with SQLite datetime('now')
  out = out.replace(/\bNOW\(\)/gi, "datetime('now')");
  // Replace MySQL FIELD(u.role, 'admin', 'coordinator', 'student')
  out = out.replace(
    /FIELD\(\s*([a-zA-Z0-9_.]+)\s*,\s*'admin'\s*,\s*'coordinator'\s*,\s*'student'\s*\)/gi,
    "CASE $1 WHEN 'admin' THEN 1 WHEN 'coordinator' THEN 2 WHEN 'student' THEN 3 ELSE 4 END"
  );
  // Normalize double-quoted string literals used in status filters if any
  out = out.replace(/=\s*"([^"]+)"/g, "= '$1'");
  return out;
}

function isSelectLike(sql) {
  return /^\s*(SELECT|PRAGMA|WITH|SHOW)\b/i.test(sql);
}

function normalizeSqliteError(err) {
  if (err?.message && /UNIQUE constraint failed/i.test(err.message)) {
    err.code = 'ER_DUP_ENTRY';
  }
  return err;
}

function runSqliteExecute(sql, params = []) {
  try {
    const adapted = adaptSqlForSqlite(sql);
    const cleanParams = sanitizeParams(params);
    const stmt = sqliteDb.prepare(adapted);
    if (isSelectLike(adapted)) {
      const rows = stmt.all(...cleanParams);
      // Convert null-prototype rows from node:sqlite to plain objects
      const plain = rows.map((r) => ({ ...r }));
      return [plain, []];
    }
    const res = stmt.run(...cleanParams);
    return [
      {
        insertId: Number(res.lastInsertRowid ?? 0),
        affectedRows: Number(res.changes ?? 0),
      },
      [],
    ];
  } catch (err) {
    throw normalizeSqliteError(err);
  }
}

function createSqliteConnectionWrapper() {
  return {
    dialect: 'sqlite',
    async execute(sql, params = []) {
      return runSqliteExecute(sql, params);
    },
    async query(sql, params = []) {
      if (params && params.length > 0) return runSqliteExecute(sql, params);
      sqliteDb.exec(adaptSqlForSqlite(sql));
      return [[], []];
    },
    async beginTransaction() {
      sqliteDb.exec('BEGIN IMMEDIATE');
    },
    async commit() {
      sqliteDb.exec('COMMIT');
    },
    async rollback() {
      try {
        sqliteDb.exec('ROLLBACK');
      } catch {
        // Ignore if no active transaction
      }
    },
    release() {},
  };
}

export function getDatabaseDriver() {
  return activeDriver;
}

export function getDatabaseInfo() {
  return {
    driver: activeDriver,
    mysqlConfigured: `${env.db.host}:${env.db.port}/${env.db.database}`,
    mysqlError: lastMysqlError,
    sqliteFile: sqliteDbPath,
  };
}

async function ensureEventOrganizerColumns() {
  if (activeDriver === 'sqlite' && sqliteDb) {
    const [cols] = runSqliteExecute('PRAGMA table_info(events)');
    const names = new Set(cols.map((c) => c.name));
    if (!names.has('registration_open_date')) {
      sqliteDb.exec('ALTER TABLE events ADD COLUMN registration_open_date TEXT NULL');
    }
    if (!names.has('registration_instructions')) {
      sqliteDb.exec('ALTER TABLE events ADD COLUMN registration_instructions TEXT NULL');
    }
    return;
  }

  if (activeDriver === 'mysql') {
    const [cols] = await mysqlPool.execute(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'events'`,
      [env.db.database]
    );
    const names = new Set(cols.map((c) => c.COLUMN_NAME));
    if (!names.has('registration_open_date')) {
      await mysqlPool.execute(
        'ALTER TABLE events ADD COLUMN registration_open_date DATETIME NULL AFTER end_time'
      );
    }
    if (!names.has('registration_instructions')) {
      await mysqlPool.execute(
        'ALTER TABLE events ADD COLUMN registration_instructions TEXT NULL AFTER banner_url'
      );
    }
  }
}

export async function initializeDatabase() {
  // 1. Always try MySQL first (primary configured database)
  try {
    const conn = await mysqlPool.getConnection();
    await conn.ping();
    conn.release();
    activeDriver = 'mysql';
    lastMysqlError = null;
    await ensureEventOrganizerColumns();
    return {
      connected: true,
      driver: 'mysql',
      error: null,
    };
  } catch (err) {
    lastMysqlError = err.message || 'Unable to connect to MySQL';
  }

  // 2. If MySQL is unavailable and fallback is enabled, initialize embedded SQLite SQL database
  if (!env.db.fallbackSqlite) {
    return {
      connected: false,
      driver: 'mysql',
      error: lastMysqlError,
    };
  }

  const { DatabaseSync } = await import('node:sqlite');
  const dataDir = path.resolve(__dirname, '../../data');
  fs.mkdirSync(dataDir, { recursive: true });
  sqliteDbPath = path.join(dataDir, 'campusconnect.sqlite');

  sqliteDb = new DatabaseSync(sqliteDbPath);
  sqliteDb.exec(SQLITE_SCHEMA_SQL);
  activeDriver = 'sqlite';
  await ensureEventOrganizerColumns();

  // Seed default data automatically if departments, users, or events are missing
  const [{ deptCnt }] = runSqliteExecute('SELECT COUNT(*) AS deptCnt FROM departments')[0];
  const [{ userCnt }] = runSqliteExecute('SELECT COUNT(*) AS userCnt FROM users')[0];
  const [{ eventCnt }] = runSqliteExecute('SELECT COUNT(*) AS eventCnt FROM events')[0];
  if (Number(deptCnt) === 0 || Number(userCnt) === 0 || Number(eventCnt) === 0) {
    const { seedDatabase } = await import('../db/seedData.js');
    const conn = createSqliteConnectionWrapper();
    await seedDatabase(conn);
  }

  return {
    connected: true,
    driver: 'sqlite',
    mysqlError: lastMysqlError,
    sqliteFile: sqliteDbPath,
  };
}

export async function testDatabaseConnection() {
  if (activeDriver === 'sqlite' && sqliteDb) {
    try {
      sqliteDb.prepare('SELECT 1 AS ok').get();
      return {
        connected: true,
        driver: 'sqlite',
        note: 'Using persistent embedded SQL database while MySQL server is offline',
        mysqlError: lastMysqlError,
      };
    } catch (err) {
      return { connected: false, driver: 'sqlite', error: err.message };
    }
  }

  try {
    const conn = await mysqlPool.getConnection();
    await conn.ping();
    conn.release();
    return { connected: true, driver: 'mysql', error: null };
  } catch (err) {
    return { connected: false, driver: 'mysql', error: err.message || 'Unable to connect to MySQL' };
  }
}

export const pool = {
  async execute(sql, params = []) {
    if (activeDriver === 'sqlite' && sqliteDb) {
      return runSqliteExecute(sql, params);
    }
    return mysqlPool.execute(sql, params);
  },
  async getConnection() {
    if (activeDriver === 'sqlite' && sqliteDb) {
      return createSqliteConnectionWrapper();
    }
    const conn = await mysqlPool.getConnection();
    conn.dialect = 'mysql';
    return conn;
  },
  async end() {
    if (activeDriver === 'sqlite' && sqliteDb) {
      sqliteDb.close();
      sqliteDb = null;
      return;
    }
    return mysqlPool.end();
  },
};

export async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}
