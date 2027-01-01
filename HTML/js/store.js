// Offline-first persistence layer for HOMIGO CARE
// Structured state -> localStorage; binary files (CNIC/degrees/voice) -> IndexedDB (ready for Phase 2-4).

import { createDefaultIntake } from './patient-core.js';
import { createDefaultProviderProfile } from './provider-core.js';
import { buildSafeExportSnapshot, DEFAULT_FEE_CONFIG, DEFAULT_POLICIES } from './admin-core.js';

const STORAGE_KEYS = {
  users: 'homigo_care_users_v1',
  session: 'homigo_care_session_v1',
  prefs: 'homigo_care_prefs_v1',
  audit: 'homigo_care_audit_v1',
  intakes: 'homigo_care_intakes_v1',
  bookings: 'homigo_care_bookings_v1',
  messages: 'homigo_care_messages_v1',
  assistant: 'homigo_care_assistant_v1',
  providers: 'homigo_care_providers_v1',
  payments: 'homigo_care_payments_v1',
  visitNotes: 'homigo_care_visit_notes_v1',
  feeConfig: 'homigo_care_fee_config_v1',
  policies: 'homigo_care_policies_v1',
};

const DB_NAME = 'homigo_care_files_v1';
const DB_VERSION = 1;
const FILE_STORE = 'files';

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function getPrefs() {
  return {
    lang: 'en',
    theme: 'light',
    langChosen: false,
    onboardingDone: false,
    fontEn: 'clinical',
    fontUr: 'nastaliq',
    fontScale: 'md',
    ...readJson(STORAGE_KEYS.prefs, {}),
  };
}

export function savePrefs(partial) {
  const next = { ...getPrefs(), ...partial };
  writeJson(STORAGE_KEYS.prefs, next);
  return next;
}

export function getUsers() {
  const list = readJson(STORAGE_KEYS.users, []);
  return Array.isArray(list) ? list : [];
}

export function saveUsers(users) {
  writeJson(STORAGE_KEYS.users, users);
}

export function findUserByPhone(phone) {
  return getUsers().find((u) => u.phone === phone) || null;
}

export function findUserById(id) {
  return getUsers().find((u) => u.id === id) || null;
}

export function hasAdminAccount() {
  return getUsers().some((u) => u.role === 'admin');
}

export function addUser(user) {
  const users = getUsers();
  users.push(user);
  saveUsers(users);
  logEvent('user_created', `${user.role}:${user.id}`);
  return user;
}

export function updateUser(id, patch) {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  users[idx] = { ...users[idx], ...patch, updatedAt: new Date().toISOString() };
  saveUsers(users);
  logEvent('user_updated', `${users[idx].role}:${id}`);
  return users[idx];
}

export function getSession() {
  return readJson(STORAGE_KEYS.session, null);
}

export function setSession(userId, role) {
  const session = { userId, role, startedAt: new Date().toISOString() };
  writeJson(STORAGE_KEYS.session, session);
  return session;
}

export function clearSession() {
  window.localStorage.removeItem(STORAGE_KEYS.session);
}

export function getAuditLog() {
  const log = readJson(STORAGE_KEYS.audit, []);
  return Array.isArray(log) ? log : [];
}

export function logEvent(type, detail) {
  const log = getAuditLog();
  log.unshift({ id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, type, detail, at: new Date().toISOString() });
  writeJson(STORAGE_KEYS.audit, log.slice(0, 80));
}

export function getStorageReadyState() {
  return {
    localStorage: (() => {
      try {
        const k = '__homigo_check__';
        window.localStorage.setItem(k, '1');
        window.localStorage.removeItem(k);
        return true;
      } catch {
        return false;
      }
    })(),
    indexedDB: typeof window.indexedDB !== 'undefined',
  };
}

// IndexedDB helper prepared for Phase 2-4 uploads (CNIC, certificates, voice recordings, images)
export function openFileDb() {
  return new Promise((resolve, reject) => {
    if (typeof window.indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(FILE_STORE)) {
        db.createObjectStore(FILE_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function getPatientIntake(user) {
  const all = readJson(STORAGE_KEYS.intakes, {});
  return all[user.id] ? { ...createDefaultIntake(user), ...all[user.id] } : createDefaultIntake(user);
}

export function savePatientIntake(intake) {
  const all = readJson(STORAGE_KEYS.intakes, {});
  const next = { ...intake, updatedAt: new Date().toISOString() };
  all[intake.userId] = next;
  writeJson(STORAGE_KEYS.intakes, all);
  return next;
}

export function getAllBookings() {
  const list = readJson(STORAGE_KEYS.bookings, []);
  return Array.isArray(list) ? list : [];
}

export function getPatientBookings(patientId) {
  return getAllBookings()
    .filter((b) => b.patientId === patientId)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function getProviderBookings(providerId) {
  return getAllBookings()
    .filter((b) => b.providerId === providerId)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function getProviderProfile(user) {
  const all = readJson(STORAGE_KEYS.providers, {});
  return all[user.id] ? { ...createDefaultProviderProfile(user), ...all[user.id] } : createDefaultProviderProfile(user);
}

export function getAllProviderProfiles() {
  return readJson(STORAGE_KEYS.providers, {});
}

export function saveProviderProfile(profile) {
  const all = readJson(STORAGE_KEYS.providers, {});
  const next = { ...profile, updatedAt: new Date().toISOString() };
  all[profile.userId] = next;
  writeJson(STORAGE_KEYS.providers, all);
  return next;
}

export function getProviderPayments(providerId) {
  const list = readJson(STORAGE_KEYS.payments, []);
  return Array.isArray(list)
    ? list.filter((p) => p.providerId === providerId).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    : [];
}

export function addPaymentSubmission(entry) {
  const list = readJson(STORAGE_KEYS.payments, []);
  const arr = Array.isArray(list) ? list : [];
  arr.unshift(entry);
  writeJson(STORAGE_KEYS.payments, arr);
  return entry;
}

export function getProviderVisitNotes(providerId) {
  const list = readJson(STORAGE_KEYS.visitNotes, []);
  return Array.isArray(list)
    ? list.filter((n) => n.providerId === providerId).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    : [];
}

export function addVisitNote(entry) {
  const list = readJson(STORAGE_KEYS.visitNotes, []);
  const arr = Array.isArray(list) ? list : [];
  arr.unshift(entry);
  writeJson(STORAGE_KEYS.visitNotes, arr);
  return entry;
}

export function getFeeConfig() {
  const saved = readJson(STORAGE_KEYS.feeConfig, null);
  return saved ? { ...DEFAULT_FEE_CONFIG, ...saved } : { ...DEFAULT_FEE_CONFIG };
}

export function saveFeeConfig(cfg) {
  const next = { ...cfg, updatedAt: new Date().toISOString() };
  writeJson(STORAGE_KEYS.feeConfig, next);
  return next;
}

export function getPolicies() {
  const saved = readJson(STORAGE_KEYS.policies, null);
  if (!Array.isArray(saved) || saved.length === 0) return DEFAULT_POLICIES.map((p) => ({ ...p }));
  return DEFAULT_POLICIES.map((def) => {
    const match = saved.find((s) => s.key === def.key);
    return match ? { ...def, ...match } : { ...def };
  });
}

export function savePolicies(list) {
  writeJson(STORAGE_KEYS.policies, list);
  return list;
}

export function resetPolicies() {
  const fresh = DEFAULT_POLICIES.map((p) => ({ ...p, updatedAt: '' }));
  writeJson(STORAGE_KEYS.policies, fresh);
  return fresh;
}

let _auditSeq = 0;
export function appendAuditEntry(entry) {
  _auditSeq += 1;
  const full = { ...entry, id: `aud_${Date.now()}_${_auditSeq}`, createdAt: new Date().toISOString() };
  const list = getAuditLog();
  list.unshift(full);
  writeJson(STORAGE_KEYS.audit, list.slice(0, 120));
  return full;
}

export function getAllPayments() {
  const list = readJson(STORAGE_KEYS.payments, []);
  return Array.isArray(list)
    ? [...list].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    : [];
}

export function reviewPaymentSubmission(paymentId, status, actor) {
  const list = readJson(STORAGE_KEYS.payments, []);
  if (!Array.isArray(list)) return null;
  const idx = list.findIndex((p) => p.id === paymentId);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], status };
  writeJson(STORAGE_KEYS.payments, list);
  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.name,
    action: status === 'verified' ? 'payment_verified' : 'payment_rejected',
    target: `${list[idx].providerName} (${list[idx].transactionId})`,
    detail: `PKR ${list[idx].amountPkr}`,
  });
  return list[idx];
}

export function reviewProviderAccount(providerUser, decision, actor) {
  updateUser(providerUser.id, { status: decision === 'verified' ? 'active' : 'pending' });
  const profiles = getAllProviderProfiles();
  const existing = profiles[providerUser.id];
  if (existing) saveProviderProfile({ ...existing, verificationStatus: decision });
  appendAuditEntry({
    actorId: actor.id,
    actorName: actor.name,
    action: decision === 'verified' ? 'provider_approved' : 'provider_rejected',
    target: providerUser.name,
    detail: `${providerUser.role} · ${providerUser.city}`,
  });
}

export function exportSafeBackupJson() {
  const snap = buildSafeExportSnapshot({
    users: getUsers(),
    providers: getAllProviderProfiles(),
    payments: getAllPayments(),
    bookings: getAllBookings(),
    feeConfig: getFeeConfig(),
    policies: getPolicies(),
    audit: getAuditLog(),
  });
  return JSON.stringify(snap, null, 2);
}

export function addBooking(booking) {
  const list = getAllBookings();
  list.unshift(booking);
  writeJson(STORAGE_KEYS.bookings, list);
  return booking;
}

export function updateBookingStatus(id, status) {
  const list = getAllBookings();
  const idx = list.findIndex((b) => b.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], status };
  writeJson(STORAGE_KEYS.bookings, list);
  return list[idx];
}

export function getThreadMessages(threadId) {
  const list = readJson(STORAGE_KEYS.messages, []);
  return Array.isArray(list) ? list.filter((m) => m.threadId === threadId) : [];
}

export function addMessage(msg) {
  const list = readJson(STORAGE_KEYS.messages, []);
  const arr = Array.isArray(list) ? list : [];
  arr.push(msg);
  writeJson(STORAGE_KEYS.messages, arr);
  return msg;
}

export function getAssistantHistory(userId) {
  const all = readJson(STORAGE_KEYS.assistant, {});
  return Array.isArray(all[userId]) ? all[userId] : [];
}

export function saveAssistantHistory(userId, entries) {
  const all = readJson(STORAGE_KEYS.assistant, {});
  all[userId] = entries.slice(-40);
  writeJson(STORAGE_KEYS.assistant, all);
}

export async function saveMediaFile(record) {
  const db = await openFileDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(FILE_STORE, 'readwrite');
    tx.objectStore(FILE_STORE).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function getMediaFile(id) {
  if (!id) return null;
  const db = await openFileDb();
  const res = await new Promise((resolve, reject) => {
    const tx = db.transaction(FILE_STORE, 'readonly');
    const req = tx.objectStore(FILE_STORE).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return res;
}

export async function deleteMediaFile(id) {
  if (!id) return;
  const db = await openFileDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(FILE_STORE, 'readwrite');
    tx.objectStore(FILE_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export function resetAllLocalData() {
  Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
}
