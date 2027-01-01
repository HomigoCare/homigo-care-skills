'use client';

import { useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, Clock, MapPin, Mic, Search, Stethoscope, BadgeCheck, X } from 'lucide-react';
import { PAKISTAN_CITIES, type LocalUser } from '@/lib/auth-core';
import { getUsers } from '@/lib/local-store';
import {
  estimateVisitEta,
  filterProviders,
  TIME_SLOTS,
  type CareBooking,
  type PatientIntake,
  type VisitType,
} from '@/lib/patient-core';
import { addBooking, getPatientBookings, updateBookingStatus } from '@/lib/patient-store';
import { getAllProviderProfiles } from '@/lib/provider-store';
import { PATIENT_COPY } from '@/lib/patient-copy';
import type { Lang } from '@/lib/copy';

interface Props {
  user: LocalUser;
  intake: PatientIntake;
  lang: Lang;
}

type SpeechRecCtor = new () => {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
};

export default function CareBookingView({ user, intake, lang }: Props) {
  const pt = PATIENT_COPY[lang];
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('all');
  const [role, setRole] = useState<'all' | 'doctor' | 'nurse'>('all');
  const [listening, setListening] = useState(false);
  const [voiceMsg, setVoiceMsg] = useState('');
  const [selected, setSelected] = useState<LocalUser | null>(null);
  const [visitType, setVisitType] = useState<VisitType>('home');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slot, setSlot] = useState<string>(TIME_SLOTS[1]);
  const [address, setAddress] = useState(intake.address || '');
  const [notes, setNotes] = useState('');
  const [bookings, setBookings] = useState<CareBooking[]>(() => getPatientBookings(user.id));
  const [flash, setFlash] = useState('');

  const providers = useMemo(
    () => filterProviders(getUsers(), { query, city, role }),
    [query, city, role],
  );
  const providerProfiles = useMemo(() => getAllProviderProfiles(), []);

  function startVoiceSearch() {
    setVoiceMsg('');
    const w = window as unknown as { SpeechRecognition?: SpeechRecCtor; webkitSpeechRecognition?: SpeechRecCtor };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceMsg(pt.voiceUnsupported);
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = lang === 'ur' ? 'ur-PK' : 'en-PK';
      rec.interimResults = false;
      setListening(true);
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        if (transcript) setQuery(transcript);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
      setVoiceMsg(pt.voiceUnsupported);
    }
  }

  function handleBook(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    const booking: CareBooking = {
      id: `bk_${Date.now()}`,
      patientId: user.id,
      patientName: user.name,
      providerId: selected.id,
      providerName: selected.name,
      providerRole: selected.role === 'nurse' ? 'nurse' : 'doctor',
      city: selected.city,
      visitType,
      date,
      slot,
      address: address.trim() || user.city,
      notes: notes.trim(),
      etaMinutes: estimateVisitEta(visitType, selected.city),
      status: 'requested',
      createdAt: new Date().toISOString(),
    };
    addBooking(booking);
    setBookings(getPatientBookings(user.id));
    setSelected(null);
    setNotes('');
    setFlash(pt.bookingCreated);
    setTimeout(() => setFlash(''), 2400);
  }

  function handleStatus(id: string, status: CareBooking['status']) {
    updateBookingStatus(id, status);
    setBookings(getPatientBookings(user.id));
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 grid gap-5">
        <div>
          <h2 className={lang === 'ur' ? 'text-xl font-bold leading-[1.9]' : 'text-xl font-bold'}>{pt.careTitle}</h2>
          <p className="text-sm text-[#4b6065] dark:text-[#9eb3b8] mt-1">{pt.careSub}</p>
        </div>

        {/* Search + Voice + Filters */}
        <div className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-4 grid gap-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#5c7278] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={pt.searchPh}
                className="w-full h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] ps-10 pe-3 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={startVoiceSearch}
              aria-label={pt.voiceSearch}
              title={pt.voiceSearch}
              className={`h-11 px-3.5 rounded-xl border flex items-center gap-1.5 text-xs font-semibold shrink-0 cursor-pointer ${
                listening
                  ? 'border-[#b83d19] bg-[#fff0eb] text-[#b83d19] dark:bg-[#3a1f16] dark:text-[#ff9c7d]'
                  : 'border-[#c4d5d8] dark:border-[#2a454d] bg-white dark:bg-[#0d1c20]'
              }`}
            >
              <Mic className="w-4 h-4" />
              <span className="hidden sm:inline">{listening ? pt.listening : pt.voiceSearch}</span>
            </button>
          </div>
          {voiceMsg && <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8]">{voiceMsg}</p>}

          <div className="flex flex-wrap items-center gap-2 justify-between">
            <div className="inline-flex p-1 rounded-xl bg-[#edf3f4] dark:bg-[#14262b] gap-1">
              {(['all', 'doctor', 'nurse'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                    role === r
                      ? 'bg-white dark:bg-[#0b5764] text-[#0e2024] dark:text-white shadow-xs'
                      : 'text-[#4b6065] dark:text-[#9eb3b8]'
                  }`}
                >
                  {r === 'all' ? pt.allRoles : r === 'doctor' ? pt.doctors : pt.nurses}
                </button>
              ))}
            </div>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              aria-label={pt.allCities}
              className="h-9 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3 text-xs font-medium"
            >
              <option value="all">{pt.allCities}</option>
              {PAKISTAN_CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Real Provider List or Honest Empty State */}
        {providers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#b8cbce] dark:border-[#2a454d] bg-white dark:bg-[#0d1c20] p-8 text-center grid gap-2 justify-items-center">
            <Stethoscope className="w-8 h-8 text-[#0b5764] dark:text-[#5ad2e3]" />
            <h3 className="text-base font-bold">{pt.emptyProvidersTitle}</h3>
            <p className="text-sm text-[#4b6065] dark:text-[#9eb3b8] max-w-md">{pt.emptyProvidersBody}</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3.5">
            {providers.map((p) => {
              const prof = providerProfiles[p.id];
              const feeVal = prof?.fees?.home || prof?.fees?.video || prof?.fees?.clinic || '';
              const paused = prof && !prof.acceptingBookings;
              return (
              <div
                key={p.id}
                className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-4 grid gap-3"
              >
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#e3f0f2] dark:bg-[#14323a] text-[#0b5764] dark:text-[#5ad2e3] flex items-center justify-center shrink-0">
                    {p.role === 'nurse' ? <BadgeCheck className="w-5 h-5" /> : <Stethoscope className="w-5 h-5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm truncate">{p.name}</p>
                    <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8] flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      {p.city} · {prof?.specialty || (p.role === 'nurse' ? pt.nurses : pt.doctors)}
                    </p>
                    {(feeVal || paused) && (
                      <p className="text-[11px] font-semibold mt-1 text-[#0b5764] dark:text-[#5ad2e3] tabular-nums">
                        {paused
                          ? (lang === 'ur' ? 'فی الحال بکنگ بند ہے' : 'Not accepting bookings')
                          : <span dir="ltr" className="font-latin">PKR {Number(feeVal).toLocaleString()}</span>}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={Boolean(paused)}
                  onClick={() => setSelected(p)}
                  className="h-10 w-full rounded-xl bg-[#0b5764] hover:bg-[#08444e] dark:bg-[#32a6b8] text-white dark:text-[#061316] text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {pt.bookVisit}
                </button>
              </div>
              );
            })}
          </div>
        )}

        {/* Active Booking Form */}
        {selected && (
          <form
            onSubmit={handleBook}
            className="rounded-2xl border border-[#0b5764] dark:border-[#32a6b8] bg-white dark:bg-[#0d1c20] p-5 grid gap-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">{pt.bookVisit}: {selected.name}</h3>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close" className="w-8 h-8 rounded-lg border border-[#d4e0e2] dark:border-[#2a454d] flex items-center justify-center cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <label className="grid gap-1 text-xs font-semibold">
                {pt.visitTypeLabel}
                <select value={visitType} onChange={(e) => setVisitType(e.target.value as VisitType)} className="h-10 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-2.5 text-sm font-normal">
                  <option value="home">{pt.visitTypes.home}</option>
                  <option value="clinic">{pt.visitTypes.clinic}</option>
                  <option value="video">{pt.visitTypes.video}</option>
                </select>
              </label>
              <label className="grid gap-1 text-xs font-semibold">
                {pt.dateLabel}
                <input type="date" dir="ltr" value={date} onChange={(e) => setDate(e.target.value)} className="h-10 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-2.5 text-sm font-normal font-latin" required />
              </label>
              <label className="grid gap-1 text-xs font-semibold">
                {pt.slotLabel}
                <select value={slot} onChange={(e) => setSlot(e.target.value)} className="h-10 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-2.5 text-sm font-normal font-latin">
                  {TIME_SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
            </div>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={pt.addressPh}
              className="h-10 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3 text-sm"
            />
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={pt.notesPh}
              className="rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3 py-2 text-sm"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#4b6065] dark:text-[#9eb3b8] inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#0b5764] dark:text-[#5ad2e3]" />
                {pt.estEta}: <strong className="font-latin tabular-nums">{estimateVisitEta(visitType, selected.city)} {pt.mins}</strong>
              </span>
              <button type="submit" className="h-10 px-5 rounded-xl bg-[#0b5764] dark:bg-[#32a6b8] text-white dark:text-[#061316] text-xs font-semibold cursor-pointer">
                {pt.confirmBooking}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Bookings Tracker */}
      <aside className="lg:col-span-5 rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 sm:p-6 grid gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-[#0b5764] dark:text-[#5ad2e3]" />
            {pt.myBookings}
          </h3>
          {flash && <span className="text-xs font-semibold text-[#116244] dark:text-[#6cd6ab]">{flash}</span>}
        </div>
        {bookings.length === 0 ? (
          <p className="text-sm text-[#4b6065] dark:text-[#9eb3b8]">{pt.noBookings}</p>
        ) : (
          <div className="grid gap-3">
            {bookings.map((b) => (
              <div key={b.id} className="rounded-xl border border-[#d4e0e2] dark:border-[#21373e] bg-[#f7fafa] dark:bg-[#081317] p-3.5 grid gap-2 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold">{b.providerName}</p>
                    <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8] font-latin tabular-nums" dir="ltr">
                      {b.date} · {b.slot} · ~{b.etaMinutes} {pt.mins}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold whitespace-nowrap ${
                      b.status === 'completed'
                        ? 'text-[#116244] dark:text-[#6cd6ab]'
                        : b.status === 'cancelled'
                          ? 'text-[#a51d2a] dark:text-[#ff8e99]'
                          : 'text-[#0b5764] dark:text-[#5ad2e3]'
                    }`}
                  >
                    {pt.statusMap[b.status]}
                  </span>
                </div>
                {b.notes && <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8]">{b.notes}</p>}
                {b.status === 'requested' && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleStatus(b.id, 'completed')}
                      className="h-8 px-3 rounded-lg bg-[#e3f0f2] dark:bg-[#14323a] text-[#0b5764] dark:text-[#5ad2e3] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {pt.markComplete}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStatus(b.id, 'cancelled')}
                      className="h-8 px-3 rounded-lg text-[#a51d2a] dark:text-[#ff8e99] text-xs font-semibold cursor-pointer"
                    >
                      {pt.cancelBooking}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
