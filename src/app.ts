import express, { type Express } from 'express';
import { eventsRouter } from './routes/events.js';
import { healthRouter } from './routes/health.js';

export function createApp(): Express {
  const app = express();
  app.use(express.json());
  app.use(healthRouter);
  app.use(eventsRouter);
  return app;
}
