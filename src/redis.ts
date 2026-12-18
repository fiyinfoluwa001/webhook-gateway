import { Redis } from 'ioredis';
import { loadConfig } from './config.js';

/**
 * Creates a new Redis client. It connects on the first command, not on creation.
 * The caller owns the client and must close it.
 */
export function createRedisConnection(): Redis {
  return new Redis(loadConfig().REDIS_URL, {
    lazyConnect: true,
    // BullMQ workers require this to be null on the connection they are given.
    maxRetriesPerRequest: null,
  });
}
