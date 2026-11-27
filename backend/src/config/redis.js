import Redis from 'ioredis'
import { logger } from '../utils/logger.js'

if (!process.env.REDIS_URL) {
  throw new Error('Falta variable de entorno: REDIS_URL')
}

export const redis = new Redis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null, // requerido por BullMQ
  enableReadyCheck: false,
})

redis.on('connect', () => logger.info('✅ Redis conectado'))
redis.on('error',   (err) => logger.error({ err }, 'Error en Redis'))
