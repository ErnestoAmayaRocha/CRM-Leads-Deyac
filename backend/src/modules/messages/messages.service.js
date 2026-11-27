import { supabase } from '../../config/database.js'
import { callAiCompletion } from '../research/ai.client.js'
import { logActivity } from '../activity/activity.service.js'
import { logger } from '../../utils/logger.js'

function buildMessagePrompt(lead, research) {
  const data = research?.structured_data ?? {}
  const cf = lead.custom_fields ?? {}
  return `
Eres un experto en ventas B2B y copywriting comercial en español para DEYAC (distribuidor líder de radiadores y refacciones de enfriamiento).
Tu tarea es redactar un email de prospección altamente personalizado para un prospecto interesado en ser distribuidor.

DATOS DEL PROSPECTO:
- Nombre: ${lead.first_name} ${lead.last_name}
- Cargo: ${lead.job_title ?? data.persona?.cargo_actual ?? 'No especificado'}
- Empresa: ${lead.companies?.name ?? 'No especificada'}
- Ciudad/Estado: ${[cf.ciudad, cf.estado].filter(Boolean).join(', ') || 'No especificado'}
- Tipo de negocio: ${cf.tipo_negocio ?? 'No especificado'}
- Inversión mensual estimada: ${cf.inversion_mensual ?? 'No especificada'}

ANÁLISIS DEL PROSPECTO:
${JSON.stringify(data, null, 2)}

INSTRUCCIONES PARA EL EMAIL:
1. Saludo personalizado usando solo el primer nombre.
2. Haz referencia natural a su empresa, ciudad o giro (${cf.tipo_negocio ?? 'su negocio'}).
3. Conecta un punto de dolor con los beneficios de distribuir con DEYAC (calidad, disponibilidad, margen competitivo).
4. Propón un siguiente paso concreto y de bajo compromiso (ej: llamada breve de 15 minutos o envío de catálogo/lista de precios de distribuidor).
5. Cierre amable y profesional.
6. Tono: profesional, cercano y directo. Máximo 180 palabras en el cuerpo.
7. IMPORTANTE: No inventes datos que no estén en la información del prospecto.
8. Responde ÚNICAMENTE en español.

Responde en formato JSON:
{
  "subject": "Asunto del email (máx 60 caracteres, sin signos de exclamación)",
  "body": "Cuerpo del email completo en texto plano, con saltos de línea como \\n"
}
`
}

export async function generateLeadMessage(leadId, researchId = null) {
  const { data: lead } = await supabase
    .from('leads')
    .select('*, companies(*)')
    .eq('id', leadId)
    .single()

  if (!lead) throw new Error(`Lead ${leadId} no encontrado`)

  let research = null
  if (researchId) {
    const { data } = await supabase.from('research').select('*').eq('id', researchId).single()
    research = data
  }

  const prompt = buildMessagePrompt(lead, research)
  const aiResult = await callAiCompletion({ prompt, temperature: 0.6 })

  let parsed = { subject: '', body: '' }
  try {
    parsed = JSON.parse(aiResult.content)
  } catch {
    logger.warn({ leadId }, 'Respuesta de mensaje no es JSON — extrayendo texto')
    parsed.body = aiResult.content
  }

  const { data: message, error } = await supabase
    .from('messages')
    .insert({
      lead_id: leadId,
      research_id: researchId,
      channel: 'email',
      subject: parsed.subject || `Propuesta de distribución DEYAC para ${lead.companies?.name ?? lead.first_name}`,
      body_original: parsed.body,
      body_edited: parsed.body,
      status: 'pending_approval',
    })
    .select()
    .single()

  if (error) throw error

  await supabase.from('leads').update({ status: 'message_pending' }).eq('id', leadId)

  await logActivity({
    entity_id: leadId,
    entity_type: 'lead',
    action: 'message_generated',
    metadata: { messageId: message.id, tokensUsed: aiResult.tokensUsed },
  })

  logger.info({ leadId, messageId: message.id, tokensUsed: aiResult.tokensUsed }, 'Mensaje generado y pendiente de aprobación')
  return message
}
