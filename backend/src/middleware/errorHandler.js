import { logger } from '../utils/logger.js'

/**
 * Manejador de errores global de Express.
 * Siempre debe registrarse como el último middleware.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  const status = err.status ?? err.statusCode ?? 500

  logger.error({
    err: { message: err.message, stack: err.stack },
    method: req.method,
    url: req.originalUrl,
    status,
  })

  // No exponer stack traces en producción
  const body = {
    message: status < 500 ? err.message : 'Error interno del servidor',
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  }

  res.status(status).json(body)
}
