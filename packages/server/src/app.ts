import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import type { Repository } from './db/repository';
import { errorHandler, notFound } from './middleware/errors';
import { formsRouter } from './routes/forms';

export interface AppOptions {
  corsOrigins?: string[];
  /** Directory with the built client. Served with an SPA fallback when present. */
  clientDist?: string;
}

export function createApp(repo: Repository, options: AppOptions = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(compression());
  app.use(cors({ origin: options.corsOrigins?.length ? options.corsOrigins : false }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, storage: repo.kind });
  });
  app.use('/api/forms', formsRouter(repo));
  app.use('/api', notFound);

  const clientDist = options.clientDist ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
  if (existsSync(path.join(clientDist, 'index.html'))) {
    app.use(express.static(clientDist, { index: false, maxAge: '1y', immutable: true }));
    app.get('/{*splat}', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
