import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSafeExportSnapshot,
  DEFAULT_FEE_CONFIG,
  DEFAULT_POLICIES,
  validateFeeConfig,
} from './admin-core.ts';
import type { LocalUser } from './auth-core.ts';

test('validateFeeConfig accepts valid ranges and rejects invalid fees, trial, or commission', () => {
  assert.equal(validateFeeConfig(DEFAULT_FEE_CONFIG).valid, true);
  assert.equal(validateFeeConfig({ ...DEFAULT_FEE_CONFIG, doctorOnboardingPkr: -1 }).error, 'fee_invalid');
  assert.equal(validateFeeConfig({ ...DEFAULT_FEE_CONFIG, patientTrialDays: 120 }).error, 'trial_invalid');
  assert.equal(validateFeeConfig({ ...DEFAULT_FEE_CONFIG, platformCommissionPct: 80 }).error, 'commission_invalid');
});

test('DEFAULT_POLICIES provides bilingual EN/UR text for all 4 core policies', () => {
  assert.equal(DEFAULT_POLICIES.length, 4);
  for (const p of DEFAULT_POLICIES) {
    assert.ok(p.titleEn.length > 0 && p.titleUr.length > 0);
    assert.ok(p.bodyEn.length > 0 && p.bodyUr.length > 0);
  }
});

test('buildSafeExportSnapshot masks phone/email and strips pinHash, salt, and recoveryCode', () => {
  const user: LocalUser = {
    id: 'u1',
    role: 'doctor',
    name: 'Dr. Test',
    phone: '03215556667',
    email: 'bilal@example.com',
    city: 'Islamabad',
    status: 'pending',
    pinHash: 'SUPER_SECRET_HASH',
    salt: 'SUPER_SECRET_SALT',
    recoveryCode: 'ABCD-EFGH-1234',
    createdAt: '2026-12-31T00:00:00Z',
  };
  const snap = buildSafeExportSnapshot({
    users: [user],
    providers: {},
    payments: [],
    bookings: [],
    feeConfig: DEFAULT_FEE_CONFIG,
    policies: DEFAULT_POLICIES,
    audit: [],
  });
  const serialized = JSON.stringify(snap);
  assert.equal(serialized.includes('SUPER_SECRET_HASH'), false);
  assert.equal(serialized.includes('SUPER_SECRET_SALT'), false);
  assert.equal(serialized.includes('ABCD-EFGH-1234'), false);
  assert.equal(serialized.includes('03215556667'), false);
  assert.equal(snap.users[0].name, 'Dr. Test');
});
