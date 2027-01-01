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
} from '../js/provider-core.js';

test('HTML provider core assigns PMDC/PNC and validates credentials', () => {
  const doc = createDefaultProviderProfile({ id: 'd1', role: 'doctor', city: 'Islamabad' });
  const nurse = createDefaultProviderProfile({ id: 'n1', role: 'nurse', city: 'Lahore' });
  assert.equal(doc.licenseAuthority, 'PMDC');
  assert.equal(nurse.licenseAuthority, 'PNC');
  assert.equal(validateLicenseNumber(' pmdc-101 ').normalized, 'PMDC-101');
  assert.equal(validateProviderCredentials({ licenseNumber: 'x', experienceYears: '3' }).error, 'license_invalid');
  assert.equal(validateProviderCredentials({ licenseNumber: 'PMDC-101', experienceYears: '70' }).error, 'experience_invalid');
});

test('HTML provider core validates services, payments, readiness, and booking stats', () => {
  assert.equal(validateProviderServices({ enabledModes: [], fees: {} }).error, 'mode_required');
  assert.equal(validateProviderServices({ enabledModes: ['home'], fees: { home: '2500' } }).valid, true);
  assert.equal(
    validatePaymentSubmission({ method: 'jazzcash', senderAccount: '0300-1234567', transactionId: 'jc123456' }).normalizedTid,
    'JC123456',
  );
  assert.equal(
    validatePaymentSubmission({ method: 'bank', senderAccount: '12', transactionId: '12' }).error,
    'sender_invalid',
  );

  const p = createDefaultProviderProfile({ id: 'd2', role: 'doctor', city: 'Karachi' });
  p.licenseNumber = 'PMDC-202';
  p.specialty = 'General';
  p.licenseDocId = 'lic_1';
  p.fees.home = '2000';
  assert.equal(computeProviderReadiness(p, []).percent, 75);
  assert.equal(computeProviderReadiness(p, [{ id: 'pay_1' }]).percent, 100);

  const list = [
    { id: '1', status: 'requested' },
    { id: '2', status: 'confirmed' },
    { id: '3', status: 'completed' },
  ];
  assert.equal(computeBookingStats(list).total, 3);
  assert.equal(filterProviderBookings(list, 'confirmed').length, 1);
});
