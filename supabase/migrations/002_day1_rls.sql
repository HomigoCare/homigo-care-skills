-- ============================================================================
-- HOMIGO CARE — Day 1 Row Level Security (RLS) & Least-Privilege Grants
--
-- Mandatory Rule #2:
--   Direct browser access to cnic_records, patient_health_records, and documents
--   is COMPLETELY BLOCKED. All reads/writes go ONLY through the Cloudflare Worker
--   (service_role), which verifies permissions and writes an immutable audit log.
--
-- Mandatory Rule #3:
--   public_providers view is readable for verified public profiles only.
--   Users CANNOT update role or verification_status (blocked by column grants,
--   RLS WITH CHECK, and BEFORE UPDATE triggers).
-- ============================================================================

-- 1. Enable RLS on EVERY table
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cnic_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_health_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Force RLS even for table owners where applicable (service_role bypasses RLS in Supabase)
ALTER TABLE public.cnic_records FORCE ROW LEVEL SECURITY;
ALTER TABLE public.patient_health_records FORCE ROW LEVEL SECURITY;
ALTER TABLE public.documents FORCE ROW LEVEL SECURITY;

-- 2. Reset default broad grants from anon / authenticated
REVOKE ALL ON TABLE public.user_roles FROM anon, authenticated;
REVOKE ALL ON TABLE public.profiles FROM anon, authenticated;
REVOKE ALL ON TABLE public.provider_profiles FROM anon, authenticated;
REVOKE ALL ON TABLE public.cnic_records FROM anon, authenticated;
REVOKE ALL ON TABLE public.patient_health_records FROM anon, authenticated;
REVOKE ALL ON TABLE public.documents FROM anon, authenticated;
REVOKE ALL ON TABLE public.bookings FROM anon, authenticated;
REVOKE ALL ON TABLE public.payment_submissions FROM anon, authenticated;
REVOKE ALL ON TABLE public.fee_config FROM anon, authenticated;
REVOKE ALL ON TABLE public.policies FROM anon, authenticated;
REVOKE ALL ON TABLE public.audit_logs FROM anon, authenticated;

-- 3. Grant minimal required privileges
-- Safe public directory view (verified providers only, no PII)
GRANT SELECT ON TABLE public.public_providers TO anon, authenticated;

-- user_roles: authenticated can read own roles; only admin/service_role mutates
GRANT SELECT ON TABLE public.user_roles TO authenticated;

-- profiles: owner read/insert/safe-column update only
GRANT SELECT, INSERT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (full_name, phone, preferred_language, city, zone, terms_accepted_at)
  ON TABLE public.profiles TO authenticated;

-- provider_profiles: owner read/insert/safe-column update ONLY (NOT verification_status!)
GRANT SELECT, INSERT ON TABLE public.provider_profiles TO authenticated;
GRANT UPDATE (
  display_name,
  category,
  qualification_pathway,
  city,
  zone,
  languages,
  services_summary,
  bio,
  home_address_private,
  registration_number_private,
  fee_min_pkr,
  fee_max_pkr,
  years_experience,
  is_available,
  is_directory_visible
) ON TABLE public.provider_profiles TO authenticated;

-- Sensitive tables: ZERO browser privileges (Worker service_role ONLY)
-- (cnic_records, patient_health_records, documents stay revoked from anon & authenticated)

-- bookings: patient/provider read, patient create, scoped update
GRANT SELECT, INSERT ON TABLE public.bookings TO authenticated;
GRANT UPDATE (status, patient_notes) ON TABLE public.bookings TO authenticated;

-- payment_submissions: submitter/admin read & submitter insert (status review via admin/worker)
GRANT SELECT, INSERT ON TABLE public.payment_submissions TO authenticated;

-- fee_config & policies: public read of active/published items
GRANT SELECT ON TABLE public.fee_config TO anon, authenticated;
GRANT SELECT ON TABLE public.policies TO anon, authenticated;

-- audit_logs: admin SELECT only; NO UPDATE/DELETE/TRUNCATE for anyone
GRANT SELECT ON TABLE public.audit_logs TO authenticated;

-- ----------------------------------------------------------------------------
-- POLICIES: user_roles
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS user_roles_select_own_or_admin ON public.user_roles;
CREATE POLICY user_roles_select_own_or_admin
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS user_roles_admin_insert ON public.user_roles;
CREATE POLICY user_roles_admin_insert
  ON public.user_roles FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS user_roles_admin_update ON public.user_roles;
CREATE POLICY user_roles_admin_update
  ON public.user_roles FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- POLICIES: profiles
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS profiles_select_own_or_admin ON public.profiles;
CREATE POLICY profiles_select_own_or_admin
  ON public.profiles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- POLICIES: provider_profiles
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS provider_profiles_select_own_or_admin ON public.provider_profiles;
CREATE POLICY provider_profiles_select_own_or_admin
  ON public.provider_profiles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS provider_profiles_insert_own_pending ON public.provider_profiles;
CREATE POLICY provider_profiles_insert_own_pending
  ON public.provider_profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND verification_status = 'pending'
    AND verified_at IS NULL
    AND verified_by IS NULL
  );

DROP POLICY IF EXISTS provider_profiles_update_own_safe ON public.provider_profiles;
CREATE POLICY provider_profiles_update_own_safe
  ON public.provider_profiles FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- POLICIES: cnic_records — DIRECT BROWSER ACCESS EXPLICITLY DENIED
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS cnic_records_deny_all_browser ON public.cnic_records;
CREATE POLICY cnic_records_deny_all_browser
  ON public.cnic_records FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

-- ----------------------------------------------------------------------------
-- POLICIES: patient_health_records — DIRECT BROWSER ACCESS EXPLICITLY DENIED
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS health_records_deny_all_browser ON public.patient_health_records;
CREATE POLICY health_records_deny_all_browser
  ON public.patient_health_records FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

-- ----------------------------------------------------------------------------
-- POLICIES: documents — DIRECT BROWSER ACCESS EXPLICITLY DENIED
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS documents_deny_all_browser ON public.documents;
CREATE POLICY documents_deny_all_browser
  ON public.documents FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

-- ----------------------------------------------------------------------------
-- POLICIES: bookings
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS bookings_select_party_or_admin ON public.bookings;
CREATE POLICY bookings_select_party_or_admin
  ON public.bookings FOR SELECT
  TO authenticated
  USING (
    patient_user_id = auth.uid()
    OR provider_user_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS bookings_insert_patient_own ON public.bookings;
CREATE POLICY bookings_insert_patient_own
  ON public.bookings FOR INSERT
  TO authenticated
  WITH CHECK (
    patient_user_id = auth.uid()
    AND status = 'requested'
  );

DROP POLICY IF EXISTS bookings_update_party_or_admin ON public.bookings;
CREATE POLICY bookings_update_party_or_admin
  ON public.bookings FOR UPDATE
  TO authenticated
  USING (
    patient_user_id = auth.uid()
    OR provider_user_id = auth.uid()
    OR public.is_admin()
  )
  WITH CHECK (
    patient_user_id = auth.uid()
    OR provider_user_id = auth.uid()
    OR public.is_admin()
  );

-- ----------------------------------------------------------------------------
-- POLICIES: payment_submissions
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS payment_submissions_select_owner_or_admin ON public.payment_submissions;
CREATE POLICY payment_submissions_select_owner_or_admin
  ON public.payment_submissions FOR SELECT
  TO authenticated
  USING (
    submitted_by_user_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS payment_submissions_insert_owner ON public.payment_submissions;
CREATE POLICY payment_submissions_insert_owner
  ON public.payment_submissions FOR INSERT
  TO authenticated
  WITH CHECK (
    submitted_by_user_id = auth.uid()
    AND status = 'submitted'
    AND EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_id
        AND b.patient_user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- POLICIES: fee_config & policies (public read active/published; admin write)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS fee_config_read_active ON public.fee_config;
CREATE POLICY fee_config_read_active
  ON public.fee_config FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS policies_read_published ON public.policies;
CREATE POLICY policies_read_published
  ON public.policies FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_admin());

-- ----------------------------------------------------------------------------
-- POLICIES: audit_logs (admin read-only; no browser insert/update/delete)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS audit_logs_select_admin_only ON public.audit_logs;
CREATE POLICY audit_logs_select_admin_only
  ON public.audit_logs FOR SELECT
  TO authenticated
  USING (public.is_admin());
