export type FontEnId = 'clinical' | 'modern' | 'precision' | 'warm' | 'editorial';
export type FontUrId = 'nastaliq' | 'gulzar' | 'plex' | 'cairo' | 'vazirmatn' | 'naskh';
export type FontScaleId = 'sm' | 'md' | 'lg';

export interface FontEnOption {
  id: FontEnId;
  label: string;
  labelUr: string;
  meta: string;
  displayFamily: string;
  bodyFamily: string;
  sample: string;
  googleSpec: string[];
  bundled?: boolean;
}

export interface FontUrOption {
  id: FontUrId;
  label: string;
  labelUr: string;
  meta: string;
  displayFamily: string;
  uiFamily: string;
  isCalligraphic: boolean;
  sample: string;
  googleSpec: string[];
  bundled?: boolean;
}

export interface FontScaleOption {
  id: FontScaleId;
  label: string;
  labelUr: string;
  rootPercent: number;
}

export const DEFAULT_FONT_EN: FontEnId = 'clinical';
export const DEFAULT_FONT_UR: FontUrId = 'nastaliq';
export const DEFAULT_FONT_SCALE: FontScaleId = 'md';

export const EN_FONTS: FontEnOption[] = [
  {
    id: 'clinical',
    label: 'Manrope + IBM Plex',
    labelUr: 'Manrope + IBM Plex',
    meta: 'Clinical & crisp',
    displayFamily: "'Manrope', system-ui, sans-serif",
    bodyFamily: "'IBM Plex Sans', system-ui, sans-serif",
    sample: 'Home care, verified.',
    googleSpec: ['Manrope:wght@500;600;700;800', 'IBM+Plex+Sans:wght@400;500;600;700'],
    bundled: true,
  },
  {
    id: 'modern',
    label: 'Outfit + Inter',
    labelUr: 'Outfit + Inter',
    meta: 'Modern geometric',
    displayFamily: "'Outfit', system-ui, sans-serif",
    bodyFamily: "'Inter', system-ui, sans-serif",
    sample: 'Home care, verified.',
    googleSpec: ['Outfit:wght@500;600;700;800', 'Inter:wght@400;500;600;700'],
  },
  {
    id: 'precision',
    label: 'Sora + Work Sans',
    labelUr: 'Sora + Work Sans',
    meta: 'Digital health',
    displayFamily: "'Sora', system-ui, sans-serif",
    bodyFamily: "'Work Sans', system-ui, sans-serif",
    sample: 'Home care, verified.',
    googleSpec: ['Sora:wght@500;600;700;800', 'Work+Sans:wght@400;500;600;700'],
  },
  {
    id: 'warm',
    label: 'Poppins + Nunito',
    labelUr: 'Poppins + Nunito',
    meta: 'Friendly care',
    displayFamily: "'Poppins', system-ui, sans-serif",
    bodyFamily: "'Nunito Sans', system-ui, sans-serif",
    sample: 'Home care, verified.',
    googleSpec: ['Poppins:wght@500;600;700', 'Nunito+Sans:wght@400;500;600;700'],
  },
  {
    id: 'editorial',
    label: 'Montserrat + DM Sans',
    labelUr: 'Montserrat + DM Sans',
    meta: 'Bold editorial',
    displayFamily: "'Montserrat', system-ui, sans-serif",
    bodyFamily: "'DM Sans', system-ui, sans-serif",
    sample: 'Home care, verified.',
    googleSpec: ['Montserrat:wght@600;700;800', 'DM+Sans:wght@400;500;600;700'],
  },
];

export const UR_FONTS: FontUrOption[] = [
  {
    id: 'nastaliq',
    label: 'Noto Nastaliq',
    labelUr: 'نستعلیق کلاسک',
    meta: 'Classic Pakistani',
    displayFamily: "'Noto Nastaliq Urdu', 'IBM Plex Sans Arabic', system-ui, sans-serif",
    uiFamily: "'IBM Plex Sans Arabic', system-ui, sans-serif",
    isCalligraphic: true,
    sample: 'گھر پر معیاری دیکھ بھال',
    googleSpec: ['Noto+Nastaliq+Urdu:wght@400;500;600;700', 'IBM+Plex+Sans+Arabic:wght@400;500;600;700'],
    bundled: true,
  },
  {
    id: 'gulzar',
    label: 'Gulzar',
    labelUr: 'گلزار نستعلیق',
    meta: 'Refined calligraphic',
    displayFamily: "'Gulzar', 'IBM Plex Sans Arabic', system-ui, sans-serif",
    uiFamily: "'IBM Plex Sans Arabic', system-ui, sans-serif",
    isCalligraphic: true,
    sample: 'گھر پر معیاری دیکھ بھال',
    googleSpec: ['Gulzar', 'IBM+Plex+Sans+Arabic:wght@400;500;600;700'],
  },
  {
    id: 'plex',
    label: 'IBM Plex Arabic',
    labelUr: 'آئی بی ایم پلیکس',
    meta: 'Clean corporate',
    displayFamily: "'IBM Plex Sans Arabic', system-ui, sans-serif",
    uiFamily: "'IBM Plex Sans Arabic', system-ui, sans-serif",
    isCalligraphic: false,
    sample: 'گھر پر معیاری دیکھ بھال',
    googleSpec: ['IBM+Plex+Sans+Arabic:wght@400;500;600;700'],
    bundled: true,
  },
  {
    id: 'cairo',
    label: 'Cairo',
    labelUr: 'قاہرہ (جدید)',
    meta: 'Bold structured',
    displayFamily: "'Cairo', system-ui, sans-serif",
    uiFamily: "'Cairo', system-ui, sans-serif",
    isCalligraphic: false,
    sample: 'گھر پر معیاری دیکھ بھال',
    googleSpec: ['Cairo:wght@400;500;600;700;800'],
  },
  {
    id: 'vazirmatn',
    label: 'Vazirmatn',
    labelUr: 'وزیر متن',
    meta: 'Sharp digital UI',
    displayFamily: "'Vazirmatn', system-ui, sans-serif",
    uiFamily: "'Vazirmatn', system-ui, sans-serif",
    isCalligraphic: false,
    sample: 'گھر پر معیاری دیکھ بھال',
    googleSpec: ['Vazirmatn:wght@400;500;600;700'],
  },
  {
    id: 'naskh',
    label: 'Noto Naskh',
    labelUr: 'نسخ ریڈ ایبل',
    meta: 'Classic document',
    displayFamily: "'Noto Naskh Arabic', system-ui, sans-serif",
    uiFamily: "'Noto Naskh Arabic', system-ui, sans-serif",
    isCalligraphic: false,
    sample: 'گھر پر معیاری دیکھ بھال',
    googleSpec: ['Noto+Naskh+Arabic:wght@400;500;600;700'],
  },
];

export const FONT_SCALES: FontScaleOption[] = [
  { id: 'sm', label: 'Small', labelUr: 'چھوٹا', rootPercent: 93 },
  { id: 'md', label: 'Default', labelUr: 'نارمل', rootPercent: 100 },
  { id: 'lg', label: 'Large', labelUr: 'بڑا', rootPercent: 108 },
];

export function resolveFontEn(id?: string): FontEnOption {
  return EN_FONTS.find((f) => f.id === id) ?? EN_FONTS[0];
}

export function resolveFontUr(id?: string): FontUrOption {
  return UR_FONTS.find((f) => f.id === id) ?? UR_FONTS[0];
}

export function resolveFontScale(id?: string): FontScaleOption {
  return FONT_SCALES.find((s) => s.id === id) ?? FONT_SCALES[1];
}

export function buildGoogleFontsUrl(specs: string[]): string {
  const unique = Array.from(new Set(specs.filter(Boolean)));
  if (unique.length === 0) return '';
  const query = unique.map((s) => `family=${s}`).join('&');
  return `https://fonts.googleapis.com/css2?${query}&display=swap`;
}

export function allExtraFontsUrl(): string {
  const specs: string[] = [];
  for (const f of EN_FONTS) {
    if (!f.bundled) specs.push(...f.googleSpec);
  }
  for (const f of UR_FONTS) {
    if (!f.bundled) specs.push(...f.googleSpec);
  }
  return buildGoogleFontsUrl(specs);
}
