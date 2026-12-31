import { Worker } from 'bullmq';
import type { Redis } from 'ioredis';
import { DELIVERY_QUEUE, type DeliveryJob } from '../queue.js';
import { deliver } from './deliver.js';

/**
 * BullMQ treats a connection passed in as shared and does not close it:
 * the caller closes it after worker.close().
 */
export function startDeliveryWorker(
  connection: Redis,
  queueName = DELIVERY_QUEUE,
): Worker<DeliveryJob> {
  return new Worker<DeliveryJob>(
    queueName,
    async (job) => {
      const outcome = await deliver(job.data.deliveryId);
      console.log(`delivery ${job.data.deliveryId}:`, outcome);
    },
    { connection },
  );
}
