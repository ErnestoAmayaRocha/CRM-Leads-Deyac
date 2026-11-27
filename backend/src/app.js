import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import rateLimit from 'express-rate-limit'

import { requestLogger } from './middleware/requestLogger.js'
import { errorHandler } from './middleware/errorHandler.js'

// Rutas
import leadsRouter      from './modules/leads/leads.routes.js'
import companiesRouter  from './modules/companies/companies.routes.js'
import researchRouter   from './modules/research/research.routes.js'
import messagesRouter   from './modules/messages/messages.routes.js'
import webhooksRouter   from './modules/webhooks/webhooks.routes.js'
import activityRouter   from './modules/activity/activity.routes.js'
import usersRouter      from './modules/users/users.routes.js'

const app = express()

// ── Seguridad ────────────────────────────────────────
app.use(helmet())

// CORS abierto solo para el endpoint público del formulario de Shopify
app.use('/api/webhooks/shopify', cors({ origin: '*', methods: ['POST', 'OPTIONS'] }))

app.use(cors({
  origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  credentials: true,
}))

// ── Rate limiting global ─────────────────────────────
app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Demasiadas peticiones. Intenta de nuevo en unos minutos.' },
}))

// Rate limit más estricto para webhooks
app.use('/api/webhooks/', rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
}))

// ── Parsers ──────────────────────────────────────────
// /api/webhooks/lead necesita el body raw para verificar la firma HMAC
app.use('/api/webhooks/lead', express.raw({ type: 'application/json' }))
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true }))

// ── Logging ──────────────────────────────────────────
app.use(requestLogger)

// ── Health check ─────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }))

// ── Rutas de la API ───────────────────────────────────
app.use('/api/leads',     leadsRouter)
app.use('/api/companies', companiesRouter)
app.use('/api/research',  researchRouter)
app.use('/api/messages',  messagesRouter)
app.use('/api/webhooks',  webhooksRouter)
app.use('/api/activity',  activityRouter)
app.use('/api/users',     usersRouter)

// ── Error handler (siempre al final) ─────────────────
app.use(errorHandler)

export default app
