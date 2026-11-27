/**
 * Middleware de control de roles.
 * Uso: router.get('/ruta', authenticate, roleGuard(['admin', 'sales_manager']), handler)
 */
export function roleGuard(allowedRoles) {
  return (req, res, next) => {
    const userRole = req.user?.user_metadata?.role ?? 'viewer'

    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        message: `Acceso denegado. Rol requerido: ${allowedRoles.join(' o ')}`,
      })
    }

    next()
  }
}
