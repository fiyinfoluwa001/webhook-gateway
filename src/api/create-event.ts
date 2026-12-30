import { getPool } from '../db.js';

export interface NewEvent {
  type: string;
  payload: Record<string, unknown>;
}

/**
 * Saves the event and one pending delivery per subscribed endpoint,
 * in one transaction: either all rows are saved or none are.
 */
export async function createEvent(event: NewEvent): Promise<string> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');

    const result = await client.query<{ id: string }>(
      'INSERT INTO events (type, payload) VALUES ($1, $2) RETURNING id',
      [event.type, event.payload],
    );
    const eventId = result.rows[0]!.id;

    await client.query(
      `INSERT INTO deliveries (event_id, endpoint_id)
       SELECT $1, id FROM endpoints WHERE $2 = ANY (event_types)`,
      [eventId, event.type],
    );

    await client.query('COMMIT');
    return eventId;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
