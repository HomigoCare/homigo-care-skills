'use client';

import { useState } from 'react';
import { AlertTriangle, HelpCircle, Send, Trash2 } from 'lucide-react';
import type { LocalUser } from '@/lib/auth-core';
import { answerLocalCareQuery, type AssistantEntry } from '@/lib/patient-core';
import { getAssistantHistory, saveAssistantHistory } from '@/lib/patient-store';
import { PATIENT_COPY } from '@/lib/patient-copy';
import type { Lang } from '@/lib/copy';

interface Props {
  user: LocalUser;
  lang: Lang;
}

let helperSeq = 0;
function nextHelperId(prefix: string): string {
  helperSeq += 1;
  const suffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : String(helperSeq);
  return `${prefix}_${helperSeq}_${suffix}`;
}

export default function HelperView({ user, lang }: Props) {
  const pt = PATIENT_COPY[lang];
  const [entries, setEntries] = useState<AssistantEntry[]>(() => getAssistantHistory(user.id));
  const [query, setQuery] = useState('');

  function submitQuestion(qText: string) {
    const clean = qText.trim();
    if (!clean) return;
    const reply = answerLocalCareQuery(clean, lang);
    const now = new Date().toISOString();
    const next: AssistantEntry[] = [
      ...entries,
      { id: nextHelperId('u'), role: 'user', text: clean, createdAt: now },
      { id: nextHelperId('a'), role: 'assistant', text: reply.text, isUrgent: reply.isUrgent, createdAt: now },
    ];
    setEntries(next);
    saveAssistantHistory(user.id, next);
    setQuery('');
  }

  function handleClear() {
    setEntries([]);
    saveAssistantHistory(user.id, []);
  }

  return (
    <div className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] overflow-hidden grid">
      <div className="px-5 py-4 border-b border-[#d4e0e2] dark:border-[#21373e] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#0b5764] dark:text-[#5ad2e3]" />
            {pt.helperTitle}
          </h2>
          <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8] mt-0.5">{pt.helperSub}</p>
        </div>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="h-9 px-3 rounded-lg border border-[#d4e0e2] dark:border-[#2a454d] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {pt.helperClear}
          </button>
        )}
      </div>

      <div className="px-5 pt-4 flex flex-wrap gap-2">
        {pt.quickPrompts.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => submitQuestion(p)}
            className="min-h-[36px] px-3 rounded-xl border border-[#d4e0e2] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] hover:border-[#0b5764] dark:hover:border-[#32a6b8] text-xs font-medium cursor-pointer"
          >
            {p}
          </button>
        ))}
      </div>

      <div className="p-5 flex flex-col gap-3 min-h-[260px] max-h-[380px] overflow-y-auto">
        {entries.length === 0 ? (
          <div className="rounded-xl bg-[#e3f0f2] dark:bg-[#14323a] p-4 flex items-start gap-3 text-sm text-[#0b5764] dark:text-[#ebf3f5]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{pt.helperDisclaimer}</span>
          </div>
        ) : (
          entries.map((entry) => (
            <div
              key={entry.id}
              className={
                entry.role === 'user'
                  ? 'self-end max-w-[85%] rounded-2xl bg-[#0b5764] dark:bg-[#195f6c] text-white px-4 py-2.5 text-sm'
                  : entry.isUrgent
                    ? 'self-start max-w-[90%] rounded-2xl bg-[#fdecef] dark:bg-[#34161b] text-[#a51d2a] dark:text-[#ff8e99] border border-[#f5c2c7] dark:border-[#632630] px-4 py-3 text-sm font-semibold flex items-start gap-2'
                    : 'self-start max-w-[90%] rounded-2xl bg-[#edf3f4] dark:bg-[#14262b] text-[#0e2024] dark:text-[#ebf3f5] px-4 py-2.5 text-sm'
              }
            >
              {entry.isUrgent && <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />}
              <span className="leading-relaxed">{entry.text}</span>
            </div>
          ))
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuestion(query);
        }}
        className="p-4 border-t border-[#d4e0e2] dark:border-[#21373e] flex items-center gap-2"
      >
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={pt.helperPlaceholder}
          className="flex-1 h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3.5 text-sm"
        />
        <button
          type="submit"
          className="h-11 px-4 rounded-xl bg-[#0b5764] hover:bg-[#08444e] dark:bg-[#32a6b8] text-white dark:text-[#061316] text-sm font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">{pt.helperAsk}</span>
        </button>
      </form>
    </div>
  );
}
