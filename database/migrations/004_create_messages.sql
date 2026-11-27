-- ============================================================
-- Migración 004: Tabla de mensajes
-- ============================================================

CREATE TYPE message_status AS ENUM (
  'draft', 'pending_approval', 'approved', 'rejected', 'sent', 'failed'
);

CREATE TYPE message_channel AS ENUM ('email', 'whatsapp');

CREATE TABLE IF NOT EXISTS messages (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lead_id       UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  research_id   UUID REFERENCES research(id) ON DELETE SET NULL,
  channel       message_channel NOT NULL DEFAULT 'email',
  subject       TEXT,
  body_original TEXT NOT NULL,
  body_edited   TEXT,
  status        message_status NOT NULL DEFAULT 'draft',
  created_by    UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_by   UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_at   TIMESTAMPTZ,
  sent_at       TIMESTAMPTZ,
  send_error    TEXT,
  retry_count   INTEGER DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_messages_lead_id ON messages (lead_id);
CREATE INDEX idx_messages_status  ON messages (status);
CREATE INDEX idx_messages_created ON messages (created_at DESC);

COMMENT ON TABLE messages IS 'Mensajes comerciales generados por Grok, pendientes de aprobación';
COMMENT ON COLUMN messages.body_edited IS 'Versión editable por el usuario — es lo que se envía';
