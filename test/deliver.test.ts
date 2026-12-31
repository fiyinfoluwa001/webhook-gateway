import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { createEvent } from '../src/api/create-event.js';
import { getPool } from '../src/db.js';
import { deliver } from '../src/worker/deliver.js';
import { addEndpoint, getDelivery, resetDb } from './helpers/db.js';
import { startReceiver, type TestReceiver } from './helpers/receiver.js';

let receiver: TestReceiver;

beforeAll(async () => {
  receiver = await startReceiver();
});

beforeEach(async () => {
  await resetDb();
  receiver.received = [];
  receiver.status = 200;
  receiver.delayMs = 0;
});

afterAll(async () => {
  await receiver.close();
  await getPool().end();
});

async function pendingDeliveryTo(url: string) {
  await addEndpoint(url, ['payment.succeeded']);
  const { eventId, deliveryIds } = await createEvent({
    type: 'payment.succeeded',
    payload: { amount: 5000 },
  });
  return { eventId, deliveryId: deliveryIds[0]! };
}

test('a 2xx response marks the delivery delivered', async () => {
  const { eventId, deliveryId } = await pendingDeliveryTo(receiver.url);

  const outcome = await deliver(deliveryId);

  expect(outcome).toEqual({ result: 'delivered', httpStatus: 200 });
  expect(receiver.received).toEqual([
    { id: eventId, type: 'payment.succeeded', payload: { amount: 5000 } },
  ]);
  expect(await getDelivery(deliveryId)).toEqual({
    status: 'delivered',
    attempt_count: 1,
  });
});

test('a 5xx response marks the delivery failed', async () => {
  receiver.status = 500;
  const { deliveryId } = await pendingDeliveryTo(receiver.url);

  const outcome = await deliver(deliveryId);

  expect(outcome).toEqual({ result: 'failed', httpStatus: 500 });
  expect(await getDelivery(deliveryId)).toEqual({
    status: 'failed',
    attempt_count: 1,
  });
});

test('a slow endpoint times out and the delivery is marked failed', async () => {
  receiver.delayMs = 500;
  const { deliveryId } = await pendingDeliveryTo(receiver.url);

  const outcome = await deliver(deliveryId, 100);

  expect(outcome).toEqual({ result: 'failed', error: 'timeout' });
  expect(await getDelivery(deliveryId)).toEqual({
    status: 'failed',
    attempt_count: 1,
  });
});

test('an unreachable endpoint marks the delivery failed', async () => {
  const closed = await startReceiver();
  await closed.close(); // nothing listens on this port any more
  const { deliveryId } = await pendingDeliveryTo(closed.url);

  const outcome = await deliver(deliveryId);

  expect(outcome).toMatchObject({ result: 'failed' });
  expect(await getDelivery(deliveryId)).toEqual({
    status: 'failed',
    attempt_count: 1,
  });
});

test('a delivery that is no longer pending is not sent again', async () => {
  const { deliveryId } = await pendingDeliveryTo(receiver.url);
  await deliver(deliveryId);

  const outcome = await deliver(deliveryId);

  expect(outcome).toEqual({ result: 'skipped', reason: 'status is delivered' });
  expect(receiver.received).toHaveLength(1);
  expect(await getDelivery(deliveryId)).toEqual({
    status: 'delivered',
    attempt_count: 1,
  });
});
