import { loadConfig } from '../config.js';
import { getPool } from '../db.js';
import { createRedisConnection } from '../redis.js';
import { startDeliveryWorker } from './worker.js';

loadConfig(); // fail fast on a bad environment
const redis = createRedisConnection();
const worker = startDeliveryWorker(redis);
console.log('Delivery worker started');

async function shutdown() {
  console.log('Shutting down worker');
  await worker.close(); // waits for the job in progress to finish
  await redis.quit();
  await getPool().end();
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
