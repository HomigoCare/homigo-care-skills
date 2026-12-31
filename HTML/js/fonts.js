// Shared English & Urdu font pairings and text-size controls for HOMIGO CARE (HTML)

export const DEFAULT_FONT_EN = 'clinical';
export const DEFAULT_FONT_UR = 'nastaliq';
export const DEFAULT_FONT_SCALE = 'md';

export const EN_FONTS = [
  {
    id: 'clinical',
    label: 'Manrope + IBM Plex',
    meta: 'Clinical & crisp',
    displayFamily: "'Manrope', system-ui, sans-serif",
    bodyFamily: "'IBM Plex Sans', system-ui, sans-serif",
    googleSpec: ['Manrope:wght@500;600;700;800', 'IBM+Plex+Sans:wght@400;500;600;700'],
    bundled: true,
  },
  {
    id: 'modern',
    label: 'Outfit + Inter',
    meta: 'Modern geometric',
    displayFamily: "'Outfit', system-ui, sans-serif",
    bodyFamily: "'Inter', system-ui, sans-serif",
    googleSpec: ['Outfit:wght@500;600;700;800', 'Inter:wght@400;500;600;700'],
  },
  {
    id: 'precision',
    label: 'Sora + Work Sans',
    meta: 'Digital health',
    displayFamily: "'Sora', system-ui, sans-serif",
    bodyFamily: "'Work Sans', system-ui, sans-serif",
    googleSpec: ['Sora:wght@500;600;700;800', 'Work+Sans:wght@400;500;600;700'],
  },
  {
    id: 'warm',
    label: 'Poppins + Nunito',
    meta: 'Friendly care',
    displayFamily: "'Poppins', system-ui, sans-serif",
    bodyFamily: "'Nunito Sans', system-ui, sans-serif",
    googleSpec: ['Poppins:wght@500;600;700', 'Nunito+Sans:wght@400;500;600;700'],
  },
  {
    id: 'editorial',
    label: 'Montserrat + DM Sans',
    meta: 'Bold editorial',
    displayFamily: "'Montserrat', system-ui, sans-serif",
    bodyFamily: "'DM Sans', system-ui, sans-serif",
    googleSpec: ['Montserrat:wght@600;700;800', 'DM+Sans:wght@400;500;600;700'],
  },
];

export const UR_FONTS = [
  {
    id: 'nastaliq',
    label: 'Noto Nastaliq',
    labelUr: 'نستعلیق کلاسک',
    displayFamily: "'Noto Nastaliq Urdu', 'IBM Plex Sans Arabic', system-ui, sans-serif",
    uiFamily: "'IBM Plex Sans Arabic', system-ui, sans-serif",
    isCalligraphic: true,
    googleSpec: ['Noto+Nastaliq+Urdu:wght@400;500;600;700', 'IBM+Plex+Sans+Arabic:wght@400;500;600;700'],
    bundled: true,
  },
  {
    id: 'gulzar',
    label: 'Gulzar',
    labelUr: 'گلزار نستعلیق',
    displayFamily: "'Gulzar', 'IBM Plex Sans Arabic', system-ui, sans-serif",
    uiFamily: "'IBM Plex Sans Arabic', system-ui, sans-serif",
    isCalligraphic: true,
    googleSpec: ['Gulzar', 'IBM+Plex+Sans+Arabic:wght@400;500;600;700'],
  },
  {
    id: 'plex',
    label: 'IBM Plex Arabic',
    labelUr: 'آئی بی ایم پلیکس',
    displayFamily: "'IBM Plex Sans Arabic', system-ui, sans-serif",
    uiFamily: "'IBM Plex Sans Arabic', system-ui, sans-serif",
    isCalligraphic: false,
    googleSpec: ['IBM+Plex+Sans+Arabic:wght@400;500;600;700'],
    bundled: true,
  },
  {
    id: 'cairo',
    label: 'Cairo',
    labelUr: 'قاہرہ (جدید)',
    displayFamily: "'Cairo', system-ui, sans-serif",
    uiFamily: "'Cairo', system-ui, sans-serif",
    isCalligraphic: false,
    googleSpec: ['Cairo:wght@400;500;600;700;800'],
  },
  {
    id: 'vazirmatn',
    label: 'Vazirmatn',
    labelUr: 'وزیر متن',
    displayFamily: "'Vazirmatn', system-ui, sans-serif",
    uiFamily: "'Vazirmatn', system-ui, sans-serif",
    isCalligraphic: false,
    googleSpec: ['Vazirmatn:wght@400;500;600;700'],
  },
  {
    id: 'naskh',
    label: 'Noto Naskh',
    labelUr: 'نسخ ریڈ ایبل',
    displayFamily: "'Noto Naskh Arabic', system-ui, sans-serif",
    uiFamily: "'Noto Naskh Arabic', system-ui, sans-serif",
    isCalligraphic: false,
    googleSpec: ['Noto+Naskh+Arabic:wght@400;500;600;700'],
  },
];

export const FONT_SCALES = [
  { id: 'sm', label: 'Small', labelUr: 'چھوٹا', rootPercent: 93 },
  { id: 'md', label: 'Default', labelUr: 'نارمل', rootPercent: 100 },
  { id: 'lg', label: 'Large', labelUr: 'بڑا', rootPercent: 108 },
];

export function resolveFontEn(id) {
  return EN_FONTS.find((f) => f.id === id) || EN_FONTS[0];
}

export function resolveFontUr(id) {
  return UR_FONTS.find((f) => f.id === id) || UR_FONTS[0];
}

export function resolveFontScale(id) {
  return FONT_SCALES.find((s) => s.id === id) || FONT_SCALES[1];
}

export function loadStylesheetOnce(id, href) {
  if (!href || document.getElementById(id)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = href;
  document.head.appendChild(link);
}

export function buildGoogleFontsUrl(specs) {
  const unique = Array.from(new Set(specs.filter(Boolean)));
  if (!unique.length) return '';
  return `https://fonts.googleapis.com/css2?${unique.map((s) => `family=${s}`).join('&')}&display=swap`;
}

export function ensureFontLoaded(fontObj) {
  if (!fontObj || fontObj.bundled) return;
  loadStylesheetOnce(`homigo-font-${fontObj.id}`, buildGoogleFontsUrl(fontObj.googleSpec));
}

export function ensureAllFontsLoaded() {
  const specs = [];
  EN_FONTS.forEach((f) => { if (!f.bundled) specs.push(...f.googleSpec); });
  UR_FONTS.forEach((f) => { if (!f.bundled) specs.push(...f.googleSpec); });
  loadStylesheetOnce('homigo-fonts-extra', buildGoogleFontsUrl(specs));
}

export function applyTypographyAttrs(fontEnId, fontUrId, scaleId) {
  const en = resolveFontEn(fontEnId);
  const ur = resolveFontUr(fontUrId);
  const sc = resolveFontScale(scaleId);
  const root = document.documentElement;
  root.dataset.fontEn = en.id;
  root.dataset.fontUr = ur.id;
  root.dataset.fontScale = sc.id;
  root.style.setProperty('--font-display-en', en.displayFamily);
  root.style.setProperty('--font-body-en', en.bodyFamily);
  root.style.setProperty('--font-ur-display', ur.displayFamily);
  root.style.setProperty('--font-ur-ui', ur.uiFamily);
  root.style.fontSize = `${sc.rootPercent}%`;
  ensureFontLoaded(en);
  ensureFontLoaded(ur);
}
