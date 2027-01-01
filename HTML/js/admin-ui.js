// Phase 4 Admin Console UI module for standalone HTML HOMIGO CARE app
// Real approvals, payment verification, live fee rules, EN/UR policies, guides, audit log, safe JSON backup export.

import { computeDashboardCounts } from './core.js';
import { icon } from './icons.js';
import { validateFeeConfig } from './admin-core.js';
import {
  appendAuditEntry,
  exportSafeBackupJson,
  getAllBookings,
  getAllPayments,
  getAllProviderProfiles,
  getAuditLog,
  getFeeConfig,
  getMediaFile,
  getPolicies,
  getUsers,
  resetPolicies,
  reviewPaymentSubmission,
  reviewProviderAccount,
  saveFeeConfig,
  savePolicies,
} from './store.js';

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const adState = {
  tab: 'approvals',
  feeErr: '',
};

const COPY = {
  en: {
    tabs: { approvals: 'Approvals', payments: 'Fees', policies: 'Policies', guides: 'Guides' },
    stats: { total: 'Users', patients: 'Patients', doctors: 'Doctors', nurses: 'Nurses', pending: 'Pending', bookings: 'Bookings' },
    queueTitle: 'Doctor & Nurse approval queue',
    queueSub: 'Review PMDC/PNC credentials and license copies.',
    noProviders: 'No Doctor or Nurse accounts registered on this device yet.',
    approve: 'Approve',
    reject: 'Reject',
    verified: 'Verified',
    pending: 'Pending',
    rejected: 'Rejected',
    notSubmitted: 'Not submitted',
    noDoc: 'No license copy uploaded yet.',
    payTitle: 'Payment verification queue',
    paySub: 'Review JazzCash, EasyPaisa, and Bank proofs.',
    noPayments: 'No payment proofs submitted yet.',
    verify: 'Verify',
    feeTitle: 'Platform fee & trial rules',
    feeSub: 'Applied live in the Provider Fee tab.',
    doctorFee: 'Doctor fee (PKR)',
    nurseFee: 'Nurse fee (PKR)',
    trialDays: 'Trial days',
    commission: 'Commission (%)',
    saveFees: 'Save fee rules',
    feesSaved: 'Fee rules updated',
    policiesTitle: 'Editable policies (EN / UR)',
    policiesSub: 'Update legal, privacy, verification, and emergency notices.',
    enLabel: 'English',
    urLabel: 'Urdu',
    savePolicy: 'Save',
    resetPolicies: 'Reset defaults',
    policySaved: 'Policy saved',
    policyReset: 'Default policies restored',
    guidesTitle: 'Screen-by-screen quick guides',
    guides: [
      { role: 'Patient', steps: 'Sign up → Intake & CNIC → Find Care (live ETA) → 3D Health Passport (QR) → Chat & Helper.' },
      { role: 'Doctor', steps: 'Register → PMDC license & copy → Services & PKR fees → Payment proof → Confirm requests & notes.' },
      { role: 'Nurse', steps: 'Register → PNC license & copy → Home nursing fees → Payment proof → Bookings & follow-ups.' },
      { role: 'Admin', steps: 'Setup → Provider approvals → Payment verification → Fee & policy CMS → Audit log & JSON backup.' },
    ],
    auditTitle: 'Admin audit log',
    noAudit: 'No admin actions recorded yet.',
    exportTitle: 'Safe local data backup',
    exportSub: 'JSON without PIN hashes, salts, or recovery codes.',
    exportBtn: 'Export JSON backup',
    exported: 'Backup exported',
    err: {
      fee_invalid: 'Enter a valid PKR fee (0–500,000).',
      trial_invalid: 'Trial days must be 0–90.',
      commission_invalid: 'Commission must be 0–50%.',
    },
  },
  ur: {
    tabs: { approvals: 'منظوریاں', payments: 'فیس', policies: 'پالیسیز', guides: 'گائیڈز' },
    stats: { total: 'صارفین', patients: 'مریض', doctors: 'ڈاکٹرز', nurses: 'نرسز', pending: 'زیرِ جائزہ', bookings: 'بکنگز' },
    queueTitle: 'ڈاکٹر و نرس منظوری قطار',
    queueSub: 'PMDC/PNC لائسنس اور کاپی کا جائزہ لیں۔',
    noProviders: 'ابھی کوئی ڈاکٹر یا نرس اکاؤنٹ نہیں۔',
    approve: 'منظور کریں',
    reject: 'مسترد کریں',
    verified: 'تصدیق شدہ',
    pending: 'زیرِ جائزہ',
    rejected: 'مسترد',
    notSubmitted: 'جمع نہیں ہوا',
    noDoc: 'لائسنس تصویر اپلوڈ نہیں ہوئی۔',
    payTitle: 'ادائیگی تصدیق قطار',
    paySub: 'JazzCash، EasyPaisa اور بینک رسیدوں کی تصدیق۔',
    noPayments: 'ابھی کوئی ثبوت جمع نہیں ہوا۔',
    verify: 'تصدیق',
    feeTitle: 'پلیٹ فارم فیس اور ٹرائل قواعد',
    feeSub: 'فوراً ڈاکٹر/نرس Fee ٹیب میں لاگو۔',
    doctorFee: 'ڈاکٹر فیس (PKR)',
    nurseFee: 'نرس فیس (PKR)',
    trialDays: 'ٹرائل دن',
    commission: 'کمیشن (%)',
    saveFees: 'قواعد محفوظ کریں',
    feesSaved: 'قواعد محفوظ ہو گئے',
    policiesTitle: 'پالیسیز ایڈیٹر (EN / UR)',
    policiesSub: 'شرائط، پرائیویسی، تصدیق اور ایمرجنسی نوٹس۔',
    enLabel: 'انگریزی',
    urLabel: 'اردو',
    savePolicy: 'محفوظ کریں',
    resetPolicies: 'ڈیفالٹ بحال',
    policySaved: 'پالیسی محفوظ ہو گئی',
    policyReset: 'ڈیفالٹ بحال ہو گئے',
    guidesTitle: 'ہر اسکرین کی مختصر گائیڈ',
    guides: [
      { role: 'مریض', steps: 'اکاؤنٹ → Intake و CNIC → Find Care (لائیو ETA) → 3D پاسپورٹ (QR) → چیٹ و ہیلپر۔' },
      { role: 'ڈاکٹر', steps: 'رجسٹریشن → PMDC لائسنس → سروسز و فیس → رسید ثبوت → درخواستیں و نوٹس۔' },
      { role: 'نرس', steps: 'رجسٹریشن → PNC لائسنس → ہوم نرسنگ فیس → رسید ثبوت → بکنگز و فالو اپ۔' },
      { role: 'ایڈمن', steps: 'سیٹ اپ → منظوریاں → ادائیگی تصدیق → فیس و پالیسیز → آڈٹ لاگ و JSON بیک اپ۔' },
    ],
    auditTitle: 'ایڈمن آڈٹ لاگ',
    noAudit: 'ابھی کوئی سرگرمی درج نہیں۔',
    exportTitle: 'محفوظ لوکل بیک اپ',
    exportSub: 'PIN ہیش یا ریکوری کوڈ کے بغیر محفوظ JSON۔',
    exportBtn: 'JSON بیک اپ',
    exported: 'بیک اپ ڈاؤن لوڈ ہو گیا',
    err: {
      fee_invalid: '0 سے 500,000 کے درمیان فیس لکھیں۔',
      trial_invalid: 'ٹرائل دن 0 سے 90 ہوں۔',
      commission_invalid: 'کمیشن 0 سے 50% ہو۔',
    },
  },
};

function statusColor(status) {
  if (status === 'verified' || status === 'active') return 'var(--ok-text, #116244)';
  if (status === 'rejected') return 'var(--err-text, #a51d2a)';
  return 'var(--accent)';
}

function renderApprovals(users, profiles, c) {
  const providers = users.filter((u) => u.role === 'doctor' || u.role === 'nurse');
  return `
    <section class="card" style="display:grid;gap:0.875rem;">
      <div>
        <h2>${esc(c.queueTitle)}</h2>
        <p class="subtitle">${esc(c.queueSub)}</p>
      </div>
      ${
        providers.length === 0
          ? `<div class="p-doc-box" style="text-align:center;font-size:0.875rem;color:var(--muted);">${esc(c.noProviders)}</div>`
          : providers
              .map((p) => {
                const prof = profiles[p.id];
                const vStatus = prof?.verificationStatus || 'not_submitted';
                const label = p.status === 'active' || vStatus === 'verified' ? c.verified : vStatus === 'rejected' ? c.rejected : vStatus === 'pending' ? c.pending : c.notSubmitted;
                const color = p.status === 'active' || vStatus === 'verified' ? statusColor('verified') : statusColor(vStatus);
                return `
                  <div class="p-booking-card">
                    <div class="row-between" style="flex-wrap:wrap;gap:0.35rem;">
                      <strong>${esc(p.name)}</strong>
                      <span style="font-size:0.78rem;font-weight:700;color:${color};">${esc(label)}</span>
                    </div>
                    <div style="font-size:0.8rem;color:var(--muted);">${esc(p.role.toUpperCase())} · ${esc(p.city)}${prof?.specialty ? ` · ${esc(prof.specialty)}` : ''}${prof?.licenseNumber ? ` · ${esc(prof.licenseAuthority)} ${esc(prof.licenseNumber)}` : ''}</div>
                    ${prof?.licenseDocId ? `<img data-ad-media="${esc(prof.licenseDocId)}" alt="${esc(p.name)} license" class="p-thumb" src="">` : `<div style="font-size:0.75rem;color:var(--muted);">${esc(c.noDoc)}</div>`}
                    <div style="display:flex;flex-wrap:wrap;gap:0.4rem;">
                      <button type="button" class="btn btn-primary" data-ad-prov="verified" data-ad-uid="${esc(p.id)}" style="min-height:36px;padding:0 12px;font-size:0.8rem;">${esc(c.approve)}</button>
                      <button type="button" class="btn btn-danger" data-ad-prov="rejected" data-ad-uid="${esc(p.id)}" style="min-height:36px;padding:0 12px;font-size:0.8rem;">${esc(c.reject)}</button>
                    </div>
                  </div>
                `;
              })
              .join('')
      }
    </section>
  `;
}

function renderPayments(payments, feeCfg, c) {
  return `
    <div class="p-grid">
      <section class="card" style="display:grid;gap:0.875rem;">
        <div>
          <h2>${esc(c.payTitle)}</h2>
          <p class="subtitle">${esc(c.paySub)}</p>
        </div>
        ${
          payments.length === 0
            ? `<p style="font-size:0.875rem;color:var(--muted);">${esc(c.noPayments)}</p>`
            : payments
                .map(
                  (pay) => `
                <div class="p-booking-card">
                  <div class="row-between" style="flex-wrap:wrap;gap:0.35rem;">
                    <strong>${esc(pay.providerName)} · <span class="tabular" dir="ltr">PKR ${Number(pay.amountPkr).toLocaleString()}</span></strong>
                    <span style="font-size:0.78rem;font-weight:700;color:${statusColor(pay.status)};">${esc(pay.status === 'verified' ? c.verified : pay.status === 'rejected' ? c.rejected : c.pending)}</span>
                  </div>
                  <div class="tabular" dir="ltr" style="font-size:0.78rem;color:var(--muted);">${esc(String(pay.method).toUpperCase())} · TID: ${esc(pay.transactionId)} · ${esc(pay.senderAccount)}</div>
                  ${pay.receiptDocId ? `<img data-ad-media="${esc(pay.receiptDocId)}" alt="${esc(pay.transactionId)}" class="p-thumb" src="">` : ''}
                  <div style="display:flex;flex-wrap:wrap;gap:0.4rem;">
                    <button type="button" class="btn btn-primary" data-ad-pay="verified" data-ad-pid="${esc(pay.id)}" style="min-height:34px;padding:0 12px;font-size:0.78rem;">${esc(c.verify)}</button>
                    <button type="button" class="btn btn-danger" data-ad-pay="rejected" data-ad-pid="${esc(pay.id)}" style="min-height:34px;padding:0 12px;font-size:0.78rem;">${esc(c.reject)}</button>
                  </div>
                </div>`,
                )
                .join('')
        }
      </section>

      <form class="card form-stack" id="ad-fee-form" novalidate style="margin-top:0;">
        <div>
          <h2>${esc(c.feeTitle)}</h2>
          <p class="subtitle">${esc(c.feeSub)}</p>
        </div>
        <div class="field">
          <label for="ad-dr-fee">${esc(c.doctorFee)}</label>
          <input class="input-plain tabular" dir="ltr" id="ad-dr-fee" name="doctorOnboardingPkr" type="number" min="0" value="${esc(feeCfg.doctorOnboardingPkr)}">
        </div>
        <div class="field">
          <label for="ad-nr-fee">${esc(c.nurseFee)}</label>
          <input class="input-plain tabular" dir="ltr" id="ad-nr-fee" name="nurseOnboardingPkr" type="number" min="0" value="${esc(feeCfg.nurseOnboardingPkr)}">
        </div>
        <div class="p-row-2">
          <div class="field">
            <label for="ad-trial">${esc(c.trialDays)}</label>
            <input class="input-plain tabular" dir="ltr" id="ad-trial" name="patientTrialDays" type="number" min="0" max="90" value="${esc(feeCfg.patientTrialDays)}">
          </div>
          <div class="field">
            <label for="ad-comm">${esc(c.commission)}</label>
            <input class="input-plain tabular" dir="ltr" id="ad-comm" name="platformCommissionPct" type="number" min="0" max="50" value="${esc(feeCfg.platformCommissionPct)}">
          </div>
        </div>
        ${adState.feeErr ? `<div class="form-error" role="alert">${esc(adState.feeErr)}</div>` : ''}
        <button type="submit" class="btn btn-primary btn-block">${esc(c.saveFees)}</button>
      </form>
    </div>
  `;
}

function renderPolicies(policies, lang, c) {
  return `
    <section class="card" style="display:grid;gap:1rem;">
      <div class="row-between" style="flex-wrap:wrap;gap:0.5rem;">
        <div>
          <h2>${esc(c.policiesTitle)}</h2>
          <p class="subtitle">${esc(c.policiesSub)}</p>
        </div>
        <button type="button" class="btn" id="ad-pol-reset" style="min-height:36px;padding:0 12px;font-size:0.8rem;">${icon('rotate-ccw', 15)} ${esc(c.resetPolicies)}</button>
      </div>
      ${policies
        .map(
          (pol) => `
          <div class="p-doc-box" style="display:grid;gap:0.65rem;">
            <strong style="font-size:0.9rem;">${esc(lang === 'ur' ? pol.titleUr : pol.titleEn)}</strong>
            <div class="p-row-2">
              <div class="field">
                <label>${esc(c.enLabel)}</label>
                <textarea class="p-textarea" dir="ltr" rows="3" data-ad-pol-en="${esc(pol.key)}">${esc(pol.bodyEn)}</textarea>
              </div>
              <div class="field">
                <label>${esc(c.urLabel)}</label>
                <textarea class="p-textarea" dir="rtl" rows="3" data-ad-pol-ur="${esc(pol.key)}">${esc(pol.bodyUr)}</textarea>
              </div>
            </div>
            <div>
              <button type="button" class="btn btn-primary" data-ad-pol-save="${esc(pol.key)}" style="min-height:36px;padding:0 14px;font-size:0.8rem;">${esc(c.savePolicy)}</button>
            </div>
          </div>`,
        )
        .join('')}
    </section>
  `;
}

function renderGuides(audit, c) {
  return `
    <div class="p-grid">
      <div style="display:grid;gap:1rem;">
        <section class="card" style="display:grid;gap:0.75rem;">
          <h2>${esc(c.guidesTitle)}</h2>
          ${c.guides
            .map(
              (g) => `
              <div class="p-booking-card">
                <strong style="color:var(--accent);">${esc(g.role)}</strong>
                <div style="font-size:0.82rem;color:var(--muted);">${esc(g.steps)}</div>
              </div>`,
            )
            .join('')}
        </section>

        <section class="card row-between" style="flex-wrap:wrap;gap:0.75rem;">
          <div>
            <h3>${esc(c.exportTitle)}</h3>
            <p class="subtitle">${esc(c.exportSub)}</p>
          </div>
          <button type="button" class="btn btn-primary" id="ad-export-btn" style="min-height:40px;padding:0 14px;font-size:0.85rem;">${icon('database', 16)} ${esc(c.exportBtn)}</button>
        </section>
      </div>

      <section class="card" style="display:grid;gap:0.75rem;">
        <h2>${esc(c.auditTitle)}</h2>
        ${
          audit.length === 0
            ? `<p style="font-size:0.875rem;color:var(--muted);">${esc(c.noAudit)}</p>`
            : audit
                .map(
                  (a) => `
                <div class="p-booking-card">
                  <div class="row-between" style="font-size:0.78rem;font-weight:700;">
                    <span>${esc(a.action || a.type || '')}</span>
                    <span class="tabular" dir="ltr" style="color:var(--muted);">${esc(String(a.createdAt || a.at || '').slice(11, 19))}</span>
                  </div>
                  <div style="font-size:0.78rem;color:var(--muted);">${esc(a.target ? `${a.target} — ${a.detail || ''}` : a.detail || '')}</div>
                </div>`,
                )
                .join('')
        }
      </section>
    </div>
  `;
}

export function renderAdminPortalHtml(user, lang) {
  const c = COPY[lang] || COPY.en;
  const users = getUsers();
  const counts = computeDashboardCounts(users);
  const bookingsCount = getAllBookings().length;
  const profiles = getAllProviderProfiles();
  const payments = getAllPayments();
  const feeCfg = getFeeConfig();
  const policies = getPolicies();
  const audit = getAuditLog();

  let body = '';
  if (adState.tab === 'approvals') body = renderApprovals(users, profiles, c);
  else if (adState.tab === 'payments') body = renderPayments(payments, feeCfg, c);
  else if (adState.tab === 'policies') body = renderPolicies(policies, lang, c);
  else body = renderGuides(audit, c);

  const nav = [
    ['approvals', 'shield-check', c.tabs.approvals],
    ['payments', 'credit-card', c.tabs.payments],
    ['policies', 'file-text', c.tabs.policies],
    ['guides', 'book-open', c.tabs.guides],
  ];

  return `
    <div class="p-shell">
      <div class="stats-row" style="grid-template-columns:repeat(3,1fr);">
        <div class="stat-cell"><div class="stat-value">${counts.total}</div><div class="stat-label">${esc(c.stats.total)}</div></div>
        <div class="stat-cell"><div class="stat-value">${counts.patients}</div><div class="stat-label">${esc(c.stats.patients)}</div></div>
        <div class="stat-cell"><div class="stat-value">${counts.doctors}</div><div class="stat-label">${esc(c.stats.doctors)}</div></div>
        <div class="stat-cell"><div class="stat-value">${counts.nurses}</div><div class="stat-label">${esc(c.stats.nurses)}</div></div>
        <div class="stat-cell"><div class="stat-value">${counts.pendingApprovals}</div><div class="stat-label">${esc(c.stats.pending)}</div></div>
        <div class="stat-cell"><div class="stat-value">${bookingsCount}</div><div class="stat-label">${esc(c.stats.bookings)}</div></div>
      </div>

      <nav class="p-tabs" role="tablist" aria-label="Admin console tabs" style="grid-template-columns:repeat(4,1fr);">
        ${nav
          .map(
            ([id, ic, label]) => `
            <button type="button" class="p-tab-btn" role="tab" data-adtab="${id}" aria-selected="${adState.tab === id}">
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

async function hydrateAdminMedia() {
  for (const img of document.querySelectorAll('img[data-ad-media]')) {
    const id = img.getAttribute('data-ad-media');
    if (!id) continue;
    try {
      const rec = await getMediaFile(id);
      if (rec?.blob) img.src = URL.createObjectURL(rec.blob);
    } catch {
      // Ignore missing blob
    }
  }
}

export function bindAdminPortalEvents(user, lang, { rerender, toast }) {
  const c = COPY[lang] || COPY.en;
  hydrateAdminMedia();

  document.querySelectorAll('[data-adtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      adState.tab = btn.dataset.adtab;
      adState.feeErr = '';
      rerender();
    });
  });

  document.querySelectorAll('[data-ad-prov]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = getUsers().find((u) => u.id === btn.dataset.adUid);
      if (!target) return;
      const decision = btn.dataset.adProv;
      reviewProviderAccount(target, decision, { id: user.id, name: user.name });
      toast(decision === 'verified' ? c.verified : c.rejected);
      rerender();
    });
  });

  document.querySelectorAll('[data-ad-pay]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const st = btn.dataset.adPay;
      reviewPaymentSubmission(btn.dataset.adPid, st, { id: user.id, name: user.name });
      toast(st === 'verified' ? c.verified : c.rejected);
      rerender();
    });
  });

  document.getElementById('ad-fee-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const cfg = {
      doctorOnboardingPkr: Number(fd.get('doctorOnboardingPkr')),
      nurseOnboardingPkr: Number(fd.get('nurseOnboardingPkr')),
      patientTrialDays: Number(fd.get('patientTrialDays')),
      platformCommissionPct: Number(fd.get('platformCommissionPct')),
    };
    const check = validateFeeConfig(cfg);
    if (!check.valid) {
      adState.feeErr = c.err[check.error];
      rerender();
      return;
    }
    const saved = saveFeeConfig(cfg);
    appendAuditEntry({
      actorId: user.id,
      actorName: user.name,
      action: 'fees_updated',
      target: 'Platform fee rules',
      detail: `Dr ${saved.doctorOnboardingPkr} / Nurse ${saved.nurseOnboardingPkr}`,
    });
    adState.feeErr = '';
    toast(c.feesSaved);
    rerender();
  });

  document.querySelectorAll('[data-ad-pol-save]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.adPolSave;
      const enVal = document.querySelector(`[data-ad-pol-en="${key}"]`)?.value ?? '';
      const urVal = document.querySelector(`[data-ad-pol-ur="${key}"]`)?.value ?? '';
      const list = getPolicies().map((p) => (p.key === key ? { ...p, bodyEn: enVal, bodyUr: urVal, updatedAt: new Date().toISOString() } : p));
      savePolicies(list);
      appendAuditEntry({ actorId: user.id, actorName: user.name, action: 'policy_updated', target: key, detail: 'EN/UR saved' });
      toast(c.policySaved);
      rerender();
    });
  });

  document.getElementById('ad-pol-reset')?.addEventListener('click', () => {
    resetPolicies();
    appendAuditEntry({ actorId: user.id, actorName: user.name, action: 'policies_reset', target: 'All policies', detail: 'Defaults restored' });
    toast(c.policyReset);
    rerender();
  });

  document.getElementById('ad-export-btn')?.addEventListener('click', () => {
    const json = exportSafeBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `homigo-care-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    appendAuditEntry({ actorId: user.id, actorName: user.name, action: 'backup_exported', target: 'Safe JSON', detail: `${getUsers().length} users` });
    toast(c.exported);
    rerender();
  });
}
