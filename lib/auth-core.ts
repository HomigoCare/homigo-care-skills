export type UserRole = 'patient' | 'doctor' | 'nurse' | 'admin';

export interface LocalUser {
  id: string;
  role: UserRole;
  status: 'active' | 'pending' | 'suspended';
  name: string;
  phone: string;
  displayPhone: string;
  email: string;
  city: string;
  salt: string;
  pinHash: string;
  recoveryCode: string;
  createdAt: string;
}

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
] as const;

export function normalizePakPhone(raw: string): {
  valid: boolean;
  normalized: string;
  display: string;
  error: '' | 'phone_required' | 'phone_invalid';
} {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    return { valid: false, normalized: '', display: '', error: 'phone_required' };
  }
  let digits = trimmed.replace(/\D/g, '');
  if (digits.startsWith('0092')) digits = digits.slice(4);
  else if (digits.startsWith('92')) digits = digits.slice(2);
  else if (digits.startsWith('0')) digits = digits.slice(1);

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

export function validatePin(pin: string): { valid: boolean; error: '' | 'pin_required' | 'pin_format' } {
  const clean = (pin ?? '').trim();
  if (!clean) return { valid: false, error: 'pin_required' };
  if (!/^\d{4,6}$/.test(clean)) return { valid: false, error: 'pin_format' };
  return { valid: true, error: '' };
}

export function validateEmail(email: string): {
  valid: boolean;
  normalized: string;
  error: '' | 'email_required' | 'email_invalid';
} {
  const clean = (email ?? '').trim().toLowerCase();
  if (!clean) return { valid: false, normalized: '', error: 'email_required' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
    return { valid: false, normalized: '', error: 'email_invalid' };
  }
  return { valid: true, normalized: clean, error: '' };
}

export function maskPhone(normalized: string): string {
  if (!normalized || normalized.length < 7) return normalized || '';
  return `${normalized.slice(0, 3)} ${normalized.slice(3, 6)} ••••${normalized.slice(-3)}`;
}

export function maskEmail(email: string): string {
  if (!email || !email.includes('@')) return email || '';
  const [local, domain] = email.split('@');
  if (local.length <= 2) return `${local[0] || '*'}*@${domain}`;
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

export function generateOtp(rng: () => number = Math.random): string {
  return String(Math.floor(100000 + rng() * 900000)).slice(0, 6);
}

export function verifyOtp(
  record: { code: string; expiresAt: number } | null,
  entered: string,
  now: number = Date.now(),
): { valid: boolean; error: '' | 'otp_missing' | 'otp_incomplete' | 'otp_expired' | 'otp_wrong' } {
  if (!record?.code) return { valid: false, error: 'otp_missing' };
  const clean = entered.replace(/\D/g, '');
  if (clean.length !== 6) return { valid: false, error: 'otp_incomplete' };
  if (now > record.expiresAt) return { valid: false, error: 'otp_expired' };
  if (clean !== record.code) return { valid: false, error: 'otp_wrong' };
  return { valid: true, error: '' };
}

export function generateRecoveryCode(rng: () => number = Math.random): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) out += chars[Math.floor(rng() * chars.length)];
  return `${out.slice(0, 3)}-${out.slice(3)}`;
}

export function normalizeRecoveryCode(raw: string): string {
  return (raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function createSalt(): string {
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const bytes = new Uint8Array(12);
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return Math.random().toString(36).slice(2, 14) + Date.now().toString(36);
}

export async function hashSecret(secret: string, salt: string): Promise<string> {
  const input = `${salt}::homigo::${secret}`;
  if (typeof globalThis.crypto?.subtle?.digest === 'function' && typeof TextEncoder === 'function') {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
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

export function computeCounts(users: Pick<LocalUser, 'role' | 'status'>[]) {
  const counts = { total: users.length, patients: 0, doctors: 0, nurses: 0, admins: 0, pending: 0 };
  for (const u of users) {
    if (u.role === 'patient') counts.patients += 1;
    else if (u.role === 'doctor') counts.doctors += 1;
    else if (u.role === 'nurse') counts.nurses += 1;
    else if (u.role === 'admin') counts.admins += 1;
    if (u.status === 'pending') counts.pending += 1;
  }
  return counts;
}
