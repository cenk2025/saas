-- Voon Business: usage limits, pilot plans and team invites.
-- Run once in Supabase → SQL Editor → Run (safe to re-run). Needed after supabase/setup.sql.

-- One row per AI run, used for the free tier's monthly limits
CREATE TABLE IF NOT EXISTS ai_usage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    kind TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ai_usage_company_kind_created ON ai_usage(company_id, kind, created_at DESC);
ALTER TABLE ai_usage ENABLE ROW LEVEL SECURITY;

-- Plan set by a platform admin (e.g. 'business' for a pilot customer); overrides Stripe when set
ALTER TABLE companies ADD COLUMN IF NOT EXISTS plan_override TEXT;
