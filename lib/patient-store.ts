'use client';

import type { LocalUser } from './auth-core';
import {
  createDefaultIntake,
  type AssistantEntry,
  type CareBooking,
  type ChatMessage,
  type PatientIntake,
} from './patient-core';

const KEYS = {
  intakes: 'homigo_next_intakes_v1',
  bookings: 'homigo_next_bookings_v1',
  messages: 'homigo_next_messages_v1',
  assistant: 'homigo_next_assistant_v1',
};

const DB_NAME = 'homigo_next_files_v1';
const DB_VERSION = 1;
const STORE_NAME = 'files';

export interface StoredMedia {
  id: string;
  mime: string;
  name: string;
  size: number;
  blob: Blob;
  createdAt: string;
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

// --- Patient Intake ---
export function getPatientIntake(user: Pick<LocalUser, 'id' | 'createdAt'>): PatientIntake {
  const all = read<Record<string, PatientIntake>>(KEYS.intakes, {});
  return all[user.id] ? { ...createDefaultIntake(user), ...all[user.id] } : createDefaultIntake(user);
}

export function savePatientIntake(intake: PatientIntake): PatientIntake {
  const all = read<Record<string, PatientIntake>>(KEYS.intakes, {});
  const next = { ...intake, updatedAt: new Date().toISOString() };
  all[intake.userId] = next;
  write(KEYS.intakes, all);
  return next;
}

// --- Bookings ---
export function getAllBookings(): CareBooking[] {
  const list = read<CareBooking[]>(KEYS.bookings, []);
  return Array.isArray(list) ? list : [];
}

export function getPatientBookings(patientId: string): CareBooking[] {
  return getAllBookings()
    .filter((b) => b.patientId === patientId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function addBooking(booking: CareBooking): CareBooking {
  const list = getAllBookings();
  list.unshift(booking);
  write(KEYS.bookings, list);
  return booking;
}

export function updateBookingStatus(id: string, status: CareBooking['status']): CareBooking | null {
  const list = getAllBookings();
  const idx = list.findIndex((b) => b.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], status };
  write(KEYS.bookings, list);
  return list[idx];
}

// --- Chat Messages ---
export function getAllMessages(): ChatMessage[] {
  const list = read<ChatMessage[]>(KEYS.messages, []);
  return Array.isArray(list) ? list : [];
}

export function getThreadMessages(threadId: string): ChatMessage[] {
  return getAllMessages().filter((m) => m.threadId === threadId);
}

export function addMessage(msg: ChatMessage): ChatMessage {
  const list = getAllMessages();
  list.push(msg);
  write(KEYS.messages, list);
  return msg;
}

// --- Local Care Helper History ---
export function getAssistantHistory(userId: string): AssistantEntry[] {
  const all = read<Record<string, AssistantEntry[]>>(KEYS.assistant, {});
  return Array.isArray(all[userId]) ? all[userId] : [];
}

export function saveAssistantHistory(userId: string, entries: AssistantEntry[]): void {
  const all = read<Record<string, AssistantEntry[]>>(KEYS.assistant, {});
  all[userId] = entries.slice(-40);
  write(KEYS.assistant, all);
}

// --- IndexedDB Binary Media Storage (CNIC, Voice Notes, Chat Images) ---
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveMediaFile(record: StoredMedia): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function getMediaFile(id: string): Promise<StoredMedia | null> {
  if (!id) return null;
  const db = await openDb();
  const res = await new Promise<StoredMedia | null>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => resolve((req.result as StoredMedia) ?? null);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return res;
}

export async function deleteMediaFile(id: string): Promise<void> {
  if (!id) return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
