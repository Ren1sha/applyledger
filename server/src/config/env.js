import dotenv from 'dotenv';

dotenv.config();

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProd = NODE_ENV === 'production';

// Require an explicit secret in production; allow a deterministic fallback only for local dev/test.
const jwtSecret = process.env.JWT_SECRET || (isProd ? '' : 'applyledger-dev-only-secret-change-in-production');

if (isProd && jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be set to at least 32 characters in production.');
}

const rawOrigins = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

export const env = {
  nodeEnv: NODE_ENV,
  isProd,
  isTest: NODE_ENV === 'test',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI?.trim() || '',
  useInMemoryDb:
    process.env.USE_IN_MEMORY_DB === 'true' ||
    (!process.env.MONGODB_URI?.trim() && NODE_ENV !== 'production'),
  seedDemoOnStart:
    process.env.SEED_DEMO_ON_START !== undefined
      ? process.env.SEED_DEMO_ON_START === 'true'
      : NODE_ENV !== 'test',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigins: rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
