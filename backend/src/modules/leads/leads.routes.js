import { Router } from 'express'
import { authenticate } from '../../middleware/auth.js'
import { supabase } from '../../config/database.js'
import { researchQueue } from '../../config/bullmq.js'
import { logActivity } from '../activity/activity.service.js'
import { z } from 'zod'

const router = Router()

const updateSchema = z.object({
  first_name:   z.string().min(1).optional(),
  last_name:    z.string().min(1).optional(),
  phone:        z.string().optional().nullable(),
  job_title:    z.string().optional().nullable(),
  linkedin_url: z.string().url().optional().nullable(),
  status:       z.enum(['new','researching','research_done','message_pending','message_approved','sent','archived']).optional(),
  priority:     z.enum(['low','medium','high']).optional(),
  assigned_to:  z.string().uuid().optional().nullable(),
  company_id:   z.string().uuid().optional().nullable(),
  custom_fields: z.record(z.unknown()).optional(),
})

// GET /api/leads
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { page = 1, pageSize = 20, status, priority, search, assigned_to } = req.query
    const offset = (page - 1) * pageSize

    let query = supabase
      .from('leads')
      .select('*, companies(id, name, domain)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1)

    if (status)      query = query.eq('status', status)
    if (priority)    query = query.eq('priority', priority)
    if (assigned_to) query = query.eq('assigned_to', assigned_to)
    if (search)      query = query.or(`first_name.ilike.%${search}%,last_name.ilike.%${search}%,email.ilike.%${search}%`)

    const { data, count, error } = await query
    if (error) throw error

    res.json({ data, total: count, page: Number(page), pageSize: Number(pageSize) })
  } catch (err) { next(err) }
})

// GET /api/leads/:id
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('leads')
      .select('*, companies(*), research(*), messages(*)')
      .eq('id', req.params.id)
      .single()

    if (error) return res.status(404).json({ message: 'Lead no encontrado' })
    res.json(data)
  } catch (err) { next(err) }
})

// PATCH /api/leads/:id
router.patch('/:id', authenticate, async (req, res, next) => {
  try {
    const parsed = updateSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Datos inválidos', errors: parsed.error.flatten() })

    const { data, error } = await supabase
      .from('leads')
      .update({ ...parsed.data, updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .select()
      .single()

    if (error) throw error

    await logActivity({ entity_id: req.params.id, entity_type: 'lead', action: 'lead_updated', metadata: parsed.data, performed_by: req.user.id })
    res.json(data)
  } catch (err) { next(err) }
})

// POST /api/leads/:id/research — disparar investigación manual
router.post('/:id/research', authenticate, async (req, res, next) => {
  try {
    await researchQueue.add('research-lead', { leadId: req.params.id }, { jobId: `research-manual-${req.params.id}-${Date.now()}` })
    await logActivity({ entity_id: req.params.id, entity_type: 'lead', action: 'research_triggered_manually', performed_by: req.user.id })
    res.json({ message: 'Investigación encolada' })
  } catch (err) { next(err) }
})

// GET /api/leads/:id/research
router.get('/:id/research', authenticate, async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('research')
      .select('*')
      .eq('lead_id', req.params.id)
      .order('created_at', { ascending: false })
    if (error) throw error
    res.json(data)
  } catch (err) { next(err) }
})

// DELETE /api/leads/:id
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const { error } = await supabase.from('leads').delete().eq('id', req.params.id)
    if (error) throw error
    await logActivity({ entity_id: req.params.id, entity_type: 'lead', action: 'lead_deleted', performed_by: req.user.id })
    res.status(204).send()
  } catch (err) { next(err) }
})

export default router
