-- ============================================================
-- Migración 005: Tabla de log de actividades y webhook events
-- ============================================================

CREATE TABLE IF NOT EXISTS activity_log (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  entity_id    UUID,
  entity_type  TEXT NOT NULL,
  action       TEXT NOT NULL,
  metadata     JSONB DEFAULT '{}',
  performed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ip_address   TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_activity_entity    ON activity_log (entity_id, entity_type);
CREATE INDEX idx_activity_action    ON activity_log (action);
CREATE INDEX idx_activity_created   ON activity_log (created_at DESC);
CREATE INDEX idx_activity_performer ON activity_log (performed_by);

COMMENT ON TABLE activity_log IS 'Historial de todas las acciones del sistema';

-- ── Webhook Events ────────────────────────────────────────────────

CREATE TYPE webhook_status AS ENUM ('received', 'processing', 'completed', 'failed');

CREATE TABLE IF NOT EXISTS webhook_events (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source       TEXT NOT NULL DEFAULT 'form',
  form_id      TEXT,
  status       webhook_status NOT NULL DEFAULT 'received',
  raw_payload  JSONB NOT NULL DEFAULT '{}',
  lead_id      UUID REFERENCES leads(id) ON DELETE SET NULL,
  error_message TEXT,
  received_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);

CREATE INDEX idx_webhook_status  ON webhook_events (status);
CREATE INDEX idx_webhook_lead_id ON webhook_events (lead_id);

COMMENT ON TABLE webhook_events IS 'Registro de todos los webhooks recibidos desde formularios externos';
