'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { LogOut, Copy, RefreshCw, Check, SlidersHorizontal, Clock, CheckCircle2 } from 'lucide-react';
import {
  computeCounts,
  generateRecoveryCode,
  maskEmail,
  maskPhone,
  PAKISTAN_CITIES,
  validateEmail,
  type LocalUser,
} from '@/lib/auth-core';
import { getUsers, updateUser } from '@/lib/local-store';
import { COPY, type Lang } from '@/lib/copy';
import PatientPortal from './patient/PatientPortal';
import ProviderPortal from './provider/ProviderPortal';

interface Props {
  user: LocalUser;
  lang: Lang;
  onUpdate: (u: LocalUser) => void;
  onSignOut: () => void;
}

export default function AccountDashboard({ user, lang, onUpdate, onSignOut }: Props) {
  const t = COPY[lang];
  const counts = computeCounts(getUsers());
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [city, setCity] = useState(user.city);
  const [err, setErr] = useState('');
  const [flash, setFlash] = useState('');

  function notify(msg: string) {
    setFlash(msg);
    setTimeout(() => setFlash(''), 2200);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    if (!name.trim()) return setErr(t.err.name_required);
    const em = validateEmail(email);
    if (!em.valid) return setErr(t.err[em.error as keyof typeof t.err]);
    const updated = updateUser(user.id, { name: name.trim(), email: em.normalized, city });
    if (updated) onUpdate(updated);
    setEditing(false);
    notify(t.saved);
  }

  function handleRegen() {
    const nextCode = generateRecoveryCode();
    const updated = updateUser(user.id, { recoveryCode: nextCode });
    if (updated) onUpdate(updated);
    notify(t.saved);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(user.recoveryCode);
    } catch {
      // Fallback notification below
    }
    notify(t.copied);
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="max-w-6xl mx-auto px-5 sm:px-8 py-10 grid gap-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#d4e0e2] dark:border-[#21373e]">
        <div>
          <p className="text-xs font-semibold text-[#0b5764] dark:text-[#32a6b8]">
            {t.roleLabel[user.role]}
          </p>
          <h1 className={lang === 'ur' ? 'text-[1.75rem] sm:text-[2.15rem] font-bold leading-[1.9] mt-1' : 'text-3xl sm:text-4xl font-extrabold tracking-tight mt-1'}>
            {user.name}
          </h1>
          <p className="text-sm text-[#4b6065] dark:text-[#9eb3b8] mt-1 tabular-nums">
            <span dir="ltr" className="font-latin">{maskPhone(user.phone)}</span> · {user.city} ·{' '}
            {user.status === 'pending' ? (lang === 'ur' ? 'زیرِ جائزہ' : 'Pending review') : (lang === 'ur' ? 'فعال' : 'Active')}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {flash && (
            <span className="text-xs font-semibold text-[#116244] dark:text-[#6cd6ab] flex items-center gap-1">
              <Check className="w-4 h-4" />
              {flash}
            </span>
          )}
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="h-10 px-4 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] text-sm font-semibold flex items-center gap-2 hover:bg-[#edf3f4] dark:hover:bg-[#14262b] cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            {t.editProfile}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="h-10 px-4 rounded-xl bg-[#fdecef] dark:bg-[#34161b] text-[#a51d2a] dark:text-[#ff8e99] text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            {t.signOut}
          </button>
        </div>
      </div>

      {user.role === 'patient' && (
        <div className="grid gap-6">
          <PatientPortal user={user} lang={lang} />
          <div className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold text-[#4b6065] dark:text-[#9eb3b8]">{t.recoveryCard}:</span>
              <code dir="ltr" className="font-latin text-sm font-bold tracking-[0.12em] text-[#0b5764] dark:text-[#5ad2e3] tabular-nums">
                {user.recoveryCode}
              </code>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Copy recovery code"
                onClick={handleCopy}
                className="h-9 px-3 rounded-lg border border-[#d4e0e2] dark:border-[#2a454d] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                {t.copied === flash ? t.copied : (lang === 'ur' ? 'کاپی' : 'Copy')}
              </button>
              <button
                type="button"
                aria-label={t.regenerate}
                onClick={handleRegen}
                className="h-9 px-3 rounded-lg border border-[#d4e0e2] dark:border-[#2a454d] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {t.regenerate}
              </button>
            </div>
          </div>
        </div>
      )}

      {user.role === 'admin' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            [t.previewTotal, counts.total],
            [t.previewPatients, counts.patients],
            [t.previewDoctors, counts.doctors],
            [t.previewNurses, counts.nurses],
            [t.roleLabel.admin, counts.admins],
            [t.previewPending, counts.pending],
          ].map(([label, val]) => (
            <div
              key={String(label)}
              className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-4"
            >
              <p className="font-latin text-2xl font-bold tabular-nums text-[#0e2024] dark:text-white leading-tight">{val}</p>
              <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8] mt-1">{label}</p>
            </div>
          ))}
        </div>
      )}

      {(user.role === 'doctor' || user.role === 'nurse') && (
        <div className="grid gap-6">
          <ProviderPortal user={user} lang={lang} />
          <div className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold text-[#4b6065] dark:text-[#9eb3b8]">{t.recoveryCard}:</span>
              <code dir="ltr" className="font-latin text-sm font-bold tracking-[0.12em] text-[#0b5764] dark:text-[#5ad2e3] tabular-nums">
                {user.recoveryCode}
              </code>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Copy recovery code"
                onClick={handleCopy}
                className="h-9 px-3 rounded-lg border border-[#d4e0e2] dark:border-[#2a454d] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                {t.copied === flash ? t.copied : (lang === 'ur' ? 'کاپی' : 'Copy')}
              </button>
              <button
                type="button"
                aria-label={t.regenerate}
                onClick={handleRegen}
                className="h-9 px-3 rounded-lg border border-[#d4e0e2] dark:border-[#2a454d] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {t.regenerate}
              </button>
            </div>
          </div>
        </div>
      )}

      {user.role === 'admin' && (
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-6">
          <h2 className="text-lg font-bold">{t.roadmapTitle}</h2>
          <ul className="mt-4 divide-y divide-[#e4ecef] dark:divide-[#1a2f35]">
            {t.roadmap.map((item) => (
              <li key={item.title} className="py-3.5 flex items-center justify-between gap-4">
                <span className="flex items-center gap-2.5 text-sm font-medium">
                  {item.done ? (
                    <CheckCircle2 className="w-4 h-4 text-[#116244] dark:text-[#6cd6ab] shrink-0" />
                  ) : (
                    <Clock className="w-4 h-4 text-[#5c7278] dark:text-[#88a0a6] shrink-0" />
                  )}
                  <span>{item.title}</span>
                </span>
                <span className="text-xs font-medium text-[#4b6065] dark:text-[#9eb3b8] whitespace-nowrap">
                  {item.note}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5 grid gap-5">
          {editing ? (
            <form
              onSubmit={handleSave}
              className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-6 grid gap-3.5"
            >
              <h2 className="text-lg font-bold">{t.editProfile}</h2>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3.5 text-sm"
              />
              <input
                dir="ltr"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3.5 text-sm"
              />
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3.5 text-sm"
              >
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              {err && <p className="text-xs font-semibold text-[#a51d2a] dark:text-[#ff8e99]">{err}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="h-10 px-4 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] text-sm font-medium cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="h-10 px-4 rounded-xl bg-[#0b5764] dark:bg-[#32a6b8] text-white dark:text-[#061316] text-sm font-semibold cursor-pointer"
                >
                  {t.save}
                </button>
              </div>
            </form>
          ) : (
            <div className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-6">
              <p className="text-xs font-semibold text-[#4b6065] dark:text-[#9eb3b8]">{t.recoveryCard}</p>
              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-[#e3f0f2] dark:bg-[#14323a] px-4 py-3">
                <code dir="ltr" className="text-lg font-bold tracking-[0.14em] text-[#0b5764] dark:text-[#5ad2e3] tabular-nums">
                  {user.recoveryCode}
                </code>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    aria-label="Copy recovery code"
                    onClick={handleCopy}
                    className="w-9 h-9 rounded-lg bg-white dark:bg-[#0d1c20] flex items-center justify-center cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={t.regenerate}
                    onClick={handleRegen}
                    className="w-9 h-9 rounded-lg bg-white dark:bg-[#0d1c20] flex items-center justify-center cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <dl className="mt-5 grid gap-2.5 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-[#4b6065] dark:text-[#9eb3b8]">{t.emailLabel}</dt>
                  <dd dir="ltr" className="font-medium">{maskEmail(user.email)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#4b6065] dark:text-[#9eb3b8]">{t.cityLabel}</dt>
                  <dd className="font-medium">{user.city}</dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </div>
      )}
    </motion.section>
  );
}
