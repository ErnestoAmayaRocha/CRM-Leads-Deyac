-- ============================================================
-- Migración 001: Tabla de empresas
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS companies (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name         TEXT NOT NULL,
  domain       TEXT UNIQUE,
  industry     TEXT,
  size         TEXT,
  website      TEXT,
  linkedin_url TEXT,
  description  TEXT,
  research_data JSONB DEFAULT '{}',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_companies_domain ON companies (domain);
CREATE INDEX idx_companies_name   ON companies (name);

COMMENT ON TABLE companies IS 'Empresas asociadas a los leads del CRM';
