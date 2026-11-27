import { Worker } from 'bullmq'
import { redis } from '../config/redis.js'
import { supabase } from '../config/database.js'
import { messageQueue } from '../config/bullmq.js'
import { logActivity } from '../modules/activity/activity.service.js'
import { logger } from '../utils/logger.js'
import axios from 'axios'

const RESEARCH_PROMPT = (lead, company) => `
Eres un asistente especializado en investigación comercial B2B. Investiga al siguiente prospecto y proporciona información relevante y verificable para personalizar un mensaje de ventas.

DATOS DEL PROSPECTO:
- Nombre: ${lead.first_name} ${lead.last_name}
- Email: ${lead.email}
- Cargo: ${lead.job_title ?? 'No especificado'}
- LinkedIn: ${lead.linkedin_url ?? 'No disponible'}
- Empresa: ${company?.name ?? 'No especificada'} (dominio: ${company?.domain ?? 'desconocido'})
- Sitio web: ${company?.website ?? 'No disponible'}

INSTRUCCIONES:
1. Investiga a la persona: cargo, trayectoria, áreas de interés profesional.
2. Investiga a la empresa: sector, tamaño aproximado, productos/servicios, noticias recientes.
3. Identifica posibles puntos de dolor o necesidades del negocio.
4. Sugiere 2-3 ángulos de acercamiento comercial.
5. IMPORTANTE: Solo incluye información que puedas verificar. No inventes datos.
6. Responde ÚNICAMENTE en español.

Responde en formato JSON con esta estructura exacta:
{
  "persona": {
    "cargo_actual": "",
    "experiencia_relevante": "",
    "intereses_profesionales": []
  },
  "empresa": {
    "descripcion": "",
    "sector": "",
    "tamano_estimado": "",
    "noticias_recientes": "",
    "productos_servicios": ""
  },
  "puntos_de_dolor": [],
  "angulos_de_acercamiento": [],
  "resumen_ejecutivo": ""
}
`

export function createResearchWorker() {
  return new Worker('research', async (job) => {
    const { leadId } = job.data
    logger.info({ leadId, jobId: job.id }, 'Iniciando investigación de lead')

    // Marcar lead como "investigando"
    await supabase.from('leads').update({ status: 'researching' }).eq('id', leadId)

    // Crear registro de research
    const { data: research, error: researchError } = await supabase
      .from('research')
      .insert({ lead_id: leadId, type: 'full', status: 'processing', provider: 'xai', model_used: process.env.XAI_MODEL })
      .select().single()

    if (researchError) throw researchError

    // Obtener datos del lead y empresa
    const { data: lead } = await supabase.from('leads').select('*, companies(*)').eq('id', leadId).single()
    if (!lead) throw new Error(`Lead ${leadId} no encontrado`)

    const prompt = RESEARCH_PROMPT(lead, lead.companies)

    // Llamar a Grok API
    const response = await axios.post(
      `${process.env.XAI_BASE_URL}/chat/completions`,
      {
        model: process.env.XAI_MODEL ?? 'grok-3',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.3,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.XAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        timeout: 60_000,
      },
    )

    const rawResponse  = response.data.choices[0].message.content
    const tokensUsed   = response.data.usage?.total_tokens ?? 0
    let structuredData = {}

    try {
      structuredData = JSON.parse(rawResponse)
    } catch {
      logger.warn({ leadId }, 'Respuesta de Grok no es JSON válido — guardando como texto')
    }

    // Guardar resultado
    await supabase.from('research').update({
      status:          'completed',
      raw_response:    rawResponse,
      structured_data: structuredData,
      tokens_used:     tokensUsed,
      prompt_used:     prompt,
    }).eq('id', research.id)

    // Actualizar estado del lead y encolar generación de mensaje
    await supabase.from('leads').update({ status: 'research_done' }).eq('id', leadId)
    await messageQueue.add('generate-message', { leadId, researchId: research.id }, { jobId: `message-${leadId}` })

    await logActivity({ entity_id: leadId, entity_type: 'lead', action: 'research_completed', metadata: { researchId: research.id, tokensUsed } })
    logger.info({ leadId, researchId: research.id, tokensUsed }, 'Investigación completada')

  }, {
    connection: redis,
    concurrency: 3,
  })
}
