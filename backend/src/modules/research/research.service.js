import { supabase } from '../../config/database.js'
import { callAiCompletion } from './ai.client.js'
import { logActivity } from '../activity/activity.service.js'
import { logger } from '../../utils/logger.js'

function buildResearchPrompt(lead) {
  const cf = lead.custom_fields ?? {}
  return `
Eres un asistente especializado en investigación y calificación comercial B2B para DEYAC (distribuidores de radiadores y sistemas de enfriamiento automotriz).
Analiza la información del siguiente prospecto y genera un perfil comercial útil para personalizar un mensaje de ventas.

DATOS DEL PROSPECTO:
- Nombre: ${lead.first_name} ${lead.last_name}
- Email: ${lead.email}
- Teléfono: ${lead.phone ?? 'No especificado'}
- Cargo: ${lead.job_title ?? 'No especificado'}
- Empresa: ${lead.companies?.name ?? 'No especificada'} (dominio: ${lead.companies?.domain ?? 'desconocido'})
- Ciudad / Estado: ${[cf.ciudad, cf.estado].filter(Boolean).join(', ') || 'No especificado'}
- Dirección: ${cf.direccion ?? 'No especificada'}
- Tipo de negocio: ${cf.tipo_negocio ?? 'No especificado'}
- Inversión mensual planeada en inventario: ${cf.inversion_mensual ?? 'No especificada'}

INSTRUCCIONES:
1. Analiza el perfil del prospecto y su tipo de negocio (${cf.tipo_negocio ?? 'automotriz/refacciones'}).
2. Evalúa el potencial comercial según su inversión mensual estimada y ubicación.
3. Identifica 2-3 posibles puntos de dolor o necesidades clave de ese giro (ej. disponibilidad de stock, tiempos de entrega, márgenes, garantía).
4. Sugiere 2-3 ángulos de acercamiento comercial concretos.
5. IMPORTANTE: No inventes datos de facturación, años de fundación ni noticias que no estén en los datos proporcionados.
6. Responde ÚNICAMENTE en español.

Responde en formato JSON con esta estructura exacta:
{
  "persona": {
    "cargo_actual": "",
    "perfil_decision": ""
  },
  "empresa": {
    "tipo_negocio": "",
    "ubicacion": "",
    "inversion_estimada": "",
    "potencial_comercial": ""
  },
  "puntos_de_dolor": [],
  "angulos_de_acercamiento": [],
  "resumen_ejecutivo": ""
}
`
}

export async function runLeadResearch(leadId) {
  await supabase.from('leads').update({ status: 'researching' }).eq('id', leadId)

  const { data: lead, error: leadError } = await supabase
    .from('leads')
    .select('*, companies(*)')
    .eq('id', leadId)
    .single()

  if (leadError || !lead) {
    throw new Error(`Lead ${leadId} no encontrado`)
  }

  const { data: research, error: researchError } = await supabase
    .from('research')
    .insert({
      lead_id: leadId,
      type: 'full',
      status: 'processing',
      provider: 'groq',
      model_used: process.env.AI_MODEL || process.env.XAI_MODEL || 'openai/gpt-oss-120b',
    })
    .select()
    .single()

  if (researchError) throw researchError

  const prompt = buildResearchPrompt(lead)

  try {
    const aiResult = await callAiCompletion({ prompt, temperature: 0.3 })
    let structuredData = {}

    try {
      structuredData = JSON.parse(aiResult.content)
    } catch {
      logger.warn({ leadId }, 'Respuesta de IA no es JSON válido — guardando como texto')
    }

    const { data: updatedResearch, error: updateErr } = await supabase
      .from('research')
      .update({
        status: 'completed',
        provider: aiResult.provider,
        model_used: aiResult.model,
        raw_response: aiResult.content,
        structured_data: structuredData,
        tokens_used: aiResult.tokensUsed,
        prompt_used: prompt,
      })
      .eq('id', research.id)
      .select()
      .single()

    if (updateErr) throw updateErr

    await supabase.from('leads').update({ status: 'research_done' }).eq('id', leadId)

    await logActivity({
      entity_id: leadId,
      entity_type: 'lead',
      action: 'research_completed',
      metadata: { researchId: research.id, tokensUsed: aiResult.tokensUsed, provider: aiResult.provider },
    })

    logger.info({ leadId, researchId: research.id, tokensUsed: aiResult.tokensUsed }, 'Investigación completada')
    return updatedResearch
  } catch (err) {
    await supabase
      .from('research')
      .update({ status: 'failed', error_message: err.message })
      .eq('id', research.id)
    throw err
  }
}
