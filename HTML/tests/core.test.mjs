import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizePakPhone,
  validatePin,
  validateEmail,
  maskPhone,
  maskEmail,
  generateOtp,
  verifyOtp,
  generateRecoveryCode,
  normalizeRecoveryCode,
  hashSecret,
  computeDashboardCounts,
  isValidRole,
} from '../js/core.js';

test('normalizePakPhone accepts common Pakistani formats', () => {
  const a = normalizePakPhone('03001234567');
  assert.equal(a.valid, true);
  assert.equal(a.normalized, '+923001234567');
  assert.equal(a.display, '0300-1234567');

  const b = normalizePakPhone('+92 312 9876543');
  assert.equal(b.valid, true);
  assert.equal(b.normalized, '+923129876543');

  const c = normalizePakPhone('923451112233');
  assert.equal(c.valid, true);
  assert.equal(c.normalized, '+923451112233');

  assert.equal(normalizePakPhone('0300123').valid, false);
  assert.equal(normalizePakPhone('0512233445').valid, false);
  assert.equal(normalizePakPhone('').valid, false);
});

test('validatePin enforces 4 to 6 numeric digits', () => {
  assert.equal(validatePin('1234').valid, true);
  assert.equal(validatePin('123456').valid, true);
  assert.equal(validatePin('123').valid, false);
  assert.equal(validatePin('1234567').valid, false);
  assert.equal(validatePin('12ab').valid, false);
  assert.equal(validatePin('').valid, false);
});

test('validateEmail validates recovery email correctly', () => {
  assert.equal(validateEmail('User@Example.COM').normalized, 'user@example.com');
  assert.equal(validateEmail('bad-email').valid, false);
  assert.equal(validateEmail('').valid, false);
});

test('maskPhone and maskEmail obscure middle characters', () => {
  assert.equal(maskPhone('+923001234567'), '+92 300 ••••567');
  assert.equal(maskEmail('ali.khan@example.com'), 'a***n@example.com');
  assert.equal(maskEmail('ab@example.com'), 'a*@example.com');
});

test('generateOtp and verifyOtp validate match and expiry', () => {
  const code = generateOtp(() => 0.5);
  assert.equal(code.length, 6);
  assert.match(code, /^\d{6}$/);

  const now = 100000;
  const record = { code: '482910', expiresAt: now + 60000 };
  assert.equal(verifyOtp(record, '482910', now + 1000).valid, true);
  assert.equal(verifyOtp(record, '482911', now + 1000).error, 'otp_wrong');
  assert.equal(verifyOtp(record, '482', now + 1000).error, 'otp_incomplete');
  assert.equal(verifyOtp(record, '482910', now + 60001).error, 'otp_expired');
});

test('recovery code generation and normalization', () => {
  const rc = generateRecoveryCode(() => 0.25);
  assert.match(rc, /^[A-HJ-NP-Z2-9]{3}-[A-HJ-NP-Z2-9]{3}$/);
  assert.equal(normalizeRecoveryCode(' ab-12c '), 'AB12C');
});

test('hashSecret produces stable salted digest and differs per salt', async () => {
  const h1 = await hashSecret('2580', 'salt_a');
  const h2 = await hashSecret('2580', 'salt_a');
  const h3 = await hashSecret('2580', 'salt_b');
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
  assert.notEqual(h1, '2580');
});

test('computeDashboardCounts returns strictly zeros when empty and exact totals otherwise', () => {
  const empty = computeDashboardCounts([]);
  assert.equal(empty.total, 0);
  assert.equal(empty.patients, 0);
  assert.equal(empty.doctors, 0);
  assert.equal(empty.nurses, 0);
  assert.equal(empty.admins, 0);

  const filled = computeDashboardCounts([
    { role: 'patient', status: 'active' },
    { role: 'doctor', status: 'pending' },
    { role: 'nurse', status: 'verified' },
    { role: 'admin', status: 'active' },
  ]);
  assert.equal(filled.total, 4);
  assert.equal(filled.patients, 1);
  assert.equal(filled.doctors, 1);
  assert.equal(filled.nurses, 1);
  assert.equal(filled.admins, 1);
  assert.equal(filled.pendingApprovals, 1);
  assert.equal(filled.verified, 3);
});

test('isValidRole checks allowed roles', () => {
  assert.equal(isValidRole('patient'), true);
  assert.equal(isValidRole('doctor'), true);
  assert.equal(isValidRole('nurse'), true);
  assert.equal(isValidRole('admin'), true);
  assert.equal(isValidRole('guest'), false);
});
