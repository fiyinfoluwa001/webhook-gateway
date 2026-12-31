import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { getPool } from '../src/db.js';
import { createDeliveryQueue, deliveryEnqueuer } from '../src/queue.js';
import { createRedisConnection } from '../src/redis.js';
import { startDeliveryWorker } from '../src/worker/worker.js';
import { addEndpoint, getDelivery, resetDb } from './helpers/db.js';
import { startReceiver, type TestReceiver } from './helpers/receiver.js';

// A queue of its own, so a worker you run locally does not take these jobs.
const queueName = `test-deliveries-${randomUUID()}`;
const redis = createRedisConnection();
const queue = createDeliveryQueue(redis, queueName);
const worker = startDeliveryWorker(redis, queueName);
let receiver: TestReceiver;

beforeAll(async () => {
  await resetDb();
  receiver = await startReceiver();
});

afterAll(async () => {
  await worker.close();
  await queue.obliterate({ force: true });
  await queue.close();
  await redis.quit();
  await receiver.close();
  await getPool().end();
});

test('an accepted event is delivered by the worker through the queue', async () => {
  await addEndpoint(receiver.url, ['payment.succeeded']);
  const app = createApp({ enqueueDeliveries: deliveryEnqueuer(queue) });

  const response = await request(app)
    .post('/events')
    .send({ type: 'payment.succeeded', payload: { amount: 5000 } });
  expect(response.status).toBe(202);

  const { rows } = await getPool().query<{ id: string }>(
    'SELECT id FROM deliveries WHERE event_id = $1',
    [response.body.id],
  );
  await vi.waitFor(
    async () => {
      expect(await getDelivery(rows[0]!.id)).toEqual({
        status: 'delivered',
        attempt_count: 1,
      });
    },
    { timeout: 5000, interval: 50 },
  );
  expect(receiver.received).toEqual([
    {
      id: response.body.id,
      type: 'payment.succeeded',
      payload: { amount: 5000 },
    },
  ]);
});
