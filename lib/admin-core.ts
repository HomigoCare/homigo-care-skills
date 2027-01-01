import { maskEmail, maskPhone, type LocalUser } from './auth-core';
import type { CareBooking } from './patient-core';
import type { PaymentSubmission, ProviderProfile } from './provider-core';

export interface FeeConfig {
  doctorOnboardingPkr: number;
  nurseOnboardingPkr: number;
  patientTrialDays: number;
  platformCommissionPct: number;
  updatedAt: string;
}

export type PolicyKey = 'terms' | 'privacy' | 'verification' | 'emergency';

export interface PolicyEntry {
  key: PolicyKey;
  titleEn: string;
  titleUr: string;
  bodyEn: string;
  bodyUr: string;
  updatedAt: string;
}

export interface AuditEntry {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  target: string;
  detail: string;
  createdAt: string;
}

export const DEFAULT_FEE_CONFIG: FeeConfig = {
  doctorOnboardingPkr: 2000,
  nurseOnboardingPkr: 1000,
  patientTrialDays: 7,
  platformCommissionPct: 10,
  updatedAt: '',
};

export const DEFAULT_POLICIES: PolicyEntry[] = [
  {
    key: 'terms',
    titleEn: 'Terms & Conditions',
    titleUr: 'شرائط و ضوابط',
    bodyEn:
      'HOMIGO CARE connects patients with registered home healthcare professionals. Offline testing mode stores data only inside this browser without live billing.',
    bodyUr:
      'HOMIGO CARE مریضوں کو رجسٹرڈ ہوم ہیلتھ کیئر پروفیشنلز سے جوڑتا ہے۔ آف لائن ٹیسٹنگ موڈ میں تمام ڈیٹا صرف اسی براؤزر میں محفوظ ہوتا ہے۔',
    updatedAt: '',
  },
  {
    key: 'privacy',
    titleEn: 'Privacy & Local Data Policy',
    titleUr: 'پرائیویسی اور ڈیٹا پالیسی',
    bodyEn:
      'CNIC copies, license images, payment receipts, and voice notes stay locally in IndexedDB on this device. No secrets or raw PINs are included in JSON backups.',
    bodyUr:
      'CNIC، لائسنس، رسیدیں اور وائس نوٹس صرف IndexedDB میں لوکل محفوظ ہیں۔ بیک اپ ایکسپورٹ میں خفیہ PIN شامل نہیں ہوتا۔',
    updatedAt: '',
  },
  {
    key: 'verification',
    titleEn: 'Provider Verification Policy',
    titleUr: 'ڈاکٹر و نرس تصدیقی پالیسی',
    bodyEn:
      'Doctors must provide a valid PMDC registration and Nurses a valid PNC license along with a readable copy. Accounts stay pending until an Admin reviews them.',
    bodyUr:
      'ڈاکٹرز کے لیے PMDC اور نرسز کے لیے PNC رجسٹریشن اور واضح تصویر لازمی ہے۔ ایڈمن جائزے تک اکاؤنٹ زیرِ جائزہ رہتا ہے۔',
    updatedAt: '',
  },
  {
    key: 'emergency',
    titleEn: 'Emergency Notice',
    titleUr: 'ہنگامی طبی انتباہ',
    bodyEn:
      'HOMIGO CARE is not an ambulance or emergency service. For chest pain, severe bleeding, breathing distress, or unconsciousness, call Rescue 1122 immediately.',
    bodyUr:
      'HOMIGO CARE ایمبولینس یا ایمرجنسی سروس نہیں۔ سینے میں درد، شدید خون بہنے یا سانس کی تکلیف میں فوراً ریسکیو 1122 پر کال کریں۔',
    updatedAt: '',
  },
];

export function validateFeeConfig(input: {
  doctorOnboardingPkr: number;
  nurseOnboardingPkr: number;
  patientTrialDays: number;
  platformCommissionPct: number;
}): { valid: boolean; error: '' | 'fee_invalid' | 'trial_invalid' | 'commission_invalid' } {
  const { doctorOnboardingPkr, nurseOnboardingPkr, patientTrialDays, platformCommissionPct } = input;
  if (
    !Number.isFinite(doctorOnboardingPkr) ||
    doctorOnboardingPkr < 0 ||
    doctorOnboardingPkr > 500000 ||
    !Number.isFinite(nurseOnboardingPkr) ||
    nurseOnboardingPkr < 0 ||
    nurseOnboardingPkr > 500000
  ) {
    return { valid: false, error: 'fee_invalid' };
  }
  if (!Number.isFinite(patientTrialDays) || patientTrialDays < 0 || patientTrialDays > 90) {
    return { valid: false, error: 'trial_invalid' };
  }
  if (!Number.isFinite(platformCommissionPct) || platformCommissionPct < 0 || platformCommissionPct > 50) {
    return { valid: false, error: 'commission_invalid' };
  }
  return { valid: true, error: '' };
}

export function buildSafeExportSnapshot(input: {
  users: LocalUser[];
  providers: Record<string, ProviderProfile>;
  payments: PaymentSubmission[];
  bookings: CareBooking[];
  feeConfig: FeeConfig;
  policies: PolicyEntry[];
  audit: AuditEntry[];
}) {
  return {
    app: 'HOMIGO CARE',
    exportedAt: new Date().toISOString(),
    users: input.users.map((u) => ({
      id: u.id,
      role: u.role,
      name: u.name,
      phone: maskPhone(u.phone),
      email: maskEmail(u.email),
      city: u.city,
      status: u.status,
      createdAt: u.createdAt,
    })),
    providers: Object.values(input.providers).map((p) => ({
      userId: p.userId,
      role: p.role,
      licenseAuthority: p.licenseAuthority,
      licenseNumber: p.licenseNumber,
      specialty: p.specialty,
      fees: p.fees,
      acceptingBookings: p.acceptingBookings,
      verificationStatus: p.verificationStatus,
    })),
    payments: input.payments.map((p) => ({
      id: p.id,
      providerName: p.providerName,
      role: p.role,
      amountPkr: p.amountPkr,
      method: p.method,
      transactionId: p.transactionId,
      status: p.status,
      createdAt: p.createdAt,
    })),
    bookings: input.bookings.map((b) => ({
      id: b.id,
      patientName: b.patientName,
      providerName: b.providerName,
      providerRole: b.providerRole,
      visitType: b.visitType,
      date: b.date,
      slot: b.slot,
      status: b.status,
    })),
    feeConfig: input.feeConfig,
    policies: input.policies,
    auditCount: input.audit.length,
  };
}
