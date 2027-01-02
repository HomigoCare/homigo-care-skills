-- ============================================================================
-- FAKE TEST DATA ONLY — DO NOT USE IN PRODUCTION
-- Contains 100% synthetic UUIDs, names, fake phones, .invalid emails, and
-- fake encrypted CNIC placeholders for Day 1 local/staging verification only.
-- ============================================================================

-- NOTE: When running in a fresh Supabase project, create matching fake auth users
-- in auth.users via Supabase Auth Admin API or Dashboard first, OR run this file
-- inside supabase/tests/rls_test.sql's transactional fixture.

INSERT INTO auth.users (id, email, raw_app_meta_data, raw_user_meta_data, aud, role)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'fake-patient-a@example.invalid', '{"provider":"email"}'::jsonb, '{}'::jsonb, 'authenticated', 'authenticated'),
  ('22222222-2222-4222-8222-222222222222', 'fake-patient-b@example.invalid', '{"provider":"email"}'::jsonb, '{}'::jsonb, 'authenticated', 'authenticated'),
  ('33333333-3333-4333-8333-333333333333', 'fake-doctor-verified@example.invalid', '{"provider":"email"}'::jsonb, '{}'::jsonb, 'authenticated', 'authenticated'),
  ('44444444-4444-4444-8444-444444444444', 'fake-nurse-pending@example.invalid', '{"provider":"email"}'::jsonb, '{}'::jsonb, 'authenticated', 'authenticated'),
  ('55555555-5555-4555-8555-555555555555', 'fake-admin@example.invalid', '{"provider":"email"}'::jsonb, '{}'::jsonb, 'authenticated', 'authenticated')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.user_roles (user_id, role, is_active)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'patient', true),
  ('22222222-2222-4222-8222-222222222222', 'patient', true),
  ('33333333-3333-4333-8333-333333333333', 'doctor', true),
  ('44444444-4444-4444-8444-444444444444', 'nurse_degree', true),
  ('55555555-5555-4555-8555-555555555555', 'admin', true)
ON CONFLICT (user_id, role) DO NOTHING;

INSERT INTO public.profiles (user_id, full_name, phone, preferred_language, city, zone)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'Fake Patient A', '+923000000001', 'en', 'Islamabad', 'F-8'),
  ('22222222-2222-4222-8222-222222222222', 'Fake Patient B', '+923000000002', 'ur', 'Rawalpindi', 'Bahria'),
  ('33333333-3333-4333-8333-333333333333', 'Fake Dr. Verified', '+923000000003', 'en', 'Islamabad', 'G-10'),
  ('44444444-4444-4444-8444-444444444444', 'Fake Nurse Pending', '+923000000004', 'ur', 'Rawalpindi', 'Saddar'),
  ('55555555-5555-4555-8555-555555555555', 'Fake Admin User', '+923000000005', 'en', 'Islamabad', 'Blue Area')
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.provider_profiles (
  user_id, display_name, category, qualification_pathway, city, zone,
  services_summary, bio, home_address_private, registration_number_private,
  fee_min_pkr, fee_max_pkr, years_experience, is_available, is_directory_visible,
  verification_status, verified_at, verified_by
)
VALUES
  (
    '33333333-3333-4333-8333-333333333333',
    'Dr. Fake Verified',
    'doctor',
    'MBBS',
    'Islamabad',
    'G-10',
    'General home consultation',
    'Synthetic verified test doctor profile.',
    'PRIVATE STREET 99 FAKE ADDRESS',
    'FAKE-PMDC-00001',
    3000, 5000, 6, true, true,
    'verified', timezone('utc', now()), '55555555-5555-4555-8555-555555555555'
  ),
  (
    '44444444-4444-4444-8444-444444444444',
    'Nurse Fake Pending',
    'nurse_degree',
    'BSN',
    'Rawalpindi',
    'Saddar',
    'Post-op home nursing',
    'Synthetic pending test nurse profile (must NOT appear in public_providers).',
    'PRIVATE LANE 42 FAKE ADDRESS',
    'FAKE-PNMC-00002',
    2000, 3500, 3, true, true,
    'pending', NULL, NULL
  )
ON CONFLICT (user_id) DO NOTHING;

-- Encrypted CNIC placeholders ONLY (never plain digits)
INSERT INTO public.cnic_records (
  user_id, cnic_ciphertext, cnic_iv, cnic_key_version, cnic_last4, cnic_hmac_hash
)
VALUES
  (
    '11111111-1111-4111-8111-111111111111',
    'FAKE_CIPHERTEXT_AES256GCM_PATIENT_A==',
    'FAKE_IV_12BYTE_A==',
    1,
    '0001',
    repeat('a', 64)
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    'FAKE_CIPHERTEXT_AES256GCM_DOCTOR_V==',
    'FAKE_IV_12BYTE_B==',
    1,
    '0003',
    repeat('b', 64)
  )
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.patient_health_records (
  id, patient_user_id, record_type, payload_json, recorded_by_user_id
)
VALUES
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
    '11111111-1111-4111-8111-111111111111',
    'allergies',
    '{"note":"FAKE TEST RECORD ONLY - No known drug allergies"}'::jsonb,
    '11111111-1111-4111-8111-111111111111'
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
    '22222222-2222-4222-8222-222222222222',
    'conditions',
    '{"note":"FAKE TEST RECORD ONLY - Sample confidential entry"}'::jsonb,
    '22222222-2222-4222-8222-222222222222'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.documents (
  id, owner_user_id, category, r2_object_key, original_filename,
  declared_mime_type, declared_size_bytes, verified_mime_type, verified_size_bytes,
  sha256_hex, status, verified_at
)
VALUES
  (
    'dddddddd-dddd-4ddd-8ddd-ddddddddddd1',
    '33333333-3333-4333-8333-333333333333',
    'license_cert',
    'private/fake-doctor-verified/license_fake.pdf',
    'license_fake.pdf',
    'application/pdf', 4096,
    'application/pdf', 4096,
    repeat('c', 64),
    'verified', timezone('utc', now())
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.bookings (
  id, patient_user_id, provider_user_id, service_type, city, zone,
  scheduled_for, address_summary, fee_pkr, status, patient_notes, idempotency_key
)
VALUES
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1',
    '11111111-1111-4111-8111-111111111111',
    '33333333-3333-4333-8333-333333333333',
    'home_doctor_visit',
    'Islamabad',
    'F-8',
    timezone('utc', now()) + interval '1 day',
    'Fake Sector F-8 Test House',
    4000,
    'requested',
    'FAKE TEST BOOKING',
    'fake-idem-booking-1'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.fee_config (service_code, display_name_en, display_name_ur, base_fee_pkr, commission_bps, is_active)
VALUES
  ('home_doctor_visit', 'Home Doctor Visit', 'گھر پر ڈاکٹر وزٹ', 4000, 1000, true),
  ('home_nursing_shift', 'Home Nursing Visit', 'ہوم نرسنگ سروس', 2500, 1000, true)
ON CONFLICT (service_code) DO NOTHING;

INSERT INTO public.policies (slug, title_en, title_ur, body_en, body_ur, version, is_published, published_at)
VALUES
  ('privacy-notice', 'Privacy Notice (Draft)', 'پرائیویسی نوٹس (ڈرافٹ)', 'Draft privacy notice requiring legal review before launch.', 'لانچ سے پہلے قانونی جائزے کی ضرورت ہے۔', 1, true, timezone('utc', now()))
ON CONFLICT (slug) DO NOTHING;
