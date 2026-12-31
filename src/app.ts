import express, { type Express } from 'express';
import type { EnqueueDeliveries } from './queue.js';
import { eventsRouter } from './routes/events.js';
import { healthRouter } from './routes/health.js';

export interface AppDeps {
  enqueueDeliveries: EnqueueDeliveries;
}

export function createApp(deps: AppDeps): Express {
  const app = express();
  app.use(express.json());
  app.use(healthRouter);
  app.use(eventsRouter(deps.enqueueDeliveries));
  return app;
}
