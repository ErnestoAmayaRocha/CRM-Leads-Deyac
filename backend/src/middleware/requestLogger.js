import { logger } from '../utils/logger.js'

/**
 * Registra método, URL, status y tiempo de respuesta de cada request.
 */
export function requestLogger(req, res, next) {
  const start = Date.now()
  res.on('finish', () => {
    const ms = Date.now() - start
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info'
    logger[level]({
      method: req.method,
      url:    req.originalUrl,
      status: res.statusCode,
      ms,
      ip:     req.ip,
    })
  })
  next()
}
