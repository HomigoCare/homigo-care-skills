// Offline-first persistence layer for HOMIGO CARE
// Structured state -> localStorage; binary files (CNIC/degrees/voice) -> IndexedDB (ready for Phase 2-4).

const STORAGE_KEYS = {
  users: 'homigo_care_users_v1',
  session: 'homigo_care_session_v1',
  prefs: 'homigo_care_prefs_v1',
  audit: 'homigo_care_audit_v1',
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

export function resetAllLocalData() {
  Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
}
