'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ClipboardList, CreditCard, HelpCircle, MessageSquare, Search } from 'lucide-react';
import type { LocalUser } from '@/lib/auth-core';
import type { PatientIntake } from '@/lib/patient-core';
import { getPatientIntake } from '@/lib/patient-store';
import { PATIENT_COPY } from '@/lib/patient-copy';
import type { Lang } from '@/lib/copy';
import IntakeView from './IntakeView';
import CareBookingView from './CareBookingView';
import PassportCard3D from './PassportCard3D';
import MessagesView from './MessagesView';
import HelperView from './HelperView';

type PatientTab = 'intake' | 'care' | 'passport' | 'chat' | 'helper';

interface Props {
  user: LocalUser;
  lang: Lang;
}

export default function PatientPortal({ user, lang }: Props) {
  const pt = PATIENT_COPY[lang];
  const [tab, setTab] = useState<PatientTab>('intake');
  const [intake, setIntake] = useState<PatientIntake>(() => getPatientIntake(user));

  const tabs: { id: PatientTab; label: string; icon: React.ReactNode }[] = [
    { id: 'intake', label: pt.tabs.intake, icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'care', label: pt.tabs.care, icon: <Search className="w-4 h-4" /> },
    { id: 'passport', label: pt.tabs.passport, icon: <CreditCard className="w-4 h-4" /> },
    { id: 'chat', label: pt.tabs.chat, icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'helper', label: pt.tabs.helper, icon: <HelpCircle className="w-4 h-4" /> },
  ];

  return (
    <div className="grid gap-6">
      <nav
        role="tablist"
        aria-label="Patient portal sections"
        className="print:hidden flex items-center gap-1 p-1.5 rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] overflow-x-auto"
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
                  layoutId="patientPortalTab"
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
      </nav>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
        >
          {tab === 'intake' && <IntakeView intake={intake} lang={lang} onChange={setIntake} />}
          {tab === 'care' && <CareBookingView user={user} intake={intake} lang={lang} />}
          {tab === 'passport' && <PassportCard3D user={user} intake={intake} lang={lang} />}
          {tab === 'chat' && <MessagesView user={user} lang={lang} />}
          {tab === 'helper' && <HelperView user={user} lang={lang} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
