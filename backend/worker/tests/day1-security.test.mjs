import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  computeCnicBlindHash,
  decryptCnic,
  encryptCnic,
  maskCnicLast4,
  normalizeCnicDigits,
} from "../src/crypto.ts";
import {
  detectMimeFromMagicBytes,
  inspectUploadedBytes,
  sanitizeFilename,
} from "../src/file-check.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../..");

const KEY_A = Buffer.alloc(32, 0x11).toString("base64");
const KEY_B = Buffer.alloc(32, 0x22).toString("base64");
const HMAC_KEY = Buffer.alloc(32, 0x33).toString("base64");

const FAKE_CNIC = "61101-1234567-1";
const FAKE_CNIC_DIGITS = "6110112345671";

// Minimal valid magic-byte buffers for testing
const VALID_JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xaa, 0xbb]);
const VALID_PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48]);
const VALID_WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50]);
const VALID_PDF = new TextEncoder().encode("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n");

test("Rule 1 — CNIC normalization accepts valid formats and rejects bad input", () => {
  assert.equal(normalizeCnicDigits("61101-1234567-1"), FAKE_CNIC_DIGITS);
  assert.equal(normalizeCnicDigits("6110112345671"), FAKE_CNIC_DIGITS);
  assert.equal(normalizeCnicDigits("12345"), null);
  assert.equal(normalizeCnicDigits("61101-1234567-A"), null);
});

test("Rule 1 — CNIC encrypts with AES-256-GCM, random IV, blind hash, and masked last4", async () => {
  const enc1 = await encryptCnic(FAKE_CNIC, KEY_A, HMAC_KEY, 1);
  const enc2 = await encryptCnic(FAKE_CNIC, KEY_A, HMAC_KEY, 1);

  assert.equal(enc1.cnic_last4, "5671");
  assert.equal(enc1.cnic_key_version, 1);
  assert.equal(enc1.cnic_hmac_hash.length, 64);
  // Same CNIC yields same blind hash for duplicate checks, but different ciphertext/IV
  assert.equal(enc1.cnic_hmac_hash, enc2.cnic_hmac_hash);
  assert.notEqual(enc1.cnic_iv, enc2.cnic_iv);
  assert.notEqual(enc1.cnic_ciphertext, enc2.cnic_ciphertext);
  // Plain CNIC must never appear inside ciphertext
  assert.equal(enc1.cnic_ciphertext.includes(FAKE_CNIC_DIGITS), false);
  assert.equal(enc1.cnic_ciphertext.includes("1234567"), false);

  const decrypted = await decryptCnic(enc1, KEY_A);
  assert.equal(decrypted, FAKE_CNIC);

  // Wrong key must fail decryption
  await assert.rejects(() => decryptCnic(enc1, KEY_B));

  assert.equal(maskCnicLast4(enc1.cnic_last4), "*****-****567-1");
  assert.equal(await computeCnicBlindHash(FAKE_CNIC, HMAC_KEY), enc1.cnic_hmac_hash);
});

test("Rule 4 — Server magic-byte detector accepts genuine JPEG/PNG/WebP/PDF", async () => {
  assert.equal(detectMimeFromMagicBytes(VALID_JPEG), "image/jpeg");
  assert.equal(detectMimeFromMagicBytes(VALID_PNG), "image/png");
  assert.equal(detectMimeFromMagicBytes(VALID_WEBP), "image/webp");
  assert.equal(detectMimeFromMagicBytes(VALID_PDF), "application/pdf");

  const pdfCheck = await inspectUploadedBytes({
    bytes: VALID_PDF,
    declaredMime: "application/pdf",
    originalFilename: "license.pdf",
  });
  assert.equal(pdfCheck.valid, true);
  assert.equal(pdfCheck.detectedMime, "application/pdf");
  assert.equal(pdfCheck.sha256Hex?.length, 64);

  const jpgCheck = await inspectUploadedBytes({
    bytes: VALID_JPEG,
    declaredMime: "image/jpeg",
    originalFilename: "receipt.jpg",
  });
  assert.equal(jpgCheck.valid, true);
  assert.equal(jpgCheck.byteLength, VALID_JPEG.byteLength);
});

test("Rule 4 — Server rejects spoofed SVG/HTML/EXE, MIME mismatch, empty, and oversized files", async () => {
  const spoofedSvg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  const svgRes = await inspectUploadedBytes({
    bytes: spoofedSvg,
    declaredMime: "image/jpeg",
    originalFilename: "fake.jpg",
  });
  assert.equal(svgRes.valid, false);

  const spoofedHtml = new TextEncoder().encode("<!DOCTYPE html><html><body>fake</body></html>");
  const htmlRes = await inspectUploadedBytes({
    bytes: spoofedHtml,
    declaredMime: "application/pdf",
    originalFilename: "fake.pdf",
  });
  assert.equal(htmlRes.valid, false);

  const mismatchRes = await inspectUploadedBytes({
    bytes: VALID_PNG,
    declaredMime: "image/jpeg",
    originalFilename: "fake.jpg",
  });
  assert.equal(mismatchRes.valid, false);

  const emptyRes = await inspectUploadedBytes({
    bytes: new Uint8Array(0),
    declaredMime: "image/jpeg",
    originalFilename: "empty.jpg",
  });
  assert.equal(emptyRes.valid, false);

  const bigRes = await inspectUploadedBytes({
    bytes: VALID_JPEG,
    declaredMime: "image/jpeg",
    originalFilename: "big.jpg",
    maxBytes: 8,
  });
  assert.equal(bigRes.valid, false);

  assert.equal(sanitizeFilename("../../evil/receipt (1).jpg"), "receipt__1_.jpg");
});

test("Rules 1, 2, 3, 5, 6, 7 — Supabase SQL schema, RLS, fake seed, and tests contract", () => {
  const schema = fs.readFileSync(path.join(repoRoot, "supabase/migrations/001_day1_schema.sql"), "utf8");
  const rls = fs.readFileSync(path.join(repoRoot, "supabase/migrations/002_day1_rls.sql"), "utf8");
  const seed = fs.readFileSync(path.join(repoRoot, "supabase/seed_fake.sql"), "utf8");
  const sqlTest = fs.readFileSync(path.join(repoRoot, "supabase/tests/rls_test.sql"), "utf8");

  // Rule 1: No plain CNIC columns anywhere in table DDL
  assert.doesNotMatch(schema, /^\s*(cnic|cnic_number|plain_cnic|national_id)\s+/im);
  assert.match(schema, /cnic_ciphertext\s+text\s+NOT\s+NULL/i);
  assert.match(schema, /cnic_iv\s+text\s+NOT\s+NULL/i);
  assert.match(schema, /cnic_last4\s+text\s+NOT\s+NULL/i);
  assert.match(schema, /cnic_hmac_hash\s+text\s+NOT\s+NULL/i);

  // Rule 2: Direct browser read blocked on sensitive tables
  const tables = [
    "user_roles",
    "profiles",
    "provider_profiles",
    "cnic_records",
    "patient_health_records",
    "documents",
    "bookings",
    "payment_submissions",
    "fee_config",
    "policies",
    "audit_logs",
  ];
  for (const t of tables) {
    assert.match(rls, new RegExp(`ALTER TABLE public\\.${t} ENABLE ROW LEVEL SECURITY;`, "i"), `Missing RLS on ${t}`);
  }
  for (const s of ["cnic_records", "patient_health_records", "documents"]) {
    assert.match(rls, new RegExp(`REVOKE ALL ON TABLE public\\.${s} FROM anon, authenticated;`, "i"));
    assert.match(rls, new RegExp(`FORCE ROW LEVEL SECURITY;[\\s\\S]*`, "i"));
    assert.match(rls, new RegExp(`ON public\\.${s} FOR ALL[\\s\\S]*USING \\(false\\)[\\s\\S]*WITH CHECK \\(false\\)`, "i"));
  }

  // Rule 3: Safe public_providers view & escalation blockers
  const viewMatch = schema.match(/CREATE VIEW public\.public_providers[\s\S]*?;/i);
  assert.ok(viewMatch, "public_providers view missing");
  const viewSql = viewMatch[0];
  assert.match(viewSql, /verification_status = 'verified'/i);
  for (const forbidden of ["phone", "email", "home_address_private", "registration_number_private", "cnic_ciphertext", "rejection_reason", "verified_by"]) {
    assert.equal(viewSql.includes(forbidden), false, `public_providers must NOT expose ${forbidden}`);
  }
  assert.match(schema, /prevent_role_escalation/i);
  assert.match(schema, /prevent_verification_escalation/i);
  assert.match(schema, /prevent_audit_mutation/i);

  // Rule 4: Server-verified metadata constraint on documents
  assert.match(schema, /chk_document_verified_metadata/i);

  // Rule 5: SQL RLS test suite present
  assert.match(sqlTest, /ROLLBACK;/i);
  assert.match(sqlTest, /PASS: Test 7/i);

  // Rule 6: Seed clearly fake only
  assert.match(seed, /FAKE TEST DATA ONLY/i);
  assert.match(seed, /@example\.invalid/i);

  // Rule 7: Chat intentionally excluded from Day 1 core tables
  assert.doesNotMatch(schema, /CREATE TABLE[^;]*\b(chat_messages|conversations|direct_messages)\b/i);
});

test("Worker CORS & R2 delete-on-reject contract", () => {
  const authSrc = fs.readFileSync(path.join(repoRoot, "backend/worker/src/auth.ts"), "utf8");
  const workerSrc = fs.readFileSync(path.join(repoRoot, "backend/worker/src/index.ts"), "utf8");

  assert.equal(authSrc.includes('"Access-Control-Allow-Origin": "*"'), false);
  assert.match(authSrc, /Cache-Control.*private, no-store/);
  assert.match(workerSrc, /PRIVATE_FILES_BUCKET\.delete\(objectKey\)/);
  assert.match(workerSrc, /outcome:\s*"rejected_file"/);
  assert.match(workerSrc, /X-Content-Type-Options.*nosniff/);
});
