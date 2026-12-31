import { getPool } from '../db.js';

export interface NewEvent {
  type: string;
  payload: Record<string, unknown>;
}

export interface CreatedEvent {
  eventId: string;
  deliveryIds: string[];
}

/**
 * Saves the event and one pending delivery per subscribed endpoint,
 * in one transaction: either all rows are saved or none are.
 */
export async function createEvent(event: NewEvent): Promise<CreatedEvent> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');

    const result = await client.query<{ id: string }>(
      'INSERT INTO events (type, payload) VALUES ($1, $2) RETURNING id',
      [event.type, event.payload],
    );
    const eventId = result.rows[0]!.id;

    const deliveries = await client.query<{ id: string }>(
      `INSERT INTO deliveries (event_id, endpoint_id)
       SELECT $1, id FROM endpoints WHERE $2 = ANY (event_types)
       RETURNING id`,
      [eventId, event.type],
    );

    await client.query('COMMIT');
    return { eventId, deliveryIds: deliveries.rows.map((row) => row.id) };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
