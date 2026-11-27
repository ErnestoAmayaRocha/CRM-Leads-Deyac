import { supabase } from '../../config/database.js'
import { enqueueResearch } from '../../config/bullmq.js'
import { logActivity } from '../activity/activity.service.js'
import { logger } from '../../utils/logger.js'

const FREE_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'hotmail.com',
  'yahoo.com',
  'outlook.com',
  'live.com',
  'icloud.com',
  'protonmail.com',
])

/**
 * Resuelve o crea una empresa a partir del nombre explícito o del dominio corporativo del email.
 */
export async function resolveCompany({ email, companyName = null }) {
  const domain = email.split('@')[1]?.toLowerCase()
  const isCorporateDomain = domain && !FREE_EMAIL_DOMAINS.has(domain)

  if (isCorporateDomain) {
    const { data: byDomain } = await supabase
      .from('companies')
      .select('id')
      .eq('domain', domain)
      .maybeSingle()

    if (byDomain) return byDomain.id
  }

  const nameToUse = companyName?.trim() || (isCorporateDomain ? domain : null)
  if (!nameToUse) return null

  const { data: created } = await supabase
    .from('companies')
    .insert({
      name: nameToUse,
      domain: isCorporateDomain ? domain : null,
    })
    .select('id')
    .single()

  return created?.id ?? null
}

/**
 * Crea o actualiza un lead deduplicando por email.
 * Retorna { lead, created: boolean }.
 */
export async function upsertLead(payload, { performedBy = null, action = 'lead_created', triggerResearch = true } = {}) {
  const normalizedEmail = payload.email.toLowerCase().trim()

  const { data: existing } = await supabase
    .from('leads')
    .select('*')
    .eq('email', normalizedEmail)
    .maybeSingle()

  if (existing) {
    const { data: updated, error: updateError } = await supabase
      .from('leads')
      .update({
        first_name: payload.first_name ?? existing.first_name,
        last_name: payload.last_name ?? existing.last_name,
        phone: payload.phone ?? existing.phone,
        job_title: payload.job_title ?? existing.job_title,
        linkedin_url: payload.linkedin_url ?? existing.linkedin_url,
        custom_fields: payload.custom_fields
          ? { ...(existing.custom_fields ?? {}), ...payload.custom_fields }
          : existing.custom_fields,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .select('*, companies(id, name, domain)')
      .single()

    if (updateError) throw updateError

    await logActivity({
      entity_id: updated.id,
      entity_type: 'lead',
      action: 'lead_updated_dedup',
      metadata: { email: normalizedEmail, source: payload.source },
      performed_by: performedBy,
    })

    return { lead: updated, created: false }
  }

  const companyId = payload.company_id ?? (await resolveCompany({
    email: normalizedEmail,
    companyName: payload.company_name,
  }))

  const { data: newLead, error: insertError } = await supabase
    .from('leads')
    .insert({
      first_name: payload.first_name ?? '',
      last_name: payload.last_name ?? '',
      email: normalizedEmail,
      phone: payload.phone ?? null,
      job_title: payload.job_title ?? null,
      linkedin_url: payload.linkedin_url ?? null,
      source: payload.source ?? 'manual',
      source_form_id: payload.source_form_id ?? null,
      company_id: companyId,
      custom_fields: payload.custom_fields ?? {},
      status: 'new',
      priority: payload.priority ?? 'medium',
      assigned_to: payload.assigned_to ?? performedBy ?? null,
    })
    .select('*, companies(id, name, domain)')
    .single()

  if (insertError) throw insertError

  if (triggerResearch) {
    await enqueueResearch(newLead.id)
  }

  await logActivity({
    entity_id: newLead.id,
    entity_type: 'lead',
    action,
    metadata: { email: normalizedEmail, source: newLead.source },
    performed_by: performedBy,
  })

  logger.info({ leadId: newLead.id, email: normalizedEmail }, 'Nuevo lead creado')
  return { lead: newLead, created: true }
}

/**
 * Importa un lote de leads con deduplicación por email.
 */
export async function importLeads(rows, { performedBy = null, triggerResearch = false } = {}) {
  const results = { created: 0, updated: 0, errors: [] }

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    try {
      const { created } = await upsertLead(
        { ...row, source: row.source ?? 'csv_import' },
        { performedBy, action: 'lead_imported', triggerResearch },
      )
      if (created) results.created++
      else results.updated++
    } catch (err) {
      results.errors.push({
        row: i + 1,
        email: row?.email ?? '',
        message: err.message,
      })
    }
  }

  return results
}
