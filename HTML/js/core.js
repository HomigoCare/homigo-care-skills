// Pure, DOM-free domain logic for HOMIGO CARE (Phase 1)
// Shared between the browser app (ESM) and Node unit tests (node:test).

export const ROLES = ['patient', 'doctor', 'nurse', 'admin'];

export const PAKISTAN_CITIES = [
  'Islamabad',
  'Rawalpindi',
  'Lahore',
  'Karachi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
  'Sialkot',
  'Gujranwala',
];

/**
 * Normalize Pakistani mobile numbers into E.164-like digits (+923XXXXXXXXX).
 * Accepts: 03001234567, 0300-1234567, 3001234567, 923001234567, +92 300 1234567
 * Returns { valid: boolean, normalized: string, display: string, error: string }
 */
export function normalizePakPhone(raw) {
  if (typeof raw !== 'string') {
    return { valid: false, normalized: '', display: '', error: 'phone_required' };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, normalized: '', display: '', error: 'phone_required' };
  }
  let digits = trimmed.replace(/\D/g, '');
  if (digits.startsWith('0092')) {
    digits = digits.slice(4);
  } else if (digits.startsWith('92')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  // Pakistani mobile numbers after stripping leading 0 / 92 are 10 digits starting with 3
  if (!/^3\d{9}$/.test(digits)) {
    return { valid: false, normalized: '', display: '', error: 'phone_invalid' };
  }

  return {
    valid: true,
    normalized: `+92${digits}`,
    display: `0${digits.slice(0, 3)}-${digits.slice(3)}`,
    error: '',
  };
}

/**
 * Validate a 4 to 6 digit numeric PIN.
 */
export function validatePin(pin) {
  if (typeof pin !== 'string' || !pin.trim()) {
    return { valid: false, error: 'pin_required' };
  }
  const clean = pin.trim();
  if (!/^\d{4,6}$/.test(clean)) {
    return { valid: false, error: 'pin_format' };
  }
  return { valid: true, error: '' };
}

/**
 * Validate an email address (used for recovery email & admin setup).
 */
export function validateEmail(email) {
  if (typeof email !== 'string' || !email.trim()) {
    return { valid: false, error: 'email_required' };
  }
  const clean = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
    return { valid: false, error: 'email_invalid' };
  }
  return { valid: true, normalized: clean, error: '' };
}

/**
 * Mask a phone number for privacy on status cards.
 * +923001234567 -> +92 300 ••••567
 */
export function maskPhone(normalized) {
  if (!normalized || normalized.length < 7) return normalized || '';
  const tail = normalized.slice(-3);
  const head = normalized.slice(0, 6);
  return `${head.slice(0, 3)} ${head.slice(3)} ••••${tail}`;
}

/**
 * Mask an email for privacy.
 * ali.khan@example.com -> a***n@example.com
 */
export function maskEmail(email) {
  if (!email || !email.includes('@')) return email || '';
  const [local, domain] = email.split('@');
  if (local.length <= 2) return `${local[0] || '*'}*@${domain}`;
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

/**
 * Generate a 6-digit numeric OTP string.
 */
export function generateOtp(rng = Math.random) {
  const value = Math.floor(100000 + rng() * 900000);
  return String(value).slice(0, 6);
}

/**
 * Verify OTP against stored OTP record { code, expiresAt }.
 */
export function verifyOtp(record, enteredCode, now = Date.now()) {
  if (!record || !record.code) {
    return { valid: false, error: 'otp_missing' };
  }
  const clean = String(enteredCode || '').replace(/\D/g, '');
  if (clean.length !== 6) {
    return { valid: false, error: 'otp_incomplete' };
  }
  if (now > record.expiresAt) {
    return { valid: false, error: 'otp_expired' };
  }
  if (clean !== String(record.code)) {
    return { valid: false, error: 'otp_wrong' };
  }
  return { valid: true, error: '' };
}

/**
 * Generate a readable 6-character uppercase recovery code (no ambiguous chars O/0/I/1).
 */
export function generateRecoveryCode(rng = Math.random) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += alphabet[Math.floor(rng() * alphabet.length)];
  }
  return `${out.slice(0, 3)}-${out.slice(3)}`;
}

/**
 * Normalize recovery code input (strips hyphens/spaces, uppercases).
 */
export function normalizeRecoveryCode(raw) {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * Generate a short random salt string.
 */
export function createSalt() {
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const bytes = new Uint8Array(12);
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return Math.random().toString(36).slice(2, 14) + Date.now().toString(36);
}

/**
 * Hash a PIN with a per-user salt using Web Crypto SHA-256.
 * Never stores plain PIN in localStorage.
 */
export async function hashSecret(secret, salt) {
  const input = `${salt}::homigo::${secret}`;
  if (typeof globalThis.crypto?.subtle?.digest === 'function' && typeof TextEncoder === 'function') {
    const data = new TextEncoder().encode(input);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback pure-JS FNV-1a double hash for non-HTTPS file:// contexts
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i += 1) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

/**
 * Compute strictly real account counts (never fake/hardcoded numbers).
 */
export function computeDashboardCounts(users = []) {
  const list = Array.isArray(users) ? users : [];
  const counts = {
    total: list.length,
    patients: 0,
    doctors: 0,
    nurses: 0,
    admins: 0,
    pendingApprovals: 0,
    verified: 0,
    suspended: 0,
  };
  for (const user of list) {
    if (user.role === 'patient') counts.patients += 1;
    else if (user.role === 'doctor') counts.doctors += 1;
    else if (user.role === 'nurse') counts.nurses += 1;
    else if (user.role === 'admin') counts.admins += 1;

    if (user.status === 'pending') counts.pendingApprovals += 1;
    if (user.status === 'active' || user.status === 'verified') counts.verified += 1;
    if (user.status === 'suspended') counts.suspended += 1;
  }
  return counts;
}

/**
 * Validate role string.
 */
export function isValidRole(role) {
  return ROLES.includes(role);
}
