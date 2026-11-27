-- ============================================================
-- Migración 002: Tabla de leads
-- ============================================================

CREATE TYPE lead_status AS ENUM (
  'new', 'researching', 'research_done',
  'message_pending', 'message_approved', 'sent', 'archived'
);

CREATE TYPE lead_priority AS ENUM ('low', 'medium', 'high');

CREATE TABLE IF NOT EXISTS leads (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id     UUID REFERENCES companies(id) ON DELETE SET NULL,
  first_name     TEXT NOT NULL DEFAULT '',
  last_name      TEXT NOT NULL DEFAULT '',
  email          TEXT NOT NULL UNIQUE,
  phone          TEXT,
  job_title      TEXT,
  linkedin_url   TEXT,
  source         TEXT DEFAULT 'webhook',
  source_form_id TEXT,
  status         lead_status NOT NULL DEFAULT 'new',
  priority       lead_priority NOT NULL DEFAULT 'medium',
  custom_fields  JSONB DEFAULT '{}',
  assigned_to    UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_leads_email      ON leads (email);
CREATE INDEX idx_leads_status     ON leads (status);
CREATE INDEX idx_leads_company_id ON leads (company_id);
CREATE INDEX idx_leads_assigned   ON leads (assigned_to);
CREATE INDEX idx_leads_created    ON leads (created_at DESC);

COMMENT ON TABLE leads IS 'Prospectos comerciales del CRM';
COMMENT ON COLUMN leads.email IS 'Email único — usado para deduplicación';
