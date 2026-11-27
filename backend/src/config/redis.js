import Redis from 'ioredis'
import { logger } from '../utils/logger.js'

let redis = null

if (!process.env.REDIS_URL) {
  logger.warn('⚠️  REDIS_URL no configurado — las colas de BullMQ y workers estarán deshabilitados')
} else {
  redis = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: null, // requerido por BullMQ
    enableReadyCheck: false,
  })

  redis.on('connect', () => logger.info('✅ Redis conectado'))
  redis.on('error', (err) => logger.error({ err }, 'Error en Redis'))
}

export { redis }
