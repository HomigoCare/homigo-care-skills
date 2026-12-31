'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Phone,
  Lock,
  Mail,
  User,
  MapPin,
  KeyRound,
  Eye,
  EyeOff,
  AlertCircle,
  Check,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import {
  PAKISTAN_CITIES,
  normalizePakPhone,
  validatePin,
  validateEmail,
  generateOtp,
  verifyOtp,
  generateRecoveryCode,
  normalizeRecoveryCode,
  createSalt,
  hashSecret,
  type LocalUser,
  type UserRole,
} from '@/lib/auth-core';
import { addUser, findUserByPhone, hasAdmin, setSession, updateUser } from '@/lib/local-store';
import { COPY, type Lang } from '@/lib/copy';

interface Props {
  open: boolean;
  role: UserRole;
  lang: Lang;
  onClose: () => void;
  onRoleChange: (r: UserRole) => void;
  onAuthenticated: (user: LocalUser) => void;
}

type Step = 'auth' | 'otp' | 'recovery';

export default function AuthSheet({ open, role, lang, onClose, onRoleChange, onAuthenticated }: Props) {
  const t = COPY[lang];
  const isAdmin = role === 'admin';
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [step, setStep] = useState<Step>('auth');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState<string>('Islamabad');
  const [pin, setPin] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');

  const [otpRecord, setOtpRecord] = useState<{ code: string; expiresAt: number } | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [pendingUser, setPendingUser] = useState<Omit<LocalUser, 'id' | 'recoveryCode' | 'createdAt'> | null>(null);
  const [recCode, setRecCode] = useState('');

  const adminExists = open ? hasAdmin() : false;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const effectiveMode = isAdmin ? (adminExists ? 'signin' : 'admin-setup') : mode;
  const ArrowIcon = lang === 'ur' ? ArrowLeft : ArrowRight;

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const phoneRes = normalizePakPhone(phone);
    if (!phoneRes.valid) return setError(t.err[phoneRes.error as keyof typeof t.err]);
    const pinRes = validatePin(pin);
    if (!pinRes.valid) return setError(t.err[pinRes.error as keyof typeof t.err]);

    if (effectiveMode === 'signin') {
      const existing = findUserByPhone(phoneRes.normalized);
      if (!existing || existing.role !== role) return setError(t.err.login_failed);
      const hashed = await hashSecret(pin, existing.salt);
      if (hashed !== existing.pinHash) return setError(t.err.login_failed);
      setSession(existing.id, existing.role);
      onAuthenticated(existing);
      return;
    }

    if (!name.trim()) return setError(t.err.name_required);
    const emailRes = validateEmail(email);
    if (!emailRes.valid) return setError(t.err[emailRes.error as keyof typeof t.err]);
    if (pin !== pinConfirm) return setError(t.err.pin_mismatch);
    if (findUserByPhone(phoneRes.normalized)) return setError(t.err.phone_exists);

    const salt = createSalt();
    const pinHash = await hashSecret(pin, salt);

    if (effectiveMode === 'admin-setup') {
      const created: LocalUser = {
        id: `usr_${Date.now()}`,
        role: 'admin',
        status: 'active',
        name: name.trim(),
        phone: phoneRes.normalized,
        displayPhone: phoneRes.display,
        email: emailRes.normalized,
        city,
        salt,
        pinHash,
        recoveryCode: generateRecoveryCode(),
        createdAt: new Date().toISOString(),
      };
      addUser(created);
      setSession(created.id, created.role);
      onAuthenticated(created);
      return;
    }

    setPendingUser({
      role,
      status: role === 'patient' ? 'active' : 'pending',
      name: name.trim(),
      phone: phoneRes.normalized,
      displayPhone: phoneRes.display,
      email: emailRes.normalized,
      city,
      salt,
      pinHash,
    });
    setOtpRecord({ code: generateOtp(), expiresAt: Date.now() + 5 * 60 * 1000 });
    setOtpInput('');
    setStep('otp');
  }

  function handleOtpSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const check = verifyOtp(otpRecord, otpInput);
    if (!check.valid) return setError(t.err[check.error as keyof typeof t.err]);
    if (!pendingUser) return setStep('auth');

    const created: LocalUser = {
      ...pendingUser,
      id: `usr_${Date.now()}`,
      recoveryCode: generateRecoveryCode(),
      createdAt: new Date().toISOString(),
    };
    addUser(created);
    setSession(created.id, created.role);
    onAuthenticated(created);
  }

  async function handleRecoverySubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const phoneRes = normalizePakPhone(phone);
    if (!phoneRes.valid) return setError(t.err[phoneRes.error as keyof typeof t.err]);
    const emailRes = validateEmail(email);
    if (!emailRes.valid) return setError(t.err[emailRes.error as keyof typeof t.err]);
    if (!normalizeRecoveryCode(recCode)) return setError(t.err.recovery_required);
    const pinRes = validatePin(pin);
    if (!pinRes.valid) return setError(t.err[pinRes.error as keyof typeof t.err]);

    const existing = findUserByPhone(phoneRes.normalized);
    if (
      !existing ||
      existing.email.toLowerCase() !== emailRes.normalized ||
      normalizeRecoveryCode(existing.recoveryCode) !== normalizeRecoveryCode(recCode)
    ) {
      return setError(t.err.recovery_failed);
    }

    const salt = createSalt();
    const pinHash = await hashSecret(pin, salt);
    updateUser(existing.id, { salt, pinHash });
    setSuccessMsg(lang === 'ur' ? 'PIN اپ ڈیٹ ہو گیا۔' : 'PIN updated. Sign in now.');
    setStep('auth');
    setMode('signin');
    setPin('');
  }

  const roles: UserRole[] = ['patient', 'doctor', 'nurse', 'admin'];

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
            aria-label={t.roleLabel[role]}
            initial={{ x: lang === 'ur' ? '-100%' : '100%' }}
            animate={{ x: 0 }}
            exit={{ x: lang === 'ur' ? '-100%' : '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full md:max-w-md max-h-[90dvh] md:h-full overflow-y-auto rounded-t-3xl md:rounded-none bg-white dark:bg-[#0d1c20] border-t md:border-t-0 md:border-s border-[#d4e0e2] dark:border-[#21373e] px-5 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:p-6 flex flex-col gap-4 sm:gap-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0b5764] dark:text-[#32a6b8]">
                  {t.roleLabel[role]}
                </p>
                <h2 className={`font-bold text-[#0e2024] dark:text-[#ebf3f5] ${lang === 'ur' ? 'text-[1.4rem] leading-[1.95]' : 'text-2xl tracking-tight leading-tight'}`}>
                  {step === 'otp'
                    ? t.otpTitle
                    : step === 'recovery'
                      ? t.recoveryTitle
                      : effectiveMode === 'admin-setup'
                        ? t.adminSetup
                        : effectiveMode === 'signup'
                          ? t.createAccount
                          : t.signIn}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.close}
                className="w-10 h-10 rounded-xl border border-[#d4e0e2] dark:border-[#21373e] flex items-center justify-center hover:bg-[#edf3f4] dark:hover:bg-[#172b32] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {step === 'auth' && (
              <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#edf3f4] dark:bg-[#14262b]">
                {roles.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      onRoleChange(r);
                      setError('');
                      setMode('signin');
                    }}
                    className={`relative min-h-[38px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap flex items-center justify-center cursor-pointer ${
                      role === r
                        ? 'text-[#0e2024] dark:text-white'
                        : 'text-[#4b6065] dark:text-[#9eb3b8]'
                    }`}
                  >
                    {role === r && (
                      <motion.span
                        layoutId="sheetRolePill"
                        className="absolute inset-0 rounded-lg bg-white dark:bg-[#0b5764] shadow-xs"
                        transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      />
                    )}
                    <span className="relative z-10">{t.roleLabel[r]}</span>
                  </button>
                ))}
              </div>
            )}

            {step === 'auth' && !isAdmin && (
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl border border-[#d4e0e2] dark:border-[#21373e]">
                {(['signin', 'signup'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setMode(m);
                      setError('');
                    }}
                    className={`relative py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                      mode === m
                        ? 'text-white'
                        : 'text-[#4b6065] dark:text-[#9eb3b8]'
                    }`}
                  >
                    {mode === m && (
                      <motion.span
                        layoutId="sheetModePill"
                        className="absolute inset-0 rounded-lg bg-[#0b5764] dark:bg-[#32a6b8]"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      />
                    )}
                    <span className={`relative z-10 ${mode === m ? 'dark:text-[#061316]' : ''}`}>
                      {m === 'signin' ? t.signIn : t.createAccount}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {successMsg && (
              <div className="flex items-center gap-2 rounded-xl bg-[#e6f5ee] dark:bg-[#112c22] text-[#116244] dark:text-[#6cd6ab] px-3.5 py-2.5 text-sm font-medium">
                <Check className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {step === 'auth' && (
              <form onSubmit={handleAuthSubmit} className="grid gap-4" noValidate>
                {(effectiveMode === 'signup' || effectiveMode === 'admin-setup') && (
                  <Field label={t.nameLabel} icon={<User className="w-4 h-4" />}>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ayesha Siddiqui"
                      className="w-full h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] ps-10 pe-3 text-sm"
                    />
                  </Field>
                )}

                <Field label={t.phoneLabel} icon={<Phone className="w-4 h-4" />}>
                  <input
                    dir="ltr"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0300-1234567"
                    className="w-full h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] ps-10 pe-3 text-sm tabular-nums"
                  />
                </Field>

                {(effectiveMode === 'signup' || effectiveMode === 'admin-setup') && (
                  <>
                    <Field label={t.emailLabel} icon={<Mail className="w-4 h-4" />}>
                      <input
                        dir="ltr"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] ps-10 pe-3 text-sm"
                      />
                    </Field>
                    <Field label={t.cityLabel} icon={<MapPin className="w-4 h-4" />}>
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] ps-10 pe-3 text-sm"
                      >
                        {PAKISTAN_CITIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </Field>
                  </>
                )}

                <Field label={t.pinLabel} icon={<Lock className="w-4 h-4" />}>
                  <input
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={6}
                    type={showPin ? 'text' : 'password'}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="4–6 digits"
                    className="w-full h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] ps-10 pe-11 text-sm tabular-nums"
                  />
                  <button
                    type="button"
                    aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    onClick={() => setShowPin((s) => !s)}
                    className="absolute inset-y-0 end-0 w-11 flex items-center justify-center text-[#4b6065] dark:text-[#9eb3b8] cursor-pointer"
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </Field>

                {(effectiveMode === 'signup' || effectiveMode === 'admin-setup') && (
                  <Field label={t.pinConfirmLabel} icon={<KeyRound className="w-4 h-4" />}>
                    <input
                      dir="ltr"
                      inputMode="numeric"
                      maxLength={6}
                      type={showPin ? 'text' : 'password'}
                      value={pinConfirm}
                      onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="••••"
                      className="w-full h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] ps-10 pe-3 text-sm tabular-nums"
                    />
                  </Field>
                )}

                {error && (
                  <div role="alert" className="flex items-start gap-2 rounded-xl bg-[#fdecef] dark:bg-[#34161b] text-[#a51d2a] dark:text-[#ff8e99] px-3.5 py-2.5 text-sm font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="h-12 rounded-xl bg-[#0b5764] hover:bg-[#08444e] dark:bg-[#32a6b8] dark:hover:bg-[#4ab7c8] text-white dark:text-[#061316] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>
                    {effectiveMode === 'admin-setup'
                      ? t.submitAdmin
                      : effectiveMode === 'signup'
                        ? t.submitCreate
                        : t.submitSignIn}
                  </span>
                  <ArrowIcon className="w-4 h-4" />
                </button>

                {effectiveMode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setStep('recovery');
                      setError('');
                    }}
                    className="text-sm font-semibold text-[#0b5764] dark:text-[#32a6b8] hover:underline mx-auto cursor-pointer"
                  >
                    {t.forgotPin}
                  </button>
                )}
              </form>
            )}

            {step === 'otp' && (
              <form onSubmit={handleOtpSubmit} className="grid gap-4" noValidate>
                <div className="rounded-2xl border border-dashed border-[#0b5764] dark:border-[#32a6b8] bg-[#e3f0f2] dark:bg-[#14323a] p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#0b5764] dark:text-[#32a6b8]">{t.otpDemo}</p>
                    <p dir="ltr" className="text-2xl font-bold tracking-[0.2em] tabular-nums text-[#0e2024] dark:text-white mt-0.5">
                      {otpRecord?.code}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setOtpInput(otpRecord?.code ?? '')}
                      className="h-10 px-3.5 rounded-xl bg-white dark:bg-[#0d1c20] border border-[#c4d5d8] dark:border-[#2a454d] text-xs font-semibold cursor-pointer"
                    >
                      {t.otpFill}
                    </button>
                    <button
                      type="button"
                      aria-label="Regenerate OTP"
                      onClick={() => setOtpRecord({ code: generateOtp(), expiresAt: Date.now() + 5 * 60 * 1000 })}
                      className="w-10 h-10 rounded-xl bg-white dark:bg-[#0d1c20] border border-[#c4d5d8] dark:border-[#2a454d] flex items-center justify-center cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <input
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  aria-label="OTP Code"
                  className="w-full h-14 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] text-center text-2xl font-bold tracking-[0.35em] tabular-nums"
                />

                {error && (
                  <div role="alert" className="flex items-start gap-2 rounded-xl bg-[#fdecef] dark:bg-[#34161b] text-[#a51d2a] dark:text-[#ff8e99] px-3.5 py-2.5 text-sm font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="h-12 rounded-xl bg-[#0b5764] dark:bg-[#32a6b8] text-white dark:text-[#061316] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  {t.otpVerify}
                </button>
                <button
                  type="button"
                  onClick={() => setStep('auth')}
                  className="text-sm font-medium text-[#4b6065] dark:text-[#9eb3b8] hover:underline mx-auto cursor-pointer"
                >
                  {t.back}
                </button>
              </form>
            )}

            {step === 'recovery' && (
              <form onSubmit={handleRecoverySubmit} className="grid gap-4" noValidate>
                <Field label={t.phoneLabel} icon={<Phone className="w-4 h-4" />}>
                  <input
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0300-1234567"
                    className="w-full h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] ps-10 pe-3 text-sm"
                  />
                </Field>
                <Field label={t.emailLabel} icon={<Mail className="w-4 h-4" />}>
                  <input
                    dir="ltr"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] ps-10 pe-3 text-sm"
                  />
                </Field>
                <Field label={t.recoveryCode} icon={<KeyRound className="w-4 h-4" />}>
                  <input
                    dir="ltr"
                    value={recCode}
                    onChange={(e) => setRecCode(e.target.value.toUpperCase())}
                    placeholder="ABC-234"
                    className="w-full h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] ps-10 pe-3 text-sm uppercase tabular-nums"
                  />
                </Field>
                <Field label={t.newPin} icon={<Lock className="w-4 h-4" />}>
                  <input
                    dir="ltr"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="4–6 digits"
                    className="w-full h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] ps-10 pe-3 text-sm tabular-nums"
                  />
                </Field>

                {error && (
                  <div role="alert" className="flex items-start gap-2 rounded-xl bg-[#fdecef] dark:bg-[#34161b] text-[#a51d2a] dark:text-[#ff8e99] px-3.5 py-2.5 text-sm font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="h-12 rounded-xl bg-[#0b5764] dark:bg-[#32a6b8] text-white dark:text-[#061316] font-semibold text-sm cursor-pointer"
                >
                  {t.resetBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setStep('auth')}
                  className="text-sm font-medium text-[#4b6065] dark:text-[#9eb3b8] hover:underline mx-auto cursor-pointer"
                >
                  {t.back}
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Field({
  label,
  icon,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-1.5">
      <span className="text-xs font-semibold text-[#2d4349] dark:text-[#b7cad0]">{label}</span>
      <span className="relative flex items-center">
        <span className="absolute start-3.5 text-[#5b7177] dark:text-[#8ea5ab] pointer-events-none">
          {icon}
        </span>
        {children}
      </span>
    </label>
  );
}
