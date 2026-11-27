import { Queue } from 'bullmq'
import { redis } from './redis.js'
import { logger } from '../utils/logger.js'

const defaultJobOptions = {
  attempts: 3,
  backoff: { type: 'exponential', delay: 5_000 },
  removeOnComplete: { count: 100 },
  removeOnFail: { count: 200 },
}

export const researchQueue = redis
  ? new Queue('research', { connection: redis, defaultJobOptions })
  : null

export const messageQueue = redis
  ? new Queue('message', { connection: redis, defaultJobOptions })
  : null

export const emailQueue = redis
  ? new Queue('email', {
      connection: redis,
      defaultJobOptions: {
        ...defaultJobOptions,
        attempts: 5,
        backoff: { type: 'exponential', delay: 10_000 },
      },
    })
  : null

/**
 * Encola una investigación si Redis está disponible; si no, registra advertencia y continúa.
 */
export async function enqueueResearch(leadId, jobId = `research-${leadId}`) {
  if (!researchQueue) {
    logger.warn({ leadId }, 'Redis no disponible — investigación no encolada')
    return false
  }
  await researchQueue.add('research-lead', { leadId }, { jobId })
  return true
}
