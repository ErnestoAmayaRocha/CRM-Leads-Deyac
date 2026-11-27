import { Router } from 'express'
import { webhookValidator } from '../../middleware/webhookValidator.js'
import { supabase } from '../../config/database.js'
import { upsertLead } from '../leads/leads.service.js'
import { normalizeLeadPayload } from '../leads/leadPayload.mapper.js'
import { logger } from '../../utils/logger.js'
import { z } from 'zod'

const router = Router()

const normalizedLeadSchema = z.object({
  email: z.string().email('El campo email es inválido'),
  first_name: z.string().optional().default(''),
  last_name: z.string().optional().default(''),
  phone: z.string().optional().nullable(),
  job_title: z.string().optional().nullable(),
  company_name: z.string().optional().nullable(),
  linkedin_url: z.string().url().optional().nullable(),
  source: z.string().optional().default('webhook'),
  form_id: z.string().optional().nullable(),
  priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
  custom_fields: z.record(z.unknown()).optional().default({}),
})

async function processIncomingLead(rawPayload, defaultSource = 'webhook') {
  const normalized = normalizeLeadPayload(rawPayload)
  const parsed = normalizedLeadSchema.safeParse({
    ...normalized,
    source: normalized.source ?? defaultSource,
  })

  if (!parsed.success) {
    return { error: parsed.error.flatten() }
  }

  const data = parsed.data

  const { data: webhookEvent, error: webhookError } = await supabase
    .from('webhook_events')
    .insert({
      source: data.source,
      form_id: data.form_id ?? null,
      raw_payload: rawPayload,
      status: 'processing',
    })
    .select()
    .single()

  if (webhookError) throw webhookError

  const { lead, created } = await upsertLead(
    {
      ...data,
      source_form_id: data.form_id ?? null,
    },
    { action: 'lead_created_via_webhook' },
  )

  await supabase
    .from('webhook_events')
    .update({ status: 'completed', lead_id: lead.id, processed_at: new Date().toISOString() })
    .eq('id', webhookEvent.id)

  return { leadId: lead.id, created }
}

/**
 * POST /api/webhooks/lead
 * Recibe leads desde integraciones servidor-a-servidor (protegido por HMAC-SHA256).
 */
router.post('/lead', webhookValidator, async (req, res, next) => {
  try {
    const result = await processIncomingLead(req.body, 'webhook')
    if (result.error) {
      return res.status(400).json({
        message: 'Datos del lead inválidos (se requiere al menos un email válido)',
        errors: result.error,
      })
    }
    res.status(result.created ? 201 : 200).json({ success: true, ...result })
  } catch (err) {
    logger.error({ err }, 'Error procesando webhook de lead')
    next(err)
  }
})

/**
 * POST /api/webhooks/shopify
 * Endpoint público para el formulario de Shopify (no expone secrets en el navegador).
 */
router.post('/shopify', async (req, res, next) => {
  try {
    const result = await processIncomingLead(req.body, 'shopify-distribuidores')
    if (result.error) {
      return res.status(400).json({
        message: 'Datos del lead inválidos (se requiere al menos un email válido)',
        errors: result.error,
      })
    }
    res.status(result.created ? 201 : 200).json({ success: true, ...result })
  } catch (err) {
    logger.error({ err }, 'Error procesando webhook de Shopify')
    next(err)
  }
})

export default router
