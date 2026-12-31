import { getPool } from '../db.js';

/** A chosen limit, not a measured one. Revisit when you tune retries. */
export const DELIVERY_TIMEOUT_MS = 10_000;

export type DeliveryOutcome =
  | { result: 'delivered'; httpStatus: number }
  | { result: 'failed'; httpStatus?: number; error?: string }
  | { result: 'skipped'; reason: string };

interface DeliveryRow {
  status: string;
  url: string;
  event_id: string;
  type: string;
  payload: unknown;
}

/**
 * Makes one attempt to send a delivery to its endpoint and records the result.
 * A delivery that is no longer pending is left alone, so running this twice for
 * the same delivery sends it at most once.
 */
export async function deliver(
  deliveryId: string,
  timeoutMs = DELIVERY_TIMEOUT_MS,
): Promise<DeliveryOutcome> {
  const { rows } = await getPool().query<DeliveryRow>(
    `SELECT d.status, ep.url, e.id AS event_id, e.type, e.payload
       FROM deliveries d
       JOIN events e ON e.id = d.event_id
       JOIN endpoints ep ON ep.id = d.endpoint_id
      WHERE d.id = $1`,
    [deliveryId],
  );
  const delivery = rows[0];
  if (!delivery) return { result: 'skipped', reason: 'delivery not found' };
  if (delivery.status !== 'pending') {
    return { result: 'skipped', reason: `status is ${delivery.status}` };
  }

  const outcome = await send(delivery, timeoutMs);

  await getPool().query(
    `UPDATE deliveries
        SET status = $2, attempt_count = attempt_count + 1
      WHERE id = $1 AND status = 'pending'`,
    [deliveryId, outcome.result],
  );
  return outcome;
}

async function send(
  delivery: DeliveryRow,
  timeoutMs: number,
): Promise<DeliveryOutcome> {
  try {
    const response = await fetch(delivery.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: delivery.event_id,
        type: delivery.type,
        payload: delivery.payload,
      }),
      // A redirect counts as a failure instead of being followed.
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    });
    // The body is not used; cancel it so the connection is released.
    await response.body?.cancel();

    return response.ok
      ? { result: 'delivered', httpStatus: response.status }
      : { result: 'failed', httpStatus: response.status };
  } catch (error) {
    return { result: 'failed', error: describe(error) };
  }
}

function describe(error: unknown): string {
  if (error instanceof Error && error.name === 'TimeoutError') return 'timeout';
  if (error instanceof Error && error.cause instanceof Error) {
    return error.cause.message;
  }
  return error instanceof Error ? error.message : String(error);
}
