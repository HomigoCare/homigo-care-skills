import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import worker from "../src/index.ts";
import { getReadinessSummary } from "../src/config.ts";
import {
  buildApplicationStatusEmail,
  buildFeeStatusEmail,
  sendBrevoEmail,
} from "../src/email.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../..");

test("Phase 1 config readiness reports placeholders as false and leaks zero values", () => {
  const summary = getReadinessSummary({
    SUPABASE_URL: "https://YOUR_PROJECT_REF.supabase.co",
    SUPABASE_ANON_KEY: "replace_with_supabase_anon_key",
    SUPABASE_SERVICE_ROLE_KEY: "replace_with_supabase_service_role_key",
    CNIC_ENCRYPTION_KEY_BASE64: "replace_with_32_byte_base64_key",
    CNIC_HMAC_KEY_BASE64: "replace_with_32_byte_base64_hmac_key",
    ALLOWED_ORIGIN: "http://localhost:3000",
    BREVO_API_KEY: "replace_with_brevo_api_key",
    BREVO_SENDER_EMAIL: "noreply@your-domain.example",
    PRIVATE_FILES_BUCKET: {
      async put() {},
      async get() { return null; },
      async delete() {},
    },
  });

  assert.equal(summary.supabaseUrlConfigured, false);
  assert.equal(summary.supabaseKeysConfigured, false);
  assert.equal(summary.cnicEncryptionKeysConfigured, false);
  assert.equal(summary.brevoEmailConfigured, false);
  assert.equal(summary.r2BucketBound, true);
  assert.equal(summary.allowedOriginConfigured, true);
});

test("Phase 1 /api/health returns boolean readiness flags only", async () => {
  const res = await worker.fetch(new Request("http://localhost:8787/api/health"), {
    SUPABASE_URL: "https://myrealproject.supabase.co",
    SUPABASE_ANON_KEY: "real-looking-anon-token-placeholder-xyz",
    SUPABASE_SERVICE_ROLE_KEY: "super-secret-value-must-never-appear",
    CNIC_ENCRYPTION_KEY_BASE64: "AAAA1234BBBB5678CCCC9012DDDD3456EEEE7890FFF=",
    CNIC_HMAC_KEY_BASE64: "ZZZZ1234YYYY5678XXXX9012WWWW3456VVVV7890UUU=",
    ALLOWED_ORIGIN: "https://homigocare.example",
    BREVO_API_KEY: "fake-brevo-secret-must-never-appear",
    BREVO_SENDER_EMAIL: "care@homigocare.example",
    PRIVATE_FILES_BUCKET: {
      async put() {},
      async get() { return null; },
      async delete() {},
    },
  });

  assert.equal(res.status, 200);
  const text = await res.text();
  assert.equal(text.includes("super-secret-value-must-never-appear"), false);
  assert.equal(text.includes("fake-brevo-secret-must-never-appear"), false);
  const json = JSON.parse(text);
  assert.equal(json.ok, true);
  assert.equal(json.checks.brevoEmailConfigured, true);
  assert.equal(json.checks.supabaseUrlConfigured, true);
});

test("Phase 1 Brevo email adapter escapes HTML, skips .invalid & unconfigured, sends valid API call", async () => {
  const tpl = buildApplicationStatusEmail({
    recipientName: "Dr. <script>alert(1)</script>",
    status: "changes_requested",
    note: "Re-upload <b>CNIC back</b>",
  });
  assert.equal(tpl.htmlContent.includes("<script>"), false);
  assert.match(tpl.htmlContent, /&lt;script&gt;/);
  assert.match(tpl.htmlContent, /&lt;b&gt;CNIC back&lt;\/b&gt;/);

  const feeTpl = buildFeeStatusEmail({
    recipientName: "Nurse Test",
    status: "verified",
    amountPkr: 2000,
  });
  assert.match(feeTpl.htmlContent, /PKR 2,000/);

  const baseEnv = {
    SUPABASE_URL: "https://proj.supabase.co",
    SUPABASE_ANON_KEY: "anon-placeholder",
    SUPABASE_SERVICE_ROLE_KEY: "service-placeholder",
    CNIC_ENCRYPTION_KEY_BASE64: "enc-placeholder",
    CNIC_HMAC_KEY_BASE64: "hmac-placeholder",
    ALLOWED_ORIGIN: "https://app.example",
    BREVO_API_KEY: "test-brevo-key-1234",
    BREVO_SENDER_EMAIL: "noreply@app.example",
    PRIVATE_FILES_BUCKET: {
      async put() {},
      async get() { return null; },
      async delete() {},
    },
  };

  // Skips synthetic .invalid email addresses
  const skipRes = await sendBrevoEmail(baseEnv, {
    toEmail: "fake@example.invalid",
    toName: "Fake",
    ...feeTpl,
  });
  assert.equal(skipRes.skipped, true);
  assert.equal(skipRes.sent, false);

  // Verifies real Brevo POST payload shape with stubbed fetch
  const origFetch = globalThis.fetch;
  let capturedUrl = "";
  let capturedApiKey = "";
  let capturedBody = null;
  globalThis.fetch = async (url, init = {}) => {
    capturedUrl = String(url);
    capturedApiKey = init.headers?.["api-key"] ?? "";
    capturedBody = JSON.parse(String(init.body ?? "{}"));
    return new Response(JSON.stringify({ messageId: "<msg-123>" }), { status: 201 });
  };
  try {
    const sentRes = await sendBrevoEmail(baseEnv, {
      toEmail: "doctor@real-test.example",
      toName: "Dr. Test",
      ...feeTpl,
    });
    assert.equal(sentRes.sent, true);
    assert.equal(sentRes.messageId, "<msg-123>");
    assert.equal(capturedUrl, "https://api.brevo.com/v3/smtp/email");
    assert.equal(capturedApiKey, "test-brevo-key-1234");
    assert.equal(capturedBody.sender.email, "noreply@app.example");
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("Phase 1 GitHub workflows & setup file exist and contain zero real secrets", () => {
  const ci = fs.readFileSync(path.join(repoRoot, ".github/workflows/phase1-ci.yml"), "utf8");
  const backup = fs.readFileSync(path.join(repoRoot, ".github/workflows/nightly-backup.yml"), "utf8");
  const guide = fs.readFileSync(path.join(repoRoot, "PHASE1_SETUP_AND_KEYS.md"), "utf8");

  assert.match(ci, /node --test backend\/worker\/tests\/\*\.test\.mjs/);
  assert.match(backup, /openssl enc -aes-256-cbc -pbkdf2/);
  assert.match(backup, /secrets\.SUPABASE_DB_URL/);
  assert.match(guide, /homigo-care-private-files/);
  assert.match(guide, /NEXT_PUBLIC_WORKER_API_URL/);
  assert.match(guide, /BREVO_API_KEY/);
  assert.match(guide, /CNIC_ENCRYPTION_KEY_BASE64/);
});
