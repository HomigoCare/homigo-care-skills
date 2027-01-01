'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BadgeCheck,
  BookOpen,
  Check,
  Download,
  FileText,
  Receipt,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { computeCounts, type LocalUser } from '@/lib/auth-core';
import { getUsers } from '@/lib/local-store';
import { getAllBookings } from '@/lib/patient-store';
import { getAllProviderProfiles } from '@/lib/provider-store';
import type { PaymentSubmission, ProviderProfile } from '@/lib/provider-core';
import { validateFeeConfig, type AuditEntry, type FeeConfig, type PolicyEntry } from '@/lib/admin-core';
import {
  appendAudit,
  exportSafeBackupJson,
  getAllPayments,
  getAuditLog,
  getFeeConfig,
  getPolicies,
  resetPolicies,
  reviewPaymentSubmission,
  reviewProviderAccount,
  saveFeeConfig,
  savePolicies,
} from '@/lib/admin-store';
import { ADMIN_COPY } from '@/lib/admin-copy';
import type { Lang } from '@/lib/copy';
import ProviderDocThumb from '@/components/provider/ProviderDocThumb';

type AdminTab = 'approvals' | 'payments' | 'policies' | 'guides';

interface Props {
  user: LocalUser;
  lang: Lang;
  onUsersChanged?: () => void;
}

export default function AdminPortal({ user, lang, onUsersChanged }: Props) {
  const ct = ADMIN_COPY[lang];
  const [tab, setTab] = useState<AdminTab>('approvals');
  const [users, setUsers] = useState<LocalUser[]>(() => getUsers());
  const [profiles, setProfiles] = useState<Record<string, ProviderProfile>>(() => getAllProviderProfiles());
  const [payments, setPayments] = useState<PaymentSubmission[]>(() => getAllPayments());
  const [feeCfg, setFeeCfg] = useState<FeeConfig>(() => getFeeConfig());
  const [policies, setPolicies] = useState<PolicyEntry[]>(() => getPolicies());
  const [audit, setAudit] = useState<AuditEntry[]>(() => getAuditLog());
  const [feeErr, setFeeErr] = useState('');
  const [flash, setFlash] = useState('');

  const counts = computeCounts(users);
  const bookingsCount = getAllBookings().length;
  const providers = users.filter((u) => u.role === 'doctor' || u.role === 'nurse');

  function notify(msg: string) {
    setFlash(msg);
    setTimeout(() => setFlash(''), 2400);
  }

  function refreshAll() {
    setUsers(getUsers());
    setProfiles(getAllProviderProfiles());
    setPayments(getAllPayments());
    setAudit(getAuditLog());
    onUsersChanged?.();
  }

  function handleProviderDecision(target: LocalUser, decision: 'verified' | 'rejected') {
    reviewProviderAccount(target, decision, { id: user.id, name: user.name });
    refreshAll();
    notify(decision === 'verified' ? ct.verified : ct.rejected);
  }

  function handlePaymentDecision(id: string, status: 'verified' | 'rejected') {
    reviewPaymentSubmission(id, status, { id: user.id, name: user.name });
    refreshAll();
    notify(status === 'verified' ? ct.verified : ct.rejected);
  }

  function handleSaveFees(e: React.FormEvent) {
    e.preventDefault();
    setFeeErr('');
    const check = validateFeeConfig(feeCfg);
    if (!check.valid) {
      setFeeErr(ct.err[check.error as keyof typeof ct.err]);
      return;
    }
    const saved = saveFeeConfig(feeCfg);
    setFeeCfg(saved);
    appendAudit({
      actorId: user.id,
      actorName: user.name,
      action: 'fees_updated',
      target: 'Platform fee rules',
      detail: `Dr ${saved.doctorOnboardingPkr} / Nurse ${saved.nurseOnboardingPkr} / Trial ${saved.patientTrialDays}d`,
    });
    setAudit(getAuditLog());
    notify(ct.feesSaved);
  }

  function handlePolicyField(key: PolicyEntry['key'], field: 'bodyEn' | 'bodyUr', value: string) {
    setPolicies((prev) => prev.map((p) => (p.key === key ? { ...p, [field]: value } : p)));
  }

  function handleSavePolicy(key: PolicyEntry['key']) {
    const now = new Date().toISOString();
    const next = policies.map((p) => (p.key === key ? { ...p, updatedAt: now } : p));
    savePolicies(next);
    setPolicies(next);
    appendAudit({
      actorId: user.id,
      actorName: user.name,
      action: 'policy_updated',
      target: key,
      detail: 'EN/UR text saved',
    });
    setAudit(getAuditLog());
    notify(ct.policySaved);
  }

  function handleResetPolicies() {
    const fresh = resetPolicies();
    setPolicies(fresh);
    appendAudit({
      actorId: user.id,
      actorName: user.name,
      action: 'policies_reset',
      target: 'All policies',
      detail: 'Defaults restored',
    });
    setAudit(getAuditLog());
    notify(ct.policyReset);
  }

  function handleExportJson() {
    const payload = exportSafeBackupJson();
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `homigo-care-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    appendAudit({
      actorId: user.id,
      actorName: user.name,
      action: 'backup_exported',
      target: 'Safe JSON',
      detail: `${users.length} users`,
    });
    setAudit(getAuditLog());
    notify(ct.exported);
  }

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'approvals', label: ct.tabs.approvals, icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'payments', label: ct.tabs.payments, icon: <Receipt className="w-4 h-4" /> },
    { id: 'policies', label: ct.tabs.policies, icon: <FileText className="w-4 h-4" /> },
    { id: 'guides', label: ct.tabs.guides, icon: <BookOpen className="w-4 h-4" /> },
  ];

  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          [ct.stats.total, counts.total],
          [ct.stats.patients, counts.patients],
          [ct.stats.doctors, counts.doctors],
          [ct.stats.nurses, counts.nurses],
          [ct.stats.pending, counts.pending],
          [ct.stats.bookings, bookingsCount],
        ].map(([label, val]) => (
          <div
            key={String(label)}
            className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-4"
          >
            <p className="font-latin text-2xl font-bold tabular-nums text-[#0e2024] dark:text-white leading-tight">
              {val}
            </p>
            <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8] mt-1">{label}</p>
          </div>
        ))}
      </div>

      <nav
        role="tablist"
        aria-label="Admin console sections"
        className="flex items-center gap-1 p-1.5 rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] overflow-x-auto"
      >
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`relative min-h-[42px] px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'text-[#0e2024] dark:text-white'
                  : 'text-[#4b6065] dark:text-[#9eb3b8] hover:text-[#0b5764] dark:hover:text-[#5ad2e3]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="adminPortalTab"
                  className="absolute inset-0 rounded-xl bg-[#e3f0f2] dark:bg-[#14323a]"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                {item.icon}
                {item.label}
              </span>
            </button>
          );
        })}
        {flash && (
          <span className="ms-auto pe-3 text-xs font-semibold text-[#116244] dark:text-[#6cd6ab] inline-flex items-center gap-1 shrink-0">
            <Check className="w-4 h-4" />
            {flash}
          </span>
        )}
      </nav>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
        >
          {tab === 'approvals' && (
            <section className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 sm:p-6 grid gap-4">
              <div>
                <h2 className="text-lg font-bold">{ct.queueTitle}</h2>
                <p className="text-xs sm:text-sm text-[#4b6065] dark:text-[#9eb3b8] mt-0.5">{ct.queueSub}</p>
              </div>
              {providers.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#c4d5d8] dark:border-[#2a454d] p-6 text-center text-sm text-[#4b6065] dark:text-[#9eb3b8]">
                  {ct.noProviders}
                </div>
              ) : (
                <ul className="grid gap-3">
                  {providers.map((p) => {
                    const prof = profiles[p.id];
                    const vStatus = prof?.verificationStatus || 'not_submitted';
                    const isVerified = p.status === 'active' || vStatus === 'verified';
                    return (
                      <li
                        key={p.id}
                        className="rounded-xl border border-[#d4e0e2] dark:border-[#21373e] bg-[#f7fafa] dark:bg-[#081317] p-4 grid gap-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-bold text-sm">{p.name}</p>
                            <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8] mt-0.5">
                              {p.role.toUpperCase()} · {p.city}
                              {prof?.specialty ? ` · ${prof.specialty}` : ''}
                              {prof?.licenseNumber ? ` · ${prof.licenseAuthority} ${prof.licenseNumber}` : ''}
                            </p>
                          </div>
                          <span
                            className={`text-xs font-semibold ${
                              isVerified
                                ? 'text-[#116244] dark:text-[#6cd6ab]'
                                : vStatus === 'rejected'
                                  ? 'text-[#a51d2a] dark:text-[#ff8e99]'
                                  : 'text-[#b83d19] dark:text-[#ff9c7d]'
                            }`}
                          >
                            {isVerified ? ct.verified : vStatus === 'rejected' ? ct.rejected : vStatus === 'pending' ? ct.pending : ct.notSubmitted}
                          </span>
                        </div>
                        {prof?.licenseDocId ? (
                          <ProviderDocThumb
                            docId={prof.licenseDocId}
                            alt={`${p.name} license`}
                            unavailableLabel={ct.docUnavailable}
                            className="h-24 w-auto rounded-lg border border-[#d4e0e2] dark:border-[#21373e] object-cover"
                          />
                        ) : (
                          <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8]">{ct.noDoc}</p>
                        )}
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleProviderDecision(p, 'verified')}
                            className="h-9 px-3.5 rounded-lg bg-[#0b5764] dark:bg-[#32a6b8] text-white dark:text-[#061316] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <BadgeCheck className="w-3.5 h-3.5" />
                            {ct.approve}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleProviderDecision(p, 'rejected')}
                            className="h-9 px-3.5 rounded-lg bg-[#fdecef] dark:bg-[#34161b] text-[#a51d2a] dark:text-[#ff8e99] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            {ct.reject}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}

          {tab === 'payments' && (
            <div className="grid lg:grid-cols-12 gap-5 items-start">
              <section className="lg:col-span-7 rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 grid gap-4">
                <div>
                  <h2 className="text-lg font-bold">{ct.payQueueTitle}</h2>
                  <p className="text-xs sm:text-sm text-[#4b6065] dark:text-[#9eb3b8] mt-0.5">{ct.payQueueSub}</p>
                </div>
                {payments.length === 0 ? (
                  <p className="text-sm text-[#4b6065] dark:text-[#9eb3b8]">{ct.noPayments}</p>
                ) : (
                  <ul className="grid gap-3">
                    {payments.map((pay) => (
                      <li
                        key={pay.id}
                        className="rounded-xl border border-[#d4e0e2] dark:border-[#21373e] bg-[#f7fafa] dark:bg-[#081317] p-4 grid gap-2.5"
                      >
                        <div className="flex flex-wrap justify-between gap-2 text-sm">
                          <strong>
                            {pay.providerName} ·{' '}
                            <span dir="ltr" className="font-latin tabular-nums">
                              PKR {pay.amountPkr.toLocaleString()}
                            </span>
                          </strong>
                          <span
                            className={`text-xs font-semibold ${
                              pay.status === 'verified'
                                ? 'text-[#116244] dark:text-[#6cd6ab]'
                                : pay.status === 'rejected'
                                  ? 'text-[#a51d2a] dark:text-[#ff8e99]'
                                  : 'text-[#b83d19] dark:text-[#ff9c7d]'
                            }`}
                          >
                            {pay.status === 'verified' ? ct.verified : pay.status === 'rejected' ? ct.rejected : ct.pending}
                          </span>
                        </div>
                        <p dir="ltr" className="font-latin text-xs text-[#4b6065] dark:text-[#9eb3b8] tabular-nums">
                          {pay.method.toUpperCase()} · TID: {pay.transactionId} · {pay.senderAccount}
                        </p>
                        {pay.receiptDocId && (
                          <ProviderDocThumb
                            docId={pay.receiptDocId}
                            alt={pay.transactionId}
                            unavailableLabel={ct.docUnavailable}
                            className="h-20 w-auto rounded-lg border border-[#d4e0e2] dark:border-[#21373e] object-cover"
                          />
                        )}
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handlePaymentDecision(pay.id, 'verified')}
                            className="h-9 px-3 rounded-lg bg-[#0b5764] dark:bg-[#32a6b8] text-white dark:text-[#061316] text-xs font-semibold cursor-pointer"
                          >
                            {ct.verifyPay}
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePaymentDecision(pay.id, 'rejected')}
                            className="h-9 px-3 rounded-lg bg-[#fdecef] dark:bg-[#34161b] text-[#a51d2a] dark:text-[#ff8e99] text-xs font-semibold cursor-pointer"
                          >
                            {ct.reject}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <form
                onSubmit={handleSaveFees}
                className="lg:col-span-5 rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 grid gap-3.5"
                noValidate
              >
                <div>
                  <h2 className="text-lg font-bold">{ct.feeTitle}</h2>
                  <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8] mt-0.5">{ct.feeSub}</p>
                </div>
                <label className="grid gap-1 text-xs font-semibold">
                  <span>{ct.doctorFee}</span>
                  <input
                    name="doctorOnboardingPkr"
                    type="number"
                    min={0}
                    dir="ltr"
                    value={feeCfg.doctorOnboardingPkr}
                    onChange={(e) => setFeeCfg((f) => ({ ...f, doctorOnboardingPkr: Number(e.target.value) }))}
                    className="font-latin h-10 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3 text-sm tabular-nums"
                  />
                </label>
                <label className="grid gap-1 text-xs font-semibold">
                  <span>{ct.nurseFee}</span>
                  <input
                    name="nurseOnboardingPkr"
                    type="number"
                    min={0}
                    dir="ltr"
                    value={feeCfg.nurseOnboardingPkr}
                    onChange={(e) => setFeeCfg((f) => ({ ...f, nurseOnboardingPkr: Number(e.target.value) }))}
                    className="font-latin h-10 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3 text-sm tabular-nums"
                  />
                </label>
                <label className="grid gap-1 text-xs font-semibold">
                  <span>{ct.trialDays}</span>
                  <input
                    name="patientTrialDays"
                    type="number"
                    min={0}
                    max={90}
                    dir="ltr"
                    value={feeCfg.patientTrialDays}
                    onChange={(e) => setFeeCfg((f) => ({ ...f, patientTrialDays: Number(e.target.value) }))}
                    className="font-latin h-10 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3 text-sm tabular-nums"
                  />
                </label>
                <label className="grid gap-1 text-xs font-semibold">
                  <span>{ct.commissionPct}</span>
                  <input
                    name="platformCommissionPct"
                    type="number"
                    min={0}
                    max={50}
                    dir="ltr"
                    value={feeCfg.platformCommissionPct}
                    onChange={(e) => setFeeCfg((f) => ({ ...f, platformCommissionPct: Number(e.target.value) }))}
                    className="font-latin h-10 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3 text-sm tabular-nums"
                  />
                </label>
                {feeErr && <p className="text-xs font-semibold text-[#a51d2a] dark:text-[#ff8e99]">{feeErr}</p>}
                <button
                  type="submit"
                  className="h-10 rounded-xl bg-[#0b5764] dark:bg-[#32a6b8] text-white dark:text-[#061316] text-sm font-semibold cursor-pointer"
                >
                  {ct.saveFees}
                </button>
              </form>
            </div>
          )}

          {tab === 'policies' && (
            <section className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 sm:p-6 grid gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">{ct.policiesTitle}</h2>
                  <p className="text-xs sm:text-sm text-[#4b6065] dark:text-[#9eb3b8] mt-0.5">{ct.policiesSub}</p>
                </div>
                <button
                  type="button"
                  onClick={handleResetPolicies}
                  className="h-9 px-3 rounded-lg border border-[#c4d5d8] dark:border-[#2a454d] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {ct.resetPolicies}
                </button>
              </div>
              <div className="grid gap-4">
                {policies.map((pol) => (
                  <div
                    key={pol.key}
                    className="rounded-xl border border-[#d4e0e2] dark:border-[#21373e] bg-[#f7fafa] dark:bg-[#081317] p-4 grid gap-3"
                  >
                    <h3 className="font-bold text-sm">{lang === 'ur' ? pol.titleUr : pol.titleEn}</h3>
                    <div className="grid md:grid-cols-2 gap-3">
                      <label className="grid gap-1 text-xs font-medium">
                        <span>{ct.enLabel}</span>
                        <textarea
                          rows={3}
                          dir="ltr"
                          value={pol.bodyEn}
                          onChange={(e) => handlePolicyField(pol.key, 'bodyEn', e.target.value)}
                          className="font-latin rounded-lg border border-[#c4d5d8] dark:border-[#2a454d] bg-white dark:bg-[#0d1c20] p-2.5 text-xs"
                        />
                      </label>
                      <label className="grid gap-1 text-xs font-medium">
                        <span>{ct.urLabel}</span>
                        <textarea
                          rows={3}
                          dir="rtl"
                          value={pol.bodyUr}
                          onChange={(e) => handlePolicyField(pol.key, 'bodyUr', e.target.value)}
                          className="rounded-lg border border-[#c4d5d8] dark:border-[#2a454d] bg-white dark:bg-[#0d1c20] p-2.5 text-xs leading-[1.9]"
                        />
                      </label>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleSavePolicy(pol.key)}
                        className="h-9 px-4 rounded-lg bg-[#0b5764] dark:bg-[#32a6b8] text-white dark:text-[#061316] text-xs font-semibold cursor-pointer"
                      >
                        {ct.savePolicy}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {tab === 'guides' && (
            <div className="grid lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7 grid gap-5">
                <section className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 grid gap-3">
                  <h2 className="text-lg font-bold">{ct.guidesTitle}</h2>
                  <ul className="grid gap-2.5">
                    {ct.guides.map((g) => (
                      <li
                        key={g.role}
                        className="rounded-xl border border-[#d4e0e2] dark:border-[#21373e] bg-[#f7fafa] dark:bg-[#081317] p-3.5 text-sm"
                      >
                        <p className="font-bold text-[#0b5764] dark:text-[#5ad2e3]">{g.role}</p>
                        <p className="text-xs sm:text-sm text-[#4b6065] dark:text-[#9eb3b8] mt-1">{g.steps}</p>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold">{ct.exportTitle}</h3>
                    <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8] mt-0.5">{ct.exportSub}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="h-10 px-4 rounded-xl bg-[#0b5764] dark:bg-[#32a6b8] text-white dark:text-[#061316] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    {ct.exportBtn}
                  </button>
                </section>
              </div>

              <section className="lg:col-span-5 rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 grid gap-3">
                <h2 className="text-lg font-bold">{ct.auditTitle}</h2>
                {audit.length === 0 ? (
                  <p className="text-sm text-[#4b6065] dark:text-[#9eb3b8]">{ct.noAudit}</p>
                ) : (
                  <ul className="grid gap-2 max-h-[380px] overflow-y-auto">
                    {audit.map((a) => (
                      <li
                        key={a.id}
                        className="rounded-xl border border-[#d4e0e2] dark:border-[#21373e] bg-[#f7fafa] dark:bg-[#081317] p-3 text-xs"
                      >
                        <div className="flex justify-between gap-2 font-semibold">
                          <span>{a.action}</span>
                          <span dir="ltr" className="font-latin text-[#4b6065] dark:text-[#9eb3b8] tabular-nums">
                            {a.createdAt.slice(11, 19)}
                          </span>
                        </div>
                        <p className="mt-1 text-[#4b6065] dark:text-[#9eb3b8]">
                          {a.target} — {a.detail}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
