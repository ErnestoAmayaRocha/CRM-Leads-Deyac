import { Worker } from 'bullmq'
import { redis } from '../config/redis.js'
import { generateLeadMessage } from '../modules/messages/messages.service.js'
import { logger } from '../utils/logger.js'

export function createMessageWorker() {
  return new Worker(
    'message',
    async (job) => {
      const { leadId, researchId } = job.data
      logger.info({ leadId, researchId, jobId: job.id }, 'Worker: generando mensaje personalizado')
      await generateLeadMessage(leadId, researchId)
    },
    {
      connection: redis,
      concurrency: 5,
    },
  )
}
