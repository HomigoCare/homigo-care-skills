import {
  PAKISTAN_CITIES,
  normalizePakPhone,
  validatePin,
  validateEmail,
  maskPhone,
  maskEmail,
  generateOtp,
  verifyOtp,
  generateRecoveryCode,
  normalizeRecoveryCode,
  createSalt,
  hashSecret,
  computeDashboardCounts,
} from './core.js';
import { icon } from './icons.js';
import { t, roleLabel } from './i18n.js';
import {
  getPrefs,
  savePrefs,
  getUsers,
  findUserByPhone,
  findUserById,
  hasAdminAccount,
  addUser,
  updateUser,
  getSession,
  setSession,
  clearSession,
  getStorageReadyState,
} from './store.js';
import {
  DEFAULT_FONT_EN,
  DEFAULT_FONT_SCALE,
  DEFAULT_FONT_UR,
  EN_FONTS,
  FONT_SCALES,
  UR_FONTS,
  applyTypographyAttrs,
  ensureAllFontsLoaded,
  resolveFontEn,
  resolveFontUr,
} from './fonts.js';
import { bindPatientPortalEvents, renderPatientPortalHtml } from './patient-ui.js';
import { bindProviderPortalEvents, renderProviderPortalHtml } from './provider-ui.js';

const SLIDE_IMAGES = [
  './assets/images/onboarding-home-care.jpg',
  './assets/images/onboarding-verified-team.jpg',
  './assets/images/onboarding-health-passport.jpg',
];

const appEl = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
const toastEl = document.getElementById('toast');

let toastTimer = null;
let splashTimer = null;
let otpInterval = null;

const state = {
  screen: 'splash', // splash | language | onboarding | role | auth | otp | recovery | home
  lang: 'en',
  theme: 'light',
  fontEn: DEFAULT_FONT_EN,
  fontUr: DEFAULT_FONT_UR,
  fontScale: DEFAULT_FONT_SCALE,
  slideIndex: 0,
  proExpanded: false,
  selectedRole: 'patient',
  authMode: 'signin', // signin | signup | admin-setup
  showPin: false,
  formError: '',
  pendingSignup: null, // { name, phone, displayPhone, email, city, role, salt, pinHash }
  otpRecord: null, // { code, expiresAt }
  otpSecondsLeft: 0,
  recoverySuccess: false,
  activeUserId: null,
  modal: null, // null | 'guide' | 'policy' | 'fonts' | 'edit-profile' | 'signout'
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(msg) {
  clearTimeout(toastTimer);
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
}

function applyRootAttrs() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === 'ur' ? 'rtl' : 'ltr';
  document.documentElement.dataset.theme = state.theme;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', state.theme === 'dark' ? '#091316' : '#0b5764');
}

function toggleThemeWithWipe() {
  const next = state.theme === 'dark' ? 'light' : 'dark';
  const apply = () => {
    state.theme = next;
    savePrefs({ theme: next });
    applyRootAttrs();
    render();
  };
  if (typeof document.startViewTransition === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.startViewTransition(apply);
  } else {
    apply();
  }
}

function toggleLang() {
  state.lang = state.lang === 'en' ? 'ur' : 'en';
  savePrefs({ lang: state.lang, langChosen: true });
  applyRootAttrs();
  render();
}

function clearTimers() {
  clearTimeout(splashTimer);
  clearInterval(otpInterval);
  otpInterval = null;
}

function go(screen) {
  state.formError = '';
  state.recoverySuccess = false;
  if (screen !== 'splash') clearTimeout(splashTimer);
  if (screen !== 'otp') {
    clearInterval(otpInterval);
    otpInterval = null;
  }
  state.screen = screen;
  render();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function startOtpTimer(seconds = 60) {
  clearInterval(otpInterval);
  state.otpSecondsLeft = seconds;
  otpInterval = setInterval(() => {
    state.otpSecondsLeft = Math.max(0, state.otpSecondsLeft - 1);
    const label = document.getElementById('otp-timer-label');
    const resendBtn = document.getElementById('btn-resend-otp');
    if (label && resendBtn) {
      if (state.otpSecondsLeft > 0) {
        label.textContent = `${t(state.lang, 'otpResendIn')} ${state.otpSecondsLeft}${t(state.lang, 'otpSeconds')}`;
        resendBtn.disabled = true;
      } else {
        label.textContent = '';
        resendBtn.disabled = false;
        clearInterval(otpInterval);
      }
    }
  }, 1000);
}

function issueNewOtp() {
  const code = generateOtp();
  state.otpRecord = { code, expiresAt: Date.now() + 5 * 60 * 1000 };
  startOtpTimer(45);
}

function renderTopBar() {
  const wordmark = state.theme === 'dark' ? './assets/brand/wordmark-white.svg' : './assets/brand/wordmark.svg';
  const themeIcon = state.theme === 'dark' ? 'sun' : 'moon';
  const themeLabel = state.theme === 'dark' ? t(state.lang, 'themeLight') : t(state.lang, 'themeDark');
  return `
    <header class="topbar">
      <div class="topbar-inner">
        <button type="button" class="brand-link" id="btn-brand-home" aria-label="${t(state.lang, 'brand')}">
          <img class="brand-icon" src="./assets/brand/icon-256.webp" alt="" width="32" height="32">
          <img class="brand-wordmark" src="${wordmark}" alt="HOMIGO CARE">
        </button>
        <div class="topbar-actions">
          <button type="button" class="btn-icon" id="btn-open-fonts" aria-label="${state.lang === 'ur' ? 'فونٹ اور سائز' : 'Fonts & size'}" title="${state.lang === 'ur' ? 'فونٹ اور سائز' : 'Fonts & size'}">
            ${icon('type', 18)}
          </button>
          <button type="button" class="btn-lang" id="btn-toggle-lang" aria-label="${t(state.lang, 'langSwitchAria')}">
            ${t(state.lang, 'langSwitch')}
          </button>
          <button type="button" class="btn-icon" id="btn-toggle-theme" aria-label="${themeLabel}" aria-pressed="${state.theme === 'dark'}">
            ${icon(themeIcon, 18)}
          </button>
        </div>
      </div>
    </header>
  `;
}

function renderFooter() {
  return `
    <footer class="app-footer">
      <div class="footer-inner">
        <span class="footer-brand">${t(state.lang, 'footerNote')}</span>
        <div class="footer-links">
          <button type="button" class="text-link" id="btn-footer-guide">${t(state.lang, 'guideTitle')}</button>
          <button type="button" class="text-link" id="btn-footer-policy">${t(state.lang, 'policyTitle')}</button>
        </div>
      </div>
    </footer>
  `;
}

function renderShowcase(slideIdx = state.slideIndex) {
  const slides = t(state.lang, 'obSlides');
  const slide = slides[slideIdx] || slides[0];
  const img = SLIDE_IMAGES[slideIdx] || SLIDE_IMAGES[0];
  return `
    <aside class="showcase-panel" aria-hidden="true">
      <img class="bg-photo" src="${img}" alt="" referrerpolicy="no-referrer">
      <div class="showcase-scrim">
        <img class="showcase-logo" src="./assets/brand/logo-horizontal-white.webp" alt="">
        <div class="showcase-copy">
          <div style="font-size:0.8125rem;font-weight:600;color:rgba(255,255,255,0.82);margin-bottom:0.5rem;">${escapeHtml(slide.kicker)}</div>
          <h2>${escapeHtml(slide.title)}</h2>
          <p>${escapeHtml(slide.body)}</p>
          <div class="showcase-meta">
            <span>${t(state.lang, 'offlineNotice')}</span>
          </div>
        </div>
      </div>
    </aside>
  `;
}

function renderSplash() {
  return `
    <main class="stage">
      <section class="splash-screen view-enter" aria-label="HOMIGO CARE">
        <img class="splash-mark" src="./assets/brand/icon-512.webp" alt="HOMIGO CARE logo mark" width="136" height="136">
        <div style="display:grid;gap:0.4rem;justify-items:center;">
          <img src="${state.theme === 'dark' ? './assets/brand/wordmark-white.svg' : './assets/brand/wordmark.svg'}" alt="HOMIGO CARE" style="height:clamp(28px,5vw,38px);width:auto;">
          <p class="splash-tagline">${t(state.lang, 'tagline')}</p>
        </div>
        <div class="splash-progress" role="progressbar" aria-label="${t(state.lang, 'splashHint')}"><span></span></div>
        <button type="button" class="btn btn-primary" id="btn-splash-enter">
          ${t(state.lang, 'splashEnter')} ${icon(state.lang === 'ur' ? 'arrow-left' : 'arrow-right', 18)}
        </button>
      </section>
    </main>
  `;
}

function renderLanguageScreen() {
  return `
    <main class="stage">
      <div class="split-layout view-enter">
        ${renderShowcase(0)}
        <section class="work-panel work-panel-flow">
          <div class="card flow-card">
            <div class="section-kicker" style="font-family:var(--font-display-en);letter-spacing:0.01em;">${t(state.lang, 'brand')}</div>
            <h1>${t(state.lang, 'langTitle')}</h1>
            <p class="subtitle">${t(state.lang, 'langSubtitle')}</p>

            <div class="choice-grid" role="group" aria-label="${t(state.lang, 'langTitle')}">
              <button type="button" class="choice-card" id="pick-en" aria-pressed="${state.lang === 'en'}">
                <div>
                  <strong style="font-family:var(--font-display-en);">${t(state.lang, 'langEnTitle')}</strong>
                  <small>${t(state.lang, 'langEnDesc')}</small>
                </div>
                <span class="choice-check">${icon('check', 14)}</span>
              </button>

              <button type="button" class="choice-card" id="pick-ur" aria-pressed="${state.lang === 'ur'}">
                <div>
                  <strong style="font-family:var(--font-ur-display);line-height:1.85;">${t(state.lang, 'langUrTitle')}</strong>
                  <small style="font-family:var(--font-ur-ui);">${t(state.lang, 'langUrDesc')}</small>
                </div>
                <span class="choice-check">${icon('check', 14)}</span>
              </button>
            </div>

            <div style="margin-top:1.25rem;">
              <span style="display:block;font-size:0.875rem;font-weight:600;color:var(--ink);">${t(state.lang, 'appearanceLabel')}</span>
              <div class="segmented" style="margin-top:0.5rem;" role="group" aria-label="${t(state.lang, 'appearanceLabel')}">
                <span class="segmented-pill" style="transform:translateX(${state.lang === 'ur' ? (state.theme === 'dark' ? '-100%' : '0%') : (state.theme === 'dark' ? '100%' : '0%')});"></span>
                <button type="button" id="pick-light" aria-pressed="${state.theme === 'light'}">${t(state.lang, 'lightLabel')}</button>
                <button type="button" id="pick-dark" aria-pressed="${state.theme === 'dark'}">${t(state.lang, 'darkLabel')}</button>
              </div>
            </div>

            <div class="flow-bottom">
              <button type="button" class="btn btn-primary btn-block" id="btn-lang-continue">
                ${t(state.lang, 'continue')} ${icon(state.lang === 'ur' ? 'arrow-left' : 'arrow-right', 18)}
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  `;
}

function renderOnboarding() {
  const slides = t(state.lang, 'obSlides');
  const slide = slides[state.slideIndex] || slides[0];
  const isLast = state.slideIndex === slides.length - 1;
  const img = SLIDE_IMAGES[state.slideIndex] || SLIDE_IMAGES[0];
  return `
    <main class="stage">
      <div class="split-layout view-enter">
        ${renderShowcase(state.slideIndex)}
        <section class="work-panel work-panel-flow">
          <div class="card ob-card ob-card-desktop-hide-photo flow-card">
            <div class="ob-media">
              <img src="${img}" alt="${escapeHtml(slide.title)}" referrerpolicy="no-referrer">
            </div>
            <div class="ob-body">
              <div class="row-between">
                <span class="section-kicker" style="margin:0;">${escapeHtml(slide.kicker)}</span>
                <button type="button" class="btn-ghost" id="btn-ob-skip">${t(state.lang, 'skip')}</button>
              </div>
              <h1 style="margin-top:0.5rem;">${escapeHtml(slide.title)}</h1>
              <p class="subtitle">${escapeHtml(slide.body)}</p>

              <div class="ob-dots" role="tablist" aria-label="Onboarding steps">
                ${slides.map((s, i) => `
                  <button type="button" class="ob-dot" role="tab" data-slide="${i}" aria-selected="${i === state.slideIndex}" aria-label="${escapeHtml(s.kicker)}"></button>
                `).join('')}
              </div>

              <div class="flow-bottom">
                <div class="ob-actions">
                  <button type="button" class="btn" id="btn-ob-prev" ${state.slideIndex === 0 ? 'disabled' : ''}>
                    ${icon(state.lang === 'ur' ? 'chevron-right' : 'chevron-left', 18)} ${t(state.lang, 'back')}
                  </button>
                  <button type="button" class="btn btn-primary" id="btn-ob-next">
                    ${isLast ? t(state.lang, 'obFinish') : t(state.lang, 'next')}
                    ${icon(state.lang === 'ur' ? 'arrow-left' : 'arrow-right', 18)}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  `;
}

function renderRoleGate() {
  return `
    <main class="stage">
      <div class="split-layout view-enter">
        ${renderShowcase(1)}
        <section class="work-panel work-panel-flow">
          <div class="card flow-card">
            <div class="section-kicker">${t(state.lang, 'roleEyebrow')}</div>
            <h1>${t(state.lang, 'roleTitle')}</h1>
            <p class="subtitle">${t(state.lang, 'roleSubtitle')}</p>

            <button type="button" class="role-primary" id="btn-role-patient">
              <span class="role-icon">${icon('heart-pulse', 22)}</span>
              <span class="role-copy">
                <strong>${t(state.lang, 'needCareTitle')}</strong>
                <span>${t(state.lang, 'needCareDesc')}</span>
                <span class="role-cta-text">
                  ${t(state.lang, 'needCareAction')}
                  ${icon(state.lang === 'ur' ? 'arrow-left' : 'arrow-right', 16)}
                </span>
              </span>
            </button>

            <button type="button" class="role-secondary" id="btn-toggle-pro" aria-expanded="${state.proExpanded}" aria-controls="pro-role-panel">
              <span class="role-icon subtle">${icon('briefcase-medical', 22)}</span>
              <span class="role-copy">
                <strong>${t(state.lang, 'proTitle')}</strong>
                <span>${t(state.lang, 'proDesc')}</span>
                <span class="role-cta-text">
                  ${state.proExpanded ? t(state.lang, 'proCollapse') : t(state.lang, 'proOpen')}
                  ${icon('chevron-down', 16)}
                </span>
              </span>
            </button>

            ${state.proExpanded ? `
              <div class="pro-roles" id="pro-role-panel">
                <button type="button" class="pro-role-row" data-role="doctor">
                  <span class="role-icon subtle">${icon('stethoscope', 20)}</span>
                  <span class="role-copy">
                    <strong>${t(state.lang, 'roleDoctor')}</strong>
                    <small>${t(state.lang, 'roleDoctorDesc')}</small>
                  </span>
                  ${icon(state.lang === 'ur' ? 'chevron-left' : 'chevron-right', 18)}
                </button>
                <button type="button" class="pro-role-row" data-role="nurse">
                  <span class="role-icon subtle">${icon('badge-check', 20)}</span>
                  <span class="role-copy">
                    <strong>${t(state.lang, 'roleNurse')}</strong>
                    <small>${t(state.lang, 'roleNurseDesc')}</small>
                  </span>
                  ${icon(state.lang === 'ur' ? 'chevron-left' : 'chevron-right', 18)}
                </button>
                <button type="button" class="pro-role-row" data-role="admin">
                  <span class="role-icon subtle">${icon('shield-check', 20)}</span>
                  <span class="role-copy">
                    <strong>${t(state.lang, 'roleAdmin')}</strong>
                    <small>${t(state.lang, 'roleAdminDesc')}</small>
                  </span>
                  ${icon(state.lang === 'ur' ? 'chevron-left' : 'chevron-right', 18)}
                </button>
              </div>
            ` : ''}

            <div class="flow-bottom">
              <div class="row-between">
                <button type="button" class="text-link" id="btn-role-lang">${icon('globe', 15)} ${t(state.lang, 'changeLangLink')}</button>
                <button type="button" class="text-link" id="btn-role-intro">${t(state.lang, 'viewOnboarding')}</button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  `;
}

function renderAuthScreen() {
  const role = state.selectedRole;
  const isAdmin = role === 'admin';
  const adminExists = hasAdminAccount();
  const isSetup = isAdmin && !adminExists;
  const mode = isSetup ? 'admin-setup' : isAdmin ? 'signin' : state.authMode;
  const titleKey = isSetup
    ? 'adminSetupTitle'
    : role === 'doctor'
      ? 'doctorAuthTitle'
      : role === 'nurse'
        ? 'nurseAuthTitle'
        : isAdmin
          ? 'adminAuthTitle'
          : 'patientAuthTitle';

  const subtitle = isSetup
    ? t(state.lang, 'adminSetupSubtitle')
    : isAdmin
      ? t(state.lang, 'adminLoginSubtitle')
      : mode === 'signup'
        ? t(state.lang, 'authSubtitleNew')
        : t(state.lang, 'authSubtitleExisting');

  const pinType = state.showPin ? 'text' : 'password';
  const pillShift = state.lang === 'ur' ? (mode === 'signup' ? '-100%' : '0%') : (mode === 'signup' ? '100%' : '0%');

  return `
    <main class="stage">
      <div class="split-layout view-enter">
        ${renderShowcase(isAdmin ? 2 : role === 'patient' ? 0 : 1)}
        <section class="work-panel">
          <div class="card">
            <button type="button" class="text-link" id="btn-auth-back" style="margin-bottom:0.5rem;">
              ${icon(state.lang === 'ur' ? 'arrow-right' : 'arrow-left', 16)} ${t(state.lang, 'switchRole')}
            </button>

            <div class="section-kicker">${roleLabel(state.lang, role)}</div>
            <h1>${t(state.lang, titleKey)}</h1>
            <p class="subtitle">${subtitle}</p>

            ${!isAdmin ? `
              <div class="segmented" role="tablist" aria-label="Account mode">
                <span class="segmented-pill" style="transform:translateX(${pillShift});"></span>
                <button type="button" role="tab" id="tab-signin" aria-selected="${mode === 'signin'}">${t(state.lang, 'signIn')}</button>
                <button type="button" role="tab" id="tab-signup" aria-selected="${mode === 'signup'}">${t(state.lang, 'createAccount')}</button>
              </div>
            ` : ''}

            <form class="form-stack" id="auth-form" novalidate data-mode="${mode}">
              ${mode === 'signup' || mode === 'admin-setup' ? `
                <div class="field">
                  <label for="f-name">${t(state.lang, 'nameLabel')}</label>
                  <div class="input-wrap">
                    <span class="lead-icon">${icon('user', 18)}</span>
                    <input id="f-name" name="name" type="text" autocomplete="name" placeholder="${t(state.lang, 'namePlaceholder')}" required>
                  </div>
                </div>
              ` : ''}

              <div class="field">
                <label for="f-phone">${t(state.lang, 'phoneLabel')}</label>
                <div class="input-wrap">
                  <span class="lead-icon">${icon('phone', 18)}</span>
                  <input id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="${t(state.lang, 'phonePlaceholder')}" dir="ltr" required>
                </div>
              </div>

              ${mode === 'signup' || mode === 'admin-setup' ? `
                <div class="field">
                  <label for="f-email">${t(state.lang, 'emailLabel')}</label>
                  <div class="input-wrap">
                    <span class="lead-icon">${icon('mail', 18)}</span>
                    <input id="f-email" name="email" type="email" autocomplete="email" placeholder="${t(state.lang, 'emailPlaceholder')}" dir="ltr" required>
                  </div>
                </div>
                <div class="field">
                  <label for="f-city">${t(state.lang, 'cityLabel')}</label>
                  <div class="input-wrap">
                    <span class="lead-icon">${icon('map-pin', 18)}</span>
                    <select id="f-city" name="city">
                      ${PAKISTAN_CITIES.map((c) => `<option value="${c}">${c}</option>`).join('')}
                    </select>
                  </div>
                </div>
              ` : ''}

              <div class="field">
                <label for="f-pin">${t(state.lang, 'pinLabel')}</label>
                <div class="input-wrap">
                  <span class="lead-icon">${icon('lock', 18)}</span>
                  <input id="f-pin" name="pin" class="has-trail tabular" type="${pinType}" inputmode="numeric" maxlength="6" autocomplete="${mode === 'signin' ? 'current-password' : 'new-password'}" placeholder="${t(state.lang, 'pinPlaceholder')}" dir="ltr" required>
                  <button type="button" class="input-trail" id="btn-toggle-pin" aria-label="${state.showPin ? t(state.lang, 'hidePin') : t(state.lang, 'showPin')}">
                    ${icon(state.showPin ? 'eye-off' : 'eye', 18)}
                  </button>
                </div>
              </div>

              ${mode === 'signup' || mode === 'admin-setup' ? `
                <div class="field">
                  <label for="f-pin-confirm">${t(state.lang, 'pinConfirmLabel')}</label>
                  <div class="input-wrap">
                    <span class="lead-icon">${icon('key-round', 18)}</span>
                    <input id="f-pin-confirm" name="pinConfirm" class="tabular" type="${pinType}" inputmode="numeric" maxlength="6" autocomplete="new-password" placeholder="${t(state.lang, 'pinConfirmPlaceholder')}" dir="ltr" required>
                  </div>
                </div>
              ` : ''}

              ${state.formError ? `
                <div class="form-error" role="alert">
                  ${icon('alert-circle', 18)}
                  <span>${escapeHtml(state.formError)}</span>
                </div>
              ` : ''}

              <button type="submit" class="btn btn-primary btn-block">
                ${mode === 'admin-setup' ? t(state.lang, 'submitAdminSetup') : mode === 'signup' ? t(state.lang, 'submitCreate') : t(state.lang, 'submitSignIn')}
                ${icon(state.lang === 'ur' ? 'arrow-left' : 'arrow-right', 18)}
              </button>

              ${mode === 'signin' ? `
                <div style="text-align:center;">
                  <button type="button" class="text-link" id="btn-go-recovery">${t(state.lang, 'forgotPin')}</button>
                </div>
              ` : ''}
            </form>

            ${!isAdmin ? `
              <div class="info-note ${role === 'patient' ? '' : 'notice-warm'}">
                ${icon('shield-check', 18)}
                <span>${role === 'patient' ? t(state.lang, 'patientFreeNote') : t(state.lang, 'proFeeNote')}</span>
              </div>
            ` : ''}
          </div>
        </section>
      </div>
    </main>
  `;
}

function renderOtpScreen() {
  const pending = state.pendingSignup;
  if (!pending) return renderAuthScreen();
  return `
    <main class="stage">
      <div class="split-layout view-enter">
        ${renderShowcase(2)}
        <section class="work-panel">
          <div class="card">
            <button type="button" class="text-link" id="btn-otp-back" style="margin-bottom:0.5rem;">
              ${icon(state.lang === 'ur' ? 'arrow-right' : 'arrow-left', 16)} ${t(state.lang, 'otpChangePhone')}
            </button>

            <div class="section-kicker">${roleLabel(state.lang, pending.role)}</div>
            <h1>${t(state.lang, 'otpTitle')}</h1>
            <p class="subtitle">${t(state.lang, 'otpSubtitle')} <strong class="tabular" dir="ltr">${escapeHtml(pending.displayPhone)}</strong></p>

            <div class="demo-otp-box" role="note">
              <strong style="font-size:0.875rem;color:var(--ink);">${t(state.lang, 'otpDemoNoticeTitle')}</strong>
              <p style="font-size:0.84375rem;">${t(state.lang, 'otpDemoNoticeBody')}</p>
              <div class="demo-otp-row">
                <span class="demo-otp-code" id="demo-otp-value">${escapeHtml(state.otpRecord?.code || '')}</span>
                <button type="button" class="btn" id="btn-fill-otp" style="min-height:40px;padding:0 14px;font-size:0.875rem;">
                  ${t(state.lang, 'otpCopyCode')}
                </button>
              </div>
            </div>

            <form class="form-stack" id="otp-form" novalidate>
              <div class="otp-grid" role="group" aria-label="OTP digits">
                ${[0, 1, 2, 3, 4, 5].map((idx) => `
                  <input class="otp-cell" type="text" inputmode="numeric" maxlength="1" data-otp-idx="${idx}" aria-label="Digit ${idx + 1}" autocomplete="one-time-code">
                `).join('')}
              </div>

              ${state.formError ? `
                <div class="form-error" role="alert">
                  ${icon('alert-circle', 18)}
                  <span>${escapeHtml(state.formError)}</span>
                </div>
              ` : ''}

              <button type="submit" class="btn btn-primary btn-block">
                ${t(state.lang, 'otpVerifyBtn')} ${icon('check', 18)}
              </button>

              <div class="row-between">
                <span id="otp-timer-label" style="font-size:0.84375rem;color:var(--muted);" class="tabular">
                  ${state.otpSecondsLeft > 0 ? `${t(state.lang, 'otpResendIn')} ${state.otpSecondsLeft}${t(state.lang, 'otpSeconds')}` : ''}
                </span>
                <button type="button" class="text-link" id="btn-resend-otp" ${state.otpSecondsLeft > 0 ? 'disabled' : ''}>
                  ${icon('refresh-cw', 15)} ${t(state.lang, 'otpResend')}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </main>
  `;
}

function renderRecoveryScreen() {
  return `
    <main class="stage">
      <div class="split-layout view-enter">
        ${renderShowcase(2)}
        <section class="work-panel">
          <div class="card">
            <button type="button" class="text-link" id="btn-rec-back" style="margin-bottom:0.5rem;">
              ${icon(state.lang === 'ur' ? 'arrow-right' : 'arrow-left', 16)} ${t(state.lang, 'backToSignIn')}
            </button>
            <h1>${t(state.lang, 'recoveryTitle')}</h1>
            <p class="subtitle">${t(state.lang, 'recoverySubtitle')}</p>

            ${state.recoverySuccess ? `
              <div class="info-note" style="background:var(--ok-soft);color:var(--ok-text);">
                ${icon('check-circle', 18)}
                <span>${t(state.lang, 'recoverySuccess')}</span>
              </div>
              <button type="button" class="btn btn-primary btn-block" id="btn-rec-done" style="margin-top:1.25rem;">
                ${t(state.lang, 'backToSignIn')}
              </button>
            ` : `
              <form class="form-stack" id="recovery-form" novalidate>
                <div class="field">
                  <label for="r-phone">${t(state.lang, 'phoneLabel')}</label>
                  <div class="input-wrap">
                    <span class="lead-icon">${icon('phone', 18)}</span>
                    <input id="r-phone" name="phone" type="tel" inputmode="tel" placeholder="${t(state.lang, 'phonePlaceholder')}" dir="ltr" required>
                  </div>
                </div>
                <div class="field">
                  <label for="r-email">${t(state.lang, 'emailLabel')}</label>
                  <div class="input-wrap">
                    <span class="lead-icon">${icon('mail', 18)}</span>
                    <input id="r-email" name="email" type="email" placeholder="${t(state.lang, 'emailPlaceholder')}" dir="ltr" required>
                  </div>
                </div>
                <div class="field">
                  <label for="r-code">${t(state.lang, 'recoveryCodeLabel')}</label>
                  <div class="input-wrap">
                    <span class="lead-icon">${icon('key-round', 18)}</span>
                    <input id="r-code" name="code" type="text" placeholder="${t(state.lang, 'recoveryCodePlaceholder')}" dir="ltr" style="text-transform:uppercase;" required>
                  </div>
                </div>
                <div class="field">
                  <label for="r-pin">${t(state.lang, 'newPinLabel')}</label>
                  <div class="input-wrap">
                    <span class="lead-icon">${icon('lock', 18)}</span>
                    <input id="r-pin" name="pin" class="tabular" type="password" inputmode="numeric" maxlength="6" placeholder="${t(state.lang, 'pinPlaceholder')}" dir="ltr" required>
                  </div>
                </div>
                ${state.formError ? `
                  <div class="form-error" role="alert">
                    ${icon('alert-circle', 18)}
                    <span>${escapeHtml(state.formError)}</span>
                  </div>
                ` : ''}
                <button type="submit" class="btn btn-primary btn-block">${t(state.lang, 'recoverySubmit')}</button>
              </form>
            `}
          </div>
        </section>
      </div>
    </main>
  `;
}

function renderHomeScreen() {
  const user = findUserById(state.activeUserId);
  if (!user) {
    clearSession();
    state.activeUserId = null;
    state.screen = 'role';
    return renderRoleGate();
  }
  const counts = computeDashboardCounts(getUsers());
  const storage = getStorageReadyState();
  const statusText = user.status === 'pending' ? t(state.lang, 'statusPending') : t(state.lang, 'statusActive');
  const roadmap = t(state.lang, 'phaseItems')[user.role] || [];

  return `
    <main class="stage">
      <div class="dash-wrap view-enter">
        <section class="dash-hero">
          <div>
            <div class="section-kicker">${t(state.lang, 'signedInAs')} · ${roleLabel(state.lang, user.role)}</div>
            <h1>${escapeHtml(user.name)}</h1>
            <div class="meta-line">
              <span>${statusText}</span>
              <span aria-hidden="true">·</span>
              <span class="tabular" dir="ltr">${escapeHtml(maskPhone(user.phone))}</span>
              <span aria-hidden="true">·</span>
              <span>${escapeHtml(user.city)}</span>
            </div>
          </div>
          <div class="dash-hero-actions">
            <button type="button" class="btn" id="btn-edit-profile">${icon('sliders-horizontal', 17)} ${t(state.lang, 'editProfile')}</button>
            <button type="button" class="btn btn-danger" id="btn-signout-open">${icon('log-out', 17)} ${t(state.lang, 'signOut')}</button>
          </div>
        </section>

        ${user.role === 'patient' ? renderPatientPortalHtml(user, state.lang) : ''}
        ${user.role === 'doctor' || user.role === 'nurse' ? renderProviderPortalHtml(user, state.lang) : ''}

        ${user.role === 'admin' ? `
          <section class="card" aria-label="${t(state.lang, 'localMetricsTitle')}">
            <div class="row-between">
              <h2>${t(state.lang, 'localMetricsTitle')}</h2>
              <span style="font-size:0.8125rem;color:var(--muted);">${t(state.lang, 'offlineNotice')}</span>
            </div>
            <div class="stats-row">
              <div class="stat-cell">
                <div class="stat-value">${counts.total}</div>
                <div class="stat-label">${t(state.lang, 'metricTotal')}</div>
              </div>
              <div class="stat-cell">
                <div class="stat-value">${counts.patients}</div>
                <div class="stat-label">${t(state.lang, 'metricPatients')}</div>
              </div>
              <div class="stat-cell">
                <div class="stat-value">${counts.doctors}</div>
                <div class="stat-label">${t(state.lang, 'metricDoctors')}</div>
              </div>
              <div class="stat-cell">
                <div class="stat-value">${counts.nurses}</div>
                <div class="stat-label">${t(state.lang, 'metricNurses')}</div>
              </div>
              <div class="stat-cell">
                <div class="stat-value">${counts.admins}</div>
                <div class="stat-label">${t(state.lang, 'metricAdmins')}</div>
              </div>
              <div class="stat-cell">
                <div class="stat-value">${counts.pendingApprovals}</div>
                <div class="stat-label">${t(state.lang, 'metricPending')}</div>
              </div>
            </div>
          </section>
        ` : ''}

        ${user.role === 'admin' ? `<div class="dash-grid">
          <section class="card">
            <h2>${t(state.lang, 'phaseRoadmapTitle')}</h2>
            <ul class="roadmap-list">
              ${roadmap.map((item) => `
                <li class="roadmap-item">
                  <span class="roadmap-main">
                    ${icon(item.done ? 'check-circle' : 'clock', 19, item.done ? 'check-draw' : '')}
                    <span>${escapeHtml(item.label)}</span>
                  </span>
                  <span class="roadmap-status ${item.done ? 'done' : ''}">${escapeHtml(item.status)}</span>
                </li>
              `).join('')}
            </ul>
          </section>

          <div style="display:grid;gap:1.25rem;align-content:start;">
            <section class="card">
              <h2>${t(state.lang, 'accountSummary')}</h2>
              <div class="kv-list">
                <div class="kv-row">
                  <span class="kv-key">${t(state.lang, 'profileName')}</span>
                  <span class="kv-val">${escapeHtml(user.name)}</span>
                </div>
                <div class="kv-row">
                  <span class="kv-key">${t(state.lang, 'profileRole')}</span>
                  <span class="kv-val">${roleLabel(state.lang, user.role)}</span>
                </div>
                <div class="kv-row">
                  <span class="kv-key">${t(state.lang, 'profilePhone')}</span>
                  <span class="kv-val tabular" dir="ltr">${escapeHtml(maskPhone(user.phone))}</span>
                </div>
                <div class="kv-row">
                  <span class="kv-key">${t(state.lang, 'profileEmail')}</span>
                  <span class="kv-val" dir="ltr">${escapeHtml(maskEmail(user.email))}</span>
                </div>
                <div class="kv-row">
                  <span class="kv-key">${t(state.lang, 'profileCity')}</span>
                  <span class="kv-val">${escapeHtml(user.city)}</span>
                </div>
              </div>
            </section>

            <section class="card">
              <h2>${t(state.lang, 'recoveryCardTitle')}</h2>
              <p class="subtitle">${t(state.lang, 'recoveryCardBody')}</p>
              <div class="recovery-code-display">
                <code id="saved-recovery-code">${escapeHtml(user.recoveryCode)}</code>
                <button type="button" class="btn-icon" id="btn-copy-recovery" aria-label="Copy recovery code">
                  ${icon('copy', 17)}
                </button>
              </div>
              <button type="button" class="text-link" id="btn-regen-recovery" style="margin-top:0.75rem;">
                ${icon('refresh-cw', 15)} ${t(state.lang, 'regenerateCode')}
              </button>
            </section>

            <section class="card">
              <h3>${t(state.lang, 'storageTitle')}</h3>
              <div class="kv-list">
                <div class="kv-row">
                  <span class="kv-key">localStorage</span>
                  <span class="kv-val" style="color:${storage.localStorage ? 'var(--ok-text)' : 'var(--err-text)'};">
                    ${storage.localStorage ? t(state.lang, 'storageReady') : t(state.lang, 'storageUnavailable')}
                  </span>
                </div>
                <div class="kv-row">
                  <span class="kv-key">IndexedDB (Phase 2–4 media)</span>
                  <span class="kv-val" style="color:${storage.indexedDB ? 'var(--ok-text)' : 'var(--err-text)'};">
                    ${storage.indexedDB ? t(state.lang, 'storageReady') : t(state.lang, 'storageUnavailable')}
                  </span>
                </div>
              </div>
            </section>
          </div>
        </div>` : ''}
      </div>
    </main>
  `;
}

function renderModal() {
  if (!state.modal) {
    modalRoot.innerHTML = '';
    return;
  }

  let bodyHtml = '';
  let title = '';

  if (state.modal === 'guide') {
    title = t(state.lang, 'guideTitle');
    bodyHtml = `<div class="modal-sections">
      ${t(state.lang, 'guideSections').map((s) => `
        <div class="modal-section">
          <h3>${escapeHtml(s.title)}</h3>
          <p>${escapeHtml(s.body)}</p>
        </div>
      `).join('')}
    </div>`;
  } else if (state.modal === 'fonts') {
    ensureAllFontsLoaded();
    const isUr = state.lang === 'ur';
    const activeEn = resolveFontEn(state.fontEn);
    const activeUr = resolveFontUr(state.fontUr);
    title = isUr ? 'فونٹ اور سائز' : 'Fonts & size';
    bodyHtml = `
      <div class="modal-sections">
        <div class="font-preview-box">
          <div dir="ltr" style="text-align:left;">
            <strong style="display:block;font-size:1.1rem;color:var(--ink);font-family:${activeEn.displayFamily};">Home care, verified.</strong>
            <span style="display:block;font-size:0.78rem;color:var(--muted);margin-top:2px;font-family:${activeEn.bodyFamily};">Doctors, nurses &amp; Health Passport on one calm platform.</span>
          </div>
          <div class="font-preview-sep" dir="rtl" style="text-align:right;">
            <strong style="display:block;font-size:1.1rem;color:var(--ink);font-family:${activeUr.displayFamily};line-height:${activeUr.isCalligraphic ? '1.95' : '1.4'};">گھر پر معیاری دیکھ بھال</strong>
            <span style="display:block;font-size:0.78rem;color:var(--muted);margin-top:2px;font-family:${activeUr.uiFamily};line-height:1.7;">ڈاکٹرز، نرسز اور ہیلتھ ریکارڈ ایک صاف پلیٹ فارم پر۔</span>
          </div>
        </div>

        <div>
          <div class="font-group-label">${isUr ? 'ٹیکسٹ سائز' : 'Text size'}</div>
          <div class="font-scale-row">
            ${FONT_SCALES.map((sc) => `
              <button type="button" class="font-scale-btn" data-font-scale="${sc.id}" aria-pressed="${state.fontScale === sc.id}">
                ${isUr ? sc.labelUr : sc.label}
              </button>
            `).join('')}
          </div>
        </div>

        <div>
          <div class="font-group-label">${isUr ? 'انگلش فونٹس' : 'English fonts'}</div>
          <div class="font-option-list">
            ${EN_FONTS.map((f) => `
              <button type="button" class="font-option-btn" dir="ltr" data-font-en="${f.id}" aria-pressed="${state.fontEn === f.id}">
                <span>
                  <span class="font-option-title" style="font-family:${f.displayFamily};">${escapeHtml(f.label)}</span>
                  <span class="font-option-meta" style="font-family:${f.bodyFamily};">${escapeHtml(f.meta)}</span>
                </span>
                ${state.fontEn === f.id ? icon('check', 16) : ''}
              </button>
            `).join('')}
          </div>
        </div>

        <div>
          <div class="font-group-label">${isUr ? 'اردو فونٹس' : 'Urdu fonts'}</div>
          <div class="font-option-list">
            ${UR_FONTS.map((f) => `
              <button type="button" class="font-option-btn" data-font-ur="${f.id}" aria-pressed="${state.fontUr === f.id}">
                <span style="text-align:start;">
                  <span class="font-option-title" dir="rtl" style="font-family:${f.displayFamily};line-height:${f.isCalligraphic ? '1.9' : '1.4'};">${escapeHtml(f.labelUr)}</span>
                  <span class="font-option-meta" dir="ltr" style="font-family:var(--font-body-en);">${escapeHtml(f.label)}</span>
                </span>
                ${state.fontUr === f.id ? icon('check', 16) : ''}
              </button>
            `).join('')}
          </div>
        </div>

        <div class="row-between" style="padding-top:0.25rem;">
          <button type="button" class="btn" id="btn-font-reset">${icon('rotate-ccw', 15)} ${isUr ? 'ڈیفالٹ' : 'Reset'}</button>
          <button type="button" class="btn btn-primary" id="btn-modal-done" style="flex:1;">${isUr ? 'مکمل' : 'Done'}</button>
        </div>
      </div>
    `;
  } else if (state.modal === 'policy') {
    title = t(state.lang, 'policyTitle');
    bodyHtml = `<div class="modal-sections">
      ${t(state.lang, 'policySections').map((s) => `
        <div class="modal-section">
          <h3>${escapeHtml(s.title)}</h3>
          <p>${escapeHtml(s.body)}</p>
        </div>
      `).join('')}
    </div>`;
  } else if (state.modal === 'edit-profile') {
    const user = findUserById(state.activeUserId);
    title = t(state.lang, 'editProfile');
    bodyHtml = `
      <form class="form-stack" id="profile-form" novalidate>
        <div class="field">
          <label for="p-name">${t(state.lang, 'nameLabel')}</label>
          <input class="input-plain" id="p-name" name="name" type="text" value="${escapeHtml(user?.name || '')}" required>
        </div>
        <div class="field">
          <label for="p-email">${t(state.lang, 'emailLabel')}</label>
          <input class="input-plain" id="p-email" name="email" type="email" dir="ltr" value="${escapeHtml(user?.email || '')}" required>
        </div>
        <div class="field">
          <label for="p-city">${t(state.lang, 'cityLabel')}</label>
          <select class="input-plain" id="p-city" name="city">
            ${PAKISTAN_CITIES.map((c) => `<option value="${c}" ${user?.city === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <div id="profile-err"></div>
        <div class="row-between" style="justify-content:flex-end;">
          <button type="button" class="btn" id="btn-modal-cancel">${t(state.lang, 'cancel')}</button>
          <button type="submit" class="btn btn-primary">${t(state.lang, 'save')}</button>
        </div>
      </form>
    `;
  } else if (state.modal === 'signout') {
    title = t(state.lang, 'signOutConfirmTitle');
    bodyHtml = `
      <div class="modal-sections">
        <p>${t(state.lang, 'signOutConfirmBody')}</p>
        <div class="row-between" style="justify-content:flex-end;margin-top:0.5rem;">
          <button type="button" class="btn" id="btn-modal-cancel">${t(state.lang, 'cancel')}</button>
          <button type="button" class="btn btn-danger" id="btn-confirm-signout">${t(state.lang, 'confirmSignOut')}</button>
        </div>
      </div>
    `;
  }

  modalRoot.innerHTML = `
    <div class="modal-backdrop" id="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-sheet">
        <div class="modal-head">
          <h2 id="modal-title">${escapeHtml(title)}</h2>
          <button type="button" class="btn-icon" id="btn-modal-close" aria-label="${t(state.lang, 'close')}">
            ${icon('x', 18)}
          </button>
        </div>
        ${bodyHtml}
      </div>
    </div>
  `;

  document.getElementById('btn-modal-close')?.addEventListener('click', closeModal);
  document.getElementById('btn-modal-cancel')?.addEventListener('click', closeModal);
  document.getElementById('btn-modal-done')?.addEventListener('click', closeModal);
  document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') closeModal();
  });

  document.querySelectorAll('[data-font-scale]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.fontScale = btn.dataset.fontScale;
      savePrefs({ fontScale: state.fontScale });
      applyTypographyAttrs(state.fontEn, state.fontUr, state.fontScale);
      renderModal();
    });
  });
  document.querySelectorAll('[data-font-en]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.fontEn = btn.dataset.fontEn;
      savePrefs({ fontEn: state.fontEn });
      applyTypographyAttrs(state.fontEn, state.fontUr, state.fontScale);
      renderModal();
    });
  });
  document.querySelectorAll('[data-font-ur]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.fontUr = btn.dataset.fontUr;
      savePrefs({ fontUr: state.fontUr });
      applyTypographyAttrs(state.fontEn, state.fontUr, state.fontScale);
      renderModal();
    });
  });
  document.getElementById('btn-font-reset')?.addEventListener('click', () => {
    state.fontEn = DEFAULT_FONT_EN;
    state.fontUr = DEFAULT_FONT_UR;
    state.fontScale = DEFAULT_FONT_SCALE;
    savePrefs({ fontEn: state.fontEn, fontUr: state.fontUr, fontScale: state.fontScale });
    applyTypographyAttrs(state.fontEn, state.fontUr, state.fontScale);
    renderModal();
  });

  document.getElementById('btn-confirm-signout')?.addEventListener('click', () => {
    clearSession();
    state.activeUserId = null;
    closeModal();
    go('role');
  });

  document.getElementById('profile-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const name = String(fd.get('name') || '').trim();
    const emailRes = validateEmail(String(fd.get('email') || ''));
    const city = String(fd.get('city') || 'Islamabad');
    const errEl = document.getElementById('profile-err');
    if (!name) {
      errEl.innerHTML = `<div class="form-error" role="alert">${icon('alert-circle', 18)}<span>${t(state.lang, 'err_name_required')}</span></div>`;
      return;
    }
    if (!emailRes.valid) {
      errEl.innerHTML = `<div class="form-error" role="alert">${icon('alert-circle', 18)}<span>${t(state.lang, 'err_' + emailRes.error)}</span></div>`;
      return;
    }
    updateUser(state.activeUserId, { name, email: emailRes.normalized, city });
    closeModal();
    showToast(t(state.lang, 'profileSaved'));
    render();
  });
}

function openModal(type) {
  state.modal = type;
  renderModal();
}

function closeModal() {
  state.modal = null;
  renderModal();
}

function bindEvents() {
  document.getElementById('btn-brand-home')?.addEventListener('click', () => {
    if (state.activeUserId && findUserById(state.activeUserId)) {
      go('home');
    } else {
      go('role');
    }
  });
  document.getElementById('btn-open-fonts')?.addEventListener('click', () => openModal('fonts'));
  document.getElementById('btn-toggle-lang')?.addEventListener('click', toggleLang);
  document.getElementById('btn-toggle-theme')?.addEventListener('click', toggleThemeWithWipe);
  document.getElementById('btn-footer-guide')?.addEventListener('click', () => openModal('guide'));
  document.getElementById('btn-footer-policy')?.addEventListener('click', () => openModal('policy'));

  // Splash
  document.getElementById('btn-splash-enter')?.addEventListener('click', () => {
    const prefs = getPrefs();
    go(prefs.langChosen ? (prefs.onboardingDone ? 'role' : 'onboarding') : 'language');
  });

  // Language screen
  document.getElementById('pick-en')?.addEventListener('click', () => {
    state.lang = 'en';
    savePrefs({ lang: 'en', langChosen: true });
    applyRootAttrs();
    render();
  });
  document.getElementById('pick-ur')?.addEventListener('click', () => {
    state.lang = 'ur';
    savePrefs({ lang: 'ur', langChosen: true });
    applyRootAttrs();
    render();
  });
  document.getElementById('pick-light')?.addEventListener('click', () => {
    if (state.theme !== 'light') toggleThemeWithWipe();
  });
  document.getElementById('pick-dark')?.addEventListener('click', () => {
    if (state.theme !== 'dark') toggleThemeWithWipe();
  });
  document.getElementById('btn-lang-continue')?.addEventListener('click', () => {
    savePrefs({ langChosen: true });
    state.slideIndex = 0;
    go('onboarding');
  });

  // Onboarding
  document.getElementById('btn-ob-skip')?.addEventListener('click', () => {
    savePrefs({ onboardingDone: true });
    go('role');
  });
  document.getElementById('btn-ob-prev')?.addEventListener('click', () => {
    if (state.slideIndex > 0) {
      state.slideIndex -= 1;
      render();
    }
  });
  document.getElementById('btn-ob-next')?.addEventListener('click', () => {
    if (state.slideIndex < 2) {
      state.slideIndex += 1;
      render();
    } else {
      savePrefs({ onboardingDone: true });
      go('role');
    }
  });
  document.querySelectorAll('.ob-dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      state.slideIndex = Number(dot.dataset.slide) || 0;
      render();
    });
  });

  // Role gate
  document.getElementById('btn-role-patient')?.addEventListener('click', () => {
    state.selectedRole = 'patient';
    state.authMode = 'signin';
    go('auth');
  });
  document.getElementById('btn-toggle-pro')?.addEventListener('click', () => {
    state.proExpanded = !state.proExpanded;
    render();
  });
  document.querySelectorAll('.pro-role-row').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedRole = btn.dataset.role;
      state.authMode = 'signin';
      go('auth');
    });
  });
  document.getElementById('btn-role-lang')?.addEventListener('click', () => go('language'));
  document.getElementById('btn-role-intro')?.addEventListener('click', () => {
    state.slideIndex = 0;
    go('onboarding');
  });

  // Auth
  document.getElementById('btn-auth-back')?.addEventListener('click', () => go('role'));
  document.getElementById('tab-signin')?.addEventListener('click', () => {
    state.authMode = 'signin';
    state.formError = '';
    render();
  });
  document.getElementById('tab-signup')?.addEventListener('click', () => {
    state.authMode = 'signup';
    state.formError = '';
    render();
  });
  document.getElementById('btn-toggle-pin')?.addEventListener('click', () => {
    state.showPin = !state.showPin;
    const pinInput = document.getElementById('f-pin');
    const pinConfirm = document.getElementById('f-pin-confirm');
    if (pinInput) pinInput.type = state.showPin ? 'text' : 'password';
    if (pinConfirm) pinConfirm.type = state.showPin ? 'text' : 'password';
    const btn = document.getElementById('btn-toggle-pin');
    if (btn) {
      btn.setAttribute('aria-label', state.showPin ? t(state.lang, 'hidePin') : t(state.lang, 'showPin'));
      btn.innerHTML = icon(state.showPin ? 'eye-off' : 'eye', 18);
    }
  });
  document.getElementById('btn-go-recovery')?.addEventListener('click', () => go('recovery'));

  document.getElementById('auth-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const mode = form.dataset.mode;
    const fd = new FormData(form);
    const phoneRes = normalizePakPhone(String(fd.get('phone') || ''));
    const pin = String(fd.get('pin') || '').trim();
    const pinRes = validatePin(pin);

    if (!phoneRes.valid) {
      state.formError = t(state.lang, `err_${phoneRes.error}`);
      render();
      return;
    }
    if (!pinRes.valid) {
      state.formError = t(state.lang, `err_${pinRes.error}`);
      render();
      return;
    }

    if (mode === 'signin') {
      const existing = findUserByPhone(phoneRes.normalized);
      if (!existing || existing.role !== state.selectedRole) {
        state.formError = t(state.lang, 'err_login_failed');
        render();
        return;
      }
      const attempt = await hashSecret(pin, existing.salt);
      if (attempt !== existing.pinHash) {
        state.formError = t(state.lang, 'err_login_failed');
        render();
        return;
      }
      setSession(existing.id, existing.role);
      state.activeUserId = existing.id;
      go('home');
      return;
    }

    // Signup or first-time Admin setup
    const name = String(fd.get('name') || '').trim();
    const emailRes = validateEmail(String(fd.get('email') || ''));
    const city = String(fd.get('city') || 'Islamabad');
    const pinConfirm = String(fd.get('pinConfirm') || '').trim();

    if (!name) {
      state.formError = t(state.lang, 'err_name_required');
      render();
      return;
    }
    if (!emailRes.valid) {
      state.formError = t(state.lang, `err_${emailRes.error}`);
      render();
      return;
    }
    if (pin !== pinConfirm) {
      state.formError = t(state.lang, 'err_pin_mismatch');
      render();
      return;
    }
    if (findUserByPhone(phoneRes.normalized)) {
      state.formError = t(state.lang, 'err_phone_exists');
      render();
      return;
    }

    const salt = createSalt();
    const pinHash = await hashSecret(pin, salt);

    if (mode === 'admin-setup') {
      const adminUser = {
        id: `usr_${Date.now()}`,
        role: 'admin',
        status: 'active',
        name,
        phone: phoneRes.normalized,
        displayPhone: phoneRes.display,
        email: emailRes.normalized,
        city,
        salt,
        pinHash,
        recoveryCode: generateRecoveryCode(),
        createdAt: new Date().toISOString(),
      };
      addUser(adminUser);
      setSession(adminUser.id, adminUser.role);
      state.activeUserId = adminUser.id;
      go('home');
      return;
    }

    state.pendingSignup = {
      name,
      phone: phoneRes.normalized,
      displayPhone: phoneRes.display,
      email: emailRes.normalized,
      city,
      role: state.selectedRole,
      salt,
      pinHash,
    };
    issueNewOtp();
    go('otp');
  });

  // OTP screen
  document.getElementById('btn-otp-back')?.addEventListener('click', () => {
    state.authMode = 'signup';
    go('auth');
  });
  const otpInputs = Array.from(document.querySelectorAll('.otp-cell'));
  otpInputs.forEach((input, idx) => {
    input.addEventListener('input', () => {
      input.value = input.value.replace(/\D/g, '').slice(0, 1);
      if (input.value && idx < otpInputs.length - 1) otpInputs[idx + 1].focus();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !input.value && idx > 0) otpInputs[idx - 1].focus();
    });
    input.addEventListener('paste', (e) => {
      e.preventDefault();
      const digits = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6);
      digits.split('').forEach((d, i) => {
        if (otpInputs[i]) otpInputs[i].value = d;
      });
      if (digits.length > 0) otpInputs[Math.min(digits.length, 5)].focus();
    });
  });

  document.getElementById('btn-fill-otp')?.addEventListener('click', () => {
    const code = state.otpRecord?.code || '';
    code.split('').forEach((d, i) => {
      if (otpInputs[i]) otpInputs[i].value = d;
    });
    showToast(t(state.lang, 'otpFilled'));
  });

  document.getElementById('btn-resend-otp')?.addEventListener('click', () => {
    issueNewOtp();
    state.formError = '';
    render();
  });

  document.getElementById('otp-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const entered = otpInputs.map((i) => i.value).join('');
    const result = verifyOtp(state.otpRecord, entered);
    if (!result.valid) {
      state.formError = t(state.lang, `err_${result.error}`);
      render();
      return;
    }
    const p = state.pendingSignup;
    const newUser = {
      id: `usr_${Date.now()}`,
      role: p.role,
      status: p.role === 'patient' ? 'active' : 'pending',
      name: p.name,
      phone: p.phone,
      displayPhone: p.displayPhone,
      email: p.email,
      city: p.city,
      salt: p.salt,
      pinHash: p.pinHash,
      recoveryCode: generateRecoveryCode(),
      createdAt: new Date().toISOString(),
    };
    addUser(newUser);
    setSession(newUser.id, newUser.role);
    state.pendingSignup = null;
    state.otpRecord = null;
    state.activeUserId = newUser.id;
    go('home');
  });

  // Recovery
  document.getElementById('btn-rec-back')?.addEventListener('click', () => go('auth'));
  document.getElementById('btn-rec-done')?.addEventListener('click', () => {
    state.authMode = 'signin';
    go('auth');
  });
  document.getElementById('recovery-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const phoneRes = normalizePakPhone(String(fd.get('phone') || ''));
    const emailRes = validateEmail(String(fd.get('email') || ''));
    const codeNorm = normalizeRecoveryCode(String(fd.get('code') || ''));
    const pin = String(fd.get('pin') || '').trim();
    const pinRes = validatePin(pin);

    if (!phoneRes.valid) {
      state.formError = t(state.lang, `err_${phoneRes.error}`);
      render();
      return;
    }
    if (!emailRes.valid) {
      state.formError = t(state.lang, `err_${emailRes.error}`);
      render();
      return;
    }
    if (!codeNorm) {
      state.formError = t(state.lang, 'err_recovery_required');
      render();
      return;
    }
    if (!pinRes.valid) {
      state.formError = t(state.lang, `err_${pinRes.error}`);
      render();
      return;
    }
    const existing = findUserByPhone(phoneRes.normalized);
    if (
      !existing ||
      existing.email.toLowerCase() !== emailRes.normalized ||
      normalizeRecoveryCode(existing.recoveryCode) !== codeNorm
    ) {
      state.formError = t(state.lang, 'err_recovery_failed');
      render();
      return;
    }
    const salt = createSalt();
    const pinHash = await hashSecret(pin, salt);
    updateUser(existing.id, { salt, pinHash });
    state.formError = '';
    state.recoverySuccess = true;
    render();
  });

  // Home screen actions
  document.getElementById('btn-edit-profile')?.addEventListener('click', () => openModal('edit-profile'));
  document.getElementById('btn-signout-open')?.addEventListener('click', () => openModal('signout'));
  document.getElementById('btn-copy-recovery')?.addEventListener('click', async () => {
    const code = document.getElementById('saved-recovery-code')?.textContent || '';
    try {
      await navigator.clipboard.writeText(code);
      showToast(t(state.lang, 'codeCopied'));
    } catch {
      showToast(code);
    }
  });
  document.getElementById('btn-regen-recovery')?.addEventListener('click', () => {
    const nextCode = generateRecoveryCode();
    updateUser(state.activeUserId, { recoveryCode: nextCode });
    showToast(t(state.lang, 'codeRegenerated'));
    render();
  });

  if (state.screen === 'home') {
    const activeUser = findUserById(state.activeUserId);
    if (activeUser?.role === 'patient') {
      bindPatientPortalEvents(activeUser, state.lang, { rerender: render, toast: showToast });
    } else if (activeUser?.role === 'doctor' || activeUser?.role === 'nurse') {
      bindProviderPortalEvents(activeUser, state.lang, { rerender: render, toast: showToast });
    }
  }
}

function render() {
  let screenHtml = '';
  switch (state.screen) {
    case 'splash':
      screenHtml = renderSplash();
      break;
    case 'language':
      screenHtml = renderLanguageScreen();
      break;
    case 'onboarding':
      screenHtml = renderOnboarding();
      break;
    case 'role':
      screenHtml = renderRoleGate();
      break;
    case 'auth':
      screenHtml = renderAuthScreen();
      break;
    case 'otp':
      screenHtml = renderOtpScreen();
      break;
    case 'recovery':
      screenHtml = renderRecoveryScreen();
      break;
    case 'home':
      screenHtml = renderHomeScreen();
      break;
    default:
      screenHtml = renderRoleGate();
  }

  appEl.innerHTML = `${renderTopBar()}${screenHtml}${renderFooter()}`;
  renderModal();
  bindEvents();
}

function init() {
  const prefs = getPrefs();
  state.lang = prefs.lang === 'ur' ? 'ur' : 'en';
  state.theme = prefs.theme === 'dark' ? 'dark' : 'light';
  state.fontEn = prefs.fontEn || DEFAULT_FONT_EN;
  state.fontUr = prefs.fontUr || DEFAULT_FONT_UR;
  state.fontScale = prefs.fontScale || DEFAULT_FONT_SCALE;
  applyRootAttrs();
  applyTypographyAttrs(state.fontEn, state.fontUr, state.fontScale);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.modal) closeModal();
  });

  const session = getSession();
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';

  if (session?.userId && findUserById(session.userId)) {
    state.activeUserId = session.userId;
    state.screen = 'home';
    render();
    return;
  }

  if (autostart) {
    state.screen = 'role';
    render();
    return;
  }

  state.screen = 'splash';
  render();

  // Gentle auto-advance from splash into language picker / onboarding / role gate
  splashTimer = setTimeout(() => {
    if (state.screen !== 'splash') return;
    const latest = getPrefs();
    go(latest.langChosen ? (latest.onboardingDone ? 'role' : 'onboarding') : 'language');
  }, 1500);
}

init();

// Clean up timers on unload
window.addEventListener('beforeunload', clearTimers);
