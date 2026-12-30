import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'campusconnect',
    fallbackSqlite: process.env.DB_FALLBACK_SQLITE !== 'false',
  },
  jwtSecret:
    process.env.JWT_SECRET || 'campusconnect_dev_jwt_secret_change_me_in_production_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  qrSigningSecret:
    process.env.QR_SIGNING_SECRET || 'campusconnect_dev_qr_secret_change_me_in_production_2026',
  college: {
    name: process.env.COLLEGE_NAME || 'Apex Institute of Technology',
    shortName: process.env.COLLEGE_SHORT_NAME || 'AIT',
    location: process.env.COLLEGE_LOCATION || 'Bengaluru, India',
    principalName: process.env.PRINCIPAL_NAME || 'Dr. Rajeshwari Nair',
  },
};
