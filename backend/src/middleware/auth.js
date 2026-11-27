import { supabase } from '../config/database.js'

/**
 * Middleware de autenticación. Verifica el JWT de Supabase
 * y adjunta el usuario a req.user.
 */
export async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token de autenticación requerido' })
  }

  const token = authHeader.slice(7)

  const { data: { user }, error } = await supabase.auth.getUser(token)

  if (error || !user) {
    return res.status(401).json({ message: 'Token inválido o expirado' })
  }

  req.user = user
  next()
}
