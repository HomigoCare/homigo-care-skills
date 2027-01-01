'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { TIME_SLOTS, VISIT_TYPES, type VisitType } from '@/lib/patient-core';
import {
  validateProviderServices,
  WORKING_DAYS,
  type ProviderFees,
  type ProviderProfile,
  type WorkingDay,
} from '@/lib/provider-core';
import { saveProviderProfile } from '@/lib/provider-store';
import { PROVIDER_COPY } from '@/lib/provider-copy';
import type { Lang } from '@/lib/copy';

interface Props {
  profile: ProviderProfile;
  lang: Lang;
  onChange: (p: ProviderProfile) => void;
}

export default function ServicesView({ profile, lang, onChange }: Props) {
  const ct = PROVIDER_COPY[lang];
  const [enabledModes, setEnabledModes] = useState<VisitType[]>(profile.enabledModes);
  const [fees, setFees] = useState<ProviderFees>(profile.fees);
  const [workingDays, setWorkingDays] = useState<WorkingDay[]>(profile.workingDays);
  const [workingSlots, setWorkingSlots] = useState<string[]>(profile.workingSlots);
  const [accepting, setAccepting] = useState<boolean>(profile.acceptingBookings);
  const [err, setErr] = useState('');
  const [flash, setFlash] = useState('');

  function toggleMode(m: VisitType) {
    setEnabledModes((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));
  }

  function toggleDay(d: WorkingDay) {
    setWorkingDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  }

  function toggleSlot(s: string) {
    setWorkingSlots((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    const check = validateProviderServices({ enabledModes, fees });
    if (!check.valid) {
      setErr(ct.err[check.error as keyof typeof ct.err]);
      return;
    }
    const updated = saveProviderProfile({
      ...profile,
      enabledModes,
      fees,
      workingDays,
      workingSlots,
      acceptingBookings: accepting,
    });
    onChange(updated);
    setFlash(ct.saved);
    setTimeout(() => setFlash(''), 2200);
  }

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 sm:p-6 grid gap-5"
      noValidate
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">{ct.servicesTitle}</h2>
          <p className="text-xs sm:text-sm text-[#4b6065] dark:text-[#9eb3b8] mt-0.5">{ct.servicesSub}</p>
        </div>
        {flash && (
          <span className="text-xs font-semibold text-[#116244] dark:text-[#6cd6ab] inline-flex items-center gap-1">
            <Check className="w-4 h-4" />
            {flash}
          </span>
        )}
      </div>

      <label className="flex items-center justify-between gap-4 rounded-xl border border-[#d4e0e2] dark:border-[#21373e] bg-[#f7fafa] dark:bg-[#081317] px-4 py-3 cursor-pointer">
        <div>
          <p className="text-sm font-semibold">{ct.accepting}</p>
          <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8]">{ct.acceptingSub}</p>
        </div>
        <input
          type="checkbox"
          checked={accepting}
          onChange={(e) => setAccepting(e.target.checked)}
          className="w-5 h-5 accent-[#0b5764] cursor-pointer"
        />
      </label>

      <div className="grid gap-3">
        <p className="text-sm font-semibold">{ct.modesLabel}</p>
        <div className="grid sm:grid-cols-3 gap-3">
          {VISIT_TYPES.map((mode) => {
            const active = enabledModes.includes(mode);
            return (
              <div
                key={mode}
                className={`rounded-xl border p-3.5 grid gap-2.5 transition-colors ${
                  active
                    ? 'border-[#0b5764] dark:border-[#32a6b8] bg-[#e3f0f2]/50 dark:bg-[#14323a]/50'
                    : 'border-[#d4e0e2] dark:border-[#21373e] bg-[#f7fafa] dark:bg-[#081317]'
                }`}
              >
                <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggleMode(mode)}
                    className="w-4 h-4 accent-[#0b5764] cursor-pointer"
                  />
                  <span>{ct.visitTypes[mode]}</span>
                </label>
                <label className="grid gap-1 text-xs text-[#4b6065] dark:text-[#9eb3b8]">
                  <span>{ct.feePkr}</span>
                  <input
                    type="number"
                    min={0}
                    dir="ltr"
                    disabled={!active}
                    name={`fee_${mode}`}
                    value={fees[mode]}
                    onChange={(e) => setFees((prev) => ({ ...prev, [mode]: e.target.value }))}
                    placeholder={mode === 'video' ? '1000' : '2500'}
                    className="font-latin h-10 rounded-lg border border-[#c4d5d8] dark:border-[#2a454d] bg-white dark:bg-[#0d1c20] px-3 text-sm tabular-nums disabled:opacity-50"
                  />
                </label>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid gap-2.5">
        <p className="text-sm font-semibold">{ct.daysLabel}</p>
        <div className="flex flex-wrap gap-2">
          {WORKING_DAYS.map((day) => {
            const active = workingDays.includes(day);
            return (
              <button
                key={day}
                type="button"
                aria-pressed={active}
                onClick={() => toggleDay(day)}
                className={`font-latin h-9 px-3.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0b5764] dark:border-[#32a6b8] bg-[#0b5764] dark:bg-[#32a6b8] text-white dark:text-[#061316]'
                    : 'border-[#c4d5d8] dark:border-[#2a454d] text-[#4b6065] dark:text-[#9eb3b8]'
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-2.5">
        <p className="text-sm font-semibold">{ct.slotsLabel}</p>
        <div className="flex flex-wrap gap-2">
          {TIME_SLOTS.map((slot) => {
            const active = workingSlots.includes(slot);
            return (
              <button
                key={slot}
                type="button"
                dir="ltr"
                aria-pressed={active}
                onClick={() => toggleSlot(slot)}
                className={`font-latin h-9 px-3 rounded-lg text-xs font-semibold border tabular-nums transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0b5764] dark:border-[#32a6b8] bg-[#e3f0f2] dark:bg-[#14323a] text-[#0b5764] dark:text-[#5ad2e3]'
                    : 'border-[#c4d5d8] dark:border-[#2a454d] text-[#4b6065] dark:text-[#9eb3b8]'
                }`}
              >
                {slot}
              </button>
            );
          })}
        </div>
      </div>

      {err && (
        <p role="alert" className="text-xs font-semibold text-[#a51d2a] dark:text-[#ff8e99]">
          {err}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          className="h-11 px-5 rounded-xl bg-[#0b5764] dark:bg-[#32a6b8] text-white dark:text-[#061316] text-sm font-semibold cursor-pointer"
        >
          {ct.saveServices}
        </button>
      </div>
    </form>
  );
}
