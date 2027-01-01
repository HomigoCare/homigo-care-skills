import { maskEmail, maskPhone } from './core.js';

export const DEFAULT_FEE_CONFIG = {
  doctorOnboardingPkr: 2000,
  nurseOnboardingPkr: 1000,
  patientTrialDays: 7,
  platformCommissionPct: 10,
  updatedAt: '',
};

export const DEFAULT_POLICIES = [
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

export function validateFeeConfig(input) {
  const doctorFee = Number(input.doctorOnboardingPkr);
  const nurseFee = Number(input.nurseOnboardingPkr);
  const trialDays = Number(input.patientTrialDays);
  const commission = Number(input.platformCommissionPct);
  if (!Number.isFinite(doctorFee) || doctorFee < 0 || doctorFee > 500000 || !Number.isFinite(nurseFee) || nurseFee < 0 || nurseFee > 500000) {
    return { valid: false, error: 'fee_invalid' };
  }
  if (!Number.isFinite(trialDays) || trialDays < 0 || trialDays > 90) {
    return { valid: false, error: 'trial_invalid' };
  }
  if (!Number.isFinite(commission) || commission < 0 || commission > 50) {
    return { valid: false, error: 'commission_invalid' };
  }
  return { valid: true, error: '' };
}

export function buildSafeExportSnapshot({
  users = [],
  providers = {},
  payments = [],
  bookings = [],
  feeConfig = DEFAULT_FEE_CONFIG,
  policies = DEFAULT_POLICIES,
  audit = [],
}) {
  return {
    app: 'HOMIGO CARE',
    exportedAt: new Date().toISOString(),
    users: users.map((u) => ({
      id: u.id,
      role: u.role,
      name: u.name,
      phone: maskPhone(u.phone),
      email: maskEmail(u.email),
      city: u.city,
      status: u.status,
      createdAt: u.createdAt,
    })),
    providers: Object.values(providers).map((p) => ({
      userId: p.userId,
      role: p.role,
      licenseAuthority: p.licenseAuthority,
      licenseNumber: p.licenseNumber,
      specialty: p.specialty,
      fees: p.fees,
      acceptingBookings: p.acceptingBookings,
      verificationStatus: p.verificationStatus,
    })),
    payments: payments.map((p) => ({
      id: p.id,
      providerName: p.providerName,
      role: p.role,
      amountPkr: p.amountPkr,
      method: p.method,
      transactionId: p.transactionId,
      status: p.status,
      createdAt: p.createdAt,
    })),
    bookings: bookings.map((b) => ({
      id: b.id,
      patientName: b.patientName,
      providerName: b.providerName,
      providerRole: b.providerRole,
      visitType: b.visitType,
      date: b.date,
      slot: b.slot,
      status: b.status,
    })),
    feeConfig,
    policies,
    auditCount: audit.length,
  };
}
