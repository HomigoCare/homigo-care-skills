-- ============================================================================
-- HOMIGO CARE — Day 1 Automated SQL RLS Test Suite
-- Run in Supabase SQL Editor (after 001_day1_schema.sql, 002_day1_rls.sql,
-- and seed_fake.sql). Everything runs inside a transaction and ROLLS BACK.
-- Every test prints NOTICE 'PASS: ...' or raises EXCEPTION 'FAIL: ...'.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- Test 1: No plain CNIC column exists anywhere in public schema
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  bad_col_count integer;
BEGIN
  SELECT count(*) INTO bad_col_count
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND column_name IN ('cnic', 'cnic_number', 'plain_cnic', 'national_id');

  IF bad_col_count > 0 THEN
    RAISE EXCEPTION 'FAIL: Found % plain CNIC column(s) in public schema!', bad_col_count;
  END IF;
  RAISE NOTICE 'PASS: Test 1 — Zero plain CNIC columns in public schema';
END $$;

-- ----------------------------------------------------------------------------
-- Test 2: Anonymous visitor sees ONLY verified provider & NO private columns
-- ----------------------------------------------------------------------------
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{}', true);

DO $$
DECLARE
  visible_count integer;
  pending_count integer;
BEGIN
  SELECT count(*) INTO visible_count FROM public.public_providers;
  SELECT count(*) INTO pending_count
  FROM public.public_providers
  WHERE user_id = '44444444-4444-4444-8444-444444444444';

  IF visible_count <> 1 OR pending_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: public_providers leaked unverified rows (visible=%, pending=%)', visible_count, pending_count;
  END IF;
  RAISE NOTICE 'PASS: Test 2 — Anon sees only verified provider in public_providers';
END $$;

-- Test 3: Anon CANNOT read provider_profiles directly
DO $$
BEGIN
  PERFORM 1 FROM public.provider_profiles LIMIT 1;
  RAISE EXCEPTION 'FAIL: anon was allowed to read provider_profiles directly!';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: Test 3 — Anon blocked from direct provider_profiles SELECT';
END $$;

-- Test 4: Anon CANNOT read cnic_records, patient_health_records, or documents
DO $$
BEGIN
  PERFORM 1 FROM public.cnic_records LIMIT 1;
  RAISE EXCEPTION 'FAIL: anon read cnic_records!';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: Test 4a — Anon blocked from cnic_records';
END $$;

DO $$
BEGIN
  PERFORM 1 FROM public.patient_health_records LIMIT 1;
  RAISE EXCEPTION 'FAIL: anon read patient_health_records!';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: Test 4b — Anon blocked from patient_health_records';
END $$;

DO $$
BEGIN
  PERFORM 1 FROM public.documents LIMIT 1;
  RAISE EXCEPTION 'FAIL: anon read documents!';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: Test 4c — Anon blocked from documents';
END $$;

-- ----------------------------------------------------------------------------
-- Test 5: Patient A cannot read Patient B's profile/bookings OR any direct
--         health/CNIC/documents row from browser
-- ----------------------------------------------------------------------------
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

DO $$
DECLARE
  other_profiles integer;
BEGIN
  SELECT count(*) INTO other_profiles
  FROM public.profiles
  WHERE user_id = '22222222-2222-4222-8222-222222222222';
  IF other_profiles <> 0 THEN
    RAISE EXCEPTION 'FAIL: Patient A read Patient B profile!';
  END IF;
  RAISE NOTICE 'PASS: Test 5a — Patient A isolated from Patient B profile';
END $$;

DO $$
BEGIN
  PERFORM 1 FROM public.cnic_records LIMIT 1;
  RAISE EXCEPTION 'FAIL: Patient A read cnic_records directly from browser!';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: Test 5b — Patient A blocked from direct cnic_records read';
END $$;

DO $$
BEGIN
  PERFORM 1 FROM public.patient_health_records LIMIT 1;
  RAISE EXCEPTION 'FAIL: Patient A read patient_health_records directly from browser!';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: Test 5c — Patient A blocked from direct patient_health_records read';
END $$;

DO $$
BEGIN
  PERFORM 1 FROM public.documents LIMIT 1;
  RAISE EXCEPTION 'FAIL: Patient A read documents directly from browser!';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: Test 5d — Patient A blocked from direct documents read';
END $$;

-- Test 6: Patient A CANNOT escalate self to admin in user_roles
DO $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES ('11111111-1111-4111-8111-111111111111', 'admin');
  RAISE EXCEPTION 'FAIL: Patient A escalated self to admin!';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: Test 6 — Patient A blocked from escalating role to admin';
END $$;

-- ----------------------------------------------------------------------------
-- Test 7: Pending Nurse CANNOT self-approve verification_status
-- ----------------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-8444-444444444444","role":"authenticated"}', true);

DO $$
BEGIN
  UPDATE public.provider_profiles
  SET verification_status = 'verified'
  WHERE user_id = '44444444-4444-4444-8444-444444444444';
  RAISE EXCEPTION 'FAIL: Pending nurse self-verified provider_profiles!';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: Test 7 — Pending nurse blocked from self-verifying';
END $$;

-- ----------------------------------------------------------------------------
-- Test 8: audit_logs CANNOT be updated or deleted even by superuser/owner
-- ----------------------------------------------------------------------------
RESET ROLE;

INSERT INTO public.audit_logs (actor_role, action, target_table, outcome)
VALUES ('service_role', 'day1_rls_test_insert', 'cnic_records', 'allowed');

DO $$
BEGIN
  DELETE FROM public.audit_logs WHERE action = 'day1_rls_test_insert';
  RAISE EXCEPTION 'FAIL: audit_logs DELETE succeeded!';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: Test 8a — audit_logs DELETE blocked by immutable trigger';
END $$;

DO $$
BEGIN
  UPDATE public.audit_logs SET outcome = 'denied' WHERE action = 'day1_rls_test_insert';
  RAISE EXCEPTION 'FAIL: audit_logs UPDATE succeeded!';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: Test 8b — audit_logs UPDATE blocked by immutable trigger';
END $$;

ROLLBACK;
