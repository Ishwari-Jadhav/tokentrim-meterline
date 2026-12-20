-- TokenTrim (Meterline) - Supabase Reports Schema
-- Run this SQL once in the Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS public.reports (
  id text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  -- Lead capture fields (never exposed in public /r/[id] views or API responses)
  email text NOT NULL,
  company_name text,
  role text,
  spend_band text,
  -- Audit inputs and deterministic calculation output
  lines jsonb NOT NULL,
  report jsonb NOT NULL,
  -- Convenience indexed columns for analytics and CRM follow-ups
  current_monthly_cost numeric NOT NULL,
  optimized_monthly_cost numeric NOT NULL,
  total_annual_savings numeric NOT NULL,
  summary_tier text NOT NULL CHECK (summary_tier IN ('high_savings', 'standard', 'already_efficient'))
);

CREATE INDEX IF NOT EXISTS reports_created_at_idx ON public.reports (created_at DESC);
CREATE INDEX IF NOT EXISTS reports_summary_tier_idx ON public.reports (summary_tier);

-- Lock down direct public access; server routes access this table with SUPABASE_SERVICE_ROLE_KEY.
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
