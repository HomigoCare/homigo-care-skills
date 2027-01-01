// Phase 3 Doctor & Nurse Workspace UI module for standalone HTML HOMIGO CARE app
// Zero fake stats/payments; real localStorage + IndexedDB media persistence.

import { icon } from './icons.js';
import { TIME_SLOTS, VISIT_TYPES, validateUploadFile } from './patient-core.js';
import {
  ONBOARDING_FEE_PKR,
  PAYMENT_METHODS,
  WORKING_DAYS,
  computeBookingStats,
  computeProviderReadiness,
  filterProviderBookings,
  validateLicenseNumber,
  validatePaymentSubmission,
  validateProviderCredentials,
  validateProviderServices,
} from './provider-core.js';
import {
  addMessage,
  addPaymentSubmission,
  addVisitNote,
  deleteMediaFile,
  getFeeConfig,
  getMediaFile,
  getProviderBookings,
  getProviderPayments,
  getProviderProfile,
  getProviderVisitNotes,
  saveMediaFile,
  saveProviderProfile,
  updateBookingStatus,
} from './store.js';

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const prState = {
  tab: 'credentials',
  payMethod: 'jazzcash',
  paySender: '',
  payTid: '',
  receiptDocId: '',
  reqFilter: 'all',
  activeBookingId: '',
  credErr: '',
  srvErr: '',
  payErr: '',
  noteErr: '',
};

let seq = 0;
const nextId = (prefix) => `${prefix}_${Date.now()}_${++seq}`;

const COPY = {
  en: {
    tabs: { credentials: 'License', services: 'Services', payments: 'Fee', requests: 'Requests' },
    readiness: 'Verification readiness',
    steps: { credentials: 'License & specialty', licenseDoc: 'License copy', services: 'Fees & modes', payment: 'Fee proof' },
    verif: { not_submitted: 'Not submitted', pending: 'Pending review', verified: 'Verified', rejected: 'Action needed' },
    credTitle: 'Credentials & license',
    credSub: 'Stored locally on this device for testing.',
    authority: 'Authority',
    licenseNo: 'Registration / License no.',
    specialty: 'Specialty / Focus',
    experience: 'Experience (years)',
    coverage: 'Coverage area',
    bio: 'Short clinical bio',
    licenseDoc: 'License / degree copy',
    upload: 'Upload JPG/PNG',
    replace: 'Replace',
    remove: 'Remove',
    docNote: 'Saved locally in IndexedDB.',
    saveCred: 'Save credentials',
    saved: 'Saved',
    servicesTitle: 'Visit modes, fees & schedule',
    servicesSub: 'Shown to patients in Care tab on this device.',
    accepting: 'Accepting new bookings',
    modes: 'Visit modes offered',
    visitTypes: { home: 'Home visit', clinic: 'Clinic visit', video: 'Video call' },
    feePkr: 'Fee (PKR)',
    days: 'Available days',
    slots: 'Preferred time slots',
    saveServices: 'Save services',
    payTitle: 'Fee & payment proof',
    paySub: 'Offline test flow only — no live payment is charged.',
    feeLabel: 'Verification fee',
    methods: { jazzcash: 'JazzCash', easypaisa: 'EasyPaisa', bank: 'Bank' },
    senderPhone: 'Sender mobile',
    senderBank: 'Account / IBAN',
    tid: 'Transaction ID (TID)',
    receipt: 'Receipt screenshot',
    submitPay: 'Submit proof',
    paySubmitted: 'Proof submitted for review',
    payHistory: 'Submitted proofs',
    noPayments: 'No payment proofs submitted yet.',
    payStatus: { submitted: 'Pending review', verified: 'Verified', rejected: 'Rejected' },
    reqTitle: 'Patient requests & notes',
    reqSub: 'Real bookings created by patients on this device.',
    all: 'All',
    status: { requested: 'Requested', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' },
    noBookings: 'No patient requests yet. Book from a Patient account to test live sync.',
    confirm: 'Confirm',
    done: 'Complete',
    cancel: 'Cancel',
    replyNote: 'Reply / Note',
    sendReply: 'Send to patient',
    saveNote: 'Save note',
    notePh: 'Follow-up advice or visit summary',
    followUp: 'Follow-up (days)',
    notesTitle: 'Saved visit notes',
    noNotes: 'No visit notes saved yet.',
    replySent: 'Message sent to patient',
    noteSaved: 'Visit note saved',
    stats: { total: 'Total', requested: 'New', confirmed: 'Active', completed: 'Done' },
    err: {
      license_invalid: 'Enter 4–20 letters, digits, or dashes.',
      experience_invalid: 'Experience must be 0–65 years.',
      mode_required: 'Select at least one visit mode.',
      fee_invalid: 'Enter a valid fee in PKR.',
      sender_invalid: 'Enter a valid mobile or bank account.',
      tid_invalid: 'Enter a 6–24 character Transaction ID.',
      file_type: 'Only JPG, PNG, or WebP allowed.',
      file_size: 'File must be under 5 MB.',
      note_required: 'Write a note first.',
    },
  },
  ur: {
    tabs: { credentials: 'لائسنس', services: 'سروسز', payments: 'فیس', requests: 'درخواستیں' },
    readiness: 'تصدیق کی تیاری',
    steps: { credentials: 'لائسنس و تخصص', licenseDoc: 'لائسنس کاپی', services: 'فیس و طریقے', payment: 'فیس ثبوت' },
    verif: { not_submitted: 'جمع نہیں کرایا', pending: 'زیرِ جائزہ', verified: 'تصدیق شدہ', rejected: 'تصحیح درکار' },
    credTitle: 'اہلیت اور لائسنس',
    credSub: 'یہ معلومات صرف اسی ڈیوائس پر لوکل محفوظ ہیں۔',
    authority: 'ادارہ',
    licenseNo: 'رجسٹریشن / لائسنس نمبر',
    specialty: 'شعبہ / تخصص',
    experience: 'تجربہ (سال)',
    coverage: 'سروس کا علاقہ',
    bio: 'مختصر تعارف',
    licenseDoc: 'لائسنس / ڈگری کی تصویر',
    upload: 'تصویر اپلوڈ',
    replace: 'تبدیل کریں',
    remove: 'ہٹائیں',
    docNote: 'صرف IndexedDB میں لوکل محفوظ۔',
    saveCred: 'محفوظ کریں',
    saved: 'محفوظ ہو گیا',
    servicesTitle: 'وزٹ کے طریقے، فیس اور اوقات',
    servicesSub: 'یہ تفصیل اسی ڈیوائس کے Care ٹیب میں مریضوں کو دکھتی ہے۔',
    accepting: 'نئی بکنگ قبول کر رہے ہیں',
    modes: 'دستیاب وزٹ اقسام',
    visitTypes: { home: 'ہوم وزٹ', clinic: 'کلینک وزٹ', video: 'ویڈیو کال' },
    feePkr: 'فیس (PKR)',
    days: 'دستیاب دن',
    slots: 'پسندیدہ اوقات',
    saveServices: 'سروسز محفوظ کریں',
    payTitle: 'فیس اور ادائیگی کا ثبوت',
    paySub: 'آف لائن ٹیسٹ فلو — کوئی رقم چارج نہیں ہوتی۔',
    feeLabel: 'تصدیقی فیس',
    methods: { jazzcash: 'JazzCash', easypaisa: 'EasyPaisa', bank: 'بینک' },
    senderPhone: 'ارسال کنندہ نمبر',
    senderBank: 'اکاؤنٹ / IBAN',
    tid: 'ٹرانزیکشن آئی ڈی (TID)',
    receipt: 'رسید اسکرین شاٹ',
    submitPay: 'ثبوت جمع کرائیں',
    paySubmitted: 'ثبوت جائزے کے لیے جمع ہو گیا',
    payHistory: 'جمع شدہ ثبوت',
    noPayments: 'ابھی کوئی ثبوت جمع نہیں کرایا۔',
    payStatus: { submitted: 'زیرِ جائزہ', verified: 'تصدیق شدہ', rejected: 'مسترد' },
    reqTitle: 'مریضوں کی درخواستیں اور نوٹس',
    reqSub: 'اس ڈیوائس پر مریضوں کی اصل بکنگز۔',
    all: 'سب',
    status: { requested: 'درخواست شدہ', confirmed: 'تصدیق شدہ', completed: 'مکمل', cancelled: 'منسوخ' },
    noBookings: 'ابھی کوئی درخواست نہیں۔ Patient اکاؤنٹ سے بک کر کے ٹیسٹ کریں۔',
    confirm: 'تصدیق',
    done: 'مکمل',
    cancel: 'منسوخ',
    replyNote: 'جواب / نوٹ',
    sendReply: 'مریض کو بھیجیں',
    saveNote: 'نوٹ محفوظ کریں',
    notePh: 'ہدایات یا وزٹ خلاصہ لکھیں',
    followUp: 'فالو اپ (دن)',
    notesTitle: 'محفوظ وزٹ نوٹس',
    noNotes: 'ابھی کوئی نوٹ محفوظ نہیں۔',
    replySent: 'پیغام بھیج دیا گیا',
    noteSaved: 'نوٹ محفوظ ہو گیا',
    stats: { total: 'کل', requested: 'نئی', confirmed: 'فعال', completed: 'مکمل' },
    err: {
      license_invalid: '4 سے 20 حروف یا نمبر لکھیں۔',
      experience_invalid: 'تجربہ 0 سے 65 سال ہو۔',
      mode_required: 'کم از کم ایک طریقہ منتخب کریں۔',
      fee_invalid: 'صحیح فیس (PKR) لکھیں۔',
      sender_invalid: 'درست نمبر یا بینک اکاؤنٹ لکھیں۔',
      tid_invalid: '6 سے 24 حروف کی TID لکھیں۔',
      file_type: 'صرف JPG، PNG یا WebP تصویر۔',
      file_size: 'فائل 5 MB سے کم ہو۔',
      note_required: 'پہلے نوٹ لکھیں۔',
    },
  },
};

function statusColor(status) {
  if (status === 'completed' || status === 'verified') return 'var(--ok-text, #116244)';
  if (status === 'cancelled' || status === 'rejected') return 'var(--err-text, #a51d2a)';
  return 'var(--accent)';
}

function renderCredentials(profile, payments, c) {
  const prog = computeProviderReadiness(profile, payments);
  return `
    <div class="p-grid">
      <section class="card" style="display:grid;gap:0.75rem;">
        <div class="row-between" style="flex-wrap:wrap;gap:0.5rem;">
          <h3>${esc(c.readiness)}</h3>
          <span class="tabular" dir="ltr" style="font-size:0.8rem;font-weight:700;color:var(--accent);">${prog.done}/${prog.total} · ${esc(c.verif[profile.verificationStatus])}</span>
        </div>
        <div class="p-progress-track"><div class="p-progress-bar" style="width:${prog.percent}%;"></div></div>
        <div class="p-step-list">
          ${prog.steps
            .map((s) => `<span class="p-step-item ${s.complete ? 'is-done' : ''}">${icon('check', 14)} ${esc(c.steps[s.key])}</span>`)
            .join('')}
        </div>
      </section>

      <form class="card form-stack" id="pr-cred-form" novalidate style="margin-top:0;">
        <div>
          <h2>${esc(c.credTitle)}</h2>
          <p class="subtitle">${esc(c.credSub)}</p>
        </div>
        <div class="p-row-2">
          <div class="field">
            <label>${esc(c.authority)}</label>
            <input class="input-plain tabular" dir="ltr" value="${esc(profile.licenseAuthority)}" readonly>
          </div>
          <div class="field">
            <label for="pr-lic">${esc(c.licenseNo)}</label>
            <input class="input-plain tabular" dir="ltr" id="pr-lic" name="licenseNumber" value="${esc(profile.licenseNumber)}" placeholder="12345-P">
          </div>
        </div>
        <div class="p-row-2">
          <div class="field">
            <label for="pr-spec">${esc(c.specialty)}</label>
            <input class="input-plain" id="pr-spec" name="specialty" value="${esc(profile.specialty)}" placeholder="${profile.role === 'nurse' ? 'Home Nursing' : 'Family Medicine'}">
          </div>
          <div class="field">
            <label for="pr-exp">${esc(c.experience)}</label>
            <input class="input-plain tabular" dir="ltr" id="pr-exp" name="experienceYears" type="number" min="0" max="65" value="${esc(profile.experienceYears)}" placeholder="5">
          </div>
        </div>
        <div class="field">
          <label for="pr-cov">${esc(c.coverage)}</label>
          <input class="input-plain" id="pr-cov" name="coverageArea" value="${esc(profile.coverageArea)}">
        </div>
        <div class="field">
          <label for="pr-bio">${esc(c.bio)}</label>
          <textarea class="p-textarea" id="pr-bio" name="bio" rows="2">${esc(profile.bio)}</textarea>
        </div>
        <div class="p-doc-box">
          <div class="row-between" style="flex-wrap:wrap;gap:0.5rem;">
            <div>
              <strong style="font-size:0.875rem;">${esc(c.licenseDoc)}</strong>
              <p style="margin:2px 0 0;font-size:0.75rem;">${esc(c.docNote)}</p>
            </div>
            <div style="display:flex;gap:0.4rem;">
              <label class="btn" style="min-height:36px;padding:0 12px;font-size:0.8rem;cursor:pointer;">
                ${icon('upload', 15)} ${esc(profile.licenseDocId ? c.replace : c.upload)}
                <input type="file" accept="image/jpeg,image/png,image/webp" class="p-sr-only" id="pr-lic-file">
              </label>
              ${profile.licenseDocId ? `<button type="button" class="btn btn-danger" id="pr-lic-rm" style="min-height:36px;padding:0 10px;">${icon('trash', 15)}</button>` : ''}
            </div>
          </div>
          ${profile.licenseDocId ? `<img data-pr-media="${esc(profile.licenseDocId)}" alt="${esc(c.licenseDoc)}" class="p-thumb" src="" style="margin-top:8px;">` : ''}
        </div>
        ${prState.credErr ? `<div class="form-error" role="alert">${icon('alert-circle', 16)} <span>${esc(prState.credErr)}</span></div>` : ''}
        <button type="submit" class="btn btn-primary btn-block">${esc(c.saveCred)}</button>
      </form>
    </div>
  `;
}

function renderServices(profile, c) {
  return `
    <form class="card form-stack" id="pr-srv-form" novalidate style="margin-top:0;">
      <div>
        <h2>${esc(c.servicesTitle)}</h2>
        <p class="subtitle">${esc(c.servicesSub)}</p>
      </div>
      <label class="p-doc-box" style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;cursor:pointer;">
        <strong style="font-size:0.875rem;">${esc(c.accepting)}</strong>
        <input type="checkbox" name="accepting" ${profile.acceptingBookings ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--accent);">
      </label>
      <div style="display:grid;gap:0.65rem;">
        <strong style="font-size:0.875rem;">${esc(c.modes)}</strong>
        <div class="p-row-3">
          ${VISIT_TYPES.map((m) => {
            const on = profile.enabledModes.includes(m);
            return `
              <div class="p-doc-box" style="display:grid;gap:0.5rem;">
                <label style="display:flex;align-items:center;gap:0.45rem;font-size:0.85rem;font-weight:600;cursor:pointer;">
                  <input type="checkbox" data-pr-mode="${m}" ${on ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--accent);">
                  ${esc(c.visitTypes[m])}
                </label>
                <input class="input-plain tabular" dir="ltr" type="number" min="0" name="fee_${m}" value="${esc(profile.fees?.[m] || '')}" placeholder="${esc(c.feePkr)}" ${on ? '' : 'disabled'}>
              </div>
            `;
          }).join('')}
        </div>
      </div>
      <div style="display:grid;gap:0.5rem;">
        <strong style="font-size:0.875rem;">${esc(c.days)}</strong>
        <div class="p-chips">
          ${WORKING_DAYS.map((d) => `<button type="button" class="p-chip ${profile.workingDays.includes(d) ? 'is-active' : ''}" data-pr-day="${d}" aria-pressed="${profile.workingDays.includes(d)}" style="${profile.workingDays.includes(d) ? 'background:var(--accent);color:var(--accent-ink);border-color:var(--accent);' : ''}">${d}</button>`).join('')}
        </div>
      </div>
      <div style="display:grid;gap:0.5rem;">
        <strong style="font-size:0.875rem;">${esc(c.slots)}</strong>
        <div class="p-chips">
          ${TIME_SLOTS.map((s) => `<button type="button" class="p-chip" data-pr-slot="${s}" aria-pressed="${profile.workingSlots.includes(s)}" style="${profile.workingSlots.includes(s) ? 'background:var(--accent-soft);color:var(--accent);border-color:var(--accent);' : ''}" dir="ltr">${s}</button>`).join('')}
        </div>
      </div>
      ${prState.srvErr ? `<div class="form-error" role="alert">${icon('alert-circle', 16)} <span>${esc(prState.srvErr)}</span></div>` : ''}
      <button type="submit" class="btn btn-primary btn-block">${esc(c.saveServices)}</button>
    </form>
  `;
}

function renderPayments(profile, payments, c) {
  const feeCfg = getFeeConfig();
  const amt = (profile.role === 'nurse' ? feeCfg.nurseOnboardingPkr : feeCfg.doctorOnboardingPkr) || ONBOARDING_FEE_PKR[profile.role] || 2000;
  return `
    <div class="p-grid">
      <section class="card row-between" style="flex-wrap:wrap;gap:0.75rem;">
        <div>
          <h2>${esc(c.payTitle)}</h2>
          <p class="subtitle">${esc(c.paySub)}</p>
        </div>
        <div class="p-doc-box" style="text-align:center;min-width:130px;">
          <div style="font-size:0.75rem;color:var(--muted);">${esc(c.feeLabel)}</div>
          <strong class="tabular" dir="ltr" style="font-size:1.25rem;color:var(--accent);">PKR ${amt.toLocaleString()}</strong>
        </div>
      </section>

      <form class="card form-stack" id="pr-pay-form" novalidate style="margin-top:0;">
        <div class="p-chips">
          ${PAYMENT_METHODS.map((m) => `<button type="button" class="p-chip" data-pr-method="${m}" aria-pressed="${prState.payMethod === m}" style="${prState.payMethod === m ? 'background:var(--accent);color:var(--accent-ink);border-color:var(--accent);' : ''}">${esc(c.methods[m])}</button>`).join('')}
        </div>
        <div class="p-row-2">
          <div class="field">
            <label for="pr-sender">${esc(prState.payMethod === 'bank' ? c.senderBank : c.senderPhone)}</label>
            <input class="input-plain tabular" dir="ltr" id="pr-sender" name="senderAccount" value="${esc(prState.paySender)}" placeholder="${prState.payMethod === 'bank' ? 'PK36XXXX...' : '0300-1234567'}">
          </div>
          <div class="field">
            <label for="pr-tid">${esc(c.tid)}</label>
            <input class="input-plain tabular" dir="ltr" id="pr-tid" name="transactionId" value="${esc(prState.payTid)}" placeholder="JC98234120">
          </div>
        </div>
        <div class="p-doc-box">
          <div class="row-between" style="flex-wrap:wrap;gap:0.5rem;">
            <strong style="font-size:0.875rem;">${esc(c.receipt)}</strong>
            <div style="display:flex;gap:0.4rem;">
              <label class="btn" style="min-height:36px;padding:0 12px;font-size:0.8rem;cursor:pointer;">
                ${icon('upload', 15)} ${esc(prState.receiptDocId ? c.replace : c.upload)}
                <input type="file" accept="image/jpeg,image/png,image/webp" class="p-sr-only" id="pr-rcpt-file">
              </label>
              ${prState.receiptDocId ? `<button type="button" class="btn btn-danger" id="pr-rcpt-rm" style="min-height:36px;padding:0 10px;">${icon('trash', 15)}</button>` : ''}
            </div>
          </div>
          ${prState.receiptDocId ? `<img data-pr-media="${esc(prState.receiptDocId)}" alt="${esc(c.receipt)}" class="p-thumb" src="" style="margin-top:8px;">` : ''}
        </div>
        ${prState.payErr ? `<div class="form-error" role="alert">${icon('alert-circle', 16)} <span>${esc(prState.payErr)}</span></div>` : ''}
        <button type="submit" class="btn btn-primary btn-block">${esc(c.submitPay)}</button>
      </form>

      <section class="card" style="display:grid;gap:0.75rem;">
        <h3>${esc(c.payHistory)}</h3>
        ${
          payments.length === 0
            ? `<p style="font-size:0.875rem;color:var(--muted);">${esc(c.noPayments)}</p>`
            : payments
                .map(
                  (p) => `
                <div class="p-booking-card">
                  <div class="row-between">
                    <strong>${esc(c.methods[p.method])} · <span class="tabular" dir="ltr">PKR ${Number(p.amountPkr).toLocaleString()}</span></strong>
                    <span style="font-size:0.78rem;font-weight:700;color:${statusColor(p.status)};">${esc(c.payStatus[p.status])}</span>
                  </div>
                  <div class="tabular" dir="ltr" style="font-size:0.78rem;color:var(--muted);">TID: ${esc(p.transactionId)} · ${esc(p.senderAccount)}</div>
                  ${p.receiptDocId ? `<img data-pr-media="${esc(p.receiptDocId)}" alt="${esc(p.transactionId)}" class="p-thumb" src="">` : ''}
                </div>`,
                )
                .join('')
        }
      </section>
    </div>
  `;
}

function renderRequests(user, c) {
  const bookings = getProviderBookings(user.id);
  const notes = getProviderVisitNotes(user.id);
  const stats = computeBookingStats(bookings);
  const visible = filterProviderBookings(bookings, prState.reqFilter);

  return `
    <div class="p-grid">
      <div class="stats-row" style="grid-template-columns:repeat(4,1fr);">
        <div class="stat-cell"><div class="stat-value">${stats.total}</div><div class="stat-label">${esc(c.stats.total)}</div></div>
        <div class="stat-cell"><div class="stat-value">${stats.requested}</div><div class="stat-label">${esc(c.stats.requested)}</div></div>
        <div class="stat-cell"><div class="stat-value">${stats.confirmed}</div><div class="stat-label">${esc(c.stats.confirmed)}</div></div>
        <div class="stat-cell"><div class="stat-value">${stats.completed}</div><div class="stat-label">${esc(c.stats.completed)}</div></div>
      </div>

      <section class="card" style="display:grid;gap:0.875rem;">
        <div>
          <h2>${esc(c.reqTitle)}</h2>
          <p class="subtitle">${esc(c.reqSub)}</p>
        </div>
        <div class="p-chips">
          ${['all', 'requested', 'confirmed', 'completed', 'cancelled']
            .map((st) => `<button type="button" class="p-chip" data-pr-filter="${st}" aria-pressed="${prState.reqFilter === st}" style="${prState.reqFilter === st ? 'background:var(--accent-soft);color:var(--accent);border-color:var(--accent);' : ''}">${esc(st === 'all' ? c.all : c.status[st])}</button>`)
            .join('')}
        </div>
        ${
          visible.length === 0
            ? `<div class="p-doc-box" style="text-align:center;font-size:0.875rem;color:var(--muted);">${esc(c.noBookings)}</div>`
            : visible
                .map((b) => {
                  const open = prState.activeBookingId === b.id;
                  return `
                    <div class="p-booking-card">
                      <div class="row-between" style="flex-wrap:wrap;gap:0.35rem;">
                        <strong>${esc(b.patientName)}</strong>
                        <span style="font-size:0.78rem;font-weight:700;color:${statusColor(b.status)};">${esc(c.status[b.status])}</span>
                      </div>
                      <div class="tabular" dir="ltr" style="font-size:0.78rem;color:var(--muted);">${esc(b.date)} · ${esc(b.slot)} · ~${esc(b.etaMinutes)}m · ${esc(c.visitTypes[b.visitType] || b.visitType)}</div>
                      <div style="font-size:0.8rem;color:var(--muted);">${esc(b.address)}${b.notes ? ` — ${esc(b.notes)}` : ''}</div>
                      <div style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-top:0.25rem;">
                        ${b.status === 'requested' ? `<button type="button" class="btn btn-primary" data-pr-status="confirmed" data-pr-bk="${esc(b.id)}" style="min-height:34px;padding:0 10px;font-size:0.78rem;">${esc(c.confirm)}</button>` : ''}
                        ${b.status === 'requested' || b.status === 'confirmed' ? `
                          <button type="button" class="btn" data-pr-status="completed" data-pr-bk="${esc(b.id)}" style="min-height:34px;padding:0 10px;font-size:0.78rem;">${esc(c.done)}</button>
                          <button type="button" class="btn btn-danger" data-pr-status="cancelled" data-pr-bk="${esc(b.id)}" style="min-height:34px;padding:0 10px;font-size:0.78rem;">${esc(c.cancel)}</button>
                        ` : ''}
                        <button type="button" class="btn" data-pr-toggle-note="${esc(b.id)}" style="min-height:34px;padding:0 10px;font-size:0.78rem;">${icon('message-circle', 14)} ${esc(c.replyNote)}</button>
                      </div>
                      ${open ? `
                        <div class="p-doc-box" style="display:grid;gap:0.5rem;margin-top:0.35rem;">
                          <textarea class="p-textarea" id="pr-note-text" rows="2" placeholder="${esc(c.notePh)}"></textarea>
                          <div style="display:flex;flex-wrap:wrap;gap:0.4rem;">
                            <input class="input-plain tabular" dir="ltr" id="pr-note-days" type="number" min="1" max="365" placeholder="${esc(c.followUp)}" style="max-width:130px;min-height:36px;">
                            <button type="button" class="btn btn-primary" data-pr-send-reply="${esc(b.id)}" style="min-height:36px;padding:0 12px;font-size:0.8rem;">${esc(c.sendReply)}</button>
                            <button type="button" class="btn" data-pr-save-note="${esc(b.id)}" style="min-height:36px;padding:0 12px;font-size:0.8rem;">${esc(c.saveNote)}</button>
                          </div>
                          ${prState.noteErr ? `<div class="form-error" role="alert">${esc(prState.noteErr)}</div>` : ''}
                        </div>
                      ` : ''}
                    </div>
                  `;
                })
                .join('')
        }
      </section>

      <section class="card" style="display:grid;gap:0.65rem;">
        <h3>${esc(c.notesTitle)}</h3>
        ${
          notes.length === 0
            ? `<p style="font-size:0.875rem;color:var(--muted);">${esc(c.noNotes)}</p>`
            : notes
                .map(
                  (n) => `
                <div class="p-booking-card">
                  <div class="row-between" style="font-size:0.78rem;font-weight:700;color:var(--accent);">
                    <span>${esc(n.patientName)}</span>
                    ${n.followUpDays ? `<span class="tabular" dir="ltr">+${esc(n.followUpDays)}d</span>` : ''}
                  </div>
                  <div style="font-size:0.85rem;">${esc(n.note)}</div>
                </div>`,
                )
                .join('')
        }
      </section>
    </div>
  `;
}

export function renderProviderPortalHtml(user, lang) {
  const c = COPY[lang] || COPY.en;
  const profile = getProviderProfile(user);
  const payments = getProviderPayments(user.id);

  let body = '';
  if (prState.tab === 'credentials') body = renderCredentials(profile, payments, c);
  else if (prState.tab === 'services') body = renderServices(profile, c);
  else if (prState.tab === 'payments') body = renderPayments(profile, payments, c);
  else body = renderRequests(user, c);

  const navItems = [
    ['credentials', 'badge-check', c.tabs.credentials],
    ['services', 'stethoscope', c.tabs.services],
    ['payments', 'credit-card', c.tabs.payments],
    ['requests', 'calendar', c.tabs.requests],
  ];

  return `
    <div class="p-shell">
      <nav class="p-tabs" role="tablist" aria-label="Provider workspace tabs" style="grid-template-columns:repeat(4,1fr);">
        ${navItems
          .map(
            ([id, ic, label]) => `
            <button type="button" class="p-tab-btn" role="tab" data-prtab="${id}" aria-selected="${prState.tab === id}">
              ${icon(ic, 19)}
              <span>${esc(label)}</span>
            </button>`,
          )
          .join('')}
      </nav>
      ${body}
    </div>
  `;
}

async function hydrateProviderMedia() {
  for (const img of document.querySelectorAll('img[data-pr-media]')) {
    const id = img.getAttribute('data-pr-media');
    if (!id) continue;
    try {
      const rec = await getMediaFile(id);
      if (rec?.blob) {
        img.src = URL.createObjectURL(rec.blob);
      }
    } catch {
      // Ignore missing IndexedDB blob
    }
  }
}

export function bindProviderPortalEvents(user, lang, { rerender, toast }) {
  const c = COPY[lang] || COPY.en;
  hydrateProviderMedia();

  document.querySelectorAll('[data-prtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      prState.tab = btn.dataset.prtab;
      prState.credErr = '';
      prState.srvErr = '';
      prState.payErr = '';
      prState.noteErr = '';
      rerender();
    });
  });

  // Credentials
  document.getElementById('pr-cred-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const profile = getProviderProfile(user);
    const fd = new FormData(e.currentTarget);
    const licenseNumber = String(fd.get('licenseNumber') || '');
    const experienceYears = String(fd.get('experienceYears') || '');
    const specialty = String(fd.get('specialty') || '').trim();
    const check = validateProviderCredentials({ licenseNumber, experienceYears });
    if (!check.valid) {
      prState.credErr = c.err[check.error];
      rerender();
      return;
    }
    const cleanLic = validateLicenseNumber(licenseNumber).normalized;
    const nextStatus =
      cleanLic && specialty && profile.licenseDocId && profile.verificationStatus === 'not_submitted'
        ? 'pending'
        : profile.verificationStatus;
    saveProviderProfile({
      ...profile,
      licenseNumber: cleanLic,
      specialty,
      experienceYears: experienceYears.trim(),
      coverageArea: String(fd.get('coverageArea') || '').trim(),
      bio: String(fd.get('bio') || '').trim(),
      verificationStatus: nextStatus,
    });
    prState.credErr = '';
    toast(c.saved);
    rerender();
  });

  function captureCredDraft(profile) {
    const form = document.getElementById('pr-cred-form');
    if (!form) return profile;
    const fd = new FormData(form);
    return {
      ...profile,
      licenseNumber: String(fd.get('licenseNumber') ?? profile.licenseNumber).trim(),
      specialty: String(fd.get('specialty') ?? profile.specialty).trim(),
      experienceYears: String(fd.get('experienceYears') ?? profile.experienceYears).trim(),
      coverageArea: String(fd.get('coverageArea') ?? profile.coverageArea).trim(),
      bio: String(fd.get('bio') ?? profile.bio).trim(),
    };
  }

  function captureSrvDraft(profile) {
    const form = document.getElementById('pr-srv-form');
    if (!form) return profile;
    const fd = new FormData(form);
    return {
      ...profile,
      acceptingBookings: fd.get('accepting') === 'on',
      fees: {
        home: String(fd.get('fee_home') ?? profile.fees.home ?? '').trim(),
        clinic: String(fd.get('fee_clinic') ?? profile.fees.clinic ?? '').trim(),
        video: String(fd.get('fee_video') ?? profile.fees.video ?? '').trim(),
      },
    };
  }

  function capturePayDraft() {
    const sEl = document.getElementById('pr-sender');
    const tEl = document.getElementById('pr-tid');
    if (sEl) prState.paySender = sEl.value;
    if (tEl) prState.payTid = tEl.value;
  }

  document.getElementById('pr-lic-file')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateUploadFile(file);
    if (!check.valid) {
      prState.credErr = c.err[check.error];
      rerender();
      return;
    }
    const profile = captureCredDraft(getProviderProfile(user));
    const id = nextId('lic');
    await saveMediaFile({ id, mime: file.type, name: file.name, size: file.size, blob: file, createdAt: new Date().toISOString() });
    if (profile.licenseDocId) deleteMediaFile(profile.licenseDocId).catch(() => {});
    const nextStatus =
      profile.licenseNumber && profile.specialty && profile.verificationStatus === 'not_submitted'
        ? 'pending'
        : profile.verificationStatus;
    saveProviderProfile({ ...profile, licenseDocId: id, verificationStatus: nextStatus });
    prState.credErr = '';
    toast(c.saved);
    rerender();
  });

  document.getElementById('pr-lic-rm')?.addEventListener('click', async () => {
    const profile = captureCredDraft(getProviderProfile(user));
    if (!profile.licenseDocId) return;
    await deleteMediaFile(profile.licenseDocId).catch(() => {});
    saveProviderProfile({ ...profile, licenseDocId: '' });
    rerender();
  });

  // Services
  document.querySelectorAll('[data-pr-mode]').forEach((chk) => {
    chk.addEventListener('change', () => {
      const profile = captureSrvDraft(getProviderProfile(user));
      const m = chk.dataset.prMode;
      const modes = new Set(profile.enabledModes);
      if (chk.checked) modes.add(m);
      else modes.delete(m);
      saveProviderProfile({ ...profile, enabledModes: Array.from(modes) });
      rerender();
    });
  });

  document.querySelectorAll('[data-pr-day]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const profile = captureSrvDraft(getProviderProfile(user));
      const d = btn.dataset.prDay;
      const days = new Set(profile.workingDays);
      if (days.has(d)) days.delete(d);
      else days.add(d);
      saveProviderProfile({ ...profile, workingDays: Array.from(days) });
      rerender();
    });
  });

  document.querySelectorAll('[data-pr-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const profile = captureSrvDraft(getProviderProfile(user));
      const s = btn.dataset.prSlot;
      const slots = new Set(profile.workingSlots);
      if (slots.has(s)) slots.delete(s);
      else slots.add(s);
      saveProviderProfile({ ...profile, workingSlots: Array.from(slots) });
      rerender();
    });
  });

  document.getElementById('pr-srv-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const profile = getProviderProfile(user);
    const fd = new FormData(e.currentTarget);
    const fees = {
      home: String(fd.get('fee_home') ?? profile.fees.home ?? '').trim(),
      clinic: String(fd.get('fee_clinic') ?? profile.fees.clinic ?? '').trim(),
      video: String(fd.get('fee_video') ?? profile.fees.video ?? '').trim(),
    };
    const acceptingBookings = fd.get('accepting') === 'on';
    const check = validateProviderServices({ enabledModes: profile.enabledModes, fees });
    if (!check.valid) {
      prState.srvErr = c.err[check.error];
      rerender();
      return;
    }
    saveProviderProfile({ ...profile, fees, acceptingBookings });
    prState.srvErr = '';
    toast(c.saved);
    rerender();
  });

  // Payments
  document.querySelectorAll('[data-pr-method]').forEach((btn) => {
    btn.addEventListener('click', () => {
      capturePayDraft();
      prState.payMethod = btn.dataset.prMethod;
      rerender();
    });
  });

  document.getElementById('pr-rcpt-file')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    capturePayDraft();
    const check = validateUploadFile(file);
    if (!check.valid) {
      prState.payErr = c.err[check.error];
      rerender();
      return;
    }
    const id = nextId('rcpt');
    await saveMediaFile({ id, mime: file.type, name: file.name, size: file.size, blob: file, createdAt: new Date().toISOString() });
    if (prState.receiptDocId) deleteMediaFile(prState.receiptDocId).catch(() => {});
    prState.receiptDocId = id;
    prState.payErr = '';
    rerender();
  });

  document.getElementById('pr-rcpt-rm')?.addEventListener('click', async () => {
    capturePayDraft();
    if (!prState.receiptDocId) return;
    await deleteMediaFile(prState.receiptDocId).catch(() => {});
    prState.receiptDocId = '';
    rerender();
  });

  document.getElementById('pr-pay-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const profile = getProviderProfile(user);
    const fd = new FormData(e.currentTarget);
    const senderAccount = String(fd.get('senderAccount') || '');
    const transactionId = String(fd.get('transactionId') || '');
    const check = validatePaymentSubmission({ method: prState.payMethod, senderAccount, transactionId });
    if (!check.valid) {
      prState.paySender = senderAccount;
      prState.payTid = transactionId;
      prState.payErr = c.err[check.error];
      rerender();
      return;
    }
    addPaymentSubmission({
      id: nextId('pay'),
      providerId: user.id,
      providerName: user.name,
      role: profile.role,
      amountPkr: (() => {
        const feeCfg = getFeeConfig();
        return (profile.role === 'nurse' ? feeCfg.nurseOnboardingPkr : feeCfg.doctorOnboardingPkr) || ONBOARDING_FEE_PKR[profile.role] || 2000;
      })(),
      method: prState.payMethod,
      senderAccount: senderAccount.trim(),
      transactionId: check.normalizedTid,
      receiptDocId: prState.receiptDocId,
      status: 'submitted',
      createdAt: new Date().toISOString(),
    });
    if (profile.verificationStatus === 'not_submitted') {
      saveProviderProfile({ ...profile, verificationStatus: 'pending' });
    }
    prState.paySender = '';
    prState.payTid = '';
    prState.receiptDocId = '';
    prState.payErr = '';
    toast(c.paySubmitted);
    rerender();
  });

  // Requests & Notes
  document.querySelectorAll('[data-pr-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      prState.reqFilter = btn.dataset.prFilter;
      rerender();
    });
  });

  document.querySelectorAll('[data-pr-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updateBookingStatus(btn.dataset.prBk, btn.dataset.prStatus);
      toast(c.status[btn.dataset.prStatus] || c.saved);
      rerender();
    });
  });

  document.querySelectorAll('[data-pr-toggle-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.prToggleNote;
      prState.activeBookingId = prState.activeBookingId === id ? '' : id;
      prState.noteErr = '';
      rerender();
    });
  });

  document.querySelectorAll('[data-pr-send-reply]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const text = String(document.getElementById('pr-note-text')?.value || '').trim();
      if (!text) {
        prState.noteErr = c.err.note_required;
        rerender();
        return;
      }
      const bk = getProviderBookings(user.id).find((x) => x.id === btn.dataset.prSendReply);
      if (!bk) return;
      addMessage({
        id: nextId('msg'),
        threadId: bk.patientId,
        senderId: user.id,
        senderRole: user.role === 'nurse' ? 'nurse' : 'doctor',
        senderName: user.name,
        kind: 'text',
        text,
        createdAt: new Date().toISOString(),
      });
      prState.activeBookingId = '';
      prState.noteErr = '';
      toast(c.replySent);
      rerender();
    });
  });

  document.querySelectorAll('[data-pr-save-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const text = String(document.getElementById('pr-note-text')?.value || '').trim();
      const followUpDays = String(document.getElementById('pr-note-days')?.value || '').trim();
      if (!text) {
        prState.noteErr = c.err.note_required;
        rerender();
        return;
      }
      const bk = getProviderBookings(user.id).find((x) => x.id === btn.dataset.prSaveNote);
      if (!bk) return;
      addVisitNote({
        id: nextId('note'),
        bookingId: bk.id,
        providerId: user.id,
        patientId: bk.patientId,
        patientName: bk.patientName,
        note: text,
        followUpDays,
        createdAt: new Date().toISOString(),
      });
      prState.activeBookingId = '';
      prState.noteErr = '';
      toast(c.noteSaved);
      rerender();
    });
  });
}
