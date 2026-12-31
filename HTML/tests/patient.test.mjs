import test from 'node:test';
import assert from 'node:assert/strict';
import {
  answerLocalCareQuery,
  computeIntakeProgress,
  computeTrialStatus,
  createDefaultIntake,
  estimateVisitEta,
  filterProviders,
  generatePassportId,
  validateIntake,
  validateUploadFile,
} from '../js/patient-core.js';
import { generateQrMatrix, qrToSvgMarkup } from '../js/qr.js';

test('HTML patient core matches passport ID and 7-day trial logic', () => {
  assert.match(generatePassportId('usr_101'), /^HC-\d{4}-[A-Z0-9]{4}$/);
  const status = computeTrialStatus('2026-01-01T00:00:00Z', Date.parse('2026-01-04T00:00:00Z'));
  assert.equal(status.active, true);
  assert.equal(status.daysLeft, 4);
});

test('HTML intake validation, progress, and file checks', () => {
  assert.equal(validateIntake({ age: '29', cnic: '35202-1234567-1', emergencyPhone: '0300-1234567' }).valid, true);
  assert.equal(validateIntake({ age: '200', cnic: '', emergencyPhone: '' }).valid, false);
  const intake = createDefaultIntake({ id: 'u1', createdAt: '2026-01-01T00:00:00Z' });
  assert.equal(computeIntakeProgress({ ...intake, bloodGroup: 'B+' }).percent, 25);
  assert.equal(validateUploadFile({ type: 'image/webp', size: 2000 }).valid, true);
  assert.equal(validateUploadFile({ type: 'text/plain', size: 100 }).valid, false);
});

test('HTML provider filtering, ETA, urgent helper, and QR SVG', () => {
  const users = [
    { id: 'd1', role: 'doctor', name: 'Dr Bilal', city: 'Lahore' },
    { id: 'p1', role: 'patient', name: 'Sana', city: 'Lahore' },
  ];
  assert.equal(filterProviders(users, { city: 'Lahore' }).length, 1);
  assert.equal(estimateVisitEta('home', 'Karachi'), 45);
  assert.equal(answerLocalCareQuery('chest pain emergency', 'en').isUrgent, true);
  const qr = generateQrMatrix('HC1|HC-1234-ABCD|O+|Lahore|Ayesha');
  assert.equal(qr.modules[0][0], true);
  assert.ok(qrToSvgMarkup('HC1|TEST').includes('<path d='));
});
