import path from 'path';
import dotenv from 'dotenv';

dotenv.config({
  path: path.resolve(process.cwd(), process.env.NODE_ENV === 'test' ? '.env.test' : '.env'),
});

function required(name: keyof NodeJS.ProcessEnv): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Environment variable ${String(name)} is required. Copy .env.example to .env and fill in the values.`,
    );
  }
  return value;
}

function positiveInteger(name: string, fallback: number): number {
  const raw = process.env[name as keyof NodeJS.ProcessEnv];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`Environment variable ${name} must be a positive integer`);
  }
  return value;
}

const nodeEnv = process.env.NODE_ENV || 'development';
const port = process.env.PORT ? Number(process.env.PORT) : 3000;
if (!Number.isSafeInteger(port) || port < 0 || port > 65535) {
  throw new Error('Environment variable PORT must be an integer from 0 to 65535');
}
const host = process.env.HOST || '0.0.0.0';
const dbDialect = (process.env.DB_DIALECT || 'mysql').toLowerCase();
if (dbDialect !== 'mysql' && dbDialect !== 'sqlite') {
  throw new Error('DB_DIALECT must be either "mysql" or "sqlite"');
}

export const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port,
  host,
  appUrl: (
    process.env.APP_URL || `http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`
  ).replace(/\/+$/, ''),
  uploadDir: path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads'),
  uploadMaxBytes: positiveInteger('UPLOAD_MAX_BYTES', 5 * 1024 * 1024),
  privateKey: required('PRIVATEKEY'),
  resetPasswordKey: required('RESET_PASSWORD_KEY'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '10h',
  dbDialect,
  dbStorage: process.env.DB_STORAGE || ':memory:',
  dbName: process.env.DB_NAME || 'online_store',
  dbUser: process.env.DB_USER || 'online_store',
  dbPassword: process.env.DB_PASSWORD || 'online_store',
  dbHost: process.env.DB_HOST || '127.0.0.1',
  dbPort: positiveInteger('DB_PORT', 3306),
  smtpHost: process.env.SMTP_HOST?.trim() || undefined,
  smtpPort: positiveInteger('SMTP_PORT', 1025),
  smtpUser: process.env.SMTP_USER || undefined,
  smtpPassword: process.env.SMTP_PASSWORD || '',
  smtpFrom: process.env.SMTP_FROM || 'Online Store <no-reply@online-store.local>',
  seedDemo: process.env.SEED_DEMO === 'true',
  adminEmail: process.env.ADMIN_EMAIL?.trim().toLowerCase() || undefined,
  adminPassword: process.env.ADMIN_PASSWORD || undefined,
  adminFirstName: process.env.ADMIN_FIRST_NAME || 'Store',
  adminLastName: process.env.ADMIN_LAST_NAME || 'Admin',
} as const;

export type AppEnv = typeof env;
