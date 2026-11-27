-- ============================================================
-- Migración 003: Tabla de investigaciones (Grok)
-- ============================================================

CREATE TYPE research_status AS ENUM ('queued', 'processing', 'completed', 'failed');

CREATE TABLE IF NOT EXISTS research (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lead_id         UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  type            TEXT NOT NULL DEFAULT 'full',
  status          research_status NOT NULL DEFAULT 'queued',
  provider        TEXT DEFAULT 'xai',
  model_used      TEXT,
  prompt_used     TEXT,
  raw_response    TEXT,
  structured_data JSONB DEFAULT '{}',
  tokens_used     INTEGER DEFAULT 0,
  error_message   TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_research_lead_id ON research (lead_id);
CREATE INDEX idx_research_status  ON research (status);

COMMENT ON TABLE research IS 'Resultados de investigación automática con Grok API';
