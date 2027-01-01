import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeBookingStats,
  computeProviderReadiness,
  createDefaultProviderProfile,
  filterProviderBookings,
  validateLicenseNumber,
  validatePaymentSubmission,
  validateProviderCredentials,
  validateProviderServices,
} from './provider-core.ts';
import type { CareBooking } from './patient-core.ts';

test('default provider profile assigns PMDC to doctor and PNC to nurse', () => {
  const doc = createDefaultProviderProfile({ id: 'd1', role: 'doctor', city: 'Islamabad' });
  const nurse = createDefaultProviderProfile({ id: 'n1', role: 'nurse', city: 'Lahore' });
  assert.equal(doc.licenseAuthority, 'PMDC');
  assert.equal(nurse.licenseAuthority, 'PNC');
  assert.equal(doc.verificationStatus, 'not_submitted');
  assert.equal(nurse.acceptingBookings, true);
});

test('validateLicenseNumber and credentials validation', () => {
  assert.equal(validateLicenseNumber(' 12345-p ').normalized, '12345-P');
  assert.equal(validateLicenseNumber('ab').valid, false);
  assert.equal(validateProviderCredentials({ licenseNumber: 'PMDC-88', experienceYears: '7' }).valid, true);
  assert.equal(validateProviderCredentials({ licenseNumber: 'PMDC-88', experienceYears: '99' }).error, 'experience_invalid');
});

test('validateProviderServices checks modes and fees', () => {
  assert.equal(
    validateProviderServices({ enabledModes: [], fees: { home: '', clinic: '', video: '' } }).error,
    'mode_required',
  );
  assert.equal(
    validateProviderServices({ enabledModes: ['home'], fees: { home: '-10', clinic: '', video: '' } }).error,
    'fee_invalid',
  );
  assert.equal(
    validateProviderServices({ enabledModes: ['home', 'video'], fees: { home: '2500', clinic: '', video: '1000' } }).valid,
    true,
  );
});

test('validatePaymentSubmission supports mobile wallets and bank accounts', () => {
  assert.equal(
    validatePaymentSubmission({ method: 'jazzcash', senderAccount: '0300-1234567', transactionId: 'jc998877' }).normalizedTid,
    'JC998877',
  );
  assert.equal(
    validatePaymentSubmission({ method: 'easypaisa', senderAccount: '123', transactionId: 'EP998877' }).error,
    'sender_invalid',
  );
  assert.equal(
    validatePaymentSubmission({ method: 'bank', senderAccount: 'PK36SCBL0000001123456702', transactionId: '12' }).error,
    'tid_invalid',
  );
});

test('computeProviderReadiness calculates exact step progress', () => {
  const profile = createDefaultProviderProfile({ id: 'd2', role: 'doctor', city: 'Karachi' });
  assert.equal(computeProviderReadiness(profile, []).percent, 0);
  profile.licenseNumber = 'PMDC-1234';
  profile.specialty = 'Family Medicine';
  profile.licenseDocId = 'doc_1';
  profile.fees.home = '2000';
  const r3 = computeProviderReadiness(profile, []);
  assert.equal(r3.done, 3);
  assert.equal(r3.percent, 75);
  const r4 = computeProviderReadiness(profile, [
    {
      id: 'pay_1',
      providerId: 'd2',
      providerName: 'Dr. Test',
      role: 'doctor',
      amountPkr: 2000,
      method: 'jazzcash',
      senderAccount: '03001234567',
      transactionId: 'JC112233',
      receiptDocId: '',
      status: 'submitted',
      createdAt: '2026-01-01T00:00:00Z',
    },
  ]);
  assert.equal(r4.percent, 100);
});

test('booking stats and filtering return exact real counts', () => {
  const base: CareBooking = {
    id: 'b1',
    patientId: 'p1',
    patientName: 'Ayesha',
    providerId: 'd1',
    providerName: 'Dr. Bilal',
    providerRole: 'doctor',
    city: 'Islamabad',
    visitType: 'home',
    date: '2026-12-31',
    slot: '09:00 AM',
    address: 'F-8',
    notes: '',
    etaMinutes: 45,
    status: 'requested',
    createdAt: '2026-12-31T00:00:00Z',
  };
  const list: CareBooking[] = [
    base,
    { ...base, id: 'b2', status: 'confirmed' },
    { ...base, id: 'b3', status: 'completed' },
  ];
  assert.deepEqual(computeBookingStats(list), {
    total: 3,
    requested: 1,
    confirmed: 1,
    completed: 1,
    cancelled: 0,
  });
  assert.equal(filterProviderBookings(list, 'confirmed').length, 1);
  assert.equal(filterProviderBookings(list, 'cancelled').length, 0);
});
