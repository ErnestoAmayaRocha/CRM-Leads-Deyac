import { createResearchWorker } from './research.worker.js'
import { createMessageWorker }  from './message.worker.js'
import { createEmailWorker }    from './email.worker.js'
import { logger } from '../utils/logger.js'

export function startWorkers() {
  const research = createResearchWorker()
  const message  = createMessageWorker()
  const email    = createEmailWorker()

  const workers = [research, message, email]

  workers.forEach((worker) => {
    worker.on('completed', (job) => logger.info({ queue: worker.name, jobId: job.id }, 'Job completado'))
    worker.on('failed',    (job, err) => logger.error({ queue: worker.name, jobId: job?.id, err: err.message }, 'Job fallido'))
    worker.on('error',     (err) => logger.error({ queue: worker.name, err: err.message }, 'Error en worker'))
  })

  logger.info('⚙️  Workers iniciados: research · message · email')
  return workers
}
