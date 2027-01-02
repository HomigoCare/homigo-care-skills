/**
 * HOMIGO CARE — Day 1 Cloudflare Worker API Foundation
 *
 * Enforces:
 * - Encrypted-only CNIC storage (AES-256-GCM + HMAC blind hash + last4)
 * - Worker-only access to CNIC, patient health records, and private R2 files
 * - Mandatory immutable audit_logs entry on every sensitive read/write/denial
 * - Server-side re-verification of uploaded file byte size & magic bytes in R2
 * - Safe public provider listing via public_providers view only
 * - Strict CORS (no wildcard '*' on authenticated endpoints)
 */

import {
  authenticateRequest,
  buildCorsHeaders,
  hashIpForAudit,
  jsonResponse,
} from "./auth.ts";
import { decryptCnic, encryptCnic, maskCnicLast4 } from "./crypto.ts";
import { supabaseServiceGet, supabaseServiceInsert, writeAuditLog } from "./db.ts";
import {
  DEFAULT_MAX_UPLOAD_BYTES,
  inspectUploadedBytes,
  sanitizeFilename,
} from "./file-check.ts";
import { handleAuthedDay2Routes, handlePublicDay2Routes } from "./day2-routes.ts";
import { ALLOWED_DOC_CATEGORIES } from "./day2-validation.ts";
import { getReadinessSummary, type ExtendedEnv } from "./config.ts";

const VALID_HEALTH_RECORD_TYPES = new Set([
  "allergies",
  "conditions",
  "medications",
  "vitals",
  "visit_note",
  "emergency_summary",
]);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function maxUploadBytes(env: ExtendedEnv): number {
  const parsed = Number(env.MAX_UPLOAD_BYTES);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_MAX_UPLOAD_BYTES;
}

const worker = {
  async fetch(request: Request, env: ExtendedEnv): Promise<Response> {
    const cors = buildCorsHeaders(request, env);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    const url = new URL(request.url);
    const path = url.pathname;
    const ipHash = await hashIpForAudit(request);

    try {
      // 1. Health & readiness check (public, boolean flags only — zero secrets)
      if (path === "/api/health" && request.method === "GET") {
        return jsonResponse(
          {
            ok: true,
            service: "homigo-care-api",
            checks: getReadinessSummary(env),
          },
          200,
          cors
        );
      }

      // 2. Public verified providers list (safe view only)
      if (path === "/api/public/providers" && request.method === "GET") {
        const city = url.searchParams.get("city")?.trim();
        const params = new URLSearchParams({
          select:
            "user_id,display_name,category,qualification_pathway,city,zone,languages,services_summary,bio,fee_min_pkr,fee_max_pkr,years_experience,is_available,verified_at",
          order: "verified_at.desc",
          limit: "50",
        });
        if (city && /^[a-zA-Z\s-]{2,60}$/.test(city)) {
          params.set("city", `eq.${city}`);
        }
        const providers = await supabaseServiceGet(env, "public_providers", params);
        return jsonResponse({ providers }, 200, cors);
      }

      // 2b. Public Day 2 draft policies (Terms & Privacy w/ version)
      const publicDay2 = await handlePublicDay2Routes(request, env, path, cors);
      if (publicDay2) return publicDay2;

      // Everything below requires a verified Supabase Auth Bearer token
      const user = await authenticateRequest(request, env);
      if (!user) {
        return jsonResponse({ error: "Authentication required" }, 401, cors, true);
      }
      const primaryRole = user.roles[0] ?? "unassigned";

      // 2c. Authenticated Day 2 routes (professionals & admin)
      const authedDay2 = await handleAuthedDay2Routes({
        request,
        env,
        path,
        url,
        cors,
        user,
        primaryRole,
        ipHash,
      });
      if (authedDay2) return authedDay2;

      // 3. CNIC save (encrypts before DB write; plain value never stored)
      if (path === "/api/cnic" && request.method === "POST") {
        const body = (await request.json().catch(() => null)) as { cnic?: string } | null;
        if (!body?.cnic || typeof body.cnic !== "string") {
          return jsonResponse({ error: "CNIC string is required" }, 400, cors, true);
        }

        let encrypted;
        try {
          encrypted = await encryptCnic(
            body.cnic,
            env.CNIC_ENCRYPTION_KEY_BASE64,
            env.CNIC_HMAC_KEY_BASE64,
            1
          );
        } catch (err) {
          return jsonResponse(
            { error: err instanceof Error ? err.message : "Invalid CNIC format" },
            400,
            cors,
            true
          );
        }

        await supabaseServiceInsert(
          env,
          "cnic_records",
          {
            user_id: user.id,
            ...encrypted,
          },
          "user_id"
        );

        await writeAuditLog(env, {
          actorUserId: user.id,
          actorRole: primaryRole,
          action: "cnic_saved_encrypted",
          targetTable: "cnic_records",
          targetId: user.id,
          purpose: "identity_submission",
          outcome: "allowed",
          requestIpHash: ipHash,
          metadata: { key_version: encrypted.cnic_key_version, last4: encrypted.cnic_last4 },
        });

        return jsonResponse(
          {
            saved: true,
            masked: maskCnicLast4(encrypted.cnic_last4),
            last4: encrypted.cnic_last4,
          },
          200,
          cors,
          true
        );
      }

      // 4. CNIC read (owner or admin only; masked unless explicit reveal + purpose)
      if (path === "/api/cnic" && request.method === "GET") {
        const requestedUserId = url.searchParams.get("user_id") ?? user.id;
        if (!UUID_RE.test(requestedUserId)) {
          return jsonResponse({ error: "Invalid user_id" }, 400, cors, true);
        }
        const reveal = url.searchParams.get("reveal") === "true";
        const purpose = request.headers.get("X-Access-Purpose")?.trim().slice(0, 120) ?? "";

        if (requestedUserId !== user.id && !user.isAdmin) {
          await writeAuditLog(env, {
            actorUserId: user.id,
            actorRole: primaryRole,
            action: "cnic_read_attempt",
            targetTable: "cnic_records",
            targetId: requestedUserId,
            purpose: purpose || null,
            outcome: "denied",
            requestIpHash: ipHash,
          });
          return jsonResponse({ error: "Forbidden" }, 403, cors, true);
        }

        if (reveal && purpose.length < 5) {
          return jsonResponse(
            { error: "X-Access-Purpose header (min 5 chars) is required to reveal CNIC" },
            400,
            cors,
            true
          );
        }

        const rows = await supabaseServiceGet<{
          user_id: string;
          cnic_ciphertext: string;
          cnic_iv: string;
          cnic_last4: string;
        }>(
          env,
          "cnic_records",
          new URLSearchParams({
            select: "user_id,cnic_ciphertext,cnic_iv,cnic_last4",
            user_id: `eq.${requestedUserId}`,
            limit: "1",
          })
        );

        const record = rows[0];
        if (!record) {
          return jsonResponse({ error: "CNIC record not found" }, 404, cors, true);
        }

        await writeAuditLog(env, {
          actorUserId: user.id,
          actorRole: primaryRole,
          action: reveal ? "cnic_decrypted_read" : "cnic_masked_read",
          targetTable: "cnic_records",
          targetId: requestedUserId,
          purpose: purpose || (reveal ? "explicit_reveal" : "masked_view"),
          outcome: "allowed",
          requestIpHash: ipHash,
        });

        if (reveal) {
          const decrypted = await decryptCnic(record, env.CNIC_ENCRYPTION_KEY_BASE64);
          return jsonResponse(
            { user_id: record.user_id, cnic: decrypted, last4: record.cnic_last4 },
            200,
            cors,
            true
          );
        }

        return jsonResponse(
          {
            user_id: record.user_id,
            masked: maskCnicLast4(record.cnic_last4),
            last4: record.cnic_last4,
          },
          200,
          cors,
          true
        );
      }

      // 5. Health records (Worker-only proxy with mandatory audit log)
      if (path === "/api/health-records" && request.method === "GET") {
        const patientId = url.searchParams.get("patient_user_id") ?? user.id;
        if (!UUID_RE.test(patientId)) {
          return jsonResponse({ error: "Invalid patient_user_id" }, 400, cors, true);
        }

        if (patientId !== user.id && !user.isAdmin) {
          await writeAuditLog(env, {
            actorUserId: user.id,
            actorRole: primaryRole,
            action: "health_record_read_attempt",
            targetTable: "patient_health_records",
            targetId: patientId,
            outcome: "denied",
            requestIpHash: ipHash,
          });
          return jsonResponse({ error: "Forbidden" }, 403, cors, true);
        }

        const records = await supabaseServiceGet(
          env,
          "patient_health_records",
          new URLSearchParams({
            select: "id,patient_user_id,record_type,payload_json,created_at,updated_at",
            patient_user_id: `eq.${patientId}`,
            order: "updated_at.desc",
          })
        );

        await writeAuditLog(env, {
          actorUserId: user.id,
          actorRole: primaryRole,
          action: "health_record_read",
          targetTable: "patient_health_records",
          targetId: patientId,
          purpose: request.headers.get("X-Access-Purpose")?.slice(0, 120) ?? "owner_view",
          outcome: "allowed",
          requestIpHash: ipHash,
          metadata: { row_count: records.length },
        });

        return jsonResponse({ records }, 200, cors, true);
      }

      if (path === "/api/health-records" && request.method === "POST") {
        const body = (await request.json().catch(() => null)) as {
          record_type?: string;
          payload_json?: Record<string, unknown>;
        } | null;

        if (!body?.record_type || !VALID_HEALTH_RECORD_TYPES.has(body.record_type)) {
          return jsonResponse({ error: "Invalid record_type" }, 400, cors, true);
        }

        const inserted = await supabaseServiceInsert<{ id: string }>(
          env,
          "patient_health_records",
          {
            patient_user_id: user.id,
            record_type: body.record_type,
            payload_json: body.payload_json ?? {},
            recorded_by_user_id: user.id,
          }
        );

        await writeAuditLog(env, {
          actorUserId: user.id,
          actorRole: primaryRole,
          action: "health_record_created",
          targetTable: "patient_health_records",
          targetId: inserted[0]?.id ?? user.id,
          purpose: "patient_self_entry",
          outcome: "allowed",
          requestIpHash: ipHash,
          metadata: { record_type: body.record_type },
        });

        return jsonResponse({ record: inserted[0] }, 201, cors, true);
      }

      // 6. Private file upload with POST-UPLOAD server byte & magic-byte re-check
      if (path === "/api/files/upload" && request.method === "POST") {
        const form = await request.formData();
        const file = form.get("file");
        const category = String(form.get("category") ?? "").trim();

        if (!ALLOWED_DOC_CATEGORIES.has(category)) {
          return jsonResponse({ error: "Invalid document category" }, 400, cors, true);
        }
        if (!(file instanceof File)) {
          return jsonResponse({ error: "Missing file field" }, 400, cors, true);
        }

        const limitBytes = maxUploadBytes(env);
        if (file.size > limitBytes) {
          return jsonResponse(
            { error: `File exceeds maximum allowed size of ${limitBytes} bytes` },
            400,
            cors,
            true
          );
        }

        const safeName = sanitizeFilename(file.name);
        const objectKey = `private/${user.id}/${crypto.randomUUID()}_${safeName}`;
        const rawBytes = new Uint8Array(await file.arrayBuffer());

        // Upload to private R2 first, then re-read stored bytes from R2 to verify
        // real persisted size and true magic-byte MIME signature (Rule #4).
        await env.PRIVATE_FILES_BUCKET.put(objectKey, rawBytes, {
          httpMetadata: {
            contentType: "application/octet-stream",
          },
        });

        const storedObj = await env.PRIVATE_FILES_BUCKET.get(objectKey);
        if (!storedObj) {
          return jsonResponse({ error: "Upload persistence check failed" }, 500, cors, true);
        }

        const storedBytes = new Uint8Array(await storedObj.arrayBuffer());
        const inspection = await inspectUploadedBytes({
          bytes: storedBytes,
          declaredMime: file.type,
          originalFilename: safeName,
          maxBytes: maxUploadBytes(env),
        });

        if (!inspection.valid || !inspection.detectedMime || !inspection.sha256Hex) {
          // Immediately delete spoofed / oversized file from R2
          await env.PRIVATE_FILES_BUCKET.delete(objectKey);

          const rejectedRows = await supabaseServiceInsert<{ id: string }>(env, "documents", {
            owner_user_id: user.id,
            category,
            r2_object_key: objectKey,
            original_filename: safeName,
            declared_mime_type: file.type || "unknown",
            declared_size_bytes: Math.max(1, rawBytes.byteLength),
            status: "rejected",
            rejection_reason: inspection.reason ?? "Failed server verification",
          });

          await writeAuditLog(env, {
            actorUserId: user.id,
            actorRole: primaryRole,
            action: "document_upload_rejected",
            targetTable: "documents",
            targetId: rejectedRows[0]?.id ?? null,
            purpose: category,
            outcome: "rejected_file",
            requestIpHash: ipHash,
            metadata: {
              reason: inspection.reason,
              declared_mime: file.type || "unknown",
              actual_bytes: inspection.byteLength,
            },
          });

          return jsonResponse(
            { error: inspection.reason ?? "File failed server verification" },
            400,
            cors,
            true
          );
        }

        const verifiedRows = await supabaseServiceInsert<{
          id: string;
          category: string;
          status: string;
          verified_mime_type: string;
          verified_size_bytes: number;
        }>(env, "documents", {
          owner_user_id: user.id,
          category,
          r2_object_key: objectKey,
          original_filename: safeName,
          declared_mime_type: file.type || inspection.detectedMime,
          declared_size_bytes: Math.max(1, rawBytes.byteLength),
          verified_mime_type: inspection.detectedMime,
          verified_size_bytes: inspection.byteLength,
          sha256_hex: inspection.sha256Hex,
          status: "verified",
          verified_at: new Date().toISOString(),
        });

        await writeAuditLog(env, {
          actorUserId: user.id,
          actorRole: primaryRole,
          action: "document_upload_verified",
          targetTable: "documents",
          targetId: verifiedRows[0]?.id ?? null,
          purpose: category,
          outcome: "allowed",
          requestIpHash: ipHash,
          metadata: {
            verified_mime: inspection.detectedMime,
            verified_bytes: inspection.byteLength,
          },
        });

        return jsonResponse({ document: verifiedRows[0] }, 201, cors, true);
      }

      // 7. Private file download (owner or admin only + audit log + safe headers)
      const fileMatch = path.match(/^\/api\/files\/([0-9a-f-]{36})$/i);
      if (fileMatch && request.method === "GET") {
        const docId = fileMatch[1];
        const rows = await supabaseServiceGet<{
          id: string;
          owner_user_id: string;
          r2_object_key: string;
          original_filename: string;
          verified_mime_type: string | null;
          status: string;
        }>(
          env,
          "documents",
          new URLSearchParams({
            select: "id,owner_user_id,r2_object_key,original_filename,verified_mime_type,status",
            id: `eq.${docId}`,
            limit: "1",
          })
        );

        const doc = rows[0];
        if (!doc || doc.status !== "verified") {
          return jsonResponse({ error: "Document not found" }, 404, cors, true);
        }

        if (doc.owner_user_id !== user.id && !user.isAdmin) {
          await writeAuditLog(env, {
            actorUserId: user.id,
            actorRole: primaryRole,
            action: "document_read_attempt",
            targetTable: "documents",
            targetId: doc.id,
            outcome: "denied",
            requestIpHash: ipHash,
          });
          return jsonResponse({ error: "Forbidden" }, 403, cors, true);
        }

        const r2Object = await env.PRIVATE_FILES_BUCKET.get(doc.r2_object_key);
        if (!r2Object) {
          return jsonResponse({ error: "Stored file missing" }, 404, cors, true);
        }

        const mode = url.searchParams.get("mode") === "preview" ? "preview" : "download";
        const disposition = mode === "preview" ? "inline" : "attachment";

        await writeAuditLog(env, {
          actorUserId: user.id,
          actorRole: primaryRole,
          action: mode === "preview" ? "document_previewed" : "document_downloaded",
          targetTable: "documents",
          targetId: doc.id,
          purpose:
            request.headers.get("X-Access-Purpose")?.slice(0, 120) ??
            (mode === "preview" ? "authorized_preview" : "authorized_download"),
          outcome: "allowed",
          requestIpHash: ipHash,
          metadata: { mode, owner_user_id: doc.owner_user_id },
        });

        const safeDownloadName = sanitizeFilename(doc.original_filename);
        return new Response(r2Object.body, {
          status: 200,
          headers: {
            ...cors,
            "Content-Type": doc.verified_mime_type ?? "application/octet-stream",
            "Content-Disposition": `${disposition}; filename="${safeDownloadName}"`,
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "sandbox",
            "X-Audit-Logged": "true",
          },
        });
      }

      return jsonResponse({ error: "Route not found" }, 404, cors);
    } catch {
      return jsonResponse({ error: "Internal server error" }, 500, cors, true);
    }
  },
};

export default worker;
