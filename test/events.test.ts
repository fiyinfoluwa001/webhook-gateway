import request from 'supertest';
import { afterAll, beforeEach, expect, test } from 'vitest';
import { createApp } from '../src/app.js';
import { getPool } from '../src/db.js';
import { addEndpoint, resetDb } from './helpers/db.js';

// Records what the route asks to queue, instead of using Redis.
let queued: string[][] = [];
let failQueueing = false;
const app = createApp({
  enqueueDeliveries: async (deliveryIds) => {
    if (failQueueing) throw new Error('Redis is down');
    queued.push(deliveryIds);
  },
});

beforeEach(async () => {
  await resetDb();
  queued = [];
  failQueueing = false;
});

afterAll(async () => {
  await getPool().end();
});

test('creates one delivery per subscribed endpoint', async () => {
  const a = await addEndpoint('http://a.test', ['payment.succeeded']);
  const b = await addEndpoint('http://b.test', ['payment.succeeded']);
  await addEndpoint('http://c.test', ['payment.failed']);

  const response = await request(app)
    .post('/events')
    .send({ type: 'payment.succeeded', payload: { amount: 5000 } });

  expect(response.status).toBe(202);

  const events = await getPool().query('SELECT id FROM events');
  expect(events.rows).toEqual([{ id: response.body.id }]);

  const deliveries = await getPool().query(
    'SELECT id, event_id, endpoint_id, status, attempt_count FROM deliveries',
  );
  const expected = {
    event_id: response.body.id,
    status: 'pending',
    attempt_count: 0,
  };
  expect(deliveries.rows).toHaveLength(2);
  expect(deliveries.rows).toEqual(
    expect.arrayContaining([
      { ...expected, id: expect.any(String), endpoint_id: a },
      { ...expected, id: expect.any(String), endpoint_id: b },
    ]),
  );

  // Every saved delivery is queued, in one call.
  const ids = deliveries.rows.map((row) => row.id as string);
  expect(queued).toHaveLength(1);
  expect(queued[0]!.toSorted()).toEqual(ids.toSorted());
});

test('the event is still accepted when queueing fails', async () => {
  await addEndpoint('http://a.test', ['payment.succeeded']);
  failQueueing = true;

  const response = await request(app)
    .post('/events')
    .send({ type: 'payment.succeeded', payload: {} });

  expect(response.status).toBe(202);
  const deliveries = await getPool().query(
    'SELECT status FROM deliveries WHERE event_id = $1',
    [response.body.id],
  );
  expect(deliveries.rows).toEqual([{ status: 'pending' }]);
});

test('saves an event with no subscribers and creates no deliveries', async () => {
  await addEndpoint('http://c.test', ['payment.failed']);

  const response = await request(app)
    .post('/events')
    .send({ type: 'payment.succeeded', payload: {} });

  expect(response.status).toBe(202);
  const events = await getPool().query('SELECT id FROM events');
  expect(events.rows).toHaveLength(1);
  const deliveries = await getPool().query('SELECT id FROM deliveries');
  expect(deliveries.rows).toHaveLength(0);
});

test('rejects an invalid event and saves nothing', async () => {
  const response = await request(app).post('/events').send({ payload: {} });

  expect(response.status).toBe(400);
  const events = await getPool().query('SELECT id FROM events');
  expect(events.rows).toHaveLength(0);
});
