'use client';

import type { LocalUser, UserRole } from './auth-core';
import type { FontEnId, FontScaleId, FontUrId } from './fonts';

const KEYS = {
  users: 'homigo_next_users_v1',
  session: 'homigo_next_session_v1',
  prefs: 'homigo_next_prefs_v1',
};

export interface Prefs {
  lang: 'en' | 'ur';
  theme: 'light' | 'dark';
  fontEn: FontEnId;
  fontUr: FontUrId;
  fontScale: FontScaleId;
}

export interface Session {
  userId: string;
  role: UserRole;
  startedAt: string;
}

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

export function getPrefs(): Prefs {
  return {
    lang: 'en',
    theme: 'light',
    fontEn: 'clinical',
    fontUr: 'nastaliq',
    fontScale: 'md',
    ...read<Partial<Prefs>>(KEYS.prefs, {}),
  };
}

export function savePrefs(patch: Partial<Prefs>): Prefs {
  const next = { ...getPrefs(), ...patch };
  write(KEYS.prefs, next);
  return next;
}

export function getUsers(): LocalUser[] {
  const list = read<LocalUser[]>(KEYS.users, []);
  return Array.isArray(list) ? list : [];
}

export function addUser(user: LocalUser): void {
  const list = getUsers();
  list.push(user);
  write(KEYS.users, list);
}

export function updateUser(id: string, patch: Partial<LocalUser>): LocalUser | null {
  const list = getUsers();
  const idx = list.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch };
  write(KEYS.users, list);
  return list[idx];
}

export function findUserByPhone(phone: string): LocalUser | null {
  return getUsers().find((u) => u.phone === phone) ?? null;
}

export function findUserById(id: string): LocalUser | null {
  return getUsers().find((u) => u.id === id) ?? null;
}

export function hasAdmin(): boolean {
  return getUsers().some((u) => u.role === 'admin');
}

export function getSession(): Session | null {
  return read<Session | null>(KEYS.session, null);
}

export function setSession(userId: string, role: UserRole): void {
  write<Session>(KEYS.session, { userId, role, startedAt: new Date().toISOString() });
}

export function clearSession(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(KEYS.session);
}
