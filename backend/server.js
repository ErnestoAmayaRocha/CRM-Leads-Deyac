import 'dotenv/config'
import app from './src/app.js'
import { logger } from './src/utils/logger.js'
import { redis } from './src/config/redis.js'
import { startWorkers } from './src/workers/index.js'

const PORT = process.env.PORT ?? 3000

const server = app.listen(PORT, () => {
  logger.info(`🚀 CRM API corriendo en http://localhost:${PORT}`)
  logger.info(`   Entorno: ${process.env.NODE_ENV ?? 'development'}`)
})

// Iniciar workers de BullMQ solo si Redis está configurado
if (redis) {
  startWorkers()
}

// Graceful shutdown
const shutdown = (signal) => {
  logger.info(`${signal} recibido — cerrando servidor...`)
  server.close(() => {
    logger.info('Servidor cerrado')
    process.exit(0)
  })
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT',  () => shutdown('SIGINT'))
