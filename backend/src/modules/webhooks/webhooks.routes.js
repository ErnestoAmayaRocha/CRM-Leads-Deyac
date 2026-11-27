import { Router } from 'express'
import { webhookValidator } from '../../middleware/webhookValidator.js'
import { supabase } from '../../config/database.js'
import { researchQueue } from '../../config/bullmq.js'
import { logActivity } from '../activity/activity.service.js'
import { logger } from '../../utils/logger.js'

const router = Router()

/**
 * POST /api/webhooks/lead
 * Recibe leads desde el formulario HTML.
 * Protegido por HMAC-SHA256 (header X-Webhook-Secret).
 */
router.post('/lead', webhookValidator, async (req, res, next) => {
  try {
    const payload = req.body

    // ── Campos mínimos requeridos ─────────────────────
    const { email, first_name, last_name } = payload
    if (!email) {
      return res.status(400).json({ message: 'El campo email es requerido' })
    }

    // ── Registrar el webhook event ────────────────────
    const { data: webhookEvent, error: webhookError } = await supabase
      .from('webhook_events')
      .insert({
        source:      payload.source ?? 'form',
        form_id:     payload.form_id ?? null,
        raw_payload: payload,
        status:      'processing',
      })
      .select()
      .single()

    if (webhookError) throw webhookError

    // ── Deduplicación por email ───────────────────────
    const { data: existing } = await supabase
      .from('leads')
      .select('id, email, status')
      .eq('email', email.toLowerCase().trim())
      .single()

    let lead

    if (existing) {
      // Actualizar datos del lead existente (no duplicar)
      const { data: updated, error: updateError } = await supabase
        .from('leads')
        .update({
          first_name: first_name ?? existing.first_name,
          last_name:  last_name  ?? existing.last_name,
          phone:      payload.phone ?? null,
          job_title:  payload.job_title ?? null,
          custom_fields: payload.custom_fields ?? {},
          updated_at: new Date().toISOString(),
        })
        .eq('id', existing.id)
        .select()
        .single()

      if (updateError) throw updateError
      lead = updated

      logger.info({ leadId: lead.id, email }, 'Lead duplicado — datos actualizados')
    } else {
      // ── Detectar o crear empresa por dominio ──────────
      const domain = email.split('@')[1]
      let companyId = null

      if (domain && !['gmail.com', 'hotmail.com', 'yahoo.com', 'outlook.com'].includes(domain)) {
        const { data: company } = await supabase
          .from('companies')
          .select('id')
          .eq('domain', domain)
          .single()

        if (company) {
          companyId = company.id
        } else {
          const { data: newCompany } = await supabase
            .from('companies')
            .insert({ name: domain, domain })
            .select('id')
            .single()
          companyId = newCompany?.id ?? null
        }
      }

      // ── Crear nuevo lead ──────────────────────────────
      const { data: newLead, error: insertError } = await supabase
        .from('leads')
        .insert({
          first_name:   first_name ?? '',
          last_name:    last_name  ?? '',
          email:        email.toLowerCase().trim(),
          phone:        payload.phone ?? null,
          job_title:    payload.job_title ?? null,
          linkedin_url: payload.linkedin_url ?? null,
          source:       payload.source ?? 'webhook',
          source_form_id: payload.form_id ?? null,
          company_id:   companyId,
          custom_fields: payload.custom_fields ?? {},
          status:       'new',
          priority:     'medium',
        })
        .select()
        .single()

      if (insertError) throw insertError
      lead = newLead

      // ── Encolar investigación automática ──────────────
      await researchQueue.add('research-lead', { leadId: lead.id }, { jobId: `research-${lead.id}` })

      await logActivity({
        entity_id:   lead.id,
        entity_type: 'lead',
        action:      'lead_created_via_webhook',
        metadata:    { email, source: payload.source },
      })

      logger.info({ leadId: lead.id, email }, 'Nuevo lead creado y encolado para investigación')
    }

    // ── Marcar webhook como procesado ─────────────────
    await supabase
      .from('webhook_events')
      .update({ status: 'completed', lead_id: lead.id, processed_at: new Date().toISOString() })
      .eq('id', webhookEvent.id)

    res.status(200).json({ success: true, leadId: lead.id })
  } catch (err) {
    logger.error({ err }, 'Error procesando webhook de lead')
    next(err)
  }
})

export default router
