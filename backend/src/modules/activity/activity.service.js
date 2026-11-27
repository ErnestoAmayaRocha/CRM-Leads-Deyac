import { supabase } from '../../config/database.js'
import { logger } from '../../utils/logger.js'

/**
 * Registra un evento en la tabla activity_log.
 * No lanza errores para no interrumpir el flujo principal.
 */
export async function logActivity({ entity_id, entity_type, action, metadata = {}, performed_by = null, ip_address = null }) {
  try {
    await supabase.from('activity_log').insert({
      entity_id,
      entity_type,
      action,
      metadata,
      performed_by,
      ip_address,
    })
  } catch (err) {
    logger.error({ err }, 'Error al registrar actividad')
  }
}
