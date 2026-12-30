import request from 'supertest';
import { afterAll, beforeEach, expect, test } from 'vitest';
import { createApp } from '../src/app.js';
import { getPool } from '../src/db.js';

const app = createApp();

// Empties these tables in the database DATABASE_URL points to.
beforeEach(async () => {
  await getPool().query('TRUNCATE deliveries, events, endpoints');
});

afterAll(async () => {
  await getPool().end();
});

async function addEndpoint(url: string, eventTypes: string[]) {
  const result = await getPool().query<{ id: string }>(
    'INSERT INTO endpoints (url, event_types) VALUES ($1, $2) RETURNING id',
    [url, eventTypes],
  );
  return result.rows[0]!.id;
}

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
    'SELECT event_id, endpoint_id, status, attempt_count FROM deliveries',
  );
  const expected = {
    event_id: response.body.id,
    status: 'pending',
    attempt_count: 0,
  };
  expect(deliveries.rows).toHaveLength(2);
  expect(deliveries.rows).toEqual(
    expect.arrayContaining([
      { ...expected, endpoint_id: a },
      { ...expected, endpoint_id: b },
    ]),
  );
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
