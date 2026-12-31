'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Check, RotateCcw } from 'lucide-react';
import {
  EN_FONTS,
  UR_FONTS,
  FONT_SCALES,
  DEFAULT_FONT_EN,
  DEFAULT_FONT_UR,
  DEFAULT_FONT_SCALE,
  allExtraFontsUrl,
  resolveFontEn,
  resolveFontUr,
  type FontEnId,
  type FontUrId,
  type FontScaleId,
} from '@/lib/fonts';
import type { Lang } from '@/lib/copy';

interface Props {
  open: boolean;
  lang: Lang;
  fontEn: FontEnId;
  fontUr: FontUrId;
  fontScale: FontScaleId;
  onClose: () => void;
  onChange: (next: { fontEn?: FontEnId; fontUr?: FontUrId; fontScale?: FontScaleId }) => void;
}

export default function FontPanel({
  open,
  lang,
  fontEn,
  fontUr,
  fontScale,
  onClose,
  onChange,
}: Props) {
  useEffect(() => {
    if (!open) return;
    if (!document.getElementById('homigo-fonts-extra')) {
      const link = document.createElement('link');
      link.id = 'homigo-fonts-extra';
      link.rel = 'stylesheet';
      link.href = allExtraFontsUrl();
      document.head.appendChild(link);
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const activeEn = resolveFontEn(fontEn);
  const activeUr = resolveFontUr(fontUr);
  const isUr = lang === 'ur';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end md:items-center md:justify-end bg-black/50 backdrop-blur-xs"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={isUr ? 'فونٹ اور سائز' : 'Fonts & size'}
            initial={{ x: isUr ? '-100%' : '100%' }}
            animate={{ x: 0 }}
            exit={{ x: isUr ? '-100%' : '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full md:max-w-md max-h-[90dvh] md:h-full overflow-y-auto rounded-t-3xl md:rounded-none bg-white dark:bg-[#0d1c20] border-t md:border-t-0 md:border-s border-[#d4e0e2] dark:border-[#21373e] px-5 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:p-6 flex flex-col gap-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0b5764] dark:text-[#32a6b8]">
                  {isUr ? 'ویب سائٹ سیٹنگ' : 'Appearance'}
                </p>
                <h2 className={`font-bold text-[#0e2024] dark:text-white ${isUr ? 'text-xl leading-[1.9]' : 'text-2xl leading-tight'}`}>
                  {isUr ? 'فونٹ اور سائز' : 'Fonts & size'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={isUr ? 'بند کریں' : 'Close'}
                className="w-10 h-10 rounded-xl border border-[#d4e0e2] dark:border-[#21373e] flex items-center justify-center hover:bg-[#edf3f4] dark:hover:bg-[#172b32] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live bilingual preview */}
            <div className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-[#f5f8f8] dark:bg-[#081317] p-4 grid gap-2.5">
              <div dir="ltr" className="text-start">
                <p
                  className="text-lg font-bold text-[#0e2024] dark:text-white leading-tight"
                  style={{ fontFamily: activeEn.displayFamily }}
                >
                  {activeEn.sample}
                </p>
                <p
                  className="text-xs text-[#4b6065] dark:text-[#9eb3b8] mt-1"
                  style={{ fontFamily: activeEn.bodyFamily }}
                >
                  Doctors, nurses &amp; Health Passport on one calm platform.
                </p>
              </div>
              <div className="border-t border-[#d4e0e2] dark:border-[#21373e] pt-2.5" dir="rtl">
                <p
                  className="text-lg font-bold text-[#0e2024] dark:text-white"
                  style={{
                    fontFamily: activeUr.displayFamily,
                    lineHeight: activeUr.isCalligraphic ? 2.0 : 1.4,
                  }}
                >
                  {activeUr.sample}
                </p>
                <p
                  className="text-xs text-[#4b6065] dark:text-[#9eb3b8] mt-0.5"
                  style={{ fontFamily: activeUr.uiFamily, lineHeight: 1.7 }}
                >
                  ڈاکٹرز، نرسز اور ہیلتھ ریکارڈ ایک صاف پلیٹ فارم پر۔
                </p>
              </div>
            </div>

            {/* Text size control */}
            <div className="grid gap-2">
              <p className="text-xs font-semibold text-[#2d4349] dark:text-[#b7cad0]">
                {isUr ? 'ٹیکسٹ سائز' : 'Text size'}
              </p>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#edf3f4] dark:bg-[#14262b]">
                {FONT_SCALES.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    aria-pressed={fontScale === sc.id}
                    onClick={() => onChange({ fontScale: sc.id })}
                    className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      fontScale === sc.id
                        ? 'bg-white dark:bg-[#0b5764] text-[#0e2024] dark:text-white shadow-xs'
                        : 'text-[#4b6065] dark:text-[#9eb3b8]'
                    }`}
                  >
                    {isUr ? sc.labelUr : sc.label}
                  </button>
                ))}
              </div>
            </div>

            {/* English fonts */}
            <div className="grid gap-2">
              <p className="text-xs font-semibold text-[#2d4349] dark:text-[#b7cad0]">
                {isUr ? 'انگلش فونٹس' : 'English fonts'}
              </p>
              <div className="grid gap-2">
                {EN_FONTS.map((f) => {
                  const selected = fontEn === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      dir="ltr"
                      aria-pressed={selected}
                      onClick={() => onChange({ fontEn: f.id })}
                      className={`w-full text-start rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#0b5764] dark:border-[#32a6b8] bg-[#e3f0f2] dark:bg-[#14323a]'
                          : 'border-[#d4e0e2] dark:border-[#21373e] hover:border-[#0b5764]/50 dark:hover:border-[#32a6b8]/50'
                      }`}
                    >
                      <span className="min-w-0">
                        <span
                          className="block text-sm font-bold text-[#0e2024] dark:text-white"
                          style={{ fontFamily: f.displayFamily }}
                        >
                          {f.label}
                        </span>
                        <span
                          className="block text-xs text-[#4b6065] dark:text-[#9eb3b8]"
                          style={{ fontFamily: f.bodyFamily }}
                        >
                          {f.meta}
                        </span>
                      </span>
                      {selected && <Check className="w-4 h-4 text-[#0b5764] dark:text-[#5ad2e3] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Urdu fonts */}
            <div className="grid gap-2">
              <p className="text-xs font-semibold text-[#2d4349] dark:text-[#b7cad0]">
                {isUr ? 'اردو فونٹس' : 'Urdu fonts'}
              </p>
              <div className="grid gap-2">
                {UR_FONTS.map((f) => {
                  const selected = fontUr === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onChange({ fontUr: f.id })}
                      className={`w-full rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#0b5764] dark:border-[#32a6b8] bg-[#e3f0f2] dark:bg-[#14323a]'
                          : 'border-[#d4e0e2] dark:border-[#21373e] hover:border-[#0b5764]/50 dark:hover:border-[#32a6b8]/50'
                      }`}
                    >
                      <span className="min-w-0 text-start">
                        <span
                          dir="rtl"
                          className="block text-[15px] font-bold text-[#0e2024] dark:text-white"
                          style={{
                            fontFamily: f.displayFamily,
                            lineHeight: f.isCalligraphic ? 1.9 : 1.4,
                          }}
                        >
                          {f.labelUr}
                        </span>
                        <span dir="ltr" className="block text-xs text-[#4b6065] dark:text-[#9eb3b8] font-latin">
                          {f.label} · {f.meta}
                        </span>
                      </span>
                      {selected && <Check className="w-4 h-4 text-[#0b5764] dark:text-[#5ad2e3] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-auto pt-2 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    fontEn: DEFAULT_FONT_EN,
                    fontUr: DEFAULT_FONT_UR,
                    fontScale: DEFAULT_FONT_SCALE,
                  })
                }
                className="h-11 px-4 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#edf3f4] dark:hover:bg-[#14262b] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {isUr ? 'ڈیفالٹ' : 'Reset'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 h-11 rounded-xl bg-[#0b5764] hover:bg-[#08444e] dark:bg-[#32a6b8] dark:hover:bg-[#4ab7c8] text-white dark:text-[#061316] text-sm font-semibold cursor-pointer"
              >
                {isUr ? 'مکمل' : 'Done'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
