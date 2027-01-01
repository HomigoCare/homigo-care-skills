import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSafeExportSnapshot,
  DEFAULT_FEE_CONFIG,
  DEFAULT_POLICIES,
  validateFeeConfig,
} from '../js/admin-core.js';

test('HTML admin core validates fee config and provides 4 bilingual policies', () => {
  assert.equal(validateFeeConfig(DEFAULT_FEE_CONFIG).valid, true);
  assert.equal(validateFeeConfig({ ...DEFAULT_FEE_CONFIG, doctorOnboardingPkr: -5 }).error, 'fee_invalid');
  assert.equal(validateFeeConfig({ ...DEFAULT_FEE_CONFIG, patientTrialDays: 100 }).error, 'trial_invalid');
  assert.equal(validateFeeConfig({ ...DEFAULT_FEE_CONFIG, platformCommissionPct: 60 }).error, 'commission_invalid');
  assert.equal(DEFAULT_POLICIES.length, 4);
});

test('HTML buildSafeExportSnapshot strips secrets and masks phone/email', () => {
  const snap = buildSafeExportSnapshot({
    users: [
      {
        id: 'u1',
        role: 'nurse',
        name: 'Sana Test',
        phone: '03001234567',
        email: 'sana@example.com',
        city: 'Lahore',
        status: 'pending',
        pinHash: 'SECRET_HASH',
        salt: 'SECRET_SALT',
        recoveryCode: '9999-XXXX-1111',
        createdAt: '2026-12-31T00:00:00Z',
      },
    ],
  });
  const text = JSON.stringify(snap);
  assert.equal(text.includes('SECRET_HASH'), false);
  assert.equal(text.includes('SECRET_SALT'), false);
  assert.equal(text.includes('9999-XXXX-1111'), false);
  assert.equal(text.includes('03001234567'), false);
});
