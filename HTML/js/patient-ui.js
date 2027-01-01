// Phase 2 Patient Portal UI module for standalone HTML HOMIGO CARE app
// Zero fake doctors/stats; real localStorage + IndexedDB media persistence.

import { PAKISTAN_CITIES } from './core.js';
import { icon } from './icons.js';
import {
  BLOOD_GROUPS,
  TIME_SLOTS,
  answerLocalCareQuery,
  buildPassportQrPayload,
  computeIntakeProgress,
  computeTrialStatus,
  estimateVisitEta,
  filterProviders,
  formatCnic,
  validateIntake,
  validateUploadFile,
} from './patient-core.js';
import { qrToSvgMarkup } from './qr.js';
import {
  addBooking,
  addMessage,
  deleteMediaFile,
  getAssistantHistory,
  getAllProviderProfiles,
  getMediaFile,
  getPatientBookings,
  getPatientIntake,
  getThreadMessages,
  getUsers,
  saveAssistantHistory,
  saveMediaFile,
  savePatientIntake,
  updateBookingStatus,
} from './store.js';

const PCOPY = {
  en: {
    tabs: { intake: 'Intake', care: 'Care', passport: 'Passport', chat: 'Chat', helper: 'Helper' },
    intakeTitle: 'Patient Intake Form',
    intakeSub: 'Saved locally on this device for your Health Passport and home visits.',
    readiness: 'Profile readiness',
    steps: { medical: 'Medical details', emergency: 'Emergency contact', cnicFront: 'CNIC front', cnicBack: 'CNIC back' },
    bloodGroup: 'Blood group',
    age: 'Age',
    gender: 'Gender',
    gOpts: { '': 'Select', female: 'Female', male: 'Male', other: 'Other' },
    cnic: 'CNIC (optional)',
    allergies: 'Allergies',
    conditions: 'Chronic conditions',
    medications: 'Current medications',
    emergency: 'Emergency mobile',
    address: 'Home address',
    saveIntake: 'Save intake',
    intakeSaved: 'Intake saved.',
    cnicTitle: 'CNIC Documents (IndexedDB)',
    cnicSub: 'Stored only in this browser. JPG, PNG, WebP up to 5 MB.',
    front: 'CNIC Front',
    back: 'CNIC Back',
    upload: 'Upload',
    replace: 'Replace',
    remove: 'Remove',
    noFile: 'Not uploaded yet',
    careTitle: 'Find Verified Care',
    careSub: 'Real local Doctor & Nurse accounts on this device.',
    searchPh: 'Search name, role, or city',
    voiceSearch: 'Voice',
    allCities: 'All cities',
    allRoles: 'All',
    doctors: 'Doctors',
    nurses: 'Nurses',
    emptyTitle: 'No local doctors or nurses registered yet',
    emptyBody: 'Zero fake listings. Sign out and register a Doctor or Nurse account to test bookings.',
    bookVisit: 'Book visit',
    visitTypes: { home: 'Home visit', clinic: 'Clinic visit', video: 'Video call' },
    estEta: 'ETA',
    mins: 'min',
    confirmBooking: 'Confirm request',
    myBookings: 'My bookings',
    noBookings: 'No bookings yet.',
    done: 'Done',
    cancel: 'Cancel',
    status: { requested: 'Requested', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' },
    passportTitle: '3D Health Passport',
    passportSub: 'Tap card to flip and scan your offline QR code.',
    flip: 'Flip card',
    copyId: 'Copy ID',
    print: 'Print',
    daysLeft: 'days left in free trial',
    trialExpired: 'Trial expired',
    none: 'None listed',
    scanNote: 'Scan offline to verify record',
    chatTitle: 'Care Messages',
    chatSub: 'Text, voice notes & report images saved locally in IndexedDB.',
    chatPh: 'Type a message…',
    send: 'Send',
    voice: 'Voice note',
    stop: 'Stop',
    attach: 'Image',
    noMsg: 'No messages yet.',
    helperTitle: 'Offline Care Helper',
    helperSub: 'Instant local guidance. Not a medical diagnosis.',
    helperPh: 'Ask about bookings, Passport, fever, or emergencies…',
    ask: 'Ask',
    clear: 'Clear',
    disclaimer: 'Emergency? Call Rescue 1122 immediately. Not a doctor.',
    prompts: ['How do I book?', 'Health Passport info', 'Mild fever', 'CNIC privacy', 'Chest pain emergency'],
  },
  ur: {
    tabs: { intake: 'فارم', care: 'تلاش', passport: 'پاسپورٹ', chat: 'چیٹ', helper: 'ہیلپر' },
    intakeTitle: 'پیشنٹ اِن ٹیک فارم',
    intakeSub: 'یہ معلومات اسی ڈیوائس پر محفوظ ہوتی ہیں۔',
    readiness: 'پروفائل تیاری',
    steps: { medical: 'طبی معلومات', emergency: 'ایمرجنسی رابطہ', cnicFront: 'CNIC فرنٹ', cnicBack: 'CNIC بیک' },
    bloodGroup: 'بلڈ گروپ',
    age: 'عمر',
    gender: 'جنس',
    gOpts: { '': 'منتخب', female: 'خاتون', male: 'مرد', other: 'دیگر' },
    cnic: 'شناختی کارڈ (اختیاری)',
    allergies: 'الرجی',
    conditions: 'دائمی بیماریاں',
    medications: 'جاری ادویات',
    emergency: 'ایمرجنسی موبائل',
    address: 'گھر کا پتہ',
    saveIntake: 'محفوظ کریں',
    intakeSaved: 'فارم محفوظ ہو گیا۔',
    cnicTitle: 'شناختی دستاویزات (IndexedDB)',
    cnicSub: 'صرف اسی براؤزر میں محفوظ۔ JPG/PNG/WebP حد 5 MB۔',
    front: 'CNIC فرنٹ',
    back: 'CNIC بیک',
    upload: 'اپلوڈ',
    replace: 'بدلیں',
    remove: 'حذف',
    noFile: 'ابھی اپلوڈ نہیں ہوئی',
    careTitle: 'تصدیق شدہ ٹیم تلاش کریں',
    careSub: 'اسی ڈیوائس پر رجسٹرڈ حقیقی ڈاکٹر اور نرس اکاؤنٹس۔',
    searchPh: 'نام، رول یا شہر لکھیں',
    voiceSearch: 'آواز',
    allCities: 'تمام شہر',
    allRoles: 'سب',
    doctors: 'ڈاکٹرز',
    nurses: 'نرسز',
    emptyTitle: 'ابھی کوئی ڈاکٹر یا نرس رجسٹرڈ نہیں',
    emptyBody: 'کوئی جعلی لسٹنگ نہیں۔ بکنگ ٹیسٹ کے لیے ڈاکٹر یا نرس اکاؤنٹ بنائیں۔',
    bookVisit: 'بک کریں',
    visitTypes: { home: 'ہوم وزٹ', clinic: 'کلینک وزٹ', video: 'ویڈیو کال' },
    estEta: 'اندازاً',
    mins: 'منٹ',
    confirmBooking: 'محفوظ کریں',
    myBookings: 'میری بکنگز',
    noBookings: 'ابھی کوئی بکنگ نہیں ہے۔',
    done: 'مکمل',
    cancel: 'منسوخ',
    status: { requested: 'درخواست', confirmed: 'تصدیق شدہ', completed: 'مکمل', cancelled: 'منسوخ' },
    passportTitle: '3D ہیلتھ پاسپورٹ',
    passportSub: 'کارڈ پلٹنے اور آف لائن QR دیکھنے کے لیے ٹیپ کریں۔',
    flip: 'کارڈ پلٹیں',
    copyId: 'ID کاپی',
    print: 'پرنٹ',
    daysLeft: 'دن فری ٹرائل باقی',
    trialExpired: 'ٹرائل ختم',
    none: 'درج نہیں',
    scanNote: 'آف لائن تصدیق QR',
    chatTitle: 'پیغامات اور وائس نوٹس',
    chatSub: 'ٹیکسٹ، آواز اور تصاویر لوکل محفوظ۔',
    chatPh: 'پیغام لکھیں…',
    send: 'بھیجیں',
    voice: 'آواز',
    stop: 'روکیں',
    attach: 'تصویر',
    noMsg: 'ابھی کوئی پیغام نہیں۔',
    helperTitle: 'آف لائن کیئر ہیلپر',
    helperSub: 'فوری رہنمائی۔ یہ طبی تشخیص نہیں ہے۔',
    helperPh: 'بکنگ، پاسپورٹ، بخار یا ایمرجنسی پوچھیں…',
    ask: 'پوچھیں',
    clear: 'صاف',
    disclaimer: 'ایمرجنسی میں فوراً ریسکیو 1122 پر کال کریں۔',
    prompts: ['بکنگ کیسے کریں؟', 'ہیلتھ پاسپورٹ', 'ہلکا بخار', 'CNIC پرائیویسی', 'سینے میں درد ایمرجنسی'],
  },
};

function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const pState = {
  tab: 'intake', // intake | care | passport | chat | helper
  flipped: false,
  search: '',
  city: 'all',
  role: 'all',
  selectedProviderId: null,
  intakeErr: '',
  recording: false,
};

let activeRecorder = null;
let recChunks = [];
let recStart = 0;

export function renderPatientPortalHtml(user, lang) {
  const c = PCOPY[lang] || PCOPY.en;
  const intake = getPatientIntake(user);
  const tabDefs = [
    ['intake', 'clipboard-list', c.tabs.intake],
    ['care', 'search', c.tabs.care],
    ['passport', 'credit-card', c.tabs.passport],
    ['chat', 'message-circle', c.tabs.chat],
    ['helper', 'help-circle', c.tabs.helper],
  ];

  let body = '';
  if (pState.tab === 'intake') body = renderIntake(user, intake, lang, c);
  else if (pState.tab === 'care') body = renderCare(user, intake, lang, c);
  else if (pState.tab === 'passport') body = renderPassport(user, intake, lang, c);
  else if (pState.tab === 'chat') body = renderChat(user, lang, c);
  else body = renderHelper(user, lang, c);

  return `
    <div class="p-shell">
      <nav class="p-tabs" role="tablist" aria-label="Patient portal sections">
        ${tabDefs.map(([id, ic, label]) => `
          <button type="button" class="p-tab-btn" role="tab" data-ptab="${id}" aria-selected="${pState.tab === id}">
            ${icon(ic, 18)}
            <span>${esc(label)}</span>
          </button>
        `).join('')}
      </nav>
      ${body}
      <section class="card p-recovery-strip p-no-print">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.75rem;">
          <span style="font-size:0.8125rem;color:var(--muted);">${lang === 'ur' ? 'ریکوری کوڈ:' : 'Recovery code:'}</span>
          <code id="saved-recovery-code" dir="ltr" style="font-weight:700;letter-spacing:0.12em;color:var(--accent);">${esc(user.recoveryCode)}</code>
        </div>
        <div style="display:flex;gap:0.5rem;">
          <button type="button" class="btn" id="btn-copy-recovery" style="min-height:38px;padding:0 12px;font-size:0.8125rem;">${icon('copy', 15)} ${lang === 'ur' ? 'کاپی' : 'Copy'}</button>
          <button type="button" class="btn" id="btn-regen-recovery" style="min-height:38px;padding:0 12px;font-size:0.8125rem;">${icon('refresh-cw', 15)} ${lang === 'ur' ? 'نیا' : 'New'}</button>
        </div>
      </section>
    </div>
  `;
}

function renderIntake(user, intake, lang, c) {
  const prog = computeIntakeProgress(intake);
  return `
    <div class="p-grid">
      <form class="card form-stack" id="p-intake-form" style="margin-top:0;" novalidate>
        <div>
          <h2>${esc(c.intakeTitle)}</h2>
          <p class="subtitle">${esc(c.intakeSub)}</p>
        </div>
        <div class="p-row-3">
          <div class="field">
            <label for="pi-blood">${esc(c.bloodGroup)}</label>
            <select class="input-plain" id="pi-blood" name="bloodGroup">
              ${BLOOD_GROUPS.map((g) => `<option value="${g}" ${intake.bloodGroup === g ? 'selected' : ''}>${g}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="pi-age">${esc(c.age)}</label>
            <input class="input-plain tabular" dir="ltr" id="pi-age" name="age" type="number" min="0" max="120" value="${esc(intake.age)}" placeholder="32">
          </div>
          <div class="field">
            <label for="pi-gender">${esc(c.gender)}</label>
            <select class="input-plain" id="pi-gender" name="gender">
              ${['', 'female', 'male', 'other'].map((g) => `<option value="${g}" ${intake.gender === g ? 'selected' : ''}>${esc(c.gOpts[g])}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="p-row-2">
          <div class="field">
            <label for="pi-cnic">${esc(c.cnic)}</label>
            <input class="input-plain tabular" dir="ltr" id="pi-cnic" name="cnic" type="text" value="${esc(intake.cnic)}" placeholder="35202-1234567-1">
          </div>
          <div class="field">
            <label for="pi-emg">${esc(c.emergency)}</label>
            <input class="input-plain tabular" dir="ltr" id="pi-emg" name="emergencyPhone" type="tel" value="${esc(intake.emergencyPhone)}" placeholder="0301-2345678">
          </div>
        </div>
        <div class="field">
          <label for="pi-alg">${esc(c.allergies)}</label>
          <input class="input-plain" id="pi-alg" name="allergies" type="text" value="${esc(intake.allergies)}">
        </div>
        <div class="p-row-2">
          <div class="field">
            <label for="pi-cond">${esc(c.conditions)}</label>
            <input class="input-plain" id="pi-cond" name="conditions" type="text" value="${esc(intake.conditions)}">
          </div>
          <div class="field">
            <label for="pi-meds">${esc(c.medications)}</label>
            <input class="input-plain" id="pi-meds" name="medications" type="text" value="${esc(intake.medications)}">
          </div>
        </div>
        <div class="field">
          <label for="pi-addr">${esc(c.address)}</label>
          <input class="input-plain" id="pi-addr" name="address" type="text" value="${esc(intake.address)}">
        </div>
        ${pState.intakeErr ? `<div class="form-error" role="alert">${icon('alert-circle', 17)}<span>${esc(pState.intakeErr)}</span></div>` : ''}
        <button type="submit" class="btn btn-primary btn-block">${esc(c.saveIntake)}</button>
      </form>

      <div style="display:grid;gap:1.25rem;">
        <section class="card">
          <div class="row-between">
            <h3>${esc(c.readiness)}</h3>
            <strong class="tabular" dir="ltr" style="color:var(--accent);">${prog.percent}%</strong>
          </div>
          <div class="p-progress-track"><div class="p-progress-bar" style="width:${prog.percent}%;"></div></div>
          <ul class="p-check-list">
            ${prog.steps.map((s) => `
              <li class="p-check-item">
                ${icon(s.complete ? 'check-circle' : 'circle', 16)}
                <span style="color:${s.complete ? 'var(--ink)' : 'var(--muted)'};">${esc(c.steps[s.key])}</span>
              </li>
            `).join('')}
          </ul>
        </section>

        <section class="card" style="display:grid;gap:0.875rem;">
          <div>
            <h3>${esc(c.cnicTitle)}</h3>
            <p style="font-size:0.8125rem;margin-top:2px;">${esc(c.cnicSub)}</p>
          </div>
          ${[['front', intake.cnicFrontId, c.front], ['back', intake.cnicBackId, c.back]].map(([side, fileId, lbl]) => `
            <div class="p-upload-box">
              <div class="row-between">
                <strong style="font-size:0.875rem;">${esc(lbl)}</strong>
                <div style="display:flex;gap:6px;">
                  <label class="p-upload-label">
                    ${icon('upload', 14)} ${esc(fileId ? c.replace : c.upload)}
                    <input type="file" accept="image/jpeg,image/png,image/webp" class="p-sr-only" data-cnic-side="${side}">
                  </label>
                  ${fileId ? `<button type="button" class="btn-icon" style="width:36px;height:36px;min-width:36px;min-height:36px;" data-cnic-del="${side}" aria-label="${esc(c.remove)} ${esc(lbl)}">${icon('trash', 15)}</button>` : ''}
                </div>
              </div>
              ${fileId ? `<img class="p-upload-thumb" data-media-id="${esc(fileId)}" alt="${esc(lbl)}" src="">` : `<small style="color:var(--muted);">${esc(c.noFile)}</small>`}
            </div>
          `).join('')}
        </section>
      </div>
    </div>
  `;
}

function renderCare(user, intake, lang, c) {
  const providers = filterProviders(getUsers(), { query: pState.search, city: pState.city, role: pState.role });
  const providerProfiles = getAllProviderProfiles();
  const bookings = getPatientBookings(user.id);
  const selected = providers.find((p) => p.id === pState.selectedProviderId) || null;
  const today = new Date().toISOString().slice(0, 10);

  return `
    <div class="p-grid">
      <div style="display:grid;gap:1rem;">
        <div>
          <h2>${esc(c.careTitle)}</h2>
          <p class="subtitle">${esc(c.careSub)}</p>
        </div>
        <div class="card" style="display:grid;gap:0.75rem;">
          <div class="p-input-bar">
            <input type="search" id="p-care-search" value="${esc(pState.search)}" placeholder="${esc(c.searchPh)}">
            <button type="button" class="btn" id="p-voice-search" style="min-height:44px;padding:0 12px;">
              ${icon('mic', 16)} ${esc(c.voiceSearch)}
            </button>
          </div>
          <div class="p-filter-bar">
            <div class="p-role-pills">
              ${[['all', c.allRoles], ['doctor', c.doctors], ['nurse', c.nurses]].map(([r, lbl]) => `
                <button type="button" class="p-role-pill" data-prole="${r}" aria-pressed="${pState.role === r}">${esc(lbl)}</button>
              `).join('')}
            </div>
            <select class="input-plain" id="p-care-city" style="min-height:38px;width:auto;">
              <option value="all">${esc(c.allCities)}</option>
              ${PAKISTAN_CITIES.map((ct) => `<option value="${ct}" ${pState.city === ct ? 'selected' : ''}>${ct}</option>`).join('')}
            </select>
          </div>
        </div>

        ${providers.length === 0 ? `
          <div class="p-empty">
            ${icon('stethoscope', 30)}
            <h3>${esc(c.emptyTitle)}</h3>
            <p style="font-size:0.875rem;max-width:38ch;">${esc(c.emptyBody)}</p>
          </div>
        ` : `
          <div class="p-provider-grid">
            ${providers.map((p) => {
              const prof = providerProfiles[p.id];
              const feeVal = prof?.fees?.home || prof?.fees?.video || prof?.fees?.clinic || '';
              const paused = Boolean(prof && !prof.acceptingBookings);
              return `
              <div class="card" style="display:grid;gap:0.75rem;padding:1rem;">
                <div>
                  <strong>${esc(p.name)}</strong>
                  <div style="font-size:0.8125rem;color:var(--muted);">${esc(p.city)} · ${esc(prof?.specialty || (p.role === 'nurse' ? c.nurses : c.doctors))}</div>
                  ${paused ? `<div style="font-size:0.75rem;font-weight:600;color:var(--err-text);margin-top:2px;">${lang === 'ur' ? 'فی الحال بکنگ بند ہے' : 'Not accepting bookings'}</div>` : feeVal ? `<div class="tabular" dir="ltr" style="font-size:0.78rem;font-weight:700;color:var(--accent);margin-top:2px;">PKR ${Number(feeVal).toLocaleString()}</div>` : ''}
                </div>
                <button type="button" class="btn btn-primary btn-block" data-book-provider="${esc(p.id)}" ${paused ? 'disabled' : ''} style="min-height:40px;font-size:0.85rem;">${esc(c.bookVisit)}</button>
              </div>`;
            }).join('')}
          </div>
        `}

        ${selected ? `
          <form class="card form-stack" id="p-book-form" style="margin-top:0;border-color:var(--accent);">
            <div class="row-between">
              <h3>${esc(c.bookVisit)}: ${esc(selected.name)}</h3>
              <button type="button" class="btn-icon" id="p-book-close" aria-label="Close">${icon('x', 16)}</button>
            </div>
            <div class="p-row-3">
              <select class="input-plain" name="visitType">
                <option value="home">${esc(c.visitTypes.home)}</option>
                <option value="clinic">${esc(c.visitTypes.clinic)}</option>
                <option value="video">${esc(c.visitTypes.video)}</option>
              </select>
              <input class="input-plain tabular" dir="ltr" name="date" type="date" value="${today}" required>
              <select class="input-plain" name="slot" dir="ltr">
                ${TIME_SLOTS.map((s) => `<option value="${s}">${s}</option>`).join('')}
              </select>
            </div>
            <input class="input-plain" name="address" type="text" value="${esc(intake.address || user.city)}" placeholder="${esc(c.address)}">
            <textarea class="p-textarea" name="notes" rows="2" placeholder="${lang === 'ur' ? 'علامات / نوٹس' : 'Symptoms / notes'}"></textarea>
            <div class="row-between">
              <span style="font-size:0.8125rem;color:var(--muted);">${esc(c.estEta)}: <strong id="p-book-eta" class="tabular" dir="ltr">~${estimateVisitEta('home', selected.city)}</strong> ${esc(c.mins)}</span>
              <button type="submit" class="btn btn-primary" style="min-height:42px;">${esc(c.confirmBooking)}</button>
            </div>
          </form>
        ` : ''}
      </div>

      <section class="card" style="display:grid;gap:0.75rem;">
        <h3>${icon('calendar', 17)} ${esc(c.myBookings)}</h3>
        ${bookings.length === 0 ? `<p style="font-size:0.875rem;">${esc(c.noBookings)}</p>` : bookings.map((b) => {
          const statusColor = b.status === 'completed' ? 'var(--ok-text, #116244)' : b.status === 'cancelled' ? 'var(--err-text, #a51d2a)' : 'var(--accent)';
          return `
          <div class="p-booking-card">
            <div class="row-between">
              <strong>${esc(b.providerName)}</strong>
              <span style="font-size:0.75rem;font-weight:700;color:${statusColor};">${esc(c.status[b.status])}</span>
            </div>
            <div class="tabular" dir="ltr" style="font-size:0.78rem;color:var(--muted);">${esc(b.date)} · ${esc(b.slot)} · ~${b.etaMinutes} ${esc(c.mins)}</div>
            ${b.notes ? `<div style="font-size:0.8125rem;color:var(--muted);">${esc(b.notes)}</div>` : ''}
            ${b.status === 'requested' ? `
              <div style="display:flex;gap:0.5rem;margin-top:4px;">
                <button type="button" class="btn" style="min-height:34px;padding:0 10px;font-size:0.78rem;" data-bk-done="${esc(b.id)}">${esc(c.done)}</button>
                <button type="button" class="btn btn-danger" style="min-height:34px;padding:0 10px;font-size:0.78rem;" data-bk-cancel="${esc(b.id)}">${esc(c.cancel)}</button>
              </div>
            ` : ''}
          </div>
        `;
        }).join('')}
      </section>
    </div>
  `;
}

function renderPassport(user, intake, lang, c) {
  const trial = computeTrialStatus(intake.trialStartedAt);
  const qrPayload = buildPassportQrPayload(intake, user.name, user.city);
  const qrSvg = qrToSvgMarkup(qrPayload, 110, 2);

  return `
    <div class="p-grid">
      <div style="display:grid;gap:1rem;">
        <div class="p-no-print">
          <h2>${esc(c.passportTitle)}</h2>
          <p class="subtitle">${esc(c.passportSub)}</p>
        </div>

        <div class="p-passport-stage">
          <div class="p-passport-card ${pState.flipped ? 'is-flipped' : ''}" id="p-passport-flip" role="button" tabindex="0" aria-pressed="${pState.flipped}" aria-label="${esc(c.flip)}">
            <div class="p-passport-face p-passport-front">
              <div class="row-between">
                <div style="display:flex;align-items:center;gap:8px;">
                  <img src="./assets/brand/icon-256.webp" alt="" width="28" height="28" style="background:#fff;border-radius:7px;padding:2px;">
                  <div>
                    <div style="font-family:var(--font-display-en);font-weight:800;font-size:0.82rem;line-height:1;">HOMIGO CARE</div>
                    <div style="font-size:0.65rem;opacity:0.78;text-transform:uppercase;letter-spacing:0.06em;">Health Passport</div>
                  </div>
                </div>
                <span class="tabular" dir="ltr" style="font-size:0.72rem;font-weight:700;background:rgba(255,255,255,0.16);padding:3px 9px;border-radius:99px;">
                  ${trial.active ? `${trial.daysLeft}d` : '0d'}
                </span>
              </div>
              <div dir="ltr" style="text-align:left;">
                <div style="font-size:0.62rem;opacity:0.72;text-transform:uppercase;letter-spacing:0.1em;">Passport ID</div>
                <div class="tabular" style="font-size:1.15rem;font-weight:800;letter-spacing:0.14em;">${esc(intake.passportId)}</div>
              </div>
              <div class="row-between" style="border-top:1px solid rgba(255,255,255,0.16);padding-top:8px;">
                <div>
                  <div style="font-weight:700;font-size:0.95rem;">${esc(user.name)}</div>
                  <div style="font-size:0.72rem;opacity:0.8;">${esc(user.city)}</div>
                </div>
                <div style="text-align:end;">
                  <div style="font-size:${lang === 'ur' ? '0.72rem' : '0.62rem'};opacity:0.78;line-height:1.6;margin-bottom:2px;${lang === 'ur' ? '' : 'text-transform:uppercase;'}">${esc(c.bloodGroup)}</div>
                  <div dir="ltr" style="font-weight:800;font-size:1.15rem;color:#ffd4c6;line-height:1.1;">${esc(intake.bloodGroup)}</div>
                </div>
              </div>
              <div class="p-passport-stripe"></div>
            </div>

            <div class="p-passport-face p-passport-back">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                <div style="display:grid;gap:7px;font-size:0.74rem;min-width:0;flex:1;">
                  <div>
                    <div style="font-size:${lang === 'ur' ? '0.68rem' : '0.62rem'};color:#9ad2dc;line-height:1.5;${lang === 'ur' ? '' : 'text-transform:uppercase;'}">${esc(c.allergies)}</div>
                    <div style="font-weight:600;">${esc(intake.allergies.trim() || c.none)}</div>
                  </div>
                  <div>
                    <div style="font-size:${lang === 'ur' ? '0.68rem' : '0.62rem'};color:#9ad2dc;line-height:1.5;${lang === 'ur' ? '' : 'text-transform:uppercase;'}">${esc(c.conditions)}</div>
                    <div style="font-weight:600;">${esc(intake.conditions.trim() || c.none)}</div>
                  </div>
                  <div>
                    <div style="font-size:${lang === 'ur' ? '0.68rem' : '0.62rem'};color:#9ad2dc;line-height:1.5;${lang === 'ur' ? '' : 'text-transform:uppercase;'}">${esc(c.emergency)}</div>
                    <div dir="ltr" class="tabular" style="font-weight:600;text-align:${lang === 'ur' ? 'right' : 'left'};">${esc(intake.emergencyPhone.trim() || c.none)}</div>
                  </div>
                </div>
                <div class="p-qr-frame">${qrSvg}</div>
              </div>
              <div style="border-top:1px solid rgba(255,255,255,0.14);padding-top:6px;font-size:0.7rem;opacity:0.8;display:flex;align-items:center;gap:6px;">
                ${icon('shield-check', 14)} ${esc(c.scanNote)}
              </div>
            </div>
          </div>
        </div>

        <div class="p-no-print" style="display:flex;flex-wrap:wrap;gap:0.5rem;">
          <button type="button" class="btn btn-primary" id="p-btn-flip" style="min-height:42px;">${icon('rotate-cw', 16)} ${esc(c.flip)}</button>
          <button type="button" class="btn" id="p-btn-copy-pid" style="min-height:42px;">${icon('copy', 16)} ${esc(c.copyId)}</button>
          <button type="button" class="btn" id="p-btn-print" style="min-height:42px;">${icon('printer', 16)} ${esc(c.print)}</button>
        </div>
      </div>

      <section class="card kv-list" style="margin-top:0;">
        <div class="kv-row">
          <span class="kv-key">Passport ID</span>
          <code dir="ltr" style="font-weight:700;color:var(--accent);">${esc(intake.passportId)}</code>
        </div>
        <div class="kv-row">
          <span class="kv-key">${lang === 'ur' ? 'ٹرائل' : 'Trial'}</span>
          <span class="kv-val">${trial.active ? `${trial.daysLeft} ${esc(c.daysLeft)}` : esc(c.trialExpired)}</span>
        </div>
        <div class="kv-row"><span class="kv-key">${esc(c.bloodGroup)}</span><span class="kv-val" dir="ltr">${esc(intake.bloodGroup)}</span></div>
        <div class="kv-row"><span class="kv-key">${esc(c.allergies)}</span><span class="kv-val">${esc(intake.allergies.trim() || c.none)}</span></div>
        <div class="kv-row"><span class="kv-key">${esc(c.conditions)}</span><span class="kv-val">${esc(intake.conditions.trim() || c.none)}</span></div>
        <div class="kv-row"><span class="kv-key">${esc(c.medications)}</span><span class="kv-val">${esc(intake.medications.trim() || c.none)}</span></div>
      </section>
    </div>
  `;
}

function renderChat(user, lang, c) {
  const msgs = getThreadMessages(`care_desk_${user.id}`);
  return `
    <section class="card" style="display:grid;gap:0.875rem;">
      <div>
        <h2>${esc(c.chatTitle)}</h2>
        <p class="subtitle">${esc(c.chatSub)}</p>
      </div>
      <div class="p-chat-log" id="p-chat-log">
        ${msgs.length === 0 ? `<p style="margin:auto;font-size:0.875rem;text-align:center;">${esc(c.noMsg)}</p>` : msgs.map((m) => `
          <div class="p-bubble-user">
            <div>${esc(m.text)}</div>
            ${m.mediaId && m.kind === 'voice' ? `<audio controls data-media-id="${esc(m.mediaId)}" style="width:100%;max-width:240px;height:34px;margin-top:6px;"></audio>` : ''}
            ${m.mediaId && m.kind === 'image' ? `<img data-media-id="${esc(m.mediaId)}" alt="${esc(m.text)}" style="max-height:180px;border-radius:10px;margin-top:6px;" src="">` : ''}
          </div>
        `).join('')}
      </div>
      <form class="p-input-bar" id="p-chat-form">
        <label class="btn-icon" style="display:grid;place-items:center;cursor:pointer;" aria-label="${esc(c.attach)}">
          ${icon('image-plus', 17)}
          <input type="file" accept="image/jpeg,image/png,image/webp" class="p-sr-only" id="p-chat-img">
        </label>
        <button type="button" class="btn-icon ${pState.recording ? 'btn-danger' : ''}" id="p-chat-voice" aria-label="${esc(pState.recording ? c.stop : c.voice)}">
          ${icon(pState.recording ? 'square' : 'mic', 17)}
        </button>
        <input type="text" id="p-chat-text" placeholder="${esc(c.chatPh)}">
        <button type="submit" class="btn btn-primary" style="min-height:44px;padding:0 14px;">${icon('send', 16)}</button>
      </form>
    </section>
  `;
}

function renderHelper(user, lang, c) {
  const history = getAssistantHistory(user.id);
  return `
    <section class="card" style="display:grid;gap:0.875rem;">
      <div class="row-between">
        <div>
          <h2>${esc(c.helperTitle)}</h2>
          <p class="subtitle">${esc(c.helperSub)}</p>
        </div>
        ${history.length > 0 ? `<button type="button" class="btn" id="p-helper-clear" style="min-height:36px;padding:0 12px;font-size:0.8rem;">${esc(c.clear)}</button>` : ''}
      </div>
      <div class="p-chips">
        ${c.prompts.map((pr) => `<button type="button" class="p-chip" data-hprompt="${esc(pr)}">${esc(pr)}</button>`).join('')}
      </div>
      <div class="p-chat-log">
        ${history.length === 0 ? `<div class="info-note" style="margin-top:0;">${icon('alert-triangle', 17)}<span>${esc(c.disclaimer)}</span></div>` : history.map((h) => `
          <div class="${h.role === 'user' ? 'p-bubble-user' : h.isUrgent ? 'p-bubble-urgent' : 'p-bubble-bot'}">
            ${h.isUrgent ? icon('alert-triangle', 16) : ''}
            <span>${esc(h.text)}</span>
          </div>
        `).join('')}
      </div>
      <form class="p-input-bar" id="p-helper-form">
        <input type="text" id="p-helper-text" placeholder="${esc(c.helperPh)}">
        <button type="submit" class="btn btn-primary" style="min-height:44px;padding:0 16px;">${icon('send', 16)}</button>
      </form>
    </section>
  `;
}

function hydrateIndexedMedia() {
  document.querySelectorAll('[data-media-id]').forEach(async (el) => {
    const id = el.getAttribute('data-media-id');
    if (!id) return;
    try {
      const rec = await getMediaFile(id);
      if (rec?.blob) el.src = URL.createObjectURL(rec.blob);
    } catch {
      // Ignore unavailable media
    }
  });
}

export function bindPatientPortalEvents(user, lang, { rerender, toast }) {
  const c = PCOPY[lang] || PCOPY.en;
  hydrateIndexedMedia();

  document.querySelectorAll('[data-ptab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      pState.tab = btn.dataset.ptab;
      pState.intakeErr = '';
      rerender();
    });
  });

  // Intake form
  const cnicInput = document.getElementById('pi-cnic');
  cnicInput?.addEventListener('input', () => { cnicInput.value = formatCnic(cnicInput.value); });
  document.getElementById('p-intake-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const intake = getPatientIntake(user);
    const next = {
      ...intake,
      bloodGroup: String(fd.get('bloodGroup') || 'Unknown'),
      age: String(fd.get('age') || '').trim(),
      gender: String(fd.get('gender') || ''),
      cnic: formatCnic(String(fd.get('cnic') || '')),
      allergies: String(fd.get('allergies') || '').trim(),
      conditions: String(fd.get('conditions') || '').trim(),
      medications: String(fd.get('medications') || '').trim(),
      emergencyPhone: String(fd.get('emergencyPhone') || '').trim(),
      address: String(fd.get('address') || '').trim(),
    };
    const check = validateIntake(next);
    if (!check.valid) {
      pState.intakeErr =
        check.error === 'age_invalid'
          ? (lang === 'ur' ? 'درست عمر درج کریں (0–120)۔' : 'Enter a valid age (0–120).')
          : check.error === 'cnic_invalid'
            ? (lang === 'ur' ? 'شناختی کارڈ کے 13 ہندسے درج کریں۔' : 'Enter 13 digits for CNIC.')
            : (lang === 'ur' ? 'درست پاکستانی ایمرجنسی نمبر دیں۔' : 'Enter a valid Pakistani mobile number.');
      rerender();
      return;
    }
    pState.intakeErr = '';
    savePatientIntake(next);
    toast(c.intakeSaved);
    rerender();
  });

  // CNIC IndexedDB uploads
  document.querySelectorAll('[data-cnic-side]').forEach((input) => {
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      const side = input.dataset.cnicSide;
      if (!file) return;
      const check = validateUploadFile(file);
      if (!check.valid) {
        toast(check.error === 'file_type' ? 'JPG/PNG/WebP only' : 'Max 5 MB');
        return;
      }
      const intake = getPatientIntake(user);
      const id = `cnic_${side}_${user.id}_${Date.now()}`;
      const oldId = side === 'front' ? intake.cnicFrontId : intake.cnicBackId;
      try {
        await saveMediaFile({ id, mime: file.type, name: file.name, size: file.size, blob: file, createdAt: new Date().toISOString() });
        if (oldId) await deleteMediaFile(oldId).catch(() => {});
        savePatientIntake({ ...intake, ...(side === 'front' ? { cnicFrontId: id } : { cnicBackId: id }) });
        rerender();
      } catch {
        toast('IndexedDB unavailable');
      }
    });
  });

  document.querySelectorAll('[data-cnic-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const side = btn.dataset.cnicDel;
      const intake = getPatientIntake(user);
      const oldId = side === 'front' ? intake.cnicFrontId : intake.cnicBackId;
      if (oldId) await deleteMediaFile(oldId).catch(() => {});
      savePatientIntake({ ...intake, ...(side === 'front' ? { cnicFrontId: '' } : { cnicBackId: '' }) });
      rerender();
    });
  });

  // Find Care & Bookings
  const searchEl = document.getElementById('p-care-search');
  searchEl?.addEventListener('input', () => { pState.search = searchEl.value; });
  searchEl?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); rerender(); } });
  document.getElementById('p-care-city')?.addEventListener('change', (e) => { pState.city = e.target.value; rerender(); });
  document.querySelectorAll('[data-prole]').forEach((b) => b.addEventListener('click', () => { pState.role = b.dataset.prole; rerender(); }));
  document.getElementById('p-voice-search')?.addEventListener('click', () => {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) { toast(lang === 'ur' ? 'وائس تلاش دستیاب نہیں' : 'Voice search unsupported'); return; }
    try {
      const rec = new Ctor();
      rec.lang = lang === 'ur' ? 'ur-PK' : 'en-PK';
      rec.onresult = (ev) => {
        const txt = ev.results?.[0]?.[0]?.transcript || '';
        if (txt) { pState.search = txt; rerender(); }
      };
      rec.start();
    } catch {
      toast('Voice unavailable');
    }
  });
  document.querySelectorAll('[data-book-provider]').forEach((b) => {
    b.addEventListener('click', () => { pState.selectedProviderId = b.dataset.bookProvider; rerender(); });
  });
  document.getElementById('p-book-close')?.addEventListener('click', () => { pState.selectedProviderId = null; rerender(); });
  const bookFormEl = document.getElementById('p-book-form');
  bookFormEl?.querySelector('select[name="visitType"]')?.addEventListener('change', (ev) => {
    const prov = getUsers().find((u) => u.id === pState.selectedProviderId);
    const etaEl = document.getElementById('p-book-eta');
    if (prov && etaEl) etaEl.textContent = `~${estimateVisitEta(String(ev.target.value || 'home'), prov.city)}`;
  });
  bookFormEl?.addEventListener('submit', (e) => {
    e.preventDefault();
    const prov = getUsers().find((u) => u.id === pState.selectedProviderId);
    if (!prov) return;
    const fd = new FormData(e.target);
    const vType = String(fd.get('visitType') || 'home');
    addBooking({
      id: `bk_${Date.now()}`,
      patientId: user.id,
      patientName: user.name,
      providerId: prov.id,
      providerName: prov.name,
      providerRole: prov.role === 'nurse' ? 'nurse' : 'doctor',
      city: prov.city,
      visitType: vType,
      date: String(fd.get('date') || ''),
      slot: String(fd.get('slot') || TIME_SLOTS[0]),
      address: String(fd.get('address') || user.city).trim(),
      notes: String(fd.get('notes') || '').trim(),
      etaMinutes: estimateVisitEta(vType, prov.city),
      status: 'requested',
      createdAt: new Date().toISOString(),
    });
    pState.selectedProviderId = null;
    toast(lang === 'ur' ? 'بکنگ محفوظ ہو گئی۔' : 'Booking saved.');
    rerender();
  });
  document.querySelectorAll('[data-bk-done]').forEach((b) => b.addEventListener('click', () => { updateBookingStatus(b.dataset.bkDone, 'completed'); rerender(); }));
  document.querySelectorAll('[data-bk-cancel]').forEach((b) => b.addEventListener('click', () => { updateBookingStatus(b.dataset.bkCancel, 'cancelled'); rerender(); }));

  // 3D Passport
  const flipCard = () => { pState.flipped = !pState.flipped; rerender(); };
  document.getElementById('p-passport-flip')?.addEventListener('click', flipCard);
  document.getElementById('p-btn-flip')?.addEventListener('click', flipCard);
  document.getElementById('p-btn-print')?.addEventListener('click', () => window.print());
  document.getElementById('p-btn-copy-pid')?.addEventListener('click', async () => {
    const pid = getPatientIntake(user).passportId;
    try { await navigator.clipboard.writeText(pid); } catch {}
    toast(pid);
  });

  // Chat
  const threadId = `care_desk_${user.id}`;
  document.getElementById('p-chat-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('p-chat-text');
    const txt = (input?.value || '').trim();
    if (!txt) return;
    addMessage({ id: `m_${Date.now()}`, threadId, senderId: user.id, senderRole: 'patient', senderName: user.name, kind: 'text', text: txt, createdAt: new Date().toISOString() });
    rerender();
  });
  document.getElementById('p-chat-img')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateUploadFile(file);
    if (!check.valid) { toast(check.error === 'file_type' ? 'JPG/PNG/WebP only' : 'Max 5 MB'); return; }
    const mediaId = `cimg_${Date.now()}`;
    await saveMediaFile({ id: mediaId, mime: file.type, name: file.name, size: file.size, blob: file, createdAt: new Date().toISOString() });
    addMessage({ id: `m_${Date.now()}`, threadId, senderId: user.id, senderRole: 'patient', senderName: user.name, kind: 'image', text: file.name, mediaId, createdAt: new Date().toISOString() });
    rerender();
  });
  document.getElementById('p-chat-voice')?.addEventListener('click', async () => {
    if (pState.recording && activeRecorder) {
      activeRecorder.stop();
      pState.recording = false;
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      toast(lang === 'ur' ? 'وائس ریکارڈنگ دستیاب نہیں' : 'Voice recording unavailable');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      recChunks = [];
      recStart = Date.now();
      rec.ondataavailable = (ev) => { if (ev.data.size > 0) recChunks.push(ev.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(recChunks, { type: rec.mimeType || 'audio/webm' });
        const dur = Math.max(1, Math.round((Date.now() - recStart) / 1000));
        const mediaId = `cvoice_${Date.now()}`;
        await saveMediaFile({ id: mediaId, mime: blob.type, name: `voice-${dur}s.webm`, size: blob.size, blob, createdAt: new Date().toISOString() });
        addMessage({ id: `m_${Date.now()}`, threadId, senderId: user.id, senderRole: 'patient', senderName: user.name, kind: 'voice', text: `${c.voice} (${dur}s)`, mediaId, createdAt: new Date().toISOString() });
        rerender();
      };
      activeRecorder = rec;
      rec.start();
      pState.recording = true;
      rerender();
    } catch {
      toast(lang === 'ur' ? 'مائیکروفون اجازت نہیں ملی' : 'Microphone denied');
    }
  });

  // Helper
  const askHelper = (qText) => {
    const clean = String(qText || '').trim();
    if (!clean) return;
    const reply = answerLocalCareQuery(clean, lang);
    const prev = getAssistantHistory(user.id);
    const now = new Date().toISOString();
    saveAssistantHistory(user.id, [
      ...prev,
      { id: `u_${Date.now()}`, role: 'user', text: clean, createdAt: now },
      { id: `a_${Date.now() + 1}`, role: 'assistant', text: reply.text, isUrgent: reply.isUrgent, createdAt: now },
    ]);
    rerender();
  };
  document.getElementById('p-helper-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    askHelper(document.getElementById('p-helper-text')?.value || '');
  });
  document.querySelectorAll('[data-hprompt]').forEach((b) => b.addEventListener('click', () => askHelper(b.dataset.hprompt)));
  document.getElementById('p-helper-clear')?.addEventListener('click', () => { saveAssistantHistory(user.id, []); rerender(); });
}
