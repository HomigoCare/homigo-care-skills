'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  ArrowLeft,
  HeartPulse,
  Stethoscope,
  BadgeCheck,
  ShieldCheck,
  Moon,
  Sun,
  Globe,
  CheckCircle2,
  Clock,
  X,
} from 'lucide-react';
import { computeCounts, type LocalUser, type UserRole } from '@/lib/auth-core';
import { clearSession, findUserById, getPrefs, getSession, getUsers, savePrefs } from '@/lib/local-store';
import { COPY, type Lang } from '@/lib/copy';
import AuthSheet from './AuthSheet';
import AccountDashboard from './AccountDashboard';

export default function HomigoApp() {
  const [lang, setLang] = useState<Lang>('en');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [user, setUser] = useState<LocalUser | null>(null);
  const [previewRole, setPreviewRole] = useState<UserRole>('patient');
  const [counts, setCounts] = useState({ total: 0, patients: 0, doctors: 0, nurses: 0, admins: 0, pending: 0 });
  const [authOpen, setAuthOpen] = useState(false);
  const [authRole, setAuthRole] = useState<UserRole>('patient');
  const [infoModal, setInfoModal] = useState<'guide' | 'policy' | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const p = getPrefs();
      setLang(p.lang);
      setTheme(p.theme);
      const session = getSession();
      if (session?.userId) {
        const existing = findUserById(session.userId);
        if (existing) setUser(existing);
      }
      setCounts(computeCounts(getUsers()));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const t = COPY[lang];
  const ArrowIcon = lang === 'ur' ? ArrowLeft : ArrowRight;

  function openRole(r: UserRole) {
    setAuthRole(r);
    setAuthOpen(true);
  }

  function handleToggleLang() {
    const next: Lang = lang === 'en' ? 'ur' : 'en';
    setLang(next);
    savePrefs({ lang: next });
  }

  function handleToggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    savePrefs({ theme: next });
  }

  function handleAuthenticated(loggedIn: LocalUser) {
    setUser(loggedIn);
    setAuthOpen(false);
    setCounts(computeCounts(getUsers()));
  }

  function handleSignOut() {
    clearSession();
    setUser(null);
    setCounts(computeCounts(getUsers()));
  }

  const rolesMeta: { id: UserRole; title: string; sub: string; icon: React.ReactNode }[] = [
    { id: 'patient', title: t.needCare, sub: t.needCareSub, icon: <HeartPulse className="w-5 h-5" /> },
    { id: 'doctor', title: t.proDoctor, sub: t.proDoctorSub, icon: <Stethoscope className="w-5 h-5" /> },
    { id: 'nurse', title: t.proNurse, sub: t.proNurseSub, icon: <BadgeCheck className="w-5 h-5" /> },
    { id: 'admin', title: t.proAdmin, sub: t.proAdminSub, icon: <ShieldCheck className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#d4e0e2]/80 dark:border-[#21373e] bg-[#f7fafa]/90 dark:bg-[#071114]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-16 px-5 sm:px-8 flex items-center justify-between gap-8">
          <a
            href="#overview"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-[#0e2024] dark:text-white"
          >
            <Image
              src="/brand/icon-256.webp"
              alt=""
              width={28}
              height={28}
              referrerPolicy="no-referrer"
              className="w-7 h-7 object-contain"
            />
            <span className="font-bold tracking-tight text-base">HOMIGO CARE</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4b6065] dark:text-[#9eb3b8]">
            <a href="#overview" className="hover:text-[#0b5764] dark:hover:text-[#32a6b8] transition-colors whitespace-nowrap shrink-0">
              {t.navHome}
            </a>
            <a href="#services" className="hover:text-[#0b5764] dark:hover:text-[#32a6b8] transition-colors whitespace-nowrap shrink-0">
              {t.navCare}
            </a>
            <a href="#roles" className="hover:text-[#0b5764] dark:hover:text-[#32a6b8] transition-colors whitespace-nowrap shrink-0">
              {t.navRoles}
            </a>
            <button
              type="button"
              onClick={() => setInfoModal('guide')}
              className="hover:text-[#0b5764] dark:hover:text-[#32a6b8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.navGuide}
            </button>
          </nav>

          <button
            type="button"
            onClick={() => (user ? document.getElementById('account-area')?.scrollIntoView({ behavior: 'smooth' }) : openRole('patient'))}
            className="h-10 px-4 rounded-xl bg-[#0b5764] hover:bg-[#08444e] dark:bg-[#32a6b8] dark:hover:bg-[#4ab7c8] text-white dark:text-[#061316] text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {user ? t.roleLabel[user.role] : t.openApp}
          </button>
        </div>
      </header>

      <main className="flex-1">
        {user ? (
          <div id="account-area">
            <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-6 flex items-center justify-end gap-2">
              <UtilityControls lang={lang} theme={theme} onLang={handleToggleLang} onTheme={handleToggleTheme} />
            </div>
            <AccountDashboard
              user={user}
              lang={lang}
              onUpdate={(u) => {
                setUser(u);
                setCounts(computeCounts(getUsers()));
              }}
              onSignOut={handleSignOut}
            />
          </div>
        ) : (
          <>
            {/* Editorial Split Hero with Working Local Preview */}
            <section id="overview" className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
              <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-between gap-8">
                  <div className="flex items-center gap-2">
                    <UtilityControls lang={lang} theme={theme} onLang={handleToggleLang} onTheme={handleToggleTheme} />
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-[#0b5764] dark:text-[#32a6b8] mb-3">
                      {t.tagline}
                    </p>
                    <h1 className="text-[clamp(2rem,4.8vw,3.9rem)] font-bold leading-[1.1] tracking-tight text-[#0e2024] dark:text-white">
                      {t.heroTitle}
                    </h1>
                    <p className="mt-4 text-base sm:text-lg text-[#4b6065] dark:text-[#9eb3b8] max-w-md">
                      {t.heroSub}
                    </p>
                    <div className="mt-7 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openRole('patient')}
                        className="h-12 px-6 rounded-xl bg-[#0b5764] hover:bg-[#08444e] dark:bg-[#32a6b8] dark:hover:bg-[#4ab7c8] text-white dark:text-[#061316] font-semibold text-sm flex items-center gap-2 transition-transform active:scale-[0.98] cursor-pointer"
                      >
                        {t.heroPrimary}
                        <ArrowIcon className="w-4 h-4" />
                      </button>
                      <a
                        href="#roles"
                        className="h-12 px-5 rounded-xl border border-[#b8cbce] dark:border-[#2a454d] text-[#0e2024] dark:text-[#ebf3f5] font-semibold text-sm flex items-center hover:bg-[#edf3f4] dark:hover:bg-[#14262b] transition-colors"
                      >
                        {t.heroSecondary}
                      </a>
                    </div>
                  </div>

                  <p className="text-xs text-[#5b7177] dark:text-[#8ea5ab]">{t.offlineNote}</p>
                </div>

                {/* Live Interactive Console Preview */}
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="lg:col-span-6 rounded-3xl overflow-hidden border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] flex flex-col"
                >
                  <div className="relative h-60 sm:h-72 overflow-hidden">
                    <Image
                      src="/images/onboarding-home-care.jpg"
                      alt="Home healthcare consultation"
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#071f24]/90 via-[#071f24]/25 to-transparent flex flex-col justify-end p-6">
                      <p className="text-xs font-medium text-white/80">{t.livePreviewLabel}</p>
                      <div className="mt-2 grid grid-cols-3 gap-4 text-white">
                        <div>
                          <p className="text-2xl font-bold tabular-nums">{counts.total}</p>
                          <p className="text-xs text-white/75">{t.previewTotal}</p>
                        </div>
                        <div>
                          <p className="text-2xl font-bold tabular-nums">{counts.doctors + counts.nurses}</p>
                          <p className="text-xs text-white/75">
                            {t.previewDoctors} {lang === 'ur' ? 'اور' : '&'} {t.previewNurses}
                          </p>
                        </div>
                        <div>
                          <p className="text-2xl font-bold tabular-nums">{counts.patients}</p>
                          <p className="text-xs text-white/75">{t.previewPatients}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#edf3f4] dark:bg-[#14262b]">
                      {(['patient', 'doctor', 'nurse', 'admin'] as UserRole[]).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setPreviewRole(r)}
                          className={`relative py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                            previewRole === r
                              ? 'text-[#0e2024] dark:text-white'
                              : 'text-[#4b6065] dark:text-[#9eb3b8]'
                          }`}
                        >
                          {previewRole === r && (
                            <motion.span
                              layoutId="heroPreviewTab"
                              className="absolute inset-0 rounded-lg bg-white dark:bg-[#0b5764] shadow-xs"
                              transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                            />
                          )}
                          <span className="relative z-10">{t.roleLabel[r]}</span>
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-4 pt-1">
                      <div>
                        <p className="text-sm font-bold text-[#0e2024] dark:text-white">
                          {rolesMeta.find((m) => m.id === previewRole)?.title}
                        </p>
                        <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8] mt-0.5">
                          {rolesMeta.find((m) => m.id === previewRole)?.sub}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openRole(previewRole)}
                        className="h-10 px-4 rounded-xl bg-[#0b5764] dark:bg-[#32a6b8] text-white dark:text-[#061316] text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
                      >
                        {t.signIn}
                        <ArrowIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              </div>
            </section>

            {/* Asymmetric Bento Section */}
            <section id="services" className="max-w-6xl mx-auto px-5 sm:px-8 py-14 border-t border-[#d4e0e2] dark:border-[#21373e]">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{t.bentoTitle}</h2>
              <div className="mt-7 grid md:grid-cols-3 gap-4">
                <div className="md:col-span-2 relative rounded-3xl overflow-hidden min-h-[280px] border border-[#d4e0e2] dark:border-[#21373e]">
                  <Image
                    src="/images/onboarding-health-passport.jpg"
                    alt="HOMIGO CARE Health Passport desk setup"
                    fill
                    sizes="(max-width: 768px) 100vw, 66vw"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#071f24]/88 via-[#071f24]/25 to-transparent flex flex-col justify-end p-6 sm:p-8 text-white">
                    <h3 className="text-xl sm:text-2xl font-bold">{t.bentoPassportTitle}</h3>
                    <p className="text-sm text-white/85 mt-1 max-w-md">{t.bentoPassportBody}</p>
                  </div>
                </div>

                <div className="relative rounded-3xl overflow-hidden min-h-[280px] border border-[#d4e0e2] dark:border-[#21373e]">
                  <Image
                    src="/images/onboarding-verified-team.jpg"
                    alt="Verified doctor and nurse team"
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#071f24]/88 via-[#071f24]/20 to-transparent flex flex-col justify-end p-6 text-white">
                    <h3 className="text-xl font-bold">{t.bentoTeamTitle}</h3>
                    <p className="text-sm text-white/85 mt-1">{t.bentoTeamBody}</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Roles Strip + Roadmap */}
            <section id="roles" className="max-w-6xl mx-auto px-5 sm:px-8 py-14 border-t border-[#d4e0e2] dark:border-[#21373e]">
              <div className="grid lg:grid-cols-12 gap-10 items-start">
                <div className="lg:col-span-7">
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{t.rolesTitle}</h2>
                  <p className="text-sm text-[#4b6065] dark:text-[#9eb3b8] mt-1">{t.rolesSub}</p>
                  <div className="mt-6 grid sm:grid-cols-2 gap-3">
                    {rolesMeta.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openRole(item.id)}
                        className="group text-start rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] hover:border-[#0b5764] dark:hover:border-[#32a6b8] p-5 transition-colors flex items-start gap-3.5 cursor-pointer"
                      >
                        <span className="w-10 h-10 rounded-xl bg-[#e3f0f2] dark:bg-[#14323a] text-[#0b5764] dark:text-[#5ad2e3] flex items-center justify-center shrink-0">
                          {item.icon}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-bold text-sm text-[#0e2024] dark:text-white">
                            {item.title}
                          </span>
                          <span className="block text-xs text-[#4b6065] dark:text-[#9eb3b8] mt-0.5">
                            {item.sub}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-6">
                  <h3 className="text-lg font-bold">{t.roadmapTitle}</h3>
                  <ul className="mt-4 divide-y divide-[#e4ecef] dark:divide-[#1a2f35]">
                    {t.roadmap.map((r) => (
                      <li key={r.title} className="py-3 flex items-center justify-between gap-3 text-sm">
                        <span className="flex items-center gap-2.5 min-w-0">
                          {r.done ? (
                            <CheckCircle2 className="w-4 h-4 text-[#116244] dark:text-[#6cd6ab] shrink-0" />
                          ) : (
                            <Clock className="w-4 h-4 text-[#5b7177] dark:text-[#8ea5ab] shrink-0" />
                          )}
                          <span className="truncate">{r.title}</span>
                        </span>
                        <span className="text-xs text-[#4b6065] dark:text-[#9eb3b8] whitespace-nowrap">
                          {r.note}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="border-t border-[#d4e0e2] dark:border-[#21373e]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#4b6065] dark:text-[#9eb3b8]">
          <span>HOMIGO CARE · {t.tagline}</span>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => setInfoModal('guide')} className="hover:text-[#0b5764] dark:hover:text-[#32a6b8] cursor-pointer">
              {t.guideTitle}
            </button>
            <button type="button" onClick={() => setInfoModal('policy')} className="hover:text-[#0b5764] dark:hover:text-[#32a6b8] cursor-pointer">
              {t.policyTitle}
            </button>
          </div>
        </div>
      </footer>

      <AuthSheet
        key={`${authRole}-${authOpen ? 'open' : 'closed'}`}
        open={authOpen}
        role={authRole}
        lang={lang}
        onClose={() => setAuthOpen(false)}
        onRoleChange={setAuthRole}
        onAuthenticated={handleAuthenticated}
      />

      <AnimatePresence>
        {infoModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInfoModal(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0d1c20] border border-[#d4e0e2] dark:border-[#21373e] p-6 grid gap-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold">
                  {infoModal === 'guide' ? t.guideTitle : t.policyTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => setInfoModal(null)}
                  aria-label={t.close}
                  className="w-9 h-9 rounded-lg border border-[#d4e0e2] dark:border-[#21373e] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid gap-3">
                {(infoModal === 'guide' ? t.guideItems : t.policyItems).map((it) => (
                  <div key={it.title}>
                    <h3 className="text-sm font-bold">{it.title}</h3>
                    <p className="text-sm text-[#4b6065] dark:text-[#9eb3b8] mt-0.5">{it.body}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function UtilityControls({
  lang,
  theme,
  onLang,
  onTheme,
}: {
  lang: Lang;
  theme: 'light' | 'dark';
  onLang: () => void;
  onTheme: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onLang}
        className="h-9 px-3 rounded-lg border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#edf3f4] dark:hover:bg-[#14262b] cursor-pointer"
      >
        <Globe className="w-3.5 h-3.5" />
        {lang === 'en' ? 'اردو' : 'English'}
      </button>
      <button
        type="button"
        onClick={onTheme}
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        className="w-9 h-9 rounded-lg border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] flex items-center justify-center hover:bg-[#edf3f4] dark:hover:bg-[#14262b] cursor-pointer"
      >
        {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>
    </div>
  );
}
