import { Server } from 'http';
import app from './app';
import { env } from './config/env';
import { sequelize } from './config/db';
import { seedDemoData } from './bootstrap/seed';
import uploadService from './services/upload.service';

const sleep = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });

export async function connectWithRetry(attempts = 30, delayMs = 2000): Promise<void> {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      await sequelize.authenticate();
      return;
    } catch (error) {
      console.warn(
        `Database is not ready (attempt ${attempt}/${attempts}): ${(error as Error).message}`,
      );
      if (attempt === attempts) throw error;
      await sleep(delayMs);
    }
  }
}

export async function start(): Promise<Server> {
  await connectWithRetry(env.dbDialect === 'sqlite' ? 1 : 30);
  // Tables are created from Sequelize models; no manual SQL is used.
  await sequelize.sync();
  await uploadService.ensureDirectory();
  await seedDemoData();

  const server = app.listen(env.port, env.host);
  await new Promise<void>((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const address = server.address();
  const actualPort = typeof address === 'object' && address ? address.port : env.port;
  console.log(`Online Store API is listening on http://${env.host}:${actualPort}`);

  let shuttingDown = false;
  const shutdown = (signal: string): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} received, shutting down`);
    server.close(() => {
      void sequelize
        .close()
        .then(() => {
          process.exitCode = 0;
        })
        .catch(() => {
          process.exitCode = 1;
        });
    });
    setTimeout(() => {
      console.error('Graceful shutdown timed out, closing remaining connections');
      server.closeAllConnections();
      process.exit(1);
    }, 10_000).unref();
  };
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
  return server;
}

if (require.main === module) {
  start().catch((error) => {
    console.error('Failed to start the application:', error);
    process.exit(1);
  });
}
