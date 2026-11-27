import { Worker } from 'bullmq'
import { redis } from '../config/redis.js'
import { messageQueue } from '../config/bullmq.js'
import { runLeadResearch } from '../modules/research/research.service.js'
import { logger } from '../utils/logger.js'

export function createResearchWorker() {
  return new Worker(
    'research',
    async (job) => {
      const { leadId } = job.data
      logger.info({ leadId, jobId: job.id }, 'Worker: iniciando investigación de lead')

      const research = await runLeadResearch(leadId)

      if (messageQueue) {
        await messageQueue.add(
          'generate-message',
          { leadId, researchId: research.id },
          { jobId: `message-${leadId}` },
        )
      }
    },
    {
      connection: redis,
      concurrency: 3,
    },
  )
}
