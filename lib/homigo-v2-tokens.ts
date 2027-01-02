/**
 * Official HOMIGO CARE v2.0 Design Tokens (from Master Specification PDF v2.0 §3).
 * Replaces legacy HTML prototype colors (#1B6B63 / #0D4A44 / #F5823A).
 * Use lucide-react icons everywhere — zero emojis in production UI.
 */

export const HOMIGO_BRAND = {
  name: "HOMIGO CARE",
  taglineEn: "Because Care Begins at Home",
  taglineUr: "کیونکہ دیکھ بھال گھر سے شروع ہوتی ہے",
  initialMarket: "Islamabad & Rawalpindi, Pakistan",
} as const;

export const HOMIGO_COLORS = {
  deepTeal: "#065664",
  darkTeal: "#0A3F44",
  teal: "#0D8C93",
  turquoise: "#27B3BC",
  orange: "#FF7D43",
  gold: "#FEB83C",
  softTeal: "#E6F5F6",
  mist: "#F5F8F9",
  ink: "#1F2D33",
  gray: "#5B6B73",
  success: "#2E9E5B",
  warning: "#B7791F",
  error: "#C62828",
  white: "#FFFFFF",
} as const;

export const HOMIGO_SPACING = {
  baseUnitPx: 8,
  contentMaxWidthPx: 1280,
  readingMaxWidthPx: 760,
  minTouchTargetPx: 44,
  preferredTouchTargetPx: 48,
} as const;

export const HOMIGO_TYPOGRAPHY = {
  headingsEn: "Poppins, system-ui, sans-serif",
  bodyEn: "Inter, system-ui, sans-serif",
  bodyUr: "'Noto Nastaliq Urdu', 'IBM Plex Sans Arabic', sans-serif",
} as const;
