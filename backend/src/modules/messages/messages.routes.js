import { Router } from 'express'
import { authenticate } from '../../middleware/auth.js'
import { supabase } from '../../config/database.js'
import { emailQueue } from '../../config/bullmq.js'
import { logActivity } from '../activity/activity.service.js'
import { z } from 'zod'

const router = Router()

const updateSchema = z.object({
  body_edited: z.string().min(1).optional(),
  subject:     z.string().min(1).optional(),
})

// GET /api/messages — listar con filtros
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { status, lead_id, page = 1, pageSize = 20 } = req.query
    const offset = (page - 1) * pageSize

    let query = supabase
      .from('messages')
      .select('*, leads(id, first_name, last_name, email)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1)

    if (status)  query = query.eq('status', status)
    if (lead_id) query = query.eq('lead_id', lead_id)

    const { data, count, error } = await query
    if (error) throw error
    res.json({ data, total: count, page: Number(page), pageSize: Number(pageSize) })
  } catch (err) { next(err) }
})

// GET /api/messages/:id
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('messages')
      .select('*, leads(*), research(*)')
      .eq('id', req.params.id)
      .single()
    if (error) return res.status(404).json({ message: 'Mensaje no encontrado' })
    res.json(data)
  } catch (err) { next(err) }
})

// PATCH /api/messages/:id — editar borrador
router.patch('/:id', authenticate, async (req, res, next) => {
  try {
    const parsed = updateSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Datos inválidos', errors: parsed.error.flatten() })

    const { data, error } = await supabase
      .from('messages')
      .update({ ...parsed.data, updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .in('status', ['pending_approval', 'draft']) // Solo editables antes de aprobar
      .select()
      .single()

    if (error) throw error
    if (!data) return res.status(400).json({ message: 'El mensaje no es editable en su estado actual' })

    await logActivity({ entity_id: req.params.id, entity_type: 'message', action: 'message_edited', performed_by: req.user.id })
    res.json(data)
  } catch (err) { next(err) }
})

// POST /api/messages/:id/approve
router.post('/:id/approve', authenticate, async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('messages')
      .update({
        status:      'approved',
        approved_by: req.user.id,
        approved_at: new Date().toISOString(),
        updated_at:  new Date().toISOString(),
      })
      .eq('id', req.params.id)
      .eq('status', 'pending_approval')
      .select()
      .single()

    if (error) throw error
    if (!data) return res.status(400).json({ message: 'El mensaje no está pendiente de aprobación' })

    // Encolar envío de email si Redis está disponible
    if (emailQueue) {
      await emailQueue.add('send-email', { messageId: data.id }, { jobId: `email-${data.id}` })
    }

    await logActivity({ entity_id: data.id, entity_type: 'message', action: 'message_approved', performed_by: req.user.id })
    res.json({
      message: emailQueue ? 'Mensaje aprobado y encolado para envío' : 'Mensaje aprobado (envío pendiente de configurar Resend + Redis)',
      data,
    })
  } catch (err) { next(err) }
})

// POST /api/messages/:id/reject
router.post('/:id/reject', authenticate, async (req, res, next) => {
  try {
    const { reason } = req.body
    const { data, error } = await supabase
      .from('messages')
      .update({ status: 'rejected', updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .eq('status', 'pending_approval')
      .select()
      .single()

    if (error) throw error
    if (!data) return res.status(400).json({ message: 'El mensaje no está pendiente de aprobación' })

    await logActivity({ entity_id: data.id, entity_type: 'message', action: 'message_rejected', metadata: { reason }, performed_by: req.user.id })
    res.json({ message: 'Mensaje rechazado', data })
  } catch (err) { next(err) }
})

export default router
