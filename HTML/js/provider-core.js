import { normalizePakPhone } from './core.js';

export const WORKING_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const PAYMENT_METHODS = ['jazzcash', 'easypaisa', 'bank'];
export const ONBOARDING_FEE_PKR = { doctor: 2000, nurse: 1000 };

export function createDefaultProviderProfile(user) {
  const role = user.role === 'nurse' ? 'nurse' : 'doctor';
  return {
    userId: user.id,
    role,
    licenseAuthority: role === 'nurse' ? 'PNC' : 'PMDC',
    licenseNumber: '',
    specialty: '',
    experienceYears: '',
    coverageArea: user.city || '',
    bio: '',
    licenseDocId: '',
    enabledModes: ['home', 'video'],
    fees: { home: '', clinic: '', video: '' },
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    workingSlots: ['09:00 AM', '11:30 AM', '05:00 PM'],
    acceptingBookings: true,
    verificationStatus: 'not_submitted',
    updatedAt: '',
  };
}

export function validateLicenseNumber(raw) {
  const normalized = String(raw ?? '').trim().toUpperCase().replace(/\s+/g, '');
  if (!normalized) return { valid: true, normalized: '', error: '' };
  if (!/^[A-Z0-9-]{4,20}$/.test(normalized)) return { valid: false, normalized, error: 'license_invalid' };
  return { valid: true, normalized, error: '' };
}

export function validateProviderCredentials({ licenseNumber = '', experienceYears = '' }) {
  if (!validateLicenseNumber(licenseNumber).valid) return { valid: false, error: 'license_invalid' };
  const exp = String(experienceYears).trim();
  if (exp) {
    const n = Number(exp);
    if (!Number.isFinite(n) || n < 0 || n > 65) return { valid: false, error: 'experience_invalid' };
  }
  return { valid: true, error: '' };
}

export function validateProviderServices({ enabledModes = [], fees = {} }) {
  if (!Array.isArray(enabledModes) || enabledModes.length === 0) return { valid: false, error: 'mode_required' };
  for (const mode of enabledModes) {
    const raw = String(fees[mode] ?? '').trim();
    if (!raw) continue;
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0 || n > 500000) return { valid: false, error: 'fee_invalid' };
  }
  return { valid: true, error: '' };
}

export function validatePaymentSubmission({ method = 'jazzcash', senderAccount = '', transactionId = '' }) {
  const sender = String(senderAccount).trim();
  if (method === 'bank') {
    const cleaned = sender.replace(/\s+/g, '');
    if (cleaned.length < 8 || cleaned.length > 30) return { valid: false, normalizedTid: '', error: 'sender_invalid' };
  } else if (!normalizePakPhone(sender).valid) {
    return { valid: false, normalizedTid: '', error: 'sender_invalid' };
  }
  const tid = String(transactionId).trim().toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9-]{6,24}$/.test(tid)) return { valid: false, normalizedTid: tid, error: 'tid_invalid' };
  return { valid: true, normalizedTid: tid, error: '' };
}

export function computeProviderReadiness(profile, payments = []) {
  const steps = [
    { key: 'credentials', complete: Boolean((profile.licenseNumber || '').trim() && (profile.specialty || '').trim()) },
    { key: 'licenseDoc', complete: Boolean(profile.licenseDocId) },
    {
      key: 'services',
      complete:
        Array.isArray(profile.enabledModes) &&
        profile.enabledModes.length > 0 &&
        profile.enabledModes.some((m) => Number(profile.fees?.[m]) > 0),
    },
    { key: 'payment', complete: Array.isArray(payments) && payments.length > 0 },
  ];
  const done = steps.filter((s) => s.complete).length;
  return { done, total: steps.length, percent: Math.round((done / steps.length) * 100), steps };
}

export function computeBookingStats(bookings = []) {
  return bookings.reduce(
    (acc, b) => {
      acc.total += 1;
      if (acc[b.status] !== undefined) acc[b.status] += 1;
      return acc;
    },
    { total: 0, requested: 0, confirmed: 0, completed: 0, cancelled: 0 },
  );
}

export function filterProviderBookings(bookings = [], status = 'all') {
  if (status === 'all') return bookings;
  return bookings.filter((b) => b.status === status);
}
