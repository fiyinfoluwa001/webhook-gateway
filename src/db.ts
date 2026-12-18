import { Pool } from 'pg';
import { loadConfig } from './config.js';

let pool: Pool | undefined;

/** Returns the shared pool, creating it on first use. */
export function getPool(): Pool {
  pool ??= new Pool({ connectionString: loadConfig().DATABASE_URL });
  return pool;
}
