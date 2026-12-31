import { normalizePakPhone, type LocalUser } from './auth-core';

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const VISIT_TYPES = ['home', 'clinic', 'video'] as const;
export type VisitType = (typeof VISIT_TYPES)[number];

export const TIME_SLOTS = ['09:00 AM', '11:30 AM', '02:00 PM', '05:00 PM', '08:00 PM'] as const;

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export interface PatientIntake {
  userId: string;
  passportId: string;
  trialStartedAt: string;
  bloodGroup: BloodGroup;
  age: string;
  gender: 'female' | 'male' | 'other' | '';
  cnic: string;
  allergies: string;
  conditions: string;
  medications: string;
  emergencyPhone: string;
  address: string;
  cnicFrontId: string;
  cnicBackId: string;
  updatedAt: string;
}

export type BookingStatus = 'requested' | 'confirmed' | 'completed' | 'cancelled';

export interface CareBooking {
  id: string;
  patientId: string;
  patientName: string;
  providerId: string;
  providerName: string;
  providerRole: 'doctor' | 'nurse';
  city: string;
  visitType: VisitType;
  date: string;
  slot: string;
  address: string;
  notes: string;
  etaMinutes: number;
  status: BookingStatus;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  senderId: string;
  senderRole: 'patient' | 'doctor' | 'nurse' | 'support';
  senderName: string;
  kind: 'text' | 'voice' | 'image';
  text: string;
  mediaId?: string;
  mediaMime?: string;
  mediaDurationSec?: number;
  createdAt: string;
}

export interface AssistantEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isUrgent?: boolean;
  createdAt: string;
}

export function generatePassportId(userId: string): string {
  let h = 2166136261;
  for (let i = 0; i < userId.length; i += 1) {
    h ^= userId.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const part1 = String((h % 9000) + 1000);
  const part2 = h.toString(36).toUpperCase().padStart(4, '0').slice(-4);
  return `HC-${part1}-${part2}`;
}

export function createDefaultIntake(user: Pick<LocalUser, 'id' | 'createdAt'>): PatientIntake {
  return {
    userId: user.id,
    passportId: generatePassportId(user.id),
    trialStartedAt: user.createdAt || new Date().toISOString(),
    bloodGroup: 'Unknown',
    age: '',
    gender: '',
    cnic: '',
    allergies: '',
    conditions: '',
    medications: '',
    emergencyPhone: '',
    address: '',
    cnicFrontId: '',
    cnicBackId: '',
    updatedAt: '',
  };
}

export function formatCnic(raw: string): string {
  const digits = (raw ?? '').replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export function validateCnic(raw: string): { valid: boolean; formatted: string; error: '' | 'cnic_invalid' } {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return { valid: true, formatted: '', error: '' };
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length !== 13) return { valid: false, formatted: formatCnic(trimmed), error: 'cnic_invalid' };
  return { valid: true, formatted: formatCnic(digits), error: '' };
}

export function validateIntake(input: {
  age: string;
  cnic: string;
  emergencyPhone: string;
}): { valid: boolean; error: '' | 'age_invalid' | 'cnic_invalid' | 'emergency_invalid' } {
  const ageTrim = input.age.trim();
  if (ageTrim) {
    const n = Number(ageTrim);
    if (!Number.isFinite(n) || n < 0 || n > 120) return { valid: false, error: 'age_invalid' };
  }
  const cnicRes = validateCnic(input.cnic);
  if (!cnicRes.valid) return { valid: false, error: 'cnic_invalid' };
  if (input.emergencyPhone.trim()) {
    const ph = normalizePakPhone(input.emergencyPhone);
    if (!ph.valid) return { valid: false, error: 'emergency_invalid' };
  }
  return { valid: true, error: '' };
}

export function computeTrialStatus(
  trialStartedAt: string,
  nowMs: number = Date.now(),
  trialDays = 7,
): { active: boolean; daysLeft: number; expiresAt: string } {
  const start = Date.parse(trialStartedAt);
  const safeStart = Number.isFinite(start) ? start : nowMs;
  const end = safeStart + trialDays * 24 * 60 * 60 * 1000;
  const remainingMs = end - nowMs;
  const daysLeft = Math.max(0, Math.ceil(remainingMs / (24 * 60 * 60 * 1000)));
  return {
    active: remainingMs > 0,
    daysLeft,
    expiresAt: new Date(end).toISOString(),
  };
}

export function computeIntakeProgress(intake: PatientIntake): {
  done: number;
  total: number;
  percent: number;
  steps: { key: 'medical' | 'emergency' | 'cnicFront' | 'cnicBack'; complete: boolean }[];
} {
  const medical = intake.bloodGroup !== 'Unknown' || Boolean(intake.age.trim() || intake.allergies.trim() || intake.conditions.trim());
  const emergency = Boolean(intake.emergencyPhone.trim() && intake.address.trim());
  const cnicFront = Boolean(intake.cnicFrontId);
  const cnicBack = Boolean(intake.cnicBackId);
  const steps: { key: 'medical' | 'emergency' | 'cnicFront' | 'cnicBack'; complete: boolean }[] = [
    { key: 'medical', complete: medical },
    { key: 'emergency', complete: emergency },
    { key: 'cnicFront', complete: cnicFront },
    { key: 'cnicBack', complete: cnicBack },
  ];
  const done = steps.filter((s) => s.complete).length;
  return { done, total: steps.length, percent: Math.round((done / steps.length) * 100), steps };
}

export function validateUploadFile(file: { type: string; size: number }): {
  valid: boolean;
  error: '' | 'file_type' | 'file_size';
} {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return { valid: false, error: 'file_type' };
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) return { valid: false, error: 'file_size' };
  return { valid: true, error: '' };
}

export function filterProviders(
  users: LocalUser[],
  opts: { query?: string; city?: string; role?: 'all' | 'doctor' | 'nurse' },
): LocalUser[] {
  const q = (opts.query ?? '').trim().toLowerCase();
  const city = opts.city ?? 'all';
  const role = opts.role ?? 'all';
  return users.filter((u) => {
    if (u.role !== 'doctor' && u.role !== 'nurse') return false;
    if (role !== 'all' && u.role !== role) return false;
    if (city !== 'all' && u.city !== city) return false;
    if (q) {
      const hay = `${u.name} ${u.role} ${u.city}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function estimateVisitEta(visitType: VisitType, city: string): number {
  if (visitType === 'video') return 15;
  if (visitType === 'clinic') return 25;
  const metro = ['Islamabad', 'Rawalpindi', 'Lahore', 'Karachi'];
  return metro.includes(city) ? 45 : 65;
}

export function buildPassportQrPayload(intake: PatientIntake, userName: string, city: string): string {
  const cleanName = userName.replace(/[^A-Za-z0-9 ]/g, '').trim().slice(0, 18) || 'Patient';
  return `HC1|${intake.passportId}|${intake.bloodGroup}|${city}|${cleanName}`;
}

export function answerLocalCareQuery(
  query: string,
  lang: 'en' | 'ur',
): { text: string; isUrgent: boolean } {
  const q = (query ?? '').toLowerCase();
  const hasAny = (words: string[]) => words.some((w) => q.includes(w));

  if (
    hasAny([
      'emergency', 'chest pain', 'bleeding', 'unconscious', 'breathing', 'stroke', 'heart attack', '1122',
      'ایمرجنسی', 'سینے میں درد', 'سانس', 'بے ہوش', 'خون', 'دل کا دورہ', 'ہنگامی',
    ])
  ) {
    return {
      isUrgent: true,
      text:
        lang === 'ur'
          ? 'فوری طبی ایمرجنسی کی صورت میں گھر وزٹ کا انتظار نہ کریں۔ برائے مہربانی فوراً ریسکیو 1122 یا قریبی ہسپتال ایمرجنسی سے رابطہ کریں۔'
          : 'Do not wait for a home visit during an emergency. Please call Rescue 1122 or go to the nearest hospital emergency department immediately.',
    };
  }

  if (hasAny(['fever', 'temperature', 'bukhar', 'بخار', 'کھانسی', 'cough', 'flu'])) {
    return {
      isUrgent: false,
      text:
        lang === 'ur'
          ? 'ہلکے بخار میں آرام، پانی/ORS اور درجہ حرارت نوٹ کریں۔ اگر بخار 103°F سے زیادہ ہو یا 3 دن سے زائد رہے تو Find Care ٹیب سے ڈاکٹر وزٹ بک کریں۔ (یہ طبی تشخیص نہیں ہے۔)'
          : 'For mild fever, rest, drink fluids or ORS, and log temperature readings. Book a doctor visit in Find Care if fever reaches 103°F or lasts over 3 days. (Not a medical diagnosis.)',
    };
  }

  if (hasAny(['passport', 'qr', 'trial', '7 day', 'پاسپورٹ', 'کیو آر', 'ٹرائل'])) {
    return {
      isUrgent: false,
      text:
        lang === 'ur'
          ? 'آپ کا ہیلتھ پاسپورٹ آپ کے بلڈ گروپ، الرجی اور آف لائن QR کوڈ کو ایک کارڈ میں محفوظ رکھتا ہے۔ اکاؤنٹ بنتے ہی 7 دن کا فری ٹرائل شروع ہو جاتا ہے۔ Passport ٹیب میں کارڈ پلٹ کر QR دیکھیں۔'
          : 'Your Health Passport stores your blood group, allergies, and an offline scannable QR code on one flippable card. A 7-day free trial starts on signup—open the Passport tab to view and flip it.',
    };
  }

  if (hasAny(['book', 'doctor', 'nurse', 'appointment', 'visit', 'بک', 'ڈاکٹر', 'نرس', 'وزٹ'])) {
    return {
      isUrgent: false,
      text:
        lang === 'ur'
          ? 'Find Care ٹیب کھول کر شہر یا نام سے تلاش کریں۔ اس آف لائن موڈ میں صرف اس ڈیوائس پر رجسٹرڈ حقیقی ڈاکٹر اور نرس اکاؤنٹس دکھائے جاتے ہیں تاکہ آپ مکمل ریئل فلو ٹیسٹ کر سکیں۔'
          : 'Open the Find Care tab to search by name, role, or city. In offline mode, only real Doctor and Nurse accounts registered on this device appear so testing stays honest with zero fake listings.',
    };
  }

  if (hasAny(['cnic', 'upload', 'privacy', 'indexeddb', 'شناختی', 'پرائیویسی', 'اپلوڈ'])) {
    return {
      isUrgent: false,
      text:
        lang === 'ur'
          ? 'آپ کی CNIC تصاویر صرف اسی براؤزر کے IndexedDB میں لوکل محفوظ ہوتی ہیں، کسی سرور پر نہیں جاتی۔ آپ Intake ٹیب سے کبھی بھی تصویر تبدیل یا حذف کر سکتے ہیں۔'
          : 'Your CNIC images are stored locally inside this browser’s IndexedDB and never leave your device. You can replace or delete them anytime in the Intake tab.',
    };
  }

  if (hasAny(['pin', 'otp', 'recovery', 'password', 'پن', 'ریکوری', 'پاس ورڈ'])) {
    return {
      isUrgent: false,
      text:
        lang === 'ur'
          ? 'PIN سالٹ شدہ SHA-256 ہیش کے ساتھ محفوظ ہوتا ہے۔ بھولنے پر ریکوری کوڈ، فون نمبر اور ای میل سے PIN ری سیٹ کریں۔'
          : 'Your PIN is stored as a salted SHA-256 hash. If forgotten, reset it from Sign In using your phone number, recovery email, and saved recovery code.',
    };
  }

  return {
    isUrgent: false,
    text:
      lang === 'ur'
        ? 'میں آپ کی آف لائن ہیلپر ہوں: آپ بکنگ، ہیلتھ پاسپورٹ، CNIC پرائیویسی، بخار کی بنیادی رہنمائی یا ایمرجنسی نمبرز کے بارے میں پوچھ سکتے ہیں۔ (یہ طبی تشخیص نہیں ہے۔)'
        : 'I am your offline care helper. Ask me about booking visits, your Health Passport, CNIC privacy, basic fever guidance, PIN recovery, or emergencies. (Not a medical diagnosis.)',
  };
}
