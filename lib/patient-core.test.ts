import test from 'node:test';
import assert from 'node:assert/strict';
import {
  answerLocalCareQuery,
  buildPassportQrPayload,
  computeIntakeProgress,
  computeTrialStatus,
  createDefaultIntake,
  estimateVisitEta,
  filterProviders,
  formatCnic,
  generatePassportId,
  validateCnic,
  validateIntake,
  validateUploadFile,
} from './patient-core';
import { generateQrMatrix, qrToSvgPath } from './qr';
import type { LocalUser } from './auth-core';

test('passport ID is deterministic and formatted HC-XXXX-XXXX', () => {
  const id1 = generatePassportId('usr_12345');
  const id2 = generatePassportId('usr_12345');
  assert.equal(id1, id2);
  assert.match(id1, /^HC-\d{4}-[A-Z0-9]{4}$/);
});

test('CNIC formatter and validator enforce 13 digits when provided', () => {
  assert.equal(formatCnic('3520212345671'), '35202-1234567-1');
  assert.equal(validateCnic('').valid, true);
  assert.equal(validateCnic('3520212345671').valid, true);
  assert.equal(validateCnic('35202-1234').valid, false);
});

test('intake validation catches bad age, CNIC, and emergency phone', () => {
  assert.equal(validateIntake({ age: '32', cnic: '35202-1234567-1', emergencyPhone: '0301-2345678' }).valid, true);
  assert.equal(validateIntake({ age: '150', cnic: '', emergencyPhone: '' }).error, 'age_invalid');
  assert.equal(validateIntake({ age: '25', cnic: '123', emergencyPhone: '' }).error, 'cnic_invalid');
  assert.equal(validateIntake({ age: '25', cnic: '', emergencyPhone: '12345' }).error, 'emergency_invalid');
});

test('7-day free trial status calculates active and expired accurately', () => {
  const start = '2026-01-01T00:00:00.000Z';
  const day2 = Date.parse('2026-01-03T00:00:00.000Z');
  const day9 = Date.parse('2026-01-10T00:00:00.000Z');
  assert.deepEqual(computeTrialStatus(start, day2).daysLeft, 5);
  assert.equal(computeTrialStatus(start, day2).active, true);
  assert.equal(computeTrialStatus(start, day9).active, false);
  assert.equal(computeTrialStatus(start, day9).daysLeft, 0);
});

test('intake progress reflects medical, emergency, and CNIC uploads', () => {
  const base = createDefaultIntake({ id: 'usr_a', createdAt: '2026-01-01T00:00:00Z' });
  assert.equal(computeIntakeProgress(base).percent, 0);
  const partial = { ...base, bloodGroup: 'O+' as const, cnicFrontId: 'f1' };
  assert.equal(computeIntakeProgress(partial).percent, 50);
});

test('provider filter returns only real doctor/nurse accounts matching query & city', () => {
  const mk = (id: string, role: LocalUser['role'], name: string, city: string): LocalUser => ({
    id, role, status: 'active', name, phone: '+923001112223', displayPhone: '0300-1112223',
    email: 'a@b.com', city, salt: 's', pinHash: 'h', recoveryCode: 'AAA-111', createdAt: '2026-01-01T00:00:00Z',
  });
  const users = [
    mk('1', 'patient', 'Ali', 'Lahore'),
    mk('2', 'doctor', 'Dr Sara', 'Islamabad'),
    mk('3', 'nurse', 'Nurse Hina', 'Lahore'),
    mk('4', 'admin', 'Admin', 'Islamabad'),
  ];
  assert.equal(filterProviders(users, {}).length, 2);
  assert.equal(filterProviders(users, { city: 'Lahore' }).map((u) => u.id).join(','), '3');
  assert.equal(filterProviders(users, { query: 'sara' }).map((u) => u.id).join(','), '2');
  assert.equal(filterProviders(users, { role: 'doctor', city: 'Lahore' }).length, 0);
});

test('ETA estimator & upload validation work correctly', () => {
  assert.equal(estimateVisitEta('video', 'Multan'), 15);
  assert.equal(estimateVisitEta('clinic', 'Lahore'), 25);
  assert.equal(estimateVisitEta('home', 'Lahore'), 45);
  assert.equal(estimateVisitEta('home', 'Multan'), 65);
  assert.equal(validateUploadFile({ type: 'image/png', size: 1024 }).valid, true);
  assert.equal(validateUploadFile({ type: 'application/pdf', size: 1024 }).error, 'file_type');
  assert.equal(validateUploadFile({ type: 'image/jpeg', size: 6 * 1024 * 1024 }).error, 'file_size');
});

test('local care helper flags emergencies in both EN and UR', () => {
  const en = answerLocalCareQuery('severe chest pain', 'en');
  assert.equal(en.isUrgent, true);
  assert.match(en.text, /1122/);
  const ur = answerLocalCareQuery('سینے میں درد', 'ur');
  assert.equal(ur.isUrgent, true);
  assert.match(ur.text, /1122/);
});

test('offline QR generator creates valid finder patterns and SVG path', () => {
  const intake = createDefaultIntake({ id: 'usr_99', createdAt: '2026-01-01T00:00:00Z' });
  const payload = buildPassportQrPayload({ ...intake, bloodGroup: 'A+' }, 'Ayesha', 'Islamabad');
  const qr = generateQrMatrix(payload);
  assert.equal(qr.modules.length, qr.size);
  // Top-left 7x7 finder corners must be dark
  assert.equal(qr.modules[0][0], true);
  assert.equal(qr.modules[0][6], true);
  assert.equal(qr.modules[6][0], true);
  assert.equal(qr.modules[3][3], true);
  // White separator ring inside finder
  assert.equal(qr.modules[1][1], false);
  const svg = qrToSvgPath(qr.modules, 2);
  assert.equal(svg.size, qr.size + 4);
  assert.ok(svg.path.length > 200);
});
