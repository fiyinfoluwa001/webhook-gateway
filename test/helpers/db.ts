import { getPool } from '../../src/db.js';

/** Empties the tables in the database DATABASE_URL points to. */
export async function resetDb(): Promise<void> {
  await getPool().query('TRUNCATE deliveries, events, endpoints');
}

export async function addEndpoint(
  url: string,
  eventTypes: string[],
): Promise<string> {
  const result = await getPool().query<{ id: string }>(
    'INSERT INTO endpoints (url, event_types) VALUES ($1, $2) RETURNING id',
    [url, eventTypes],
  );
  return result.rows[0]!.id;
}

export async function getDelivery(id: string) {
  const result = await getPool().query<{
    status: string;
    attempt_count: number;
  }>('SELECT status, attempt_count FROM deliveries WHERE id = $1', [id]);
  return result.rows[0];
}
