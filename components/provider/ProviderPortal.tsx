'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BadgeCheck, CalendarCheck, Receipt, Stethoscope } from 'lucide-react';
import type { LocalUser } from '@/lib/auth-core';
import type { PaymentSubmission, ProviderProfile } from '@/lib/provider-core';
import { getProviderPayments, getProviderProfile } from '@/lib/provider-store';
import { PROVIDER_COPY } from '@/lib/provider-copy';
import type { Lang } from '@/lib/copy';
import CredentialsView from './CredentialsView';
import ServicesView from './ServicesView';
import PaymentsView from './PaymentsView';
import RequestsView from './RequestsView';

type ProviderTab = 'credentials' | 'services' | 'payments' | 'requests';

interface Props {
  user: LocalUser;
  lang: Lang;
}

export default function ProviderPortal({ user, lang }: Props) {
  const ct = PROVIDER_COPY[lang];
  const [tab, setTab] = useState<ProviderTab>('credentials');
  const [profile, setProfile] = useState<ProviderProfile>(() => getProviderProfile(user));
  const [payments, setPayments] = useState<PaymentSubmission[]>(() => getProviderPayments(user.id));

  const tabs: { id: ProviderTab; label: string; icon: React.ReactNode }[] = [
    { id: 'credentials', label: ct.tabs.credentials, icon: <BadgeCheck className="w-4 h-4" /> },
    { id: 'services', label: ct.tabs.services, icon: <Stethoscope className="w-4 h-4" /> },
    { id: 'payments', label: ct.tabs.payments, icon: <Receipt className="w-4 h-4" /> },
    { id: 'requests', label: ct.tabs.requests, icon: <CalendarCheck className="w-4 h-4" /> },
  ];

  return (
    <div className="grid gap-6">
      <nav
        role="tablist"
        aria-label="Provider workspace sections"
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
                  layoutId="providerPortalTab"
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
          {tab === 'credentials' && (
            <CredentialsView
              profile={profile}
              payments={payments}
              lang={lang}
              onChange={setProfile}
            />
          )}
          {tab === 'services' && (
            <ServicesView profile={profile} lang={lang} onChange={setProfile} />
          )}
          {tab === 'payments' && (
            <PaymentsView
              user={user}
              profile={profile}
              payments={payments}
              lang={lang}
              onPaymentsChange={setPayments}
              onProfileChange={setProfile}
            />
          )}
          {tab === 'requests' && <RequestsView user={user} lang={lang} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
