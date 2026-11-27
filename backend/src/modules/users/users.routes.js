import { Router } from 'express'
import { authenticate } from '../../middleware/auth.js'
import { supabase } from '../../config/database.js'

const router = Router()

// GET /api/users — solo admins
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { data: { users }, error } = await supabase.auth.admin.listUsers()
    if (error) throw error
    res.json(users.map((u) => ({
      id:        u.id,
      email:     u.email,
      full_name: u.user_metadata?.full_name,
      role:      u.user_metadata?.role ?? 'viewer',
      created_at: u.created_at,
    })))
  } catch (err) { next(err) }
})

// GET /api/users/me
router.get('/me', authenticate, (req, res) => {
  res.json({
    id:        req.user.id,
    email:     req.user.email,
    full_name: req.user.user_metadata?.full_name,
    role:      req.user.user_metadata?.role ?? 'viewer',
  })
})

export default router
