import request from 'supertest';
import { expect, test } from 'vitest';
import { createApp } from '../src/app.js';

test('GET /health returns ok', async () => {
  const response = await request(
    createApp({ enqueueDeliveries: async () => {} }),
  ).get('/health');

  expect(response.status).toBe(200);
  expect(response.body).toEqual({ status: 'ok' });
});
