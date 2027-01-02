-- ============================================================================
-- HOMIGO CARE — Day 1 Core Database Schema (Supabase PostgreSQL)
-- Priority MVP scope: signup, provider approval, booking, payment proof.
-- Note: Chat/messaging tables are intentionally deferred (optional) until
-- the core flow above is complete and verified.
--
-- Mandatory Day 1 Rules Enforced Here:
-- 1. Plain CNIC is NEVER stored in the database (only AES-256-GCM ciphertext,
--    IV, key version, HMAC blind hash for duplicate checks, and last 4 digits).
-- 2. Health records, CNIC records, and document metadata are accessed ONLY
--    through the Cloudflare Worker (service_role) so every read/write logs an
--    immutable row in audit_logs. Direct browser access is blocked in 002_day1_rls.sql.
-- 3. public_providers view exposes ONLY verified providers and safe public columns.
--    Users cannot escalate role or verification_status (RLS + triggers + column grants).
-- 4. Documents cannot be marked verified unless server-verified size & MIME exist.
-- 5. audit_logs is strictly append-only (UPDATE/DELETE blocked by trigger).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_role') THEN
    CREATE TYPE public.app_role AS ENUM (
      'patient',
      'doctor',
      'nurse_diploma',
      'nurse_degree',
      'student',
      'admin',
      'super_admin'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'verification_status') THEN
    CREATE TYPE public.verification_status AS ENUM (
      'pending',
      'under_review',
      'verified',
      'changes_requested',
      'rejected',
      'suspended'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'document_category') THEN
    CREATE TYPE public.document_category AS ENUM (
      'cnic_front',
      'cnic_back',
      'cv',
      'license_cert',
      'degree_diploma',
      'student_intro_video',
      'medical_report',
      'payment_proof',
      'profile_photo'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'document_status') THEN
    CREATE TYPE public.document_status AS ENUM (
      'pending_upload',
      'verified',
      'rejected',
      'deleted'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'booking_status') THEN
    CREATE TYPE public.booking_status AS ENUM (
      'requested',
      'accepted',
      'on_the_way',
      'in_progress',
      'completed',
      'cancelled',
      'disputed'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status') THEN
    CREATE TYPE public.payment_status AS ENUM (
      'submitted',
      'under_review',
      'verified',
      'rejected',
      'refunded'
    );
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- Helper: updated_at timestamp trigger
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := timezone('utc', now());
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. user_roles (authoritative role source; NEVER trust client user_metadata)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  granted_by uuid REFERENCES auth.users(id),
  granted_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, role)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);

-- Helper functions using SECURITY DEFINER with fixed search_path
CREATE OR REPLACE FUNCTION public.is_service_role()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(current_setting('request.jwt.claim.role', true), '') = 'service_role'
      OR current_user IN ('service_role', 'postgres');
$$;

CREATE OR REPLACE FUNCTION public.has_role(target_role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role = target_role
      AND ur.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role IN ('admin', 'super_admin')
      AND ur.is_active = true
  );
$$;

-- Block non-admin/non-service role tampering
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.is_service_role() OR public.is_admin() THEN
    RETURN COALESCE(NEW, OLD);
  END IF;
  RAISE EXCEPTION 'Forbidden: users cannot modify role assignments'
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS trg_user_roles_no_escalation ON public.user_roles;
CREATE TRIGGER trg_user_roles_no_escalation
  BEFORE INSERT OR UPDATE OR DELETE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- ----------------------------------------------------------------------------
-- 2. profiles (general identity, NO plain CNIC, NO medical notes)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  phone text,
  preferred_language text NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'ur')),
  city text NOT NULL DEFAULT 'Islamabad',
  zone text,
  account_status text NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'suspended', 'deletion_requested')),
  terms_accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.prevent_profile_status_tampering()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT (public.is_service_role() OR public.is_admin()) THEN
    IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Forbidden: cannot change profile owner' USING ERRCODE = '42501';
    END IF;
    IF NEW.account_status IS DISTINCT FROM OLD.account_status THEN
      RAISE EXCEPTION 'Forbidden: users cannot change account_status' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_no_status_tamper ON public.profiles;
CREATE TRIGGER trg_profiles_no_status_tamper
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_status_tampering();

-- ----------------------------------------------------------------------------
-- 3. provider_profiles (doctors, nurses, students; separate private vs public)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.provider_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(trim(display_name)) >= 2),
  category text NOT NULL CHECK (category IN ('doctor', 'nurse_diploma', 'nurse_degree', 'student')),
  qualification_pathway text NOT NULL,
  city text NOT NULL DEFAULT 'Islamabad',
  zone text,
  languages text[] NOT NULL DEFAULT ARRAY['en', 'ur']::text[],
  services_summary text,
  bio text,
  home_address_private text,
  registration_number_private text,
  fee_min_pkr integer CHECK (fee_min_pkr IS NULL OR fee_min_pkr >= 0),
  fee_max_pkr integer CHECK (fee_max_pkr IS NULL OR fee_max_pkr >= fee_min_pkr),
  years_experience integer NOT NULL DEFAULT 0 CHECK (years_experience >= 0 AND years_experience <= 70),
  is_available boolean NOT NULL DEFAULT false,
  is_directory_visible boolean NOT NULL DEFAULT false,
  verification_status public.verification_status NOT NULL DEFAULT 'pending',
  verified_at timestamptz,
  verified_by uuid REFERENCES auth.users(id),
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_provider_profiles_status_city
  ON public.provider_profiles(verification_status, city);

DROP TRIGGER IF EXISTS trg_provider_profiles_updated_at ON public.provider_profiles;
CREATE TRIGGER trg_provider_profiles_updated_at
  BEFORE UPDATE ON public.provider_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Prevent users from approving or verifying themselves
CREATE OR REPLACE FUNCTION public.prevent_verification_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.is_service_role() OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.verification_status IS DISTINCT FROM 'pending'
       OR NEW.verified_at IS NOT NULL
       OR NEW.verified_by IS NOT NULL
       OR NEW.rejection_reason IS NOT NULL THEN
      RAISE EXCEPTION 'Forbidden: new providers must start as pending'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Forbidden: cannot change provider owner' USING ERRCODE = '42501';
    END IF;
    IF NEW.verification_status IS DISTINCT FROM OLD.verification_status
       OR NEW.verified_at IS DISTINCT FROM OLD.verified_at
       OR NEW.verified_by IS DISTINCT FROM OLD.verified_by
       OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason THEN
      RAISE EXCEPTION 'Forbidden: users cannot modify verification_status or approval fields'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_provider_no_self_verify ON public.provider_profiles;
CREATE TRIGGER trg_provider_no_self_verify
  BEFORE INSERT OR UPDATE ON public.provider_profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_verification_escalation();

-- Safe public view: ONLY verified & directory-visible providers, safe columns ONLY.
-- Explicitly excludes phone, email, home_address_private, registration_number_private,
-- rejection_reason, verified_by, and any CNIC or document references.
DROP VIEW IF EXISTS public.public_providers;
CREATE VIEW public.public_providers
WITH (security_barrier = true)
AS
SELECT
  pp.user_id,
  pp.display_name,
  pp.category,
  pp.qualification_pathway,
  pp.city,
  pp.zone,
  pp.languages,
  pp.services_summary,
  pp.bio,
  pp.fee_min_pkr,
  pp.fee_max_pkr,
  pp.years_experience,
  pp.is_available,
  pp.verified_at
FROM public.provider_profiles pp
WHERE pp.verification_status = 'verified'
  AND pp.is_directory_visible = true;

-- ----------------------------------------------------------------------------
-- 4. cnic_records (ENCRYPTED ONLY — NEVER plain CNIC)
--    Worker-only access so every view/decrypt writes an immutable audit log.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cnic_records (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  cnic_ciphertext text NOT NULL,
  cnic_iv text NOT NULL,
  cnic_key_version integer NOT NULL DEFAULT 1 CHECK (cnic_key_version >= 1),
  cnic_last4 text NOT NULL CHECK (cnic_last4 ~ '^[0-9]{4}$'),
  cnic_hmac_hash text NOT NULL UNIQUE CHECK (char_length(cnic_hmac_hash) = 64),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_cnic_records_updated_at ON public.cnic_records;
CREATE TRIGGER trg_cnic_records_updated_at
  BEFORE UPDATE ON public.cnic_records
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. patient_health_records (Worker-only access + audit log every time)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.patient_health_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  record_type text NOT NULL CHECK (record_type IN ('allergies', 'conditions', 'medications', 'vitals', 'visit_note', 'emergency_summary')),
  payload_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  recorded_by_user_id uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_health_records_patient_id
  ON public.patient_health_records(patient_user_id);

DROP TRIGGER IF EXISTS trg_health_records_updated_at ON public.patient_health_records;
CREATE TRIGGER trg_health_records_updated_at
  BEFORE UPDATE ON public.patient_health_records
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. documents (private R2 metadata; Worker-only access + server re-check)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category public.document_category NOT NULL,
  r2_object_key text NOT NULL UNIQUE,
  original_filename text NOT NULL,
  declared_mime_type text NOT NULL,
  declared_size_bytes integer NOT NULL CHECK (declared_size_bytes > 0),
  verified_mime_type text,
  verified_size_bytes integer CHECK (verified_size_bytes IS NULL OR verified_size_bytes > 0),
  sha256_hex text CHECK (sha256_hex IS NULL OR char_length(sha256_hex) = 64),
  status public.document_status NOT NULL DEFAULT 'pending_upload',
  rejection_reason text,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  -- Cannot mark a file verified until server re-checks actual size & MIME bytes
  CONSTRAINT chk_document_verified_metadata CHECK (
    status <> 'verified'
    OR (verified_mime_type IS NOT NULL AND verified_size_bytes IS NOT NULL AND sha256_hex IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_documents_owner ON public.documents(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_documents_status ON public.documents(status);

DROP TRIGGER IF EXISTS trg_documents_updated_at ON public.documents;
CREATE TRIGGER trg_documents_updated_at
  BEFORE UPDATE ON public.documents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. bookings (core MVP service booking flow)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_user_id uuid NOT NULL REFERENCES auth.users(id),
  provider_user_id uuid REFERENCES auth.users(id),
  service_type text NOT NULL,
  city text NOT NULL DEFAULT 'Islamabad',
  zone text,
  scheduled_for timestamptz NOT NULL,
  address_summary text NOT NULL,
  fee_pkr integer NOT NULL CHECK (fee_pkr >= 0),
  status public.booking_status NOT NULL DEFAULT 'requested',
  patient_notes text,
  idempotency_key text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_bookings_patient ON public.bookings(patient_user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_provider ON public.bookings(provider_user_id);

DROP TRIGGER IF EXISTS trg_bookings_updated_at ON public.bookings;
CREATE TRIGGER trg_bookings_updated_at
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. payment_submissions (manual proof workflow for MVP launch)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE RESTRICT,
  submitted_by_user_id uuid NOT NULL REFERENCES auth.users(id),
  method text NOT NULL CHECK (method IN ('bank_transfer', 'jazzcash', 'easypaisa', 'cash')),
  amount_pkr integer NOT NULL CHECK (amount_pkr > 0),
  transaction_ref text,
  proof_document_id uuid REFERENCES public.documents(id),
  status public.payment_status NOT NULL DEFAULT 'submitted',
  reviewed_by uuid REFERENCES auth.users(id),
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_payment_submissions_booking ON public.payment_submissions(booking_id);

DROP TRIGGER IF EXISTS trg_payment_submissions_updated_at ON public.payment_submissions;
CREATE TRIGGER trg_payment_submissions_updated_at
  BEFORE UPDATE ON public.payment_submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 9. fee_config & policies (admin-controlled, read-only for public/users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.fee_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_code text NOT NULL UNIQUE,
  display_name_en text NOT NULL,
  display_name_ur text NOT NULL,
  base_fee_pkr integer NOT NULL CHECK (base_fee_pkr >= 0),
  commission_bps integer NOT NULL DEFAULT 1000 CHECK (commission_bps >= 0 AND commission_bps <= 5000),
  effective_from timestamptz NOT NULL DEFAULT timezone('utc', now()),
  is_active boolean NOT NULL DEFAULT true,
  updated_by uuid REFERENCES auth.users(id),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title_en text NOT NULL,
  title_ur text NOT NULL,
  body_en text NOT NULL,
  body_ur text NOT NULL,
  version integer NOT NULL DEFAULT 1,
  is_published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  updated_by uuid REFERENCES auth.users(id),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 10. audit_logs (immutable append-only trail for sensitive access & changes)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES auth.users(id),
  actor_role text NOT NULL,
  action text NOT NULL,
  target_table text NOT NULL,
  target_id text,
  purpose text,
  outcome text NOT NULL CHECK (outcome IN ('allowed', 'denied', 'rejected_file', 'error')),
  request_ip_hash text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_target ON public.audit_logs(target_table, target_id);

CREATE OR REPLACE FUNCTION public.prevent_audit_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Forbidden: audit_logs are immutable and cannot be updated or deleted'
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_mutation();
