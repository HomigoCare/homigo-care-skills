import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizePakPhone,
  validatePin,
  validateEmail,
  verifyOtp,
  hashSecret,
  computeCounts,
  maskPhone,
  maskEmail,
} from './auth-core';

test('normalizePakPhone normalizes Pakistani numbers', () => {
  assert.equal(normalizePakPhone('0300-1234567').normalized, '+923001234567');
  assert.equal(normalizePakPhone('+92 315 9998887').normalized, '+923159998887');
  assert.equal(normalizePakPhone('12345').valid, false);
});

test('validatePin and validateEmail reject invalid inputs', () => {
  assert.equal(validatePin('2580').valid, true);
  assert.equal(validatePin('12').valid, false);
  assert.equal(validateEmail('Doc@Homigo.PK').normalized, 'doc@homigo.pk');
  assert.equal(validateEmail('not-an-email').valid, false);
});

test('verifyOtp enforces match and expiry', () => {
  const now = 50000;
  const rec = { code: '654321', expiresAt: now + 30000 };
  assert.equal(verifyOtp(rec, '654321', now + 5000).valid, true);
  assert.equal(verifyOtp(rec, '111111', now + 5000).error, 'otp_wrong');
  assert.equal(verifyOtp(rec, '654321', now + 30001).error, 'otp_expired');
});

test('hashSecret salts digests deterministically', async () => {
  const a = await hashSecret('4321', 's1');
  const b = await hashSecret('4321', 's1');
  const c = await hashSecret('4321', 's2');
  assert.equal(a, b);
  assert.notEqual(a, c);
});

test('computeCounts and masking return exact privacy-safe values', () => {
  assert.deepEqual(computeCounts([]), { total: 0, patients: 0, doctors: 0, nurses: 0, admins: 0, pending: 0 });
  assert.equal(maskPhone('+923001234567'), '+92 300 ••••567');
  assert.equal(maskEmail('sara@example.com'), 's***a@example.com');
});
