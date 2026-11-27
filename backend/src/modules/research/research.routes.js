import { Router } from 'express'
import { authenticate } from '../../middleware/auth.js'
import { supabase } from '../../config/database.js'

const router = Router()

// GET /api/research/:leadId
router.get('/:leadId', authenticate, async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('research')
      .select('*')
      .eq('lead_id', req.params.leadId)
      .order('created_at', { ascending: false })
    if (error) throw error
    res.json(data)
  } catch (err) { next(err) }
})

export default router
