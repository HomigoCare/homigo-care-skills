'use client';

import type { LocalUser } from './auth-core';
import type { CareBooking } from './patient-core';
import { getAllBookings } from './patient-store';
import {
  createDefaultProviderProfile,
  type PaymentSubmission,
  type ProviderProfile,
  type VisitNoteEntry,
} from './provider-core';

const KEYS = {
  profiles: 'homigo_next_providers_v1',
  payments: 'homigo_next_payments_v1',
  visitNotes: 'homigo_next_visit_notes_v1',
};

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function getProviderProfile(user: Pick<LocalUser, 'id' | 'role' | 'city'>): ProviderProfile {
  const all = read<Record<string, ProviderProfile>>(KEYS.profiles, {});
  return all[user.id]
    ? { ...createDefaultProviderProfile(user), ...all[user.id] }
    : createDefaultProviderProfile(user);
}

export function getAllProviderProfiles(): Record<string, ProviderProfile> {
  return read<Record<string, ProviderProfile>>(KEYS.profiles, {});
}

export function saveProviderProfile(profile: ProviderProfile): ProviderProfile {
  const all = read<Record<string, ProviderProfile>>(KEYS.profiles, {});
  const next: ProviderProfile = { ...profile, updatedAt: new Date().toISOString() };
  all[profile.userId] = next;
  write(KEYS.profiles, all);
  return next;
}

export function getProviderPayments(providerId: string): PaymentSubmission[] {
  const list = read<PaymentSubmission[]>(KEYS.payments, []);
  if (!Array.isArray(list)) return [];
  return list
    .filter((p) => p.providerId === providerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function addPaymentSubmission(entry: PaymentSubmission): PaymentSubmission {
  const list = read<PaymentSubmission[]>(KEYS.payments, []);
  const arr = Array.isArray(list) ? list : [];
  arr.unshift(entry);
  write(KEYS.payments, arr);
  return entry;
}

export function getProviderBookings(providerId: string): CareBooking[] {
  return getAllBookings()
    .filter((b) => b.providerId === providerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getProviderVisitNotes(providerId: string): VisitNoteEntry[] {
  const list = read<VisitNoteEntry[]>(KEYS.visitNotes, []);
  if (!Array.isArray(list)) return [];
  return list
    .filter((n) => n.providerId === providerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function addVisitNote(entry: VisitNoteEntry): VisitNoteEntry {
  const list = read<VisitNoteEntry[]>(KEYS.visitNotes, []);
  const arr = Array.isArray(list) ? list : [];
  arr.unshift(entry);
  write(KEYS.visitNotes, arr);
  return entry;
}
