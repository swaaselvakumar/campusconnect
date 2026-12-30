import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { initializeDatabase, testDatabaseConnection, getDatabaseDriver } from './config/db.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/auth.routes.js';
import departmentRoutes from './routes/department.routes.js';
import eventRoutes from './routes/event.routes.js';
import registrationRoutes from './routes/registration.routes.js';
import attendanceRoutes from './routes/attendance.routes.js';
import certificateRoutes from './routes/certificate.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: [env.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  message: { error: 'Too many authentication attempts. Please try again later.' },
});

app.get('/', (_req, res) => {
  res.json({
    service: 'CampusConnect API',
    status: 'ok',
    databaseDriver: getDatabaseDriver(),
    frontend: env.clientUrl,
    health: '/api/health',
    endpoints: {
      auth: '/api/auth',
      departments: '/api/departments',
      events: '/api/events',
      registrations: '/api/registrations',
      attendance: '/api/attendance',
      certificates: '/api/certificates',
      dashboard: '/api/dashboard',
    },
  });
});

app.get('/api/health', async (_req, res) => {
  const db = await testDatabaseConnection();
  res.status(db.connected ? 200 : 503).json({
    service: 'CampusConnect API',
    status: db.connected ? 'ok' : 'degraded',
    database: db.connected ? 'connected' : 'disconnected',
    driver: db.driver,
    note: db.note || null,
    mysqlError: db.mysqlError || db.error || null,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/registrations', registrationRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  const db = await initializeDatabase();
  app.listen(env.port, () => {
    console.log(`\n🚀 CampusConnect API server running on http://localhost:${env.port}`);
    if (db.driver === 'mysql' && db.connected) {
      console.log(`✅ Connected to MySQL database "${env.db.database}" at ${env.db.host}:${env.db.port}`);
    } else if (db.driver === 'sqlite' && db.connected) {
      console.log(`✅ Database ready (embedded SQLite fallback): ${db.sqliteFile}`);
      console.log(`ℹ️  MySQL (${env.db.host}:${env.db.port}) was offline (${db.mysqlError}). Start MySQL anytime to switch automatically.`);
    } else {
      console.warn(`⚠️  Database not connected: ${db.error}`);
    }
  });
}

startServer();
