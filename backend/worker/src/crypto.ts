/**
 * CNIC encryption utilities using Web Crypto (AES-256-GCM + HMAC-SHA256).
 * Runs natively in both Cloudflare Workers and Node.js 22+ with zero dependencies.
 * Plain CNIC values must NEVER be persisted to the database.
 */

export interface EncryptedCnicPayload {
  cnic_ciphertext: string;
  cnic_iv: string;
  cnic_key_version: number;
  cnic_last4: string;
  cnic_hmac_hash: string;
}

const CNIC_DIGIT_RE = /^\d{13}$/;

export function normalizeCnicDigits(raw: string): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!/^\d{5}-?\d{7}-?\d$/.test(trimmed)) return null;
  const digits = trimmed.replaceAll("-", "");
  return CNIC_DIGIT_RE.test(digits) ? digits : null;
}

export function maskCnicLast4(last4: string): string {
  if (!/^\d{4}$/.test(last4)) {
    throw new Error("Invalid CNIC last4 value");
  }
  return `*****-****${last4.slice(0, 3)}-${last4[3]}`;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function toArrayBuffer(view: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(view.byteLength);
  copy.set(view);
  return copy.buffer;
}

async function importAesKey(keyBase64: string): Promise<CryptoKey> {
  const raw = base64ToBytes(keyBase64);
  if (raw.byteLength !== 32) {
    throw new Error("CNIC_ENCRYPTION_KEY_BASE64 must decode to exactly 32 bytes (AES-256)");
  }
  return crypto.subtle.importKey("raw", toArrayBuffer(raw), { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}

async function importHmacKey(keyBase64: string): Promise<CryptoKey> {
  const raw = base64ToBytes(keyBase64);
  if (raw.byteLength < 32) {
    throw new Error("CNIC_HMAC_KEY_BASE64 must decode to at least 32 bytes");
  }
  return crypto.subtle.importKey(
    "raw",
    toArrayBuffer(raw),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
}

export async function computeCnicBlindHash(
  rawCnic: string,
  hmacKeyBase64: string
): Promise<string> {
  const digits = normalizeCnicDigits(rawCnic);
  if (!digits) {
    throw new Error("Invalid CNIC format. Expected 13 digits (XXXXX-XXXXXXX-X).");
  }
  const key = await importHmacKey(hmacKeyBase64);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(digits));
  return bytesToHex(new Uint8Array(sig));
}

export async function encryptCnic(
  rawCnic: string,
  encryptionKeyBase64: string,
  hmacKeyBase64: string,
  keyVersion = 1
): Promise<EncryptedCnicPayload> {
  const digits = normalizeCnicDigits(rawCnic);
  if (!digits) {
    throw new Error("Invalid CNIC format. Expected 13 digits (XXXXX-XXXXXXX-X).");
  }

  const key = await importAesKey(encryptionKeyBase64);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: toArrayBuffer(iv) },
    key,
    new TextEncoder().encode(digits)
  );

  const blindHash = await computeCnicBlindHash(digits, hmacKeyBase64);

  return {
    cnic_ciphertext: bytesToBase64(new Uint8Array(encrypted)),
    cnic_iv: bytesToBase64(iv),
    cnic_key_version: keyVersion,
    cnic_last4: digits.slice(-4),
    cnic_hmac_hash: blindHash,
  };
}

export async function decryptCnic(
  payload: Pick<EncryptedCnicPayload, "cnic_ciphertext" | "cnic_iv">,
  encryptionKeyBase64: string
): Promise<string> {
  const key = await importAesKey(encryptionKeyBase64);
  const iv = base64ToBytes(payload.cnic_iv);
  const ciphertext = base64ToBytes(payload.cnic_ciphertext);

  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: toArrayBuffer(iv) },
    key,
    toArrayBuffer(ciphertext)
  );

  const digits = new TextDecoder().decode(decrypted);
  if (!CNIC_DIGIT_RE.test(digits)) {
    throw new Error("Decrypted payload is not a valid 13-digit CNIC");
  }
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}
