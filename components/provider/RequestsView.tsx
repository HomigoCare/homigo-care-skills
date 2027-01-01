'use client';

import { useState } from 'react';
import { CalendarCheck, Check, CheckCircle2, FileText, MessageSquare, XCircle } from 'lucide-react';
import type { LocalUser } from '@/lib/auth-core';
import type { BookingStatus, CareBooking } from '@/lib/patient-core';
import { addMessage, updateBookingStatus } from '@/lib/patient-store';
import {
  computeBookingStats,
  filterProviderBookings,
  type VisitNoteEntry,
} from '@/lib/provider-core';
import {
  addVisitNote,
  getProviderBookings,
  getProviderVisitNotes,
} from '@/lib/provider-store';
import { PROVIDER_COPY } from '@/lib/provider-copy';
import type { Lang } from '@/lib/copy';

let noteSeq = 0;
function nextNoteId(prefix: string): string {
  noteSeq += 1;
  return `${prefix}_${Date.now()}_${noteSeq}`;
}

interface Props {
  user: LocalUser;
  lang: Lang;
}

const STATUS_CLASS: Record<BookingStatus, string> = {
  requested: 'text-[#0b5764] dark:text-[#5ad2e3]',
  confirmed: 'text-[#0b5764] dark:text-[#5ad2e3]',
  completed: 'text-[#116244] dark:text-[#6cd6ab]',
  cancelled: 'text-[#a51d2a] dark:text-[#ff8e99]',
};

export default function RequestsView({ user, lang }: Props) {
  const ct = PROVIDER_COPY[lang];
  const [bookings, setBookings] = useState<CareBooking[]>(() => getProviderBookings(user.id));
  const [notes, setNotes] = useState<VisitNoteEntry[]>(() => getProviderVisitNotes(user.id));
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [activeBookingId, setActiveBookingId] = useState<string>('');
  const [noteText, setNoteText] = useState('');
  const [followUpDays, setFollowUpDays] = useState('');
  const [err, setErr] = useState('');
  const [flash, setFlash] = useState('');

  const stats = computeBookingStats(bookings);
  const visible = filterProviderBookings(bookings, statusFilter);

  function notify(msg: string) {
    setFlash(msg);
    setTimeout(() => setFlash(''), 2400);
  }

  function changeStatus(id: string, next: BookingStatus) {
    updateBookingStatus(id, next);
    setBookings(getProviderBookings(user.id));
    notify(ct.status[next]);
  }

  function handleSaveNote(b: CareBooking) {
    setErr('');
    if (!noteText.trim()) {
      setErr(ct.err.note_required);
      return;
    }
    addVisitNote({
      id: nextNoteId('note'),
      bookingId: b.id,
      providerId: user.id,
      patientId: b.patientId,
      patientName: b.patientName,
      note: noteText.trim(),
      followUpDays: followUpDays.trim(),
      createdAt: new Date().toISOString(),
    });
    setNotes(getProviderVisitNotes(user.id));
    setNoteText('');
    setFollowUpDays('');
    setActiveBookingId('');
    notify(ct.noteSaved);
  }

  function handleReplyPatient(b: CareBooking) {
    setErr('');
    if (!noteText.trim()) {
      setErr(ct.err.note_required);
      return;
    }
    addMessage({
      id: nextNoteId('msg'),
      threadId: b.patientId,
      senderId: user.id,
      senderRole: user.role === 'nurse' ? 'nurse' : 'doctor',
      senderName: user.name,
      kind: 'text',
      text: noteText.trim(),
      createdAt: new Date().toISOString(),
    });
    setNoteText('');
    setActiveBookingId('');
    notify(ct.replySent);
  }

  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          [ct.statsTotal, stats.total],
          [ct.statsRequested, stats.requested],
          [ct.statsConfirmed, stats.confirmed],
          [ct.statsCompleted, stats.completed],
        ].map(([label, val]) => (
          <div
            key={String(label)}
            className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-4"
          >
            <p className="font-latin text-2xl font-bold tabular-nums">{val}</p>
            <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8] mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 grid gap-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">{ct.reqTitle}</h2>
            <p className="text-xs sm:text-sm text-[#4b6065] dark:text-[#9eb3b8] mt-0.5">{ct.reqSub}</p>
          </div>
          {flash && (
            <span className="text-xs font-semibold text-[#116244] dark:text-[#6cd6ab] inline-flex items-center gap-1">
              <Check className="w-4 h-4" />
              {flash}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {(['all', 'requested', 'confirmed', 'completed', 'cancelled'] as const).map((st) => (
            <button
              key={st}
              type="button"
              aria-pressed={statusFilter === st}
              onClick={() => setStatusFilter(st)}
              className={`h-9 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                statusFilter === st
                  ? 'border-[#0b5764] dark:border-[#32a6b8] bg-[#e3f0f2] dark:bg-[#14323a] text-[#0b5764] dark:text-[#5ad2e3]'
                  : 'border-[#d4e0e2] dark:border-[#21373e] text-[#4b6065] dark:text-[#9eb3b8]'
              }`}
            >
              {st === 'all' ? ct.all : ct.status[st]}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#c4d5d8] dark:border-[#2a454d] p-6 text-center text-sm text-[#4b6065] dark:text-[#9eb3b8]">
            {ct.noBookings}
          </div>
        ) : (
          <ul className="grid gap-3">
            {visible.map((b) => {
              const isOpen = activeBookingId === b.id;
              return (
                <li
                  key={b.id}
                  className="rounded-xl border border-[#d4e0e2] dark:border-[#21373e] bg-[#f7fafa] dark:bg-[#081317] p-4 grid gap-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-sm">{b.patientName}</p>
                      <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8] mt-0.5 tabular-nums">
                        <span dir="ltr" className="font-latin">
                          {b.date} · {b.slot} · ~{b.etaMinutes} min
                        </span>{' '}
                        · {ct.visitTypes[b.visitType]}
                      </p>
                      <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8] mt-0.5">
                        {b.address}
                        {b.notes ? ` — ${b.notes}` : ''}
                      </p>
                    </div>
                    <span className={`text-xs font-semibold ${STATUS_CLASS[b.status]}`}>
                      {ct.status[b.status]}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {b.status === 'requested' && (
                      <button
                        type="button"
                        onClick={() => changeStatus(b.id, 'confirmed')}
                        className="h-9 px-3 rounded-lg bg-[#0b5764] dark:bg-[#32a6b8] text-white dark:text-[#061316] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CalendarCheck className="w-3.5 h-3.5" />
                        {ct.confirm}
                      </button>
                    )}
                    {(b.status === 'requested' || b.status === 'confirmed') && (
                      <>
                        <button
                          type="button"
                          onClick={() => changeStatus(b.id, 'completed')}
                          className="h-9 px-3 rounded-lg border border-[#116244]/40 text-[#116244] dark:text-[#6cd6ab] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {ct.markDone}
                        </button>
                        <button
                          type="button"
                          onClick={() => changeStatus(b.id, 'cancelled')}
                          className="h-9 px-3 rounded-lg bg-[#fdecef] dark:bg-[#34161b] text-[#a51d2a] dark:text-[#ff8e99] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          {ct.cancel}
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setErr('');
                        setActiveBookingId(isOpen ? '' : b.id);
                      }}
                      className="h-9 px-3 rounded-lg border border-[#c4d5d8] dark:border-[#2a454d] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      {ct.replyNote}
                    </button>
                  </div>

                  {isOpen && (
                    <div className="rounded-xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-3.5 grid gap-2.5">
                      <textarea
                        rows={2}
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder={ct.notePh}
                        className="rounded-lg border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] p-2.5 text-sm"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          max={365}
                          dir="ltr"
                          value={followUpDays}
                          onChange={(e) => setFollowUpDays(e.target.value)}
                          placeholder={ct.followUp}
                          className="font-latin h-9 w-36 rounded-lg border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-2.5 text-xs tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => handleReplyPatient(b)}
                          className="h-9 px-3 rounded-lg bg-[#0b5764] dark:bg-[#32a6b8] text-white dark:text-[#061316] text-xs font-semibold cursor-pointer"
                        >
                          {ct.sendReply}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveNote(b)}
                          className="h-9 px-3 rounded-lg border border-[#c4d5d8] dark:border-[#2a454d] text-xs font-semibold cursor-pointer"
                        >
                          {ct.saveNote}
                        </button>
                      </div>
                      {err && <p className="text-xs font-semibold text-[#a51d2a] dark:text-[#ff8e99]">{err}</p>}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 grid gap-3">
        <h3 className="text-base font-bold flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#0b5764] dark:text-[#32a6b8]" />
          {ct.recentNotes}
        </h3>
        {notes.length === 0 ? (
          <p className="text-sm text-[#4b6065] dark:text-[#9eb3b8]">{ct.noNotes}</p>
        ) : (
          <ul className="grid gap-2.5">
            {notes.map((n) => (
              <li
                key={n.id}
                className="rounded-xl border border-[#d4e0e2] dark:border-[#21373e] bg-[#f7fafa] dark:bg-[#081317] p-3 text-sm"
              >
                <div className="flex flex-wrap justify-between gap-2 text-xs font-semibold text-[#0b5764] dark:text-[#5ad2e3]">
                  <span>{n.patientName}</span>
                  {n.followUpDays && (
                    <span dir="ltr" className="font-latin tabular-nums">
                      +{n.followUpDays}d
                    </span>
                  )}
                </div>
                <p className="mt-1">{n.note}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
