import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { getPool } from './db.js';
import { createDeliveryQueue, deliveryEnqueuer } from './queue.js';
import { createRedisConnection } from './redis.js';

const { PORT } = loadConfig();
const redis = createRedisConnection();
const queue = createDeliveryQueue(redis);

const server = createApp({ enqueueDeliveries: deliveryEnqueuer(queue) }).listen(
  PORT,
  (error) => {
    // Express 5 reports listen failures (e.g. port in use) through this callback.
    if (error) throw error;
    console.log(`Listening on port ${PORT}`);
  },
);

async function shutdown() {
  console.log('Shutting down server');
  // Stop taking requests and wait for the ones in progress to finish.
  await new Promise((resolve) => server.close(resolve));
  await queue.close();
  await redis.quit();
  await getPool().end();
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
