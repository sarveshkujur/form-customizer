import { createApp } from './app';
import { config } from './config';
import { createMemoryRepository } from './db/memory';
import { createMongoRepository } from './db/mongo';
import type { Repository } from './db/repository';

async function main() {
  let repo: Repository;
  if (config.mongoUri) {
    repo = await createMongoRepository(config.mongoUri, config.mongoDb);
    console.log(`✔ Connected to MongoDB (db: ${config.mongoDb})`);
  } else {
    repo = createMemoryRepository();
    console.warn('⚠ MONGODB_URI is not set — using an in-memory store. Data will be lost on restart.');
  }

  const app = createApp(repo, { corsOrigins: config.corsOrigins });
  const server = app.listen(config.port, () => {
    console.log(`✔ Formsmith API listening on http://localhost:${config.port}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`\n${signal} received, shutting down…`);
    server.close();
    await repo.close();
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
