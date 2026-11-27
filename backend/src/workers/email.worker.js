import { Worker } from 'bullmq'
import { Resend } from 'resend'
import { redis } from '../config/redis.js'
import { supabase } from '../config/database.js'
import { logActivity } from '../modules/activity/activity.service.js'
import { logger } from '../utils/logger.js'

export function createEmailWorker() {
  const resend = process.env.RESEND_API_KEY
    ? new Resend(process.env.RESEND_API_KEY)
    : null

  return new Worker('email', async (job) => {
    if (!resend) throw new Error('RESEND_API_KEY no configurado')
    const { messageId } = job.data
    logger.info({ messageId, jobId: job.id }, 'Enviando email')

    const { data: message } = await supabase
      .from('messages')
      .select('*, leads(first_name, last_name, email)')
      .eq('id', messageId)
      .single()

    if (!message) throw new Error(`Mensaje ${messageId} no encontrado`)
    if (message.status !== 'approved') throw new Error(`Mensaje ${messageId} no está aprobado`)

    const lead = message.leads
    const body = message.body_edited ?? message.body_original

    // Convertir saltos de línea en HTML básico
    const htmlBody = body
      .split('\n')
      .map((line) => line.trim() ? `<p style="margin:0 0 12px 0;line-height:1.6;">${line}</p>` : '')
      .join('\n')

    const { data: sent, error: sendError } = await resend.emails.send({
      from:    `${process.env.RESEND_FROM_NAME ?? 'CRM Deyac'} <${process.env.RESEND_FROM_EMAIL}>`,
      to:      [lead.email],
      subject: message.subject,
      html: `
        <!DOCTYPE html>
        <html lang="es">
        <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
        <body style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:40px 20px;color:#1f2937;">
          ${htmlBody}
        </body>
        </html>
      `,
      text: body,
    })

    if (sendError) {
      await supabase.from('messages').update({
        send_error:  sendError.message,
        retry_count: (message.retry_count ?? 0) + 1,
      }).eq('id', messageId)

      throw new Error(`Error de Resend: ${sendError.message}`)
    }

    // Marcar como enviado
    await supabase.from('messages').update({
      status:   'sent',
      sent_at:  new Date().toISOString(),
      send_error: null,
    }).eq('id', messageId)

    await supabase.from('leads').update({ status: 'sent' }).eq('id', message.lead_id)

    await logActivity({
      entity_id:   messageId,
      entity_type: 'message',
      action:      'email_sent',
      metadata:    { resend_id: sent?.id, to: lead.email },
    })

    logger.info({ messageId, to: lead.email, resend_id: sent?.id }, 'Email enviado correctamente')

  }, {
    connection: redis,
    concurrency: 10,
  })
}
