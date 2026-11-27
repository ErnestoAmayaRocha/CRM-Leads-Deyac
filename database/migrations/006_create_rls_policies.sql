-- ============================================================
-- Migración 006: Row Level Security (RLS) policies
-- Aplica después de crear todas las tablas
-- ============================================================

-- Habilitar RLS en todas las tablas
ALTER TABLE companies     ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads         ENABLE ROW LEVEL SECURITY;
ALTER TABLE research      ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages      ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log  ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_events ENABLE ROW LEVEL SECURITY;

-- ── NOTA IMPORTANTE ──────────────────────────────────────────────
-- El backend usa service_role key que bypasea RLS.
-- Las policies de abajo aplican solo si se usa anon/authenticated key
-- directamente desde el frontend (no recomendado para datos sensibles).
-- Se definen como seguridad de respaldo.

-- Usuarios autenticados pueden leer cualquier dato
CREATE POLICY "authenticated_read_companies"
  ON companies FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "authenticated_read_leads"
  ON leads FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "authenticated_read_research"
  ON research FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "authenticated_read_messages"
  ON messages FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "authenticated_read_activity"
  ON activity_log FOR SELECT
  TO authenticated
  USING (true);

-- Solo service_role puede escribir (backend)
-- Las policies de escritura bloquean el acceso directo desde el frontend
CREATE POLICY "service_role_write_companies"
  ON companies FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "service_role_write_leads"
  ON leads FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "service_role_write_research"
  ON research FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "service_role_write_messages"
  ON messages FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "service_role_write_activity"
  ON activity_log FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "service_role_write_webhooks"
  ON webhook_events FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
