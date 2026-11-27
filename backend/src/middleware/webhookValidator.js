import { createHmac, timingSafeEqual } from 'crypto'

/**
 * Middleware para validar la firma HMAC-SHA256 de los webhooks entrantes.
 *
 * El formulario HTML debe enviar el header:
 *   X-Webhook-Secret: <HMAC-SHA256 del body en hex>
 *
 * El secret compartido se configura en WEBHOOK_SECRET del .env
 */
export function webhookValidator(req, res, next) {
  const signature = req.headers['x-webhook-secret']

  if (!signature) {
    return res.status(401).json({ message: 'Firma de webhook requerida' })
  }

  const secret = process.env.WEBHOOK_SECRET
  if (!secret) {
    return res.status(500).json({ message: 'Webhook secret no configurado en el servidor' })
  }

  const rawBody = req.body // Buffer (express.raw)
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex')

  try {
    const sigBuffer      = Buffer.from(signature, 'hex')
    const expectedBuffer = Buffer.from(expected, 'hex')

    if (sigBuffer.length !== expectedBuffer.length || !timingSafeEqual(sigBuffer, expectedBuffer)) {
      return res.status(401).json({ message: 'Firma inválida' })
    }
  } catch {
    return res.status(401).json({ message: 'Firma inválida' })
  }

  // Parsear el body para los controllers siguientes
  try {
    req.body = JSON.parse(rawBody.toString())
  } catch {
    return res.status(400).json({ message: 'Body no es JSON válido' })
  }

  next()
}
