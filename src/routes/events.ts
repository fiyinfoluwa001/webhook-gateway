import { Router } from 'express';
import { z } from 'zod';
import { createEvent } from '../api/create-event.js';

const eventSchema = z.object({
  type: z.string().min(1),
  payload: z.record(z.string(), z.unknown()),
});

export const eventsRouter = Router();

eventsRouter.post('/events', async (req, res) => {
  const result = eventSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: z.prettifyError(result.error) });
    return;
  }

  const id = await createEvent(result.data);
  res.status(202).json({ id });
});
