import { normalizePakPhone } from './core.js';

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];
export const VISIT_TYPES = ['home', 'clinic', 'video'];
export const TIME_SLOTS = ['09:00 AM', '11:30 AM', '02:00 PM', '05:00 PM', '08:00 PM'];
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export function generatePassportId(userId) {
  let h = 2166136261;
  for (let i = 0; i < String(userId).length; i += 1) {
    h ^= String(userId).charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const p1 = String((h % 9000) + 1000);
  const p2 = h.toString(36).toUpperCase().padStart(4, '0').slice(-4);
  return `HC-${p1}-${p2}`;
}

export function createDefaultIntake(user) {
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

export function formatCnic(raw) {
  const digits = String(raw ?? '').replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export function validateCnic(raw) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return { valid: true, formatted: '', error: '' };
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length !== 13) return { valid: false, formatted: formatCnic(trimmed), error: 'cnic_invalid' };
  return { valid: true, formatted: formatCnic(digits), error: '' };
}

export function validateIntake({ age = '', cnic = '', emergencyPhone = '' }) {
  const ageTrim = String(age).trim();
  if (ageTrim) {
    const n = Number(ageTrim);
    if (!Number.isFinite(n) || n < 0 || n > 120) return { valid: false, error: 'age_invalid' };
  }
  if (!validateCnic(cnic).valid) return { valid: false, error: 'cnic_invalid' };
  if (String(emergencyPhone).trim() && !normalizePakPhone(emergencyPhone).valid) {
    return { valid: false, error: 'emergency_invalid' };
  }
  return { valid: true, error: '' };
}

export function computeTrialStatus(trialStartedAt, nowMs = Date.now(), trialDays = 7) {
  const start = Date.parse(trialStartedAt);
  const safeStart = Number.isFinite(start) ? start : nowMs;
  const end = safeStart + trialDays * 24 * 60 * 60 * 1000;
  const remainingMs = end - nowMs;
  return {
    active: remainingMs > 0,
    daysLeft: Math.max(0, Math.ceil(remainingMs / (24 * 60 * 60 * 1000))),
    expiresAt: new Date(end).toISOString(),
  };
}

export function computeIntakeProgress(intake) {
  const steps = [
    {
      key: 'medical',
      complete:
        intake.bloodGroup !== 'Unknown' ||
        Boolean((intake.age || '').trim() || (intake.allergies || '').trim() || (intake.conditions || '').trim()),
    },
    { key: 'emergency', complete: Boolean((intake.emergencyPhone || '').trim() && (intake.address || '').trim()) },
    { key: 'cnicFront', complete: Boolean(intake.cnicFrontId) },
    { key: 'cnicBack', complete: Boolean(intake.cnicBackId) },
  ];
  const done = steps.filter((s) => s.complete).length;
  return { done, total: steps.length, percent: Math.round((done / steps.length) * 100), steps };
}

export function validateUploadFile(file) {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return { valid: false, error: 'file_type' };
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) return { valid: false, error: 'file_size' };
  return { valid: true, error: '' };
}

export function filterProviders(users, { query = '', city = 'all', role = 'all' } = {}) {
  const q = String(query).trim().toLowerCase();
  return users.filter((u) => {
    if (u.role !== 'doctor' && u.role !== 'nurse') return false;
    if (role !== 'all' && u.role !== role) return false;
    if (city !== 'all' && u.city !== city) return false;
    if (q && !`${u.name} ${u.role} ${u.city}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

export function estimateVisitEta(visitType, city) {
  if (visitType === 'video') return 15;
  if (visitType === 'clinic') return 25;
  return ['Islamabad', 'Rawalpindi', 'Lahore', 'Karachi'].includes(city) ? 45 : 65;
}

export function buildPassportQrPayload(intake, userName, city) {
  const cleanName = String(userName || '').replace(/[^A-Za-z0-9 ]/g, '').trim().slice(0, 18) || 'Patient';
  return `HC1|${intake.passportId}|${intake.bloodGroup}|${city}|${cleanName}`;
}

export function answerLocalCareQuery(query, lang = 'en') {
  const q = String(query || '').toLowerCase();
  const hasAny = (words) => words.some((w) => q.includes(w));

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
          ? 'فوری طبی ایمرجنسی میں گھر وزٹ کا انتظار نہ کریں۔ برائے مہربانی فوراً ریسکیو 1122 یا قریبی ہسپتال ایمرجنسی سے رابطہ کریں۔'
          : 'Do not wait for a home visit during an emergency. Please call Rescue 1122 or go to the nearest hospital emergency immediately.',
    };
  }
  if (hasAny(['fever', 'temperature', 'bukhar', 'بخار', 'کھانسی', 'cough', 'flu'])) {
    return {
      isUrgent: false,
      text:
        lang === 'ur'
          ? 'ہلکے بخار میں آرام، پانی/ORS اور درجہ حرارت نوٹ کریں۔ بخار 103°F یا 3 دن سے زائد رہے تو ڈاکٹر وزٹ بک کریں۔ (یہ طبی تشخیص نہیں ہے۔)'
          : 'For mild fever, rest, take fluids or ORS, and monitor temperature. Book a doctor if fever hits 103°F or lasts over 3 days. (Not a medical diagnosis.)',
    };
  }
  if (hasAny(['passport', 'qr', 'trial', 'پاسپورٹ', 'کیو آر', 'ٹرائل'])) {
    return {
      isUrgent: false,
      text:
        lang === 'ur'
          ? 'ہیلتھ پاسپورٹ میں بلڈ گروپ، الرجی اور آف لائن QR کوڈ ایک کارڈ پر محفوظ ہوتا ہے۔ اکاؤنٹ بنتے ہی 7 دن کا فری ٹرائل شروع ہو جاتا ہے۔'
          : 'Your Health Passport keeps blood group, allergies, and an offline scannable QR code on one card with a 7-day free trial from signup.',
    };
  }
  if (hasAny(['book', 'doctor', 'nurse', 'visit', 'بک', 'ڈاکٹر', 'نرس', 'وزٹ'])) {
    return {
      isUrgent: false,
      text:
        lang === 'ur'
          ? 'تلاش ٹیب سے شہر یا نام لکھ کر حقیقی ڈاکٹر اور نرس اکاؤنٹس دیکھیں۔ آف لائن موڈ میں کوئی جعلی لسٹنگ نہیں دکھتی۔'
          : 'Use the Care tab to search real Doctor and Nurse accounts registered on this device. Zero fake listings appear in offline mode.',
    };
  }
  if (hasAny(['cnic', 'upload', 'privacy', 'indexeddb', 'شناختی', 'پرائیویسی', 'اپلوڈ'])) {
    return {
      isUrgent: false,
      text:
        lang === 'ur'
          ? 'آپ کی CNIC تصاویر صرف اسی براؤزر کے IndexedDB میں لوکل محفوظ ہوتی ہیں۔ کسی سرور پر اپلوڈ نہیں ہوتیں۔'
          : 'Your CNIC images stay locally in this browser’s IndexedDB and never leave your device. Replace or remove them anytime.',
    };
  }
  return {
    isUrgent: false,
    text:
      lang === 'ur'
        ? 'بکنگ، ہیلتھ پاسپورٹ، CNIC پرائیویسی، بخار کی بنیادی رہنمائی یا ایمرجنسی کے بارے میں پوچھیں۔ (یہ طبی تشخیص نہیں ہے۔)'
        : 'Ask about bookings, Health Passport, CNIC privacy, basic fever guidance, or emergencies. (Not a medical diagnosis.)',
  };
}
