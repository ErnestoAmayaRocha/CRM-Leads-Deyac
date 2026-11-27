import { Router } from 'express'
import { authenticate } from '../../middleware/auth.js'
import { supabase } from '../../config/database.js'

const router = Router()

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { entity_type, entity_id, page = 1, limit = 50 } = req.query
    const offset = (page - 1) * limit

    let query = supabase
      .from('activity_log')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (entity_type) query = query.eq('entity_type', entity_type)
    if (entity_id)   query = query.eq('entity_id', entity_id)

    const { data, count, error } = await query
    if (error) throw error

    res.json({ data, total: count, page: Number(page), limit: Number(limit) })
  } catch (err) {
    next(err)
  }
})

export default router
