'use client';

import { useState } from 'react';
import { Check, Receipt, ShieldAlert, Trash2, Upload } from 'lucide-react';
import type { LocalUser } from '@/lib/auth-core';
import { validateUploadFile } from '@/lib/patient-core';
import { deleteMediaFile, saveMediaFile } from '@/lib/patient-store';
import {
  ONBOARDING_FEE_PKR,
  PAYMENT_METHODS,
  validatePaymentSubmission,
  type PaymentMethod,
  type PaymentSubmission,
  type ProviderProfile,
} from '@/lib/provider-core';
import { addPaymentSubmission, saveProviderProfile } from '@/lib/provider-store';
import { getFeeConfig } from '@/lib/admin-store';
import { PROVIDER_COPY } from '@/lib/provider-copy';
import type { Lang } from '@/lib/copy';
import ProviderDocThumb from './ProviderDocThumb';

let paySeq = 0;
function nextPayId(prefix: string): string {
  paySeq += 1;
  return `${prefix}_${Date.now()}_${paySeq}`;
}

interface Props {
  user: LocalUser;
  profile: ProviderProfile;
  payments: PaymentSubmission[];
  lang: Lang;
  onPaymentsChange: (list: PaymentSubmission[]) => void;
  onProfileChange: (p: ProviderProfile) => void;
}

export default function PaymentsView({
  user,
  profile,
  payments,
  lang,
  onPaymentsChange,
  onProfileChange,
}: Props) {
  const ct = PROVIDER_COPY[lang];
  const feeCfg = getFeeConfig();
  const amountPkr =
    profile.role === 'nurse'
      ? feeCfg.nurseOnboardingPkr ?? ONBOARDING_FEE_PKR.nurse
      : feeCfg.doctorOnboardingPkr ?? ONBOARDING_FEE_PKR.doctor;
  const [method, setMethod] = useState<PaymentMethod>('jazzcash');
  const [senderAccount, setSenderAccount] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [receiptDocId, setReceiptDocId] = useState('');
  const [err, setErr] = useState('');
  const [flash, setFlash] = useState('');

  async function handleReceipt(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErr('');
    const check = validateUploadFile(file);
    if (!check.valid) {
      setErr(ct.err[check.error as keyof typeof ct.err]);
      return;
    }
    const id = nextPayId('rcpt');
    try {
      await saveMediaFile({
        id,
        mime: file.type,
        name: file.name,
        size: file.size,
        blob: file,
        createdAt: new Date().toISOString(),
      });
      if (receiptDocId) {
        deleteMediaFile(receiptDocId).catch(() => {});
      }
      setReceiptDocId(id);
    } catch {
      setErr(ct.err.file_size);
    }
  }

  async function handleRemoveReceipt() {
    if (!receiptDocId) return;
    try {
      await deleteMediaFile(receiptDocId);
    } catch {
      // Ignore
    }
    setReceiptDocId('');
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    const check = validatePaymentSubmission({ method, senderAccount, transactionId });
    if (!check.valid) {
      setErr(ct.err[check.error as keyof typeof ct.err]);
      return;
    }
    const entry: PaymentSubmission = {
      id: nextPayId('pay'),
      providerId: user.id,
      providerName: user.name,
      role: profile.role,
      amountPkr,
      method,
      senderAccount: senderAccount.trim(),
      transactionId: check.normalizedTid,
      receiptDocId,
      status: 'submitted',
      createdAt: new Date().toISOString(),
    };
    addPaymentSubmission(entry);
    onPaymentsChange([entry, ...payments]);
    if (profile.verificationStatus === 'not_submitted') {
      onProfileChange(saveProviderProfile({ ...profile, verificationStatus: 'pending' }));
    }
    setSenderAccount('');
    setTransactionId('');
    setReceiptDocId('');
    setFlash(ct.paySubmitted);
    setTimeout(() => setFlash(''), 2600);
  }

  return (
    <div className="grid gap-5">
      <div className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold">{ct.payTitle}</h2>
          <p className="text-xs sm:text-sm text-[#4b6065] dark:text-[#9eb3b8] mt-0.5 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-[#b83d19] dark:text-[#ff9c7d] shrink-0" />
            <span>{ct.paySub}</span>
          </p>
        </div>
        <div className="rounded-xl bg-[#e3f0f2] dark:bg-[#14323a] px-4 py-2.5 text-end">
          <p className="text-[11px] font-semibold text-[#4b6065] dark:text-[#9eb3b8]">{ct.feeLabel}</p>
          <p dir="ltr" className="font-latin text-xl font-extrabold tabular-nums text-[#0b5764] dark:text-[#5ad2e3]">
            PKR {amountPkr.toLocaleString()}
          </p>
          <p className="text-[11px] text-[#4b6065] dark:text-[#9eb3b8]">{ct.oneTime}</p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 sm:p-6 grid gap-4"
        noValidate
      >
        <div className="grid gap-2">
          <p className="text-sm font-semibold">{ct.methodLabel}</p>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={method === m}
                onClick={() => setMethod(m)}
                className={`h-10 px-4 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                  method === m
                    ? 'border-[#0b5764] dark:border-[#32a6b8] bg-[#0b5764] dark:bg-[#32a6b8] text-white dark:text-[#061316]'
                    : 'border-[#c4d5d8] dark:border-[#2a454d] text-[#4b6065] dark:text-[#9eb3b8]'
                }`}
              >
                {ct.methods[m]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <label className="grid gap-1.5 text-sm font-medium">
            <span>{method === 'bank' ? ct.senderBank : ct.senderPhone}</span>
            <input
              name="senderAccount"
              dir="ltr"
              value={senderAccount}
              onChange={(e) => setSenderAccount(e.target.value)}
              placeholder={method === 'bank' ? 'PK36XXXX0000000000000000' : '0300-1234567'}
              className="font-latin h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3.5 text-sm"
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span>{ct.tidLabel}</span>
            <input
              name="transactionId"
              dir="ltr"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder={ct.tidPh}
              className="font-latin h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3.5 text-sm uppercase"
            />
          </label>
        </div>

        <div className="rounded-xl border border-[#d4e0e2] dark:border-[#21373e] bg-[#f7fafa] dark:bg-[#081317] p-4 grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">{ct.receiptLabel}</span>
            <div className="flex items-center gap-2">
              <label className="h-9 px-3 rounded-lg border border-[#c4d5d8] dark:border-[#2a454d] bg-white dark:bg-[#0d1c20] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {receiptDocId ? ct.replaceDoc : ct.uploadDoc}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  data-testid="provider-receipt-input"
                  onChange={handleReceipt}
                />
              </label>
              {receiptDocId && (
                <button
                  type="button"
                  onClick={handleRemoveReceipt}
                  className="h-9 px-2.5 rounded-lg bg-[#fdecef] dark:bg-[#34161b] text-[#a51d2a] dark:text-[#ff8e99] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {ct.removeDoc}
                </button>
              )}
            </div>
          </div>
          {receiptDocId && (
            <ProviderDocThumb
              docId={receiptDocId}
              alt={ct.receiptLabel}
              unavailableLabel={ct.docUnavailable}
            />
          )}
        </div>

        {err && (
          <p role="alert" className="text-xs font-semibold text-[#a51d2a] dark:text-[#ff8e99]">
            {err}
          </p>
        )}
        {flash && (
          <p className="text-xs font-semibold text-[#116244] dark:text-[#6cd6ab] inline-flex items-center gap-1.5">
            <Check className="w-4 h-4" />
            {flash}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="h-11 px-5 rounded-xl bg-[#0b5764] dark:bg-[#32a6b8] text-white dark:text-[#061316] text-sm font-semibold cursor-pointer"
          >
            {ct.submitPay}
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 grid gap-3">
        <h3 className="text-base font-bold flex items-center gap-2">
          <Receipt className="w-4 h-4 text-[#0b5764] dark:text-[#32a6b8]" />
          {ct.payHistory}
        </h3>
        {payments.length === 0 ? (
          <p className="text-sm text-[#4b6065] dark:text-[#9eb3b8]">{ct.noPayments}</p>
        ) : (
          <ul className="grid gap-3">
            {payments.map((p) => (
              <li
                key={p.id}
                className="rounded-xl border border-[#d4e0e2] dark:border-[#21373e] bg-[#f7fafa] dark:bg-[#081317] p-3.5 grid gap-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold">
                    {ct.methods[p.method]} ·{' '}
                    <span dir="ltr" className="font-latin tabular-nums">
                      PKR {p.amountPkr.toLocaleString()}
                    </span>
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      p.status === 'verified'
                        ? 'text-[#116244] dark:text-[#6cd6ab]'
                        : p.status === 'rejected'
                          ? 'text-[#a51d2a] dark:text-[#ff8e99]'
                          : 'text-[#b83d19] dark:text-[#ff9c7d]'
                    }`}
                  >
                    {ct.payStatus[p.status]}
                  </span>
                </div>
                <p dir="ltr" className="font-latin text-xs text-[#4b6065] dark:text-[#9eb3b8] tabular-nums">
                  TID: {p.transactionId} · {p.senderAccount}
                </p>
                {p.receiptDocId && (
                  <ProviderDocThumb
                    docId={p.receiptDocId}
                    alt={p.transactionId}
                    unavailableLabel={ct.docUnavailable}
                    className="h-20 w-auto rounded-lg border border-[#d4e0e2] dark:border-[#21373e] object-cover"
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
