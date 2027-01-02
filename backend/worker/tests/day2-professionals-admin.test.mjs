import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import worker from "../src/index.ts";
import {
  validateAdminDecisionInput,
  validateConsentInput,
  validateFeeDecisionInput,
  validateFeePaymentInput,
  validateProfessionalApplicationInput,
} from "../src/day2-validation.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../..");

const ENC_KEY = Buffer.alloc(32, 0x41).toString("base64");
const HMAC_KEY = Buffer.alloc(32, 0x52).toString("base64");

const DOCTOR_ID = "33333333-3333-4333-8333-333333333333";
const ADMIN_ID = "55555555-5555-4555-8555-555555555555";
const DOCTOR_TOKEN = "fake-doctor-jwt-token-1234567890";
const ADMIN_TOKEN = "fake-admin-jwt-token-1234567890";
const FAKE_CNIC = "61101-1234567-1";

const VALID_JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xaa, 0xbb]);
const VALID_PDF = new TextEncoder().encode("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n");

function createFakeR2() {
  const store = new Map();
  return {
    store,
    async put(key, value) {
      store.set(key, value instanceof Uint8Array ? new Uint8Array(value) : new Uint8Array(value));
    },
    async get(key) {
      const data = store.get(key);
      if (!data) return null;
      return {
        async arrayBuffer() {
          return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
        },
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(data);
            controller.close();
          },
        }),
      };
    },
    async delete(key) {
      store.delete(key);
    },
  };
}

function createFakeSupabaseFetch() {
  const db = {
    user_roles: [{ user_id: ADMIN_ID, role: "admin", is_active: true }],
    policies: [
      {
        slug: "terms",
        title_en: "Terms (Draft)",
        title_ur: "شرائط",
        body_en: "Draft placeholder",
        body_ur: "ڈرافٹ",
        version: 1,
        is_published: true,
        published_at: "2027-01-01T00:00:00Z",
      },
      {
        slug: "privacy",
        title_en: "Privacy (Draft)",
        title_ur: "پرائیویسی",
        body_en: "Draft placeholder",
        body_ur: "ڈرافٹ",
        version: 1,
        is_published: true,
        published_at: "2027-01-01T00:00:00Z",
      },
    ],
    consent_records: [],
    profiles: [],
    provider_profiles: [],
    professional_applications: [],
    cnic_records: [],
    documents: [],
    registration_fee_payments: [],
    audit_logs: [],
  };

  function matchRows(rows, params) {
    return rows.filter((row) => {
      for (const [k, v] of params.entries()) {
        if (["select", "order", "limit", "on_conflict"].includes(k)) continue;
        if (v.startsWith("eq.")) {
          if (String(row[k]) !== v.slice(3)) return false;
        } else if (v.startsWith("neq.")) {
          if (String(row[k]) === v.slice(4)) return false;
        } else if (v.startsWith("in.(") && v.endsWith(")")) {
          const allowed = v.slice(4, -1).split(",");
          if (!allowed.includes(String(row[k]))) return false;
        }
      }
      return true;
    });
  }

  const fakeFetch = async (input, init = {}) => {
    const url = new URL(String(input));
    const method = (init.method ?? "GET").toUpperCase();

    if (url.pathname === "/auth/v1/user") {
      const auth = init.headers?.Authorization ?? init.headers?.authorization ?? "";
      if (auth === `Bearer ${DOCTOR_TOKEN}`) {
        return new Response(JSON.stringify({ id: DOCTOR_ID, email: "fake-dr@example.invalid" }), { status: 200 });
      }
      if (auth === `Bearer ${ADMIN_TOKEN}`) {
        return new Response(JSON.stringify({ id: ADMIN_ID, email: "fake-admin@example.invalid" }), { status: 200 });
      }
      return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401 });
    }

    if (url.pathname.startsWith("/rest/v1/")) {
      const table = url.pathname.replace("/rest/v1/", "");
      const rows = db[table];
      if (!rows) return new Response(JSON.stringify({ error: `Unknown table ${table}` }), { status: 404 });

      if (method === "GET") {
        let matched = matchRows(rows, url.searchParams);
        const limit = Number(url.searchParams.get("limit"));
        if (Number.isFinite(limit) && limit > 0) matched = matched.slice(0, limit);
        return new Response(JSON.stringify(matched), { status: 200 });
      }

      if (method === "POST") {
        const body = JSON.parse(String(init.body ?? "{}"));
        const conflict = url.searchParams.get("on_conflict");
        const rec = {
          id: body.id ?? crypto.randomUUID(),
          created_at: body.created_at ?? new Date().toISOString(),
          updated_at: body.updated_at ?? new Date().toISOString(),
          ...body,
        };
        if (conflict) {
          const cols = conflict.split(",");
          const idx = rows.findIndex((r) => cols.every((c) => String(r[c]) === String(rec[c])));
          if (idx >= 0) {
            rows[idx] = { ...rows[idx], ...rec };
            return new Response(JSON.stringify([rows[idx]]), { status: 200 });
          }
        }
        rows.push(rec);
        return new Response(JSON.stringify([rec]), { status: 201 });
      }

      if (method === "PATCH") {
        const body = JSON.parse(String(init.body ?? "{}"));
        const matched = matchRows(rows, url.searchParams);
        for (const r of matched) {
          Object.assign(r, body);
        }
        return new Response(JSON.stringify(matched), { status: 200 });
      }
    }

    return new Response(JSON.stringify({ error: "unhandled" }), { status: 404 });
  };

  return { db, fakeFetch };
}

test("Day 2 validation — consent, PMDC/PNC enforcement, fee & admin decision rules", () => {
  assert.equal(
    validateConsentInput({
      terms_accepted: true,
      privacy_accepted: false,
      policy_version: "draft-v1.0",
      intended_category: "doctor",
    }).ok,
    false
  );
  assert.equal(
    validateConsentInput({
      terms_accepted: true,
      privacy_accepted: true,
      policy_version: "draft-v1.0",
      intended_category: "admin",
    }).ok,
    false
  );
  assert.equal(
    validateConsentInput({
      terms_accepted: true,
      privacy_accepted: true,
      policy_version: "draft-v1.0",
      intended_category: "doctor",
    }).ok,
    true
  );

  // Doctor cannot submit PNC
  assert.equal(
    validateProfessionalApplicationInput({
      full_name: "Dr. Test",
      phone: "+923001234567",
      category: "doctor",
      qualification_pathway: "MBBS",
      licensing_body: "PNC",
      registration_number: "12345-P",
    }).ok,
    false
  );

  // Nurse degree accepts PNC
  assert.equal(
    validateProfessionalApplicationInput({
      full_name: "Nurse Test",
      phone: "+923001234567",
      category: "nurse_degree",
      qualification_pathway: "BSN",
      licensing_body: "PNC",
      registration_number: "PNC-9988",
      years_experience: 3,
      city: "Rawalpindi",
    }).ok,
    true
  );

  // Fee validation rejects invalid UUID
  assert.equal(
    validateFeePaymentInput({
      method: "jazzcash",
      amount_pkr: 2000,
      transaction_ref: "JC-12345",
      receipt_document_id: "not-a-uuid",
    }).ok,
    false
  );

  // Request re-upload requires note + at least 1 doc category
  assert.equal(
    validateAdminDecisionInput({
      decision: "changes_requested",
      admin_note: "Blurry scan",
      requested_doc_categories: [],
    }).ok,
    false
  );
  assert.equal(
    validateAdminDecisionInput({
      decision: "changes_requested",
      admin_note: "Please upload a clearer CNIC back image.",
      requested_doc_categories: ["cnic_back"],
    }).ok,
    true
  );

  assert.equal(validateFeeDecisionInput({ decision: "rejected", review_note: "" }).ok, false);
  assert.equal(validateFeeDecisionInput({ decision: "verified" }).ok, true);
});

test("Day 2 end-to-end Worker flow — doctor onboarding, 6 uploads, audited CNIC decrypt, preview/download, admin review", async () => {
  const originalFetch = globalThis.fetch;
  const r2 = createFakeR2();
  const { db, fakeFetch } = createFakeSupabaseFetch();
  globalThis.fetch = fakeFetch;

  const env = {
    SUPABASE_URL: "https://fake.supabase.test",
    SUPABASE_ANON_KEY: "fake-anon-key",
    SUPABASE_SERVICE_ROLE_KEY: "fake-service-key",
    CNIC_ENCRYPTION_KEY_BASE64: ENC_KEY,
    CNIC_HMAC_KEY_BASE64: HMAC_KEY,
    ALLOWED_ORIGIN: "http://localhost:3000",
    PRIVATE_FILES_BUCKET: r2,
  };

  try {
    // 1. Fetch draft policies
    const polRes = await worker.fetch(new Request("http://localhost:8787/api/day2/policies"), env);
    assert.equal(polRes.status, 200);
    const polJson = await polRes.json();
    assert.equal(polJson.version, "draft-v1.0");
    assert.equal(polJson.policies.length, 2);

    // 2. Doctor records Terms & Privacy consent (version + timestamp)
    const consentRes = await worker.fetch(
      new Request("http://localhost:8787/api/day2/onboarding/consent", {
        method: "POST",
        headers: { Authorization: `Bearer ${DOCTOR_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          terms_accepted: true,
          privacy_accepted: true,
          policy_version: "draft-v1.0",
          intended_category: "doctor",
        }),
      }),
      env
    );
    assert.equal(consentRes.status, 200);
    assert.equal(db.consent_records.length, 2);

    // 3. Doctor submits PMDC application
    const appRes = await worker.fetch(
      new Request("http://localhost:8787/api/day2/professional/application", {
        method: "POST",
        headers: { Authorization: `Bearer ${DOCTOR_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: "Dr. Fake Applicant",
          phone: "+923000000009",
          category: "doctor",
          qualification_pathway: "MBBS",
          licensing_body: "PMDC",
          registration_number: "99999-P",
          years_experience: 4,
          city: "Islamabad",
        }),
      }),
      env
    );
    assert.equal(appRes.status, 200);
    assert.equal(db.provider_profiles[0].verification_status, "pending");

    // 4. Doctor saves encrypted CNIC (plain never saved)
    const cnicRes = await worker.fetch(
      new Request("http://localhost:8787/api/cnic", {
        method: "POST",
        headers: { Authorization: `Bearer ${DOCTOR_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({ cnic: FAKE_CNIC }),
      }),
      env
    );
    assert.equal(cnicRes.status, 200);
    assert.equal(JSON.stringify(db.cnic_records[0]).includes("1234567"), false);

    // 5. Upload all 6 required documents (mix of JPEG & PDF)
    const uploads = [
      ["cnic_front", "cnic_front.jpg", VALID_JPEG, "image/jpeg"],
      ["cnic_back", "cnic_back.jpg", VALID_JPEG, "image/jpeg"],
      ["license_cert", "pmdc_license.pdf", VALID_PDF, "application/pdf"],
      ["cv", "resume.pdf", VALID_PDF, "application/pdf"],
      ["certificate", "mbbs_cert.pdf", VALID_PDF, "application/pdf"],
      ["registration_fee_receipt", "fee_receipt.jpg", VALID_JPEG, "image/jpeg"],
    ];

    let receiptDocId = "";
    let licenseDocId = "";
    for (const [cat, filename, bytes, mime] of uploads) {
      const form = new FormData();
      form.append("category", cat);
      form.append("file", new File([bytes], filename, { type: mime }));
      const upRes = await worker.fetch(
        new Request("http://localhost:8787/api/files/upload", {
          method: "POST",
          headers: { Authorization: `Bearer ${DOCTOR_TOKEN}` },
          body: form,
        }),
        env
      );
      assert.equal(upRes.status, 201, `Upload failed for ${cat}`);
      const upJson = await upRes.json();
      if (cat === "registration_fee_receipt") receiptDocId = upJson.document.id;
      if (cat === "license_cert") licenseDocId = upJson.document.id;
    }
    assert.equal(r2.store.size, 6);

    // 6. Doctor submits registration fee proof
    const feeRes = await worker.fetch(
      new Request("http://localhost:8787/api/day2/professional/fee-payment", {
        method: "POST",
        headers: { Authorization: `Bearer ${DOCTOR_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          method: "jazzcash",
          amount_pkr: 2000,
          transaction_ref: "JC-FAKE-2027-01",
          sender_account_last4: "4321",
          receipt_document_id: receiptDocId,
        }),
      }),
      env
    );
    assert.equal(feeRes.status, 201);
    const feeId = (await feeRes.json()).fee_payment.id;

    // 7. Doctor CANNOT access admin queue or decrypt CNIC via admin endpoint
    const blockedRes = await worker.fetch(
      new Request("http://localhost:8787/api/day2/admin/applications", {
        headers: { Authorization: `Bearer ${DOCTOR_TOKEN}` },
      }),
      env
    );
    assert.equal(blockedRes.status, 403);

    // 8. Admin views queue (CNIC masked only!)
    const listRes = await worker.fetch(
      new Request("http://localhost:8787/api/day2/admin/applications", {
        headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
      }),
      env
    );
    assert.equal(listRes.status, 200);
    const listJson = await listRes.json();
    assert.equal(listJson.applications.length, 1);
    assert.equal(listJson.applications[0].verified_doc_count, 6);
    assert.equal(listJson.applications[0].cnic_masked, "*****-****567-1");

    // 9. Admin decrypts full CNIC (audited!)
    const decRes = await worker.fetch(
      new Request(`http://localhost:8787/api/day2/admin/cnic/${DOCTOR_ID}`, {
        headers: {
          Authorization: `Bearer ${ADMIN_TOKEN}`,
          "X-Access-Purpose": "PMDC identity verification review",
        },
      }),
      env
    );
    assert.equal(decRes.status, 200);
    const decJson = await decRes.json();
    assert.equal(decJson.cnic, FAKE_CNIC);

    // 10. Admin previews & downloads license document (both audited + sandboxed!)
    const prevRes = await worker.fetch(
      new Request(`http://localhost:8787/api/files/${licenseDocId}?mode=preview`, {
        headers: { Authorization: `Bearer ${ADMIN_TOKEN}`, "X-Access-Purpose": "Check PMDC stamp" },
      }),
      env
    );
    assert.equal(prevRes.status, 200);
    assert.match(prevRes.headers.get("Content-Disposition") ?? "", /^inline;/);
    assert.equal(prevRes.headers.get("Content-Security-Policy"), "sandbox");

    const dlRes = await worker.fetch(
      new Request(`http://localhost:8787/api/files/${licenseDocId}?mode=download`, {
        headers: { Authorization: `Bearer ${ADMIN_TOKEN}`, "X-Access-Purpose": "Archive copy" },
      }),
      env
    );
    assert.equal(dlRes.status, 200);
    assert.match(dlRes.headers.get("Content-Disposition") ?? "", /^attachment;/);

    // 11. Admin verifies registration fee receipt
    const feeDecRes = await worker.fetch(
      new Request(`http://localhost:8787/api/day2/admin/fee-payments/${feeId}/decision`, {
        method: "POST",
        headers: { Authorization: `Bearer ${ADMIN_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({ decision: "verified" }),
      }),
      env
    );
    assert.equal(feeDecRes.status, 200);
    assert.equal(db.registration_fee_payments[0].status, "verified");

    // 12. Admin requests re-upload on CNIC back, then approves
    const chgRes = await worker.fetch(
      new Request(`http://localhost:8787/api/day2/admin/applications/${DOCTOR_ID}/decision`, {
        method: "POST",
        headers: { Authorization: `Bearer ${ADMIN_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          decision: "changes_requested",
          admin_note: "Please upload a sharper scan of CNIC back.",
          internal_reviewer_note: "Back corner cut off",
          requested_doc_categories: ["cnic_back"],
        }),
      }),
      env
    );
    assert.equal(chgRes.status, 200);
    assert.equal(db.professional_applications[0].status, "changes_requested");

    const approveRes = await worker.fetch(
      new Request(`http://localhost:8787/api/day2/admin/applications/${DOCTOR_ID}/decision`, {
        method: "POST",
        headers: { Authorization: `Bearer ${ADMIN_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({ decision: "approved", admin_note: "All PMDC docs verified." }),
      }),
      env
    );
    assert.equal(approveRes.status, 200);
    assert.equal(db.provider_profiles[0].verification_status, "verified");
    assert.equal(db.provider_profiles[0].is_directory_visible, true);

    // 13. Verify immutable audit log captured every sensitive action
    const actions = db.audit_logs.map((a) => a.action);
    for (const expected of [
      "consent_recorded",
      "professional_application_submitted",
      "cnic_saved_encrypted",
      "document_upload_verified",
      "registration_fee_submitted",
      "admin_route_access_attempt",
      "admin_applications_listed",
      "admin_cnic_decrypted_view",
      "document_previewed",
      "document_downloaded",
      "admin_fee_verified",
      "admin_application_changes_requested",
      "admin_application_approved",
    ]) {
      assert.equal(actions.includes(expected), true, `Missing audit log action: ${expected}`);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Day 2 SQL schema & RLS contract checks", () => {
  const schema = fs.readFileSync(path.join(repoRoot, "supabase/migrations/003_day2_professionals_admin.sql"), "utf8");
  const rls = fs.readFileSync(path.join(repoRoot, "supabase/migrations/004_day2_rls.sql"), "utf8");
  const sqlTest = fs.readFileSync(path.join(repoRoot, "supabase/tests/day2_rls_test.sql"), "utf8");

  assert.match(schema, /certificate/);
  assert.match(schema, /registration_fee_receipt/);
  assert.match(schema, /prevent_consent_mutation/);
  assert.match(schema, /prevent_application_tampering/);
  assert.match(schema, /prevent_reg_fee_tampering/);
  assert.match(schema, /chk_licensing_body_matches_category/);

  assert.match(rls, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sqlTest, /ROLLBACK;/);
  // Ensure internal_reviewer_note is NOT granted to browser SELECT
  const grantBlock = rls.match(/GRANT SELECT \([\s\S]*?\) ON TABLE public\.professional_applications/i);
  assert.ok(grantBlock);
  assert.equal(grantBlock[0].includes("internal_reviewer_note"), false);
});
