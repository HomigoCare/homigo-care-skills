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
  Type,
  X,
} from 'lucide-react';
import { computeCounts, type LocalUser, type UserRole } from '@/lib/auth-core';
import { clearSession, findUserById, getPrefs, getSession, getUsers, savePrefs } from '@/lib/local-store';
import {
  DEFAULT_FONT_EN,
  DEFAULT_FONT_SCALE,
  DEFAULT_FONT_UR,
  allExtraFontsUrl,
  resolveFontEn,
  resolveFontScale,
  resolveFontUr,
  type FontEnId,
  type FontScaleId,
  type FontUrId,
} from '@/lib/fonts';
import { COPY, type Lang } from '@/lib/copy';
import AuthSheet from './AuthSheet';
import AccountDashboard from './AccountDashboard';
import FontPanel from './FontPanel';

export default function HomigoApp() {
  const [lang, setLang] = useState<Lang>('en');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [user, setUser] = useState<LocalUser | null>(null);
  const [previewRole, setPreviewRole] = useState<UserRole>('patient');
  const [counts, setCounts] = useState({ total: 0, patients: 0, doctors: 0, nurses: 0, admins: 0, pending: 0 });
  const [authOpen, setAuthOpen] = useState(false);
  const [fontOpen, setFontOpen] = useState(false);
  const [fontEn, setFontEn] = useState<FontEnId>(DEFAULT_FONT_EN);
  const [fontUr, setFontUr] = useState<FontUrId>(DEFAULT_FONT_UR);
  const [fontScale, setFontScale] = useState<FontScaleId>(DEFAULT_FONT_SCALE);
  const [authRole, setAuthRole] = useState<UserRole>('patient');
  const [infoModal, setInfoModal] = useState<'guide' | 'policy' | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const p = getPrefs();
      setLang(p.lang);
      setTheme(p.theme);
      setFontEn(p.fontEn);
      setFontUr(p.fontUr);
      setFontScale(p.fontScale);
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

  useEffect(() => {
    const root = document.documentElement;
    const en = resolveFontEn(fontEn);
    const ur = resolveFontUr(fontUr);
    const sc = resolveFontScale(fontScale);
    root.dataset.fontEn = en.id;
    root.dataset.fontUr = ur.id;
    root.dataset.fontScale = sc.id;
    root.style.fontSize = `${sc.rootPercent}%`;

    if (!en.bundled || !ur.bundled) {
      if (!document.getElementById('homigo-fonts-extra')) {
        const link = document.createElement('link');
        link.id = 'homigo-fonts-extra';
        link.rel = 'stylesheet';
        link.href = allExtraFontsUrl();
        document.head.appendChild(link);
      }
    }

    if (en.bundled) {
      root.style.removeProperty('--font-display-en');
      root.style.removeProperty('--font-body-en');
    } else {
      root.style.setProperty('--font-display-en', en.displayFamily);
      root.style.setProperty('--font-body-en', en.bodyFamily);
    }

    if (ur.bundled) {
      root.style.removeProperty('--font-ur-display');
      root.style.removeProperty('--font-ur-ui');
    } else {
      root.style.setProperty('--font-ur-display', ur.displayFamily);
      root.style.setProperty('--font-ur-ui', ur.uiFamily);
    }
  }, [fontEn, fontUr, fontScale]);

  const t = COPY[lang];
  const isCalligraphicUr = lang === 'ur' && resolveFontUr(fontUr).isCalligraphic;
  const ArrowIcon = lang === 'ur' ? ArrowLeft : ArrowRight;

  function handleFontChange(next: { fontEn?: FontEnId; fontUr?: FontUrId; fontScale?: FontScaleId }) {
    if (next.fontEn) setFontEn(next.fontEn);
    if (next.fontUr) setFontUr(next.fontUr);
    if (next.fontScale) setFontScale(next.fontScale);
    savePrefs(next);
  }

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
      <header className="sticky top-0 z-30 border-b border-[#d4e0e2]/85 dark:border-[#21373e] bg-[#f5f8f8]/92 dark:bg-[#071114]/92 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-16 px-4 sm:px-8 flex items-center justify-between gap-3 sm:gap-6">
          <a
            href="#overview"
            className="flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 text-[#0e2024] dark:text-white min-h-[40px]"
          >
            <Image
              src="/brand/icon-256.webp"
              alt=""
              width={28}
              height={28}
              referrerPolicy="no-referrer"
              className="w-7 h-7 object-contain shrink-0"
            />
            <span className="font-brand font-extrabold text-[13px] sm:text-[15px] tracking-[-0.02em] leading-none">
              HOMIGO CARE
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-[14px] font-medium text-[#4b6065] dark:text-[#9eb3b8]">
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

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <UtilityControls
              lang={lang}
              theme={theme}
              onLang={handleToggleLang}
              onTheme={handleToggleTheme}
              onFonts={() => setFontOpen(true)}
            />
            <button
              type="button"
              onClick={() => (user ? document.getElementById('account-area')?.scrollIntoView({ behavior: 'smooth' }) : openRole('patient'))}
              className="hidden sm:inline-flex items-center justify-center h-10 px-4 rounded-xl bg-[#0b5764] hover:bg-[#08444e] dark:bg-[#32a6b8] dark:hover:bg-[#4ab7c8] text-white dark:text-[#061316] text-xs sm:text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {user ? t.roleLabel[user.role] : t.openApp}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {user ? (
          <div id="account-area">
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
            <section id="overview" className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 pb-12 sm:pt-12 sm:pb-16 lg:pt-16 lg:pb-20">
              <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <div className="lg:col-span-6 flex flex-col justify-center">
                  <p className={`text-xs sm:text-[13px] font-semibold text-[#0b5764] dark:text-[#32a6b8] ${lang === 'ur' ? 'mb-2 leading-[1.8]' : 'mb-3 tracking-[0.01em]'}`}>
                    {t.tagline}
                  </p>
                  <h1
                    className={
                      lang === 'ur'
                        ? `text-[clamp(1.85rem,3.6vw,3rem)] font-bold text-[#0e2024] dark:text-white ${isCalligraphicUr ? 'leading-[2.05] py-1' : 'leading-[1.35]'}`
                        : 'text-[clamp(2.25rem,4.5vw,3.75rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#0e2024] dark:text-white'
                    }
                  >
                    {t.heroTitle}
                  </h1>
                  <p
                    className={
                      lang === 'ur'
                        ? 'mt-2 text-[15px] sm:text-base leading-[1.85] text-[#4b6065] dark:text-[#9eb3b8] max-w-md'
                        : 'mt-4 text-[15px] sm:text-[17px] leading-[1.6] text-[#4b6065] dark:text-[#9eb3b8] max-w-md'
                    }
                  >
                    {t.heroSub}
                  </p>
                  <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
                    <button
                      type="button"
                      onClick={() => openRole('patient')}
                      className="h-12 px-6 rounded-xl bg-[#0b5764] hover:bg-[#08444e] dark:bg-[#32a6b8] dark:hover:bg-[#4ab7c8] text-white dark:text-[#061316] font-semibold text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer"
                    >
                      {t.heroPrimary}
                      <ArrowIcon className="w-4 h-4 shrink-0" />
                    </button>
                    <a
                      href="#roles"
                      className="h-12 px-5 rounded-xl border border-[#b8cbce] dark:border-[#2a454d] text-[#0e2024] dark:text-[#ebf3f5] font-semibold text-sm flex items-center justify-center hover:bg-[#edf3f4] dark:hover:bg-[#14262b] transition-colors"
                    >
                      {t.heroSecondary}
                    </a>
                  </div>
                  <p className="mt-5 text-xs text-[#5b7177] dark:text-[#8ea5ab] leading-relaxed">{t.offlineNote}</p>
                </div>

                {/* Live Interactive Console Preview */}
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="lg:col-span-6 rounded-3xl overflow-hidden border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] flex flex-col shadow-[0_12px_36px_-22px_rgba(11,87,100,0.22)]"
                >
                  <div className="relative h-56 sm:h-68 overflow-hidden">
                    <Image
                      src="/images/onboarding-home-care.jpg"
                      alt="Home healthcare consultation"
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#061e23]/92 via-[#061e23]/28 to-transparent flex flex-col justify-end p-5 sm:p-6">
                      <p className="text-[11px] sm:text-xs font-medium text-white/80">{t.livePreviewLabel}</p>
                      <div className="mt-2.5 grid grid-cols-3 gap-3 text-white">
                        <div>
                          <p className="font-latin text-2xl sm:text-[26px] font-bold tabular-nums leading-none">{counts.total}</p>
                          <p className="text-[11px] sm:text-xs text-white/80 mt-1.5">{t.previewTotal}</p>
                        </div>
                        <div>
                          <p className="font-latin text-2xl sm:text-[26px] font-bold tabular-nums leading-none">{counts.doctors + counts.nurses}</p>
                          <p className="text-[11px] sm:text-xs text-white/80 mt-1.5">{t.previewTeam}</p>
                        </div>
                        <div>
                          <p className="font-latin text-2xl sm:text-[26px] font-bold tabular-nums leading-none">{counts.patients}</p>
                          <p className="text-[11px] sm:text-xs text-white/80 mt-1.5">{t.previewPatients}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#edf3f4] dark:bg-[#14262b]">
                      {(['patient', 'doctor', 'nurse', 'admin'] as UserRole[]).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setPreviewRole(r)}
                          className={`relative min-h-[38px] px-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap flex items-center justify-center cursor-pointer ${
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

                    <div className="flex items-center justify-between gap-3 pt-0.5">
                      <div className="min-w-0 flex-1">
                        <p className={`font-bold text-[#0e2024] dark:text-white ${lang === 'ur' ? `text-[15px] font-ur-editorial ${isCalligraphicUr ? 'leading-[1.95] py-0.5' : 'leading-[1.45]'}` : 'text-[14px] leading-snug'}`}>
                          {rolesMeta.find((m) => m.id === previewRole)?.title}
                        </p>
                        <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8] mt-0.5 leading-normal">
                          {rolesMeta.find((m) => m.id === previewRole)?.sub}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openRole(previewRole)}
                        className="h-10 px-4 rounded-xl bg-[#0b5764] hover:bg-[#08444e] dark:bg-[#32a6b8] dark:hover:bg-[#4ab7c8] text-white dark:text-[#061316] text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer"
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
            <section id="services" className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-14 border-t border-[#d4e0e2] dark:border-[#21373e]">
              <h2 className={lang === 'ur' ? 'text-[1.45rem] sm:text-[1.8rem] font-bold leading-[1.9]' : 'text-2xl sm:text-[2rem] font-bold tracking-[-0.025em]'}>
                {t.bentoTitle}
              </h2>
              <div className="mt-6 grid md:grid-cols-3 gap-4">
                <div className="md:col-span-2 relative rounded-3xl overflow-hidden min-h-[250px] sm:min-h-[300px] border border-[#d4e0e2] dark:border-[#21373e]">
                  <Image
                    src="/images/onboarding-health-passport.jpg"
                    alt="HOMIGO CARE Health Passport desk setup"
                    fill
                    sizes="(max-width: 768px) 100vw, 66vw"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#061e23]/90 via-[#061e23]/25 to-transparent flex flex-col justify-end p-5 sm:p-8 text-white">
                    <h3 className={lang === 'ur' ? 'text-lg sm:text-[1.35rem] font-bold leading-[1.85]' : 'text-xl sm:text-2xl font-bold'}>
                      {t.bentoPassportTitle}
                    </h3>
                    <p className={`text-[13px] sm:text-sm text-white/85 mt-1 max-w-md ${lang === 'ur' ? 'leading-[1.75]' : 'leading-relaxed'}`}>
                      {t.bentoPassportBody}
                    </p>
                  </div>
                </div>

                <div className="relative rounded-3xl overflow-hidden min-h-[250px] sm:min-h-[300px] border border-[#d4e0e2] dark:border-[#21373e]">
                  <Image
                    src="/images/onboarding-verified-team.jpg"
                    alt="Verified doctor and nurse team"
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#061e23]/90 via-[#061e23]/20 to-transparent flex flex-col justify-end p-5 sm:p-6 text-white">
                    <h3 className={lang === 'ur' ? 'text-lg sm:text-[1.25rem] font-bold leading-[1.85]' : 'text-xl font-bold'}>
                      {t.bentoTeamTitle}
                    </h3>
                    <p className={`text-[13px] sm:text-sm text-white/85 mt-1 ${lang === 'ur' ? 'leading-[1.75]' : 'leading-relaxed'}`}>
                      {t.bentoTeamBody}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Roles Strip + Roadmap */}
            <section id="roles" className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-14 border-t border-[#d4e0e2] dark:border-[#21373e]">
              <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-start">
                <div className="lg:col-span-7">
                  <h2 className={lang === 'ur' ? 'text-[1.45rem] sm:text-[1.8rem] font-bold leading-[1.9]' : 'text-2xl sm:text-[2rem] font-bold tracking-[-0.025em]'}>
                    {t.rolesTitle}
                  </h2>
                  <p className={`text-sm text-[#4b6065] dark:text-[#9eb3b8] mt-1 ${lang === 'ur' ? 'leading-[1.8]' : ''}`}>
                    {t.rolesSub}
                  </p>
                  <div className="mt-6 grid sm:grid-cols-2 gap-3">
                    {rolesMeta.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openRole(item.id)}
                        className="group text-start rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] hover:border-[#0b5764] dark:hover:border-[#32a6b8] p-4 sm:p-5 transition-colors flex items-center gap-3.5 min-h-[76px] cursor-pointer"
                      >
                        <span className="w-11 h-11 rounded-xl bg-[#e3f0f2] dark:bg-[#14323a] text-[#0b5764] dark:text-[#5ad2e3] flex items-center justify-center shrink-0">
                          {item.icon}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block font-bold text-[#0e2024] dark:text-white ${lang === 'ur' ? 'text-[14px] leading-[1.75] font-ur-editorial' : 'text-[14px]'}`}>
                            {item.title}
                          </span>
                          <span className="block text-xs text-[#4b6065] dark:text-[#9eb3b8] mt-0.5 leading-snug">
                            {item.sub}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 sm:p-6">
                  <h3 className={lang === 'ur' ? 'text-base sm:text-lg font-bold leading-[1.85]' : 'text-lg font-bold'}>
                    {t.roadmapTitle}
                  </h3>
                  <ul className="mt-3 divide-y divide-[#e4ecef] dark:divide-[#1a2f35]">
                    {t.roadmap.map((r) => (
                      <li key={r.title} className="py-3 flex items-center justify-between gap-3 text-[13px] sm:text-sm">
                        <span className="flex items-center gap-2.5 min-w-0">
                          {r.done ? (
                            <CheckCircle2 className="w-4 h-4 text-[#116244] dark:text-[#6cd6ab] shrink-0" />
                          ) : (
                            <Clock className="w-4 h-4 text-[#5b7177] dark:text-[#8ea5ab] shrink-0" />
                          )}
                          <span className="min-w-0 leading-snug">{r.title}</span>
                        </span>
                        <span className="text-xs font-medium text-[#4b6065] dark:text-[#9eb3b8] whitespace-nowrap shrink-0">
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

      <footer className="mt-auto border-t border-[#d4e0e2] dark:border-[#21373e]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#4b6065] dark:text-[#9eb3b8]">
          <span className="flex flex-wrap items-center gap-1.5">
            <strong className="font-brand font-bold text-[#0e2024] dark:text-white">HOMIGO CARE</strong>
            <span aria-hidden="true">·</span>
            <span>{t.tagline}</span>
          </span>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => setInfoModal('guide')} className="min-h-[36px] hover:text-[#0b5764] dark:hover:text-[#32a6b8] cursor-pointer">
              {t.guideTitle}
            </button>
            <button type="button" onClick={() => setInfoModal('policy')} className="min-h-[36px] hover:text-[#0b5764] dark:hover:text-[#32a6b8] cursor-pointer">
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

      <FontPanel
        open={fontOpen}
        lang={lang}
        fontEn={fontEn}
        fontUr={fontUr}
        fontScale={fontScale}
        onClose={() => setFontOpen(false)}
        onChange={handleFontChange}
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
  onFonts,
}: {
  lang: Lang;
  theme: 'light' | 'dark';
  onLang: () => void;
  onTheme: () => void;
  onFonts: () => void;
}) {
  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <button
        type="button"
        onClick={onFonts}
        aria-label={lang === 'ur' ? 'فونٹ اور سائز بدلیں' : 'Change fonts and text size'}
        title={lang === 'ur' ? 'فونٹ اور سائز' : 'Fonts & size'}
        className="w-10 h-10 rounded-xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] flex items-center justify-center hover:bg-[#edf3f4] dark:hover:bg-[#14262b] shrink-0 cursor-pointer"
      >
        <Type className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={onLang}
        className="h-10 px-3 rounded-xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#edf3f4] dark:hover:bg-[#14262b] whitespace-nowrap cursor-pointer"
      >
        <Globe className="w-3.5 h-3.5 shrink-0" />
        <span className={lang === 'en' ? '' : 'font-latin'}>{lang === 'en' ? 'اردو' : 'EN'}</span>
      </button>
      <button
        type="button"
        onClick={onTheme}
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        className="w-10 h-10 rounded-xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] flex items-center justify-center hover:bg-[#edf3f4] dark:hover:bg-[#14262b] shrink-0 cursor-pointer"
      >
        {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>
    </div>
  );
}
