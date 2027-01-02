/**
 * Server-side file inspection utilities (Rule #4).
 * After upload, the Worker re-checks real byte size and true MIME type from
 * file magic bytes (never trusting browser Content-Type or filename extension).
 */

export type AllowedMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "application/pdf";

export const DEFAULT_MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export interface FileInspectionResult {
  valid: boolean;
  detectedMime: AllowedMimeType | null;
  byteLength: number;
  sha256Hex: string | null;
  reason: string | null;
}

const ALLOWED_EXTENSION_MAP: Record<AllowedMimeType, string[]> = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "application/pdf": [".pdf"],
};

export function detectMimeFromMagicBytes(bytes: Uint8Array): AllowedMimeType | null {
  if (bytes.byteLength < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  // PDF: "%PDF-" (25 50 44 46 2D)
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return "application/pdf";
  }

  return null;
}

function looksLikeTextOrScript(bytes: Uint8Array): boolean {
  const sampleLen = Math.min(bytes.byteLength, 256);
  const head = new TextDecoder("utf-8", { fatal: false })
    .decode(bytes.subarray(0, sampleLen))
    .trimStart()
    .toLowerCase();

  return (
    head.startsWith("<!doctype") ||
    head.startsWith("<html") ||
    head.startsWith("<svg") ||
    head.startsWith("<?xml") ||
    head.startsWith("<script") ||
    head.startsWith("mz")
  );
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

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", toArrayBuffer(bytes));
  return bytesToHex(new Uint8Array(digest));
}

export function sanitizeFilename(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? "file";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  return cleaned.length > 0 ? cleaned : "file";
}

export async function inspectUploadedBytes(params: {
  bytes: Uint8Array;
  declaredMime: string;
  originalFilename: string;
  maxBytes?: number;
  allowedMimes?: AllowedMimeType[];
}): Promise<FileInspectionResult> {
  const maxBytes = params.maxBytes ?? DEFAULT_MAX_UPLOAD_BYTES;
  const allowedMimes: AllowedMimeType[] = params.allowedMimes ?? [
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/pdf",
  ];
  const byteLength = params.bytes.byteLength;

  if (byteLength === 0) {
    return { valid: false, detectedMime: null, byteLength, sha256Hex: null, reason: "Empty file rejected" };
  }

  if (byteLength > maxBytes) {
    return {
      valid: false,
      detectedMime: null,
      byteLength,
      sha256Hex: null,
      reason: `File exceeds maximum allowed size of ${maxBytes} bytes`,
    };
  }

  if (looksLikeTextOrScript(params.bytes)) {
    return {
      valid: false,
      detectedMime: null,
      byteLength,
      sha256Hex: null,
      reason: "Active markup or executable content rejected",
    };
  }

  const detectedMime = detectMimeFromMagicBytes(params.bytes);
  if (!detectedMime || !allowedMimes.includes(detectedMime)) {
    return {
      valid: false,
      detectedMime,
      byteLength,
      sha256Hex: null,
      reason: "Unsupported or unrecognized file signature",
    };
  }

  const normalizedDeclared = params.declaredMime.split(";")[0].trim().toLowerCase();
  if (normalizedDeclared && normalizedDeclared !== detectedMime) {
    return {
      valid: false,
      detectedMime,
      byteLength,
      sha256Hex: null,
      reason: `Declared type (${normalizedDeclared}) does not match real file type (${detectedMime})`,
    };
  }

  const lowerName = params.originalFilename.toLowerCase();
  const validExts = ALLOWED_EXTENSION_MAP[detectedMime];
  if (!validExts.some((ext) => lowerName.endsWith(ext))) {
    return {
      valid: false,
      detectedMime,
      byteLength,
      sha256Hex: null,
      reason: `Filename extension does not match real file type (${detectedMime})`,
    };
  }

  const digest = await sha256Hex(params.bytes);
  return {
    valid: true,
    detectedMime,
    byteLength,
    sha256Hex: digest,
    reason: null,
  };
}
