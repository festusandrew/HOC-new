import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env, getProductionConfigErrors } from './config/env.js';

async function bootstrap() {
  if (env.isProd) {
    const configErrors = getProductionConfigErrors();
    if (configErrors.length) {
      throw new Error(`Invalid production configuration:\n- ${configErrors.join('\n- ')}`);
    }
  }

  const databaseConnected = await connectDB();
  if (env.isProd && !databaseConnected) {
    throw new Error('Production startup requires a successful MongoDB connection.');
  }
  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[API] House of Colors backend listening on http://localhost:${env.port}`);
    console.log(`[API] Health check: http://localhost:${env.port}/api/health`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[API] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('[API] Fatal startup error:', err);
  process.exit(1);
});
