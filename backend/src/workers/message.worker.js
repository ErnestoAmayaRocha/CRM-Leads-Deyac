import { Worker } from 'bullmq'
import { redis } from '../config/redis.js'
import { supabase } from '../config/database.js'
import { logActivity } from '../modules/activity/activity.service.js'
import { logger } from '../utils/logger.js'
import axios from 'axios'

const MESSAGE_PROMPT = (lead, research) => {
  const data = research.structured_data ?? {}
  return `
Eres un experto en ventas B2B y copywriting comercial en español. Tu tarea es redactar un email de prospección altamente personalizado.

DATOS DEL PROSPECTO:
- Nombre: ${lead.first_name} ${lead.last_name}
- Cargo: ${lead.job_title ?? data.persona?.cargo_actual ?? 'No especificado'}
- Empresa: ${lead.companies?.name ?? 'No especificada'}

INVESTIGACIÓN REALIZADA:
${JSON.stringify(data, null, 2)}

INSTRUCCIONES PARA EL EMAIL:
1. Saludo personalizado usando solo el primer nombre.
2. Muestra que conoces su empresa o contexto específico (1-2 oraciones).
3. Conecta un punto de dolor con nuestra propuesta de valor de forma natural.
4. Propón un siguiente paso concreto y de bajo compromiso (ej: una llamada de 15 min).
5. Cierre amable y profesional.
6. Tono: profesional pero cercano. Evita el lenguaje corporativo vacío.
7. Longitud: máximo 200 palabras en el body.
8. IMPORTANTE: No inventes logros o datos que no estén en la investigación.
9. Responde ÚNICAMENTE en español.

Responde en formato JSON:
{
  "subject": "Asunto del email (máx 60 caracteres, no use signos de exclamación)",
  "body": "Cuerpo del email completo en texto plano, con saltos de línea como \\n"
}
`
}

export function createMessageWorker() {
  return new Worker('message', async (job) => {
    const { leadId, researchId } = job.data
    logger.info({ leadId, researchId, jobId: job.id }, 'Generando mensaje personalizado')

    const { data: lead } = await supabase.from('leads').select('*, companies(*)').eq('id', leadId).single()
    const { data: research } = await supabase.from('research').select('*').eq('id', researchId).single()

    if (!lead || !research) throw new Error(`Lead o research no encontrado: ${leadId}`)

    const prompt = MESSAGE_PROMPT(lead, research)

    const response = await axios.post(
      `${process.env.XAI_BASE_URL}/chat/completions`,
      {
        model: process.env.XAI_MODEL ?? 'grok-3',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.7,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.XAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        timeout: 60_000,
      },
    )

    const rawContent = response.data.choices[0].message.content
    const tokensUsed = response.data.usage?.total_tokens ?? 0
    let parsed = { subject: '', body: '' }

    try {
      parsed = JSON.parse(rawContent)
    } catch {
      logger.warn({ leadId }, 'Respuesta de mensaje no es JSON — extrayendo manualmente')
      parsed.body = rawContent
    }

    // Guardar mensaje pendiente de aprobación
    const { data: message, error } = await supabase.from('messages').insert({
      lead_id:       leadId,
      research_id:   researchId,
      channel:       'email',
      subject:       parsed.subject,
      body_original: parsed.body,
      body_edited:   parsed.body, // Editable antes de aprobar
      status:        'pending_approval',
    }).select().single()

    if (error) throw error

    // Actualizar estado del lead
    await supabase.from('leads').update({ status: 'message_pending' }).eq('id', leadId)

    await logActivity({ entity_id: leadId, entity_type: 'lead', action: 'message_generated', metadata: { messageId: message.id, tokensUsed } })
    logger.info({ leadId, messageId: message.id, tokensUsed }, 'Mensaje generado y pendiente de aprobación')

  }, {
    connection: redis,
    concurrency: 5,
  })
}
