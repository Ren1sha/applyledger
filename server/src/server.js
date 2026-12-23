import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { ensureDemoAccountSeeded } from './scripts/seed.js';

async function bootstrap() {
  await connectDatabase();

  if (env.seedDemoOnStart) {
    await ensureDemoAccountSeeded();
    console.log('[seed] Demo workspace verified (demo@applyledger.dev / DemoPass123!).');
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[api] ApplyLedger server listening on http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[api] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 5000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((error) => {
  console.error('[api] Fatal startup error:', error);
  process.exit(1);
});
