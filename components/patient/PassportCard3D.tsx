'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Copy, Printer, RotateCw, ShieldCheck, Check, Clock, AlertTriangle } from 'lucide-react';
import type { LocalUser } from '@/lib/auth-core';
import {
  buildPassportQrPayload,
  computeTrialStatus,
  type PatientIntake,
} from '@/lib/patient-core';
import { generateQrMatrix, qrToSvgPath } from '@/lib/qr';
import { PATIENT_COPY } from '@/lib/patient-copy';
import type { Lang } from '@/lib/copy';

interface Props {
  user: LocalUser;
  intake: PatientIntake;
  lang: Lang;
}

export default function PassportCard3D({ user, intake, lang }: Props) {
  const pt = PATIENT_COPY[lang];
  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [copied, setCopied] = useState(false);

  const trial = useMemo(() => computeTrialStatus(intake.trialStartedAt), [intake.trialStartedAt]);
  const qrPayload = useMemo(
    () => buildPassportQrPayload(intake, user.name, user.city),
    [intake, user.name, user.city],
  );
  const qrSvg = useMemo(() => qrToSvgPath(generateQrMatrix(qrPayload).modules, 2), [qrPayload]);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 8, ry: px * 10 });
  }

  function handlePointerLeave() {
    setTilt({ rx: 0, ry: 0 });
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(intake.passportId);
    } catch {
      // Clipboard fallback ignored
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="grid lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 flex flex-col gap-5">
        <div className="print:hidden">
          <h2 className={lang === 'ur' ? 'text-xl sm:text-2xl font-bold leading-[1.9]' : 'text-2xl font-bold tracking-tight'}>
            {pt.passportTitle}
          </h2>
          <p className="text-sm text-[#4b6065] dark:text-[#9eb3b8] mt-1">{pt.passportSub}</p>
        </div>

        {/* 3D Interactive Perspective Card */}
        <div
          className="w-full max-w-[490px] mx-auto lg:mx-0 select-none"
          style={{ perspective: '1200px' }}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
        >
          <div
            role="button"
            tabIndex={0}
            aria-label={pt.flipCard}
            aria-pressed={flipped}
            onClick={() => setFlipped((v) => !v)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setFlipped((v) => !v);
              }
            }}
            data-testid="passport-3d-card"
            data-flipped={flipped ? 'true' : 'false'}
            className="relative w-full aspect-[1.586/1] cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0b5764] rounded-[22px]"
            style={{
              transformStyle: 'preserve-3d',
              transition: 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1)',
              transform: `rotateX(${tilt.rx}deg) rotateY(${(flipped ? 180 : 0) + tilt.ry}deg)`,
            }}
          >
            {/* FRONT FACE */}
            <div
              className="absolute inset-0 rounded-[22px] p-5 sm:p-6 flex flex-col justify-between text-white overflow-hidden shadow-[0_24px_50px_-20px_rgba(8,52,61,0.5)] border border-white/15"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                background: 'linear-gradient(135deg, #073941 0%, #0b5764 56%, #147485 100%)',
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-12 w-52 h-52 rounded-full opacity-25"
                style={{ background: 'radial-gradient(circle, #fb7a51 0%, transparent 70%)' }}
              />
              <div className="relative flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Image
                    src="/brand/icon-256.webp"
                    alt=""
                    width={30}
                    height={30}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 object-contain bg-white rounded-lg p-0.5 shrink-0"
                  />
                  <div>
                    <p className="font-brand font-extrabold text-[13px] tracking-[-0.01em] leading-none">
                      HOMIGO CARE
                    </p>
                    <p className="text-[10px] text-white/75 mt-0.5 font-latin tracking-[0.06em] uppercase">
                      Health Passport
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/14 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-xs">
                  {trial.active ? <Clock className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3 text-[#ffb49d]" />}
                  <span className="font-latin tabular-nums">
                    {trial.active ? `${trial.daysLeft}d` : '0d'}
                  </span>
                </span>
              </div>

              <div dir="ltr" className="relative text-left">
                <p className="text-[10px] uppercase tracking-[0.12em] text-white/70 font-latin">{pt.passportIdLabel}</p>
                <p className="font-latin text-lg sm:text-xl font-bold tracking-[0.14em] tabular-nums mt-0.5">
                  {intake.passportId}
                </p>
              </div>

              <div className="relative flex items-end justify-between gap-3 pt-2 border-t border-white/15">
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-bold truncate">{user.name}</p>
                  <p className="text-[11px] text-white/78">{user.city}</p>
                </div>
                <div className="text-end shrink-0">
                  <p className={lang === 'ur' ? 'text-[11px] text-white/80 leading-[1.6] mb-0.5' : 'text-[10px] uppercase tracking-[0.1em] text-white/70 font-latin'}>
                    {pt.bloodGroup}
                  </p>
                  <p dir="ltr" className="font-latin text-xl font-extrabold text-[#ffd4c6] leading-none mt-0.5">
                    {intake.bloodGroup}
                  </p>
                </div>
              </div>
              <div className="absolute bottom-0 inset-x-0 h-1 bg-[#fb7a51]" aria-hidden="true" />
            </div>

            {/* BACK FACE */}
            <div
              className="absolute inset-0 rounded-[22px] p-5 sm:p-6 flex flex-col justify-between bg-[#08252b] text-white overflow-hidden shadow-[0_24px_50px_-20px_rgba(8,52,61,0.5)] border border-[#2a545e]"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
              }}
            >
              <div className="flex items-start justify-between gap-4 flex-1 min-h-0">
                <div className="flex-1 min-w-0 grid gap-2 text-xs">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.1em] text-[#8bc5cf] font-latin">{pt.allergies}</p>
                    <p className="text-white/95 font-medium leading-snug line-clamp-2">
                      {intake.allergies.trim() || pt.noneListed}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.1em] text-[#8bc5cf] font-latin">{pt.conditions}</p>
                    <p className="text-white/95 font-medium leading-snug line-clamp-2">
                      {intake.conditions.trim() || pt.noneListed}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.1em] text-[#8bc5cf] font-latin">{pt.emergencyShort}</p>
                    <p dir="ltr" className="font-latin text-white/95 font-semibold tabular-nums">
                      {intake.emergencyPhone.trim() || pt.noneListed}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 flex flex-col items-center gap-1.5">
                  <div className="bg-white rounded-xl p-2 shadow-sm">
                    <svg
                      width={116}
                      height={116}
                      viewBox={`0 0 ${qrSvg.size} ${qrSvg.size}`}
                      shapeRendering="crispEdges"
                      role="img"
                      aria-label="Health Passport QR code"
                    >
                      <rect width={qrSvg.size} height={qrSvg.size} fill="#ffffff" />
                      <path d={qrSvg.path} fill="#072b32" />
                    </svg>
                  </div>
                  <span dir="ltr" className="font-latin text-[10px] text-white/70 tabular-nums">
                    {intake.passportId}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-white/12 flex items-center justify-between gap-2 text-[11px] text-white/75">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#5ad2e3]" />
                  {pt.scanLabel}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Action controls */}
        <div className="print:hidden flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setFlipped((v) => !v)}
            className="h-11 px-4 rounded-xl bg-[#0b5764] hover:bg-[#08444e] dark:bg-[#32a6b8] dark:hover:bg-[#4ab7c8] text-white dark:text-[#061316] text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <RotateCw className="w-4 h-4" />
            {pt.flipCard}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="h-11 px-4 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-white dark:bg-[#0d1c20] text-sm font-semibold flex items-center gap-2 hover:bg-[#edf3f4] dark:hover:bg-[#14262b] cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[#116244] dark:text-[#6cd6ab]" /> : <Copy className="w-4 h-4" />}
            {pt.copyPassportId}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-11 px-4 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-white dark:bg-[#0d1c20] text-sm font-semibold flex items-center gap-2 hover:bg-[#edf3f4] dark:hover:bg-[#14262b] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            {pt.printPassport}
          </button>
        </div>
      </div>

      {/* Summary Details Column */}
      <aside className="lg:col-span-5 rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-6 grid gap-4">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#e4ecef] dark:border-[#1a2f35]">
          <span className="text-sm font-bold">{pt.passportIdLabel}</span>
          <code dir="ltr" className="font-latin text-sm font-bold text-[#0b5764] dark:text-[#5ad2e3] tabular-nums">
            {intake.passportId}
          </code>
        </div>
        <div className="rounded-xl bg-[#e3f0f2] dark:bg-[#14323a] p-4 flex items-center gap-3">
          <Clock className="w-5 h-5 text-[#0b5764] dark:text-[#5ad2e3] shrink-0" />
          <p className="text-sm font-semibold text-[#0b5764] dark:text-[#ebf3f5]">
            {trial.active ? `${trial.daysLeft} ${pt.trialActive}` : pt.trialExpired}
          </p>
        </div>
        <dl className="grid gap-3 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-[#4b6065] dark:text-[#9eb3b8]">{pt.bloodGroup}</dt>
            <dd dir="ltr" className="font-latin font-semibold">{intake.bloodGroup}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[#4b6065] dark:text-[#9eb3b8]">{pt.allergies}</dt>
            <dd className="font-medium text-end">{intake.allergies.trim() || pt.noneListed}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[#4b6065] dark:text-[#9eb3b8]">{pt.conditions}</dt>
            <dd className="font-medium text-end">{intake.conditions.trim() || pt.noneListed}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[#4b6065] dark:text-[#9eb3b8]">{pt.medications}</dt>
            <dd className="font-medium text-end">{intake.medications.trim() || pt.noneListed}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[#4b6065] dark:text-[#9eb3b8]">{pt.emergencyShort}</dt>
            <dd dir="ltr" className="font-latin font-medium tabular-nums">{intake.emergencyPhone.trim() || pt.noneListed}</dd>
          </div>
        </dl>
      </aside>
    </div>
  );
}
