import { Router } from 'express';
import { z } from 'zod';
import { createEvent } from '../api/create-event.js';
import type { EnqueueDeliveries } from '../queue.js';

const eventSchema = z.object({
  type: z.string().min(1),
  payload: z.record(z.string(), z.unknown()),
});

export function eventsRouter(enqueueDeliveries: EnqueueDeliveries): Router {
  const router = Router();

  router.post('/events', async (req, res) => {
    const result = eventSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({ error: z.prettifyError(result.error) });
      return;
    }

    const { eventId, deliveryIds } = await createEvent(result.data);

    // The event is already stored, so it is accepted even if queueing fails.
    // Its deliveries then stay pending until something queues them again.
    try {
      await enqueueDeliveries(deliveryIds);
    } catch (error) {
      console.error(`Could not queue deliveries for event ${eventId}`, error);
    }

    res.status(202).json({ id: eventId });
  });

  return router;
}
