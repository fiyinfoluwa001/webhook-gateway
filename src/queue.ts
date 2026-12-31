import { Queue } from 'bullmq';
import type { Redis } from 'ioredis';

export const DELIVERY_QUEUE = 'deliveries';

export interface DeliveryJob {
  deliveryId: string;
}

export type EnqueueDeliveries = (deliveryIds: string[]) => Promise<void>;

/**
 * BullMQ treats a connection passed in as shared and does not close it:
 * the caller closes it after queue.close().
 */
export function createDeliveryQueue(
  connection: Redis,
  name = DELIVERY_QUEUE,
): Queue<DeliveryJob> {
  return new Queue<DeliveryJob>(name, { connection });
}

export function deliveryEnqueuer(queue: Queue<DeliveryJob>): EnqueueDeliveries {
  return async (deliveryIds) => {
    if (deliveryIds.length === 0) return;
    // The delivery id doubles as the job id, so a delivery is never queued twice.
    await queue.addBulk(
      deliveryIds.map((deliveryId) => ({
        name: 'deliver',
        data: { deliveryId },
        opts: { jobId: deliveryId },
      })),
    );
  };
}
