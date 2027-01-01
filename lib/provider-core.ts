import { normalizePakPhone, type LocalUser } from './auth-core';
import type { BookingStatus, CareBooking, VisitType } from './patient-core';

export const WORKING_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export type WorkingDay = (typeof WORKING_DAYS)[number];

export const PAYMENT_METHODS = ['jazzcash', 'easypaisa', 'bank'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export type VerificationStatus = 'not_submitted' | 'pending' | 'verified' | 'rejected';
export type PaymentStatus = 'submitted' | 'verified' | 'rejected';

export interface ProviderFees {
  home: string;
  clinic: string;
  video: string;
}

export interface ProviderProfile {
  userId: string;
  role: 'doctor' | 'nurse';
  licenseAuthority: 'PMDC' | 'PNC';
  licenseNumber: string;
  specialty: string;
  experienceYears: string;
  coverageArea: string;
  bio: string;
  licenseDocId: string;
  enabledModes: VisitType[];
  fees: ProviderFees;
  workingDays: WorkingDay[];
  workingSlots: string[];
  acceptingBookings: boolean;
  verificationStatus: VerificationStatus;
  updatedAt: string;
}

export interface PaymentSubmission {
  id: string;
  providerId: string;
  providerName: string;
  role: 'doctor' | 'nurse';
  amountPkr: number;
  method: PaymentMethod;
  senderAccount: string;
  transactionId: string;
  receiptDocId: string;
  status: PaymentStatus;
  createdAt: string;
}

export interface VisitNoteEntry {
  id: string;
  bookingId: string;
  providerId: string;
  patientId: string;
  patientName: string;
  note: string;
  followUpDays: string;
  createdAt: string;
}

export const ONBOARDING_FEE_PKR: Record<'doctor' | 'nurse', number> = {
  doctor: 2000,
  nurse: 1000,
};

export function createDefaultProviderProfile(
  user: Pick<LocalUser, 'id' | 'role' | 'city'>,
): ProviderProfile {
  const role: 'doctor' | 'nurse' = user.role === 'nurse' ? 'nurse' : 'doctor';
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

export function validateLicenseNumber(raw: string): {
  valid: boolean;
  normalized: string;
  error: '' | 'license_invalid';
} {
  const normalized = (raw ?? '').trim().toUpperCase().replace(/\s+/g, '');
  if (!normalized) return { valid: true, normalized: '', error: '' };
  if (!/^[A-Z0-9-]{4,20}$/.test(normalized)) {
    return { valid: false, normalized, error: 'license_invalid' };
  }
  return { valid: true, normalized, error: '' };
}

export function validateProviderCredentials(input: {
  licenseNumber: string;
  experienceYears: string;
}): { valid: boolean; error: '' | 'license_invalid' | 'experience_invalid' } {
  if (!validateLicenseNumber(input.licenseNumber).valid) {
    return { valid: false, error: 'license_invalid' };
  }
  const exp = input.experienceYears.trim();
  if (exp) {
    const n = Number(exp);
    if (!Number.isFinite(n) || n < 0 || n > 65) {
      return { valid: false, error: 'experience_invalid' };
    }
  }
  return { valid: true, error: '' };
}

export function validateProviderServices(input: {
  enabledModes: VisitType[];
  fees: ProviderFees;
}): { valid: boolean; error: '' | 'mode_required' | 'fee_invalid' } {
  if (input.enabledModes.length === 0) {
    return { valid: false, error: 'mode_required' };
  }
  for (const mode of input.enabledModes) {
    const raw = input.fees[mode].trim();
    if (!raw) continue;
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0 || n > 500000) {
      return { valid: false, error: 'fee_invalid' };
    }
  }
  return { valid: true, error: '' };
}

export function validatePaymentSubmission(input: {
  method: PaymentMethod;
  senderAccount: string;
  transactionId: string;
}): { valid: boolean; normalizedTid: string; error: '' | 'sender_invalid' | 'tid_invalid' } {
  const sender = input.senderAccount.trim();
  if (input.method === 'bank') {
    const cleaned = sender.replace(/\s+/g, '');
    if (cleaned.length < 8 || cleaned.length > 30) {
      return { valid: false, normalizedTid: '', error: 'sender_invalid' };
    }
  } else if (!normalizePakPhone(sender).valid) {
    return { valid: false, normalizedTid: '', error: 'sender_invalid' };
  }
  const tid = input.transactionId.trim().toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9-]{6,24}$/.test(tid)) {
    return { valid: false, normalizedTid: tid, error: 'tid_invalid' };
  }
  return { valid: true, normalizedTid: tid, error: '' };
}

export function computeProviderReadiness(
  profile: ProviderProfile,
  payments: PaymentSubmission[],
): {
  done: number;
  total: number;
  percent: number;
  steps: { key: 'credentials' | 'licenseDoc' | 'services' | 'payment'; complete: boolean }[];
} {
  const hasCredentials = Boolean(profile.licenseNumber.trim() && profile.specialty.trim());
  const hasLicenseDoc = Boolean(profile.licenseDocId);
  const hasServices =
    profile.enabledModes.length > 0 &&
    profile.enabledModes.some((m) => Number(profile.fees[m]) > 0);
  const hasPayment = payments.length > 0;
  const steps: { key: 'credentials' | 'licenseDoc' | 'services' | 'payment'; complete: boolean }[] = [
    { key: 'credentials', complete: hasCredentials },
    { key: 'licenseDoc', complete: hasLicenseDoc },
    { key: 'services', complete: hasServices },
    { key: 'payment', complete: hasPayment },
  ];
  const done = steps.filter((s) => s.complete).length;
  return { done, total: steps.length, percent: Math.round((done / steps.length) * 100), steps };
}

export function computeBookingStats(bookings: CareBooking[]): {
  total: number;
  requested: number;
  confirmed: number;
  completed: number;
  cancelled: number;
} {
  return bookings.reduce(
    (acc, b) => {
      acc.total += 1;
      acc[b.status] += 1;
      return acc;
    },
    { total: 0, requested: 0, confirmed: 0, completed: 0, cancelled: 0 },
  );
}

export function filterProviderBookings(
  bookings: CareBooking[],
  status: 'all' | BookingStatus,
): CareBooking[] {
  if (status === 'all') return bookings;
  return bookings.filter((b) => b.status === status);
}
