-- ============================================================================
-- HOMIGO CARE — Day 2 Schema (Professionals: Doctor & Nurse + Admin Review)
-- Patient features are intentionally NOT included in Day 2.
--
-- Requirements Covered:
-- 1. Professional profile + PMDC/PNC application lifecycle
-- 2. Additional upload categories: certificate & registration_fee_receipt
-- 3. Terms & Privacy consent records with version & timestamp (immutable)
-- 4. Registration fee payment receipt verification table
-- 5. Admin decision fields (approve, reject, changes_requested + doc list)
-- ============================================================================

-- 1. Extend document_category enum with certificate & registration_fee_receipt
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'document_category' AND e.enumlabel = 'certificate'
  ) THEN
    ALTER TYPE public.document_category ADD VALUE 'certificate';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'document_category' AND e.enumlabel = 'registration_fee_receipt'
  ) THEN
    ALTER TYPE public.document_category ADD VALUE 'registration_fee_receipt';
  END IF;
END $$;

-- 2. consent_records (immutable Terms & Privacy acceptance with version + timestamp)
CREATE TABLE IF NOT EXISTS public.consent_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  policy_slug text NOT NULL CHECK (policy_slug IN ('terms', 'privacy')),
  policy_version text NOT NULL CHECK (char_length(trim(policy_version)) >= 2),
  accepted boolean NOT NULL CHECK (accepted = true),
  accepted_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  ip_hash text,
  user_agent_summary text,
  UNIQUE (user_id, policy_slug, policy_version)
);

CREATE INDEX IF NOT EXISTS idx_consent_records_user ON public.consent_records(user_id);

CREATE OR REPLACE FUNCTION public.prevent_consent_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Forbidden: consent_records are immutable and cannot be updated or deleted'
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS trg_consent_records_immutable ON public.consent_records;
CREATE TRIGGER trg_consent_records_immutable
  BEFORE UPDATE OR DELETE ON public.consent_records
  FOR EACH ROW EXECUTE FUNCTION public.prevent_consent_mutation();

-- 3. professional_applications (Doctor & Nurse PMDC/PNC review workflow)
CREATE TABLE IF NOT EXISTS public.professional_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('doctor', 'nurse_diploma', 'nurse_degree')),
  qualification_pathway text NOT NULL CHECK (char_length(trim(qualification_pathway)) >= 2),
  licensing_body text NOT NULL CHECK (licensing_body IN ('PMDC', 'PNC')),
  registration_number text NOT NULL CHECK (char_length(trim(registration_number)) >= 3),
  specialization text,
  institution_name text,
  years_experience integer NOT NULL DEFAULT 0 CHECK (years_experience >= 0 AND years_experience <= 70),
  city text NOT NULL DEFAULT 'Islamabad',
  zone text,
  status text NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'submitted', 'under_review', 'changes_requested', 'approved', 'rejected')
  ),
  requested_doc_categories text[] NOT NULL DEFAULT ARRAY[]::text[],
  admin_note text,
  internal_reviewer_note text,
  submitted_at timestamptz,
  reviewed_by uuid REFERENCES auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  -- Keep doctor mapped to PMDC and nurses mapped to PNC
  CONSTRAINT chk_licensing_body_matches_category CHECK (
    (category = 'doctor' AND licensing_body = 'PMDC')
    OR (category IN ('nurse_diploma', 'nurse_degree') AND licensing_body = 'PNC')
  )
);

CREATE INDEX IF NOT EXISTS idx_prof_apps_status ON public.professional_applications(status);
CREATE INDEX IF NOT EXISTS idx_prof_apps_category ON public.professional_applications(category);

DROP TRIGGER IF EXISTS trg_prof_apps_updated_at ON public.professional_applications;
CREATE TRIGGER trg_prof_apps_updated_at
  BEFORE UPDATE ON public.professional_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.prevent_application_tampering()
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
    IF NEW.status NOT IN ('draft', 'submitted')
       OR NEW.reviewed_by IS NOT NULL
       OR NEW.reviewed_at IS NOT NULL
       OR NEW.admin_note IS NOT NULL
       OR NEW.internal_reviewer_note IS NOT NULL
       OR cardinality(NEW.requested_doc_categories) > 0 THEN
      RAISE EXCEPTION 'Forbidden: applicants cannot set admin review fields'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Forbidden: cannot change application owner' USING ERRCODE = '42501';
    END IF;
    IF NEW.status IN ('under_review', 'changes_requested', 'approved', 'rejected')
       AND NEW.status IS DISTINCT FROM OLD.status THEN
      RAISE EXCEPTION 'Forbidden: applicants cannot approve, reject, or review their own application'
        USING ERRCODE = '42501';
    END IF;
    IF NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
       OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
       OR NEW.admin_note IS DISTINCT FROM OLD.admin_note
       OR NEW.internal_reviewer_note IS DISTINCT FROM OLD.internal_reviewer_note
       OR NEW.requested_doc_categories IS DISTINCT FROM OLD.requested_doc_categories THEN
      RAISE EXCEPTION 'Forbidden: applicants cannot modify reviewer fields'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prof_apps_no_tamper ON public.professional_applications;
CREATE TRIGGER trg_prof_apps_no_tamper
  BEFORE INSERT OR UPDATE ON public.professional_applications
  FOR EACH ROW EXECUTE FUNCTION public.prevent_application_tampering();

-- 4. registration_fee_payments (one-time/onboarding fee proof before bookings)
CREATE TABLE IF NOT EXISTS public.registration_fee_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES public.professional_applications(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  method text NOT NULL CHECK (method IN ('bank_transfer', 'jazzcash', 'easypaisa')),
  amount_pkr integer NOT NULL CHECK (amount_pkr > 0),
  transaction_ref text NOT NULL CHECK (char_length(trim(transaction_ref)) >= 4),
  sender_account_last4 text CHECK (sender_account_last4 IS NULL OR sender_account_last4 ~ '^[0-9]{4}$'),
  receipt_document_id uuid REFERENCES public.documents(id),
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'verified', 'rejected')),
  review_note text,
  reviewed_by uuid REFERENCES auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_reg_fee_payments_app ON public.registration_fee_payments(application_id);
CREATE INDEX IF NOT EXISTS idx_reg_fee_payments_status ON public.registration_fee_payments(status);

DROP TRIGGER IF EXISTS trg_reg_fee_payments_updated_at ON public.registration_fee_payments;
CREATE TRIGGER trg_reg_fee_payments_updated_at
  BEFORE UPDATE ON public.registration_fee_payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.prevent_reg_fee_tampering()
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
    IF NEW.status IS DISTINCT FROM 'submitted'
       OR NEW.reviewed_by IS NOT NULL
       OR NEW.reviewed_at IS NOT NULL
       OR NEW.review_note IS NOT NULL THEN
      RAISE EXCEPTION 'Forbidden: applicants cannot self-verify registration fee payments'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    RAISE EXCEPTION 'Forbidden: registration fee payments can only be updated by authorized admin'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reg_fee_no_tamper ON public.registration_fee_payments;
CREATE TRIGGER trg_reg_fee_no_tamper
  BEFORE INSERT OR UPDATE ON public.registration_fee_payments
  FOR EACH ROW EXECUTE FUNCTION public.prevent_reg_fee_tampering();

-- 5. Draft Terms & Privacy policies (placeholder pending lawyer final copy)
INSERT INTO public.policies (slug, title_en, title_ur, body_en, body_ur, version, is_published, published_at)
VALUES
  (
    'terms',
    'Terms of Service (Draft — Pending Lawyer Review)',
    'شرائطِ استعمال (ڈرافٹ — وکیل کے جائزے کے لیے)',
    'DRAFT PLACEHOLDER: Final legal text will be supplied by a qualified lawyer before public launch.',
    'ڈرافٹ ٹیکسٹ: پبلک لانچ سے پہلے مستند وکیل حتمی قانونی متن فراہم کرے گا۔',
    1,
    true,
    timezone('utc', now())
  ),
  (
    'privacy',
    'Privacy Notice (Draft — Pending Lawyer Review)',
    'پرائیویسی نوٹس (ڈرافٹ — وکیل کے جائزے کے لیے)',
    'DRAFT PLACEHOLDER: CNIC values are stored encrypted only; documents are private; every admin view and download is logged. Final legal text will be supplied by a qualified lawyer before public launch.',
    'ڈرافٹ ٹیکسٹ: CNIC صرف encrypted شکل میں محفوظ ہوگا، تمام دستاویزات پرائیویٹ رہیں گی اور ایڈمن کے ہر view اور download کا آڈٹ لاگ بنے گا۔ حتمی متن وکیل فراہم کرے گا۔',
    1,
    true,
    timezone('utc', now())
  )
ON CONFLICT (slug) DO NOTHING;
