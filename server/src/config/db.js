import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;

/**
 * Connects Mongoose to MongoDB.
 * Uses MONGODB_URI when provided, or falls back to mongodb-memory-server
 * when USE_IN_MEMORY_DB is enabled (convenient for local evaluation and tests).
 */
export async function connectDatabase(overrideUri) {
  if (mongoose.connection.readyState === 1) {
    return { mode: memoryServer ? 'memory' : 'external', uri: mongoose.connection.host };
  }

  mongoose.set('strictQuery', true);

  let uri = overrideUri || env.mongoUri;
  let mode = 'external';

  if (!uri && env.useInMemoryDb) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({
      instance: { dbName: 'applyledger' },
    });
    uri = memoryServer.getUri();
    mode = 'memory';
    console.warn(
      '[db] MONGODB_URI is not set — running with embedded in-memory MongoDB (data resets on restart).'
    );
  }

  if (!uri) {
    throw new Error(
      'MONGODB_URI is required. Set MONGODB_URI in server/.env or enable USE_IN_MEMORY_DB=true for local development.'
    );
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
  });

  console.log(`[db] Connected to MongoDB (${mode}) -> ${mongoose.connection.name}`);
  return { mode, uri };
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
