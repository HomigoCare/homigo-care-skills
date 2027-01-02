-- ============================================================================
-- HOMIGO CARE — Day 2 Automated SQL RLS Test Suite
-- Run after 001–004 migrations + seed_fake.sql. Rolls back automatically.
-- ============================================================================

BEGIN;

-- Insert synthetic doctor & nurse applications as owner
INSERT INTO public.professional_applications (
  id, user_id, category, qualification_pathway, licensing_body,
  registration_number, city, status, internal_reviewer_note
)
VALUES
  (
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1',
    '44444444-4444-4444-8444-444444444444',
    'nurse_degree',
    'BSN',
    'PNC',
    'FAKE-PNC-2027-01',
    'Rawalpindi',
    'submitted',
    'INTERNAL ONLY: verify degree stamp'
  )
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.consent_records (user_id, policy_slug, policy_version, accepted)
VALUES ('44444444-4444-4444-8444-444444444444', 'terms', 'draft-v1.0', true)
ON CONFLICT DO NOTHING;

-- Test 1: consent_records cannot be updated or deleted
DO $$
BEGIN
  DELETE FROM public.consent_records WHERE user_id = '44444444-4444-4444-8444-444444444444';
  RAISE EXCEPTION 'FAIL: consent_records DELETE succeeded!';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: Day2 Test 1 — consent_records immutable';
END $$;

-- Test 2: Nurse cannot read internal_reviewer_note from browser
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-8444-444444444444","role":"authenticated"}', true);

DO $$
BEGIN
  PERFORM internal_reviewer_note FROM public.professional_applications LIMIT 1;
  RAISE EXCEPTION 'FAIL: Applicant read internal_reviewer_note!';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: Day2 Test 2 — internal_reviewer_note hidden from applicant';
END $$;

-- Test 3: Nurse cannot approve own application
DO $$
BEGIN
  UPDATE public.professional_applications
  SET status = 'approved'
  WHERE user_id = '44444444-4444-4444-8444-444444444444';
  RAISE EXCEPTION 'FAIL: Applicant self-approved application!';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: Day2 Test 3 — Applicant blocked from self-approving application';
END $$;

-- Test 4: Patient cannot read Nurse's application or consent
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

DO $$
DECLARE
  cnt integer;
BEGIN
  SELECT count(*) INTO cnt
  FROM public.professional_applications
  WHERE user_id = '44444444-4444-4444-8444-444444444444';
  IF cnt <> 0 THEN
    RAISE EXCEPTION 'FAIL: Cross-user read leaked professional application!';
  END IF;
  RAISE NOTICE 'PASS: Day2 Test 4 — Cross-user isolation enforced on applications';
END $$;

-- Test 5: Doctor cannot claim PNC licensing body (mismatch blocked)
RESET ROLE;
DO $$
BEGIN
  INSERT INTO public.professional_applications (
    user_id, category, qualification_pathway, licensing_body, registration_number
  )
  VALUES (
    '33333333-3333-4333-8333-333333333333', 'doctor', 'MBBS', 'PNC', 'FAKE-BAD-01'
  );
  RAISE EXCEPTION 'FAIL: Doctor accepted mismatched PNC licensing body!';
EXCEPTION
  WHEN check_violation THEN
    RAISE NOTICE 'PASS: Day2 Test 5 — Category/licensing_body mismatch rejected';
END $$;

ROLLBACK;
