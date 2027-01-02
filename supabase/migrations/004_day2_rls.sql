-- ============================================================================
-- HOMIGO CARE — Day 2 Row Level Security (Professionals & Admin)
--
-- Security Model:
-- - consent_records: owner read-only (immutable, inserted via Worker)
-- - professional_applications: owner reads safe columns (NOT internal_reviewer_note);
--   admin views full applications through Worker (with audit logs)
-- - registration_fee_payments: owner read-only; status verified by admin via Worker
-- - All CNIC decrypt, document preview/download, and admin review actions MUST go
--   through the Cloudflare Worker so immutable audit_logs entries are written.
-- ============================================================================

ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.professional_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registration_fee_payments ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.consent_records FROM anon, authenticated;
REVOKE ALL ON TABLE public.professional_applications FROM anon, authenticated;
REVOKE ALL ON TABLE public.registration_fee_payments FROM anon, authenticated;

-- Safe owner SELECT grants (note: internal_reviewer_note is NOT granted to browser)
GRANT SELECT ON TABLE public.consent_records TO authenticated;
GRANT SELECT (
  id,
  user_id,
  category,
  qualification_pathway,
  licensing_body,
  registration_number,
  specialization,
  institution_name,
  years_experience,
  city,
  zone,
  status,
  requested_doc_categories,
  admin_note,
  submitted_at,
  reviewed_at,
  created_at,
  updated_at
) ON TABLE public.professional_applications TO authenticated;

GRANT SELECT ON TABLE public.registration_fee_payments TO authenticated;

-- POLICIES: consent_records
DROP POLICY IF EXISTS consent_records_select_own_or_admin ON public.consent_records;
CREATE POLICY consent_records_select_own_or_admin
  ON public.consent_records FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

-- POLICIES: professional_applications
DROP POLICY IF EXISTS prof_apps_select_own_or_admin ON public.professional_applications;
CREATE POLICY prof_apps_select_own_or_admin
  ON public.professional_applications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

-- POLICIES: registration_fee_payments
DROP POLICY IF EXISTS reg_fee_payments_select_own_or_admin ON public.registration_fee_payments;
CREATE POLICY reg_fee_payments_select_own_or_admin
  ON public.registration_fee_payments FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());
