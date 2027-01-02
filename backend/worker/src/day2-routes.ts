import { jsonResponse, type AuthUser, type Env } from "./auth.ts";
import { decryptCnic, maskCnicLast4 } from "./crypto.ts";
import {
  supabaseServiceGet,
  supabaseServiceInsert,
  supabaseServicePatch,
  writeAuditLog,
} from "./db.ts";
import {
  CURRENT_POLICY_VERSION,
  validateAdminDecisionInput,
  validateConsentInput,
  validateFeeDecisionInput,
  validateFeePaymentInput,
  validateProfessionalApplicationInput,
} from "./day2-validation.ts";
import { buildApplicationStatusEmail, sendBrevoEmail } from "./email.ts";
import type { ExtendedEnv } from "./config.ts";

async function lookupApplicantEmail(env: ExtendedEnv, userId: string): Promise<string | null> {
  try {
    const res = await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
      method: "GET",
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { email?: string | null };
    return data.email ?? null;
  } catch {
    return null;
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function handlePublicDay2Routes(
  request: Request,
  env: Env,
  path: string,
  cors: Record<string, string>
): Promise<Response | null> {
  if (path === "/api/day2/policies" && request.method === "GET") {
    const rows = await supabaseServiceGet<{
      slug: string;
      title_en: string;
      title_ur: string;
      body_en: string;
      body_ur: string;
      version: number;
      published_at: string | null;
    }>(
      env,
      "policies",
      new URLSearchParams({
        select: "slug,title_en,title_ur,body_en,body_ur,version,published_at",
        slug: "in.(terms,privacy)",
        is_published: "eq.true",
      })
    );
    return jsonResponse(
      {
        version: CURRENT_POLICY_VERSION,
        draft_notice: "Final legal text will be provided by a qualified lawyer before launch.",
        policies: rows,
      },
      200,
      cors
    );
  }
  return null;
}

export async function handleAuthedDay2Routes(params: {
  request: Request;
  env: Env;
  path: string;
  url: URL;
  cors: Record<string, string>;
  user: AuthUser;
  primaryRole: string;
  ipHash: string | null;
}): Promise<Response | null> {
  const { request, env, path, url, cors, user, primaryRole, ipHash } = params;

  // --------------------------------------------------------------------------
  // 1. Signup Consent (Terms + Privacy w/ version & timestamp) + initial role
  //    Never allows assigning admin / super_admin!
  // --------------------------------------------------------------------------
  if (path === "/api/day2/onboarding/consent" && request.method === "POST") {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return jsonResponse({ error: "Invalid JSON body" }, 400, cors, true);

    const parsed = validateConsentInput(body);
    if (!parsed.ok) return jsonResponse({ error: parsed.error }, 400, cors, true);

    const nowIso = new Date().toISOString();
    const uaSummary = (request.headers.get("User-Agent") ?? "").slice(0, 120) || null;

    await supabaseServiceInsert(
      env,
      "consent_records",
      {
        user_id: user.id,
        policy_slug: "terms",
        policy_version: parsed.policyVersion,
        accepted: true,
        accepted_at: nowIso,
        ip_hash: ipHash,
        user_agent_summary: uaSummary,
      },
      "user_id,policy_slug,policy_version"
    );

    await supabaseServiceInsert(
      env,
      "consent_records",
      {
        user_id: user.id,
        policy_slug: "privacy",
        policy_version: parsed.policyVersion,
        accepted: true,
        accepted_at: nowIso,
        ip_hash: ipHash,
        user_agent_summary: uaSummary,
      },
      "user_id,policy_slug,policy_version"
    );

    // Assign doctor / nurse_diploma / nurse_degree role only if no role exists yet
    if (user.roles.length === 0) {
      await supabaseServiceInsert(
        env,
        "user_roles",
        {
          user_id: user.id,
          role: parsed.intendedCategory,
          is_active: true,
          granted_by: user.id,
        },
        "user_id,role"
      );
    }

    await writeAuditLog(env, {
      actorUserId: user.id,
      actorRole: user.roles[0] ?? parsed.intendedCategory,
      action: "consent_recorded",
      targetTable: "consent_records",
      targetId: user.id,
      purpose: "professional_signup",
      outcome: "allowed",
      requestIpHash: ipHash,
      metadata: {
        policy_version: parsed.policyVersion,
        policies: ["terms", "privacy"],
        intended_category: parsed.intendedCategory,
      },
    });

    return jsonResponse(
      {
        saved: true,
        policy_version: parsed.policyVersion,
        accepted_at: nowIso,
        assigned_role: user.roles[0] ?? parsed.intendedCategory,
      },
      200,
      cors,
      true
    );
  }

  // --------------------------------------------------------------------------
  // 2. Professional Workspace — Read own complete onboarding state
  // --------------------------------------------------------------------------
  if (path === "/api/day2/professional/me" && request.method === "GET") {
    const [profiles, consents, cnicRows, applications, documents, feePayments] = await Promise.all([
      supabaseServiceGet(
        env,
        "profiles",
        new URLSearchParams({
          select: "user_id,full_name,phone,preferred_language,city,zone,terms_accepted_at",
          user_id: `eq.${user.id}`,
          limit: "1",
        })
      ),
      supabaseServiceGet(
        env,
        "consent_records",
        new URLSearchParams({
          select: "policy_slug,policy_version,accepted,accepted_at",
          user_id: `eq.${user.id}`,
          order: "accepted_at.desc",
        })
      ),
      supabaseServiceGet<{ cnic_last4: string; updated_at: string }>(
        env,
        "cnic_records",
        new URLSearchParams({
          select: "cnic_last4,updated_at",
          user_id: `eq.${user.id}`,
          limit: "1",
        })
      ),
      supabaseServiceGet(
        env,
        "professional_applications",
        new URLSearchParams({
          select:
            "id,user_id,category,qualification_pathway,licensing_body,registration_number,specialization,institution_name,years_experience,city,zone,status,requested_doc_categories,admin_note,submitted_at,reviewed_at,updated_at",
          user_id: `eq.${user.id}`,
          limit: "1",
        })
      ),
      supabaseServiceGet(
        env,
        "documents",
        new URLSearchParams({
          select:
            "id,category,original_filename,verified_mime_type,verified_size_bytes,status,rejection_reason,created_at,verified_at",
          owner_user_id: `eq.${user.id}`,
          status: "neq.rejected",
          order: "created_at.desc",
        })
      ),
      supabaseServiceGet(
        env,
        "registration_fee_payments",
        new URLSearchParams({
          select:
            "id,application_id,method,amount_pkr,transaction_ref,sender_account_last4,receipt_document_id,status,review_note,created_at,reviewed_at",
          user_id: `eq.${user.id}`,
          order: "created_at.desc",
        })
      ),
    ]);

    const cnicRow = cnicRows[0] ?? null;

    return jsonResponse(
      {
        user: { id: user.id, email: user.email, roles: user.roles, isAdmin: user.isAdmin },
        profile: profiles[0] ?? null,
        consents,
        cnic: cnicRow
          ? {
              last4: cnicRow.cnic_last4,
              masked: maskCnicLast4(cnicRow.cnic_last4),
              updated_at: cnicRow.updated_at,
            }
          : null,
        application: applications[0] ?? null,
        documents,
        fee_payments: feePayments,
      },
      200,
      cors,
      true
    );
  }

  // --------------------------------------------------------------------------
  // 3. Submit / update professional profile & PMDC/PNC application
  // --------------------------------------------------------------------------
  if (path === "/api/day2/professional/application" && request.method === "POST") {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return jsonResponse({ error: "Invalid JSON body" }, 400, cors, true);

    const parsed = validateProfessionalApplicationInput(body);
    if (!parsed.ok) return jsonResponse({ error: parsed.error }, 400, cors, true);

    // Ensure both Terms & Privacy consents were accepted first
    const consents = await supabaseServiceGet<{ policy_slug: string }>(
      env,
      "consent_records",
      new URLSearchParams({
        select: "policy_slug",
        user_id: `eq.${user.id}`,
        accepted: "eq.true",
      })
    );
    const acceptedSlugs = new Set(consents.map((c) => c.policy_slug));
    if (!acceptedSlugs.has("terms") || !acceptedSlugs.has("privacy")) {
      return jsonResponse(
        { error: "Please accept both Terms of Service and Privacy Notice before submitting." },
        400,
        cors,
        true
      );
    }

    const d = parsed.data;
    const nowIso = new Date().toISOString();

    await supabaseServiceInsert(
      env,
      "profiles",
      {
        user_id: user.id,
        full_name: d.full_name,
        phone: d.phone,
        preferred_language: d.preferred_language,
        city: d.city,
        zone: d.zone,
        terms_accepted_at: nowIso,
      },
      "user_id"
    );

    // Keep provider_profiles strictly pending until admin approves
    await supabaseServiceInsert(
      env,
      "provider_profiles",
      {
        user_id: user.id,
        display_name: d.full_name,
        category: d.category,
        qualification_pathway: d.qualification_pathway,
        city: d.city,
        zone: d.zone,
        registration_number_private: d.registration_number,
        years_experience: d.years_experience,
        services_summary: d.specialization,
        verification_status: "pending",
        is_directory_visible: false,
      },
      "user_id"
    );

    const savedApps = await supabaseServiceInsert<{ id: string; status: string }>(
      env,
      "professional_applications",
      {
        user_id: user.id,
        category: d.category,
        qualification_pathway: d.qualification_pathway,
        licensing_body: d.licensing_body,
        registration_number: d.registration_number,
        specialization: d.specialization,
        institution_name: d.institution_name,
        years_experience: d.years_experience,
        city: d.city,
        zone: d.zone,
        status: "submitted",
        requested_doc_categories: [],
        submitted_at: nowIso,
      },
      "user_id"
    );

    await writeAuditLog(env, {
      actorUserId: user.id,
      actorRole: primaryRole,
      action: "professional_application_submitted",
      targetTable: "professional_applications",
      targetId: savedApps[0]?.id ?? user.id,
      purpose: `${d.licensing_body}_verification`,
      outcome: "allowed",
      requestIpHash: ipHash,
      metadata: {
        category: d.category,
        licensing_body: d.licensing_body,
        qualification_pathway: d.qualification_pathway,
      },
    });

    return jsonResponse({ application: savedApps[0] }, 200, cors, true);
  }

  // --------------------------------------------------------------------------
  // 4. Submit registration fee payment proof (links verified uploaded receipt)
  // --------------------------------------------------------------------------
  if (path === "/api/day2/professional/fee-payment" && request.method === "POST") {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return jsonResponse({ error: "Invalid JSON body" }, 400, cors, true);

    const parsed = validateFeePaymentInput(body);
    if (!parsed.ok) return jsonResponse({ error: parsed.error }, 400, cors, true);

    const apps = await supabaseServiceGet<{ id: string }>(
      env,
      "professional_applications",
      new URLSearchParams({
        select: "id",
        user_id: `eq.${user.id}`,
        limit: "1",
      })
    );
    const app = apps[0];
    if (!app) {
      return jsonResponse(
        { error: "Submit your PMDC/PNC application profile before submitting the fee receipt." },
        400,
        cors,
        true
      );
    }

    const docs = await supabaseServiceGet<{ id: string; owner_user_id: string; status: string }>(
      env,
      "documents",
      new URLSearchParams({
        select: "id,owner_user_id,status",
        id: `eq.${parsed.data.receipt_document_id}`,
        limit: "1",
      })
    );
    const doc = docs[0];
    if (!doc || doc.owner_user_id !== user.id || doc.status !== "verified") {
      return jsonResponse(
        { error: "Receipt document not found or not verified for this account." },
        400,
        cors,
        true
      );
    }

    const created = await supabaseServiceInsert<{ id: string; status: string }>(
      env,
      "registration_fee_payments",
      {
        application_id: app.id,
        user_id: user.id,
        method: parsed.data.method,
        amount_pkr: parsed.data.amount_pkr,
        transaction_ref: parsed.data.transaction_ref,
        sender_account_last4: parsed.data.sender_account_last4,
        receipt_document_id: parsed.data.receipt_document_id,
        status: "submitted",
      }
    );

    await writeAuditLog(env, {
      actorUserId: user.id,
      actorRole: primaryRole,
      action: "registration_fee_submitted",
      targetTable: "registration_fee_payments",
      targetId: created[0]?.id ?? null,
      purpose: "onboarding_fee_proof",
      outcome: "allowed",
      requestIpHash: ipHash,
      metadata: {
        method: parsed.data.method,
        amount_pkr: parsed.data.amount_pkr,
      },
    });

    return jsonResponse({ fee_payment: created[0] }, 201, cors, true);
  }

  // --------------------------------------------------------------------------
  // ADMIN ONLY GUARD for all /api/day2/admin/* endpoints
  // --------------------------------------------------------------------------
  if (path.startsWith("/api/day2/admin/")) {
    if (!user.isAdmin) {
      await writeAuditLog(env, {
        actorUserId: user.id,
        actorRole: primaryRole,
        action: "admin_route_access_attempt",
        targetTable: "professional_applications",
        targetId: path,
        outcome: "denied",
        requestIpHash: ipHash,
      });
      return jsonResponse({ error: "Admin access required" }, 403, cors, true);
    }

    // 5. Admin list all professional applications (NO decrypted CNIC in list!)
    if (path === "/api/day2/admin/applications" && request.method === "GET") {
      const statusFilter = url.searchParams.get("status")?.trim();
      const appQuery = new URLSearchParams({
        select:
          "id,user_id,category,qualification_pathway,licensing_body,registration_number,specialization,institution_name,years_experience,city,zone,status,requested_doc_categories,submitted_at,reviewed_at,updated_at",
        order: "updated_at.desc",
        limit: "100",
      });
      if (
        statusFilter &&
        ["draft", "submitted", "under_review", "changes_requested", "approved", "rejected"].includes(
          statusFilter
        )
      ) {
        appQuery.set("status", `eq.${statusFilter}`);
      }

      const [apps, profiles, cnicRows, docs, fees] = await Promise.all([
        supabaseServiceGet<Record<string, unknown>>(env, "professional_applications", appQuery),
        supabaseServiceGet<{ user_id: string; full_name: string; phone: string | null; city: string }>(
          env,
          "profiles",
          new URLSearchParams({ select: "user_id,full_name,phone,city" })
        ),
        supabaseServiceGet<{ user_id: string; cnic_last4: string }>(
          env,
          "cnic_records",
          new URLSearchParams({ select: "user_id,cnic_last4" })
        ),
        supabaseServiceGet<{ owner_user_id: string; category: string; status: string }>(
          env,
          "documents",
          new URLSearchParams({ select: "owner_user_id,category,status", status: "eq.verified" })
        ),
        supabaseServiceGet<{ application_id: string; status: string; amount_pkr: number }>(
          env,
          "registration_fee_payments",
          new URLSearchParams({ select: "application_id,status,amount_pkr", order: "created_at.desc" })
        ),
      ]);

      const profileMap = new Map(profiles.map((p) => [p.user_id, p]));
      const cnicMap = new Map(cnicRows.map((c) => [c.user_id, c.cnic_last4]));

      const enriched = apps.map((app) => {
        const uid = String(app.user_id);
        const appId = String(app.id);
        const prof = profileMap.get(uid);
        const last4 = cnicMap.get(uid) ?? null;
        const docCount = docs.filter((d) => d.owner_user_id === uid).length;
        const latestFee = fees.find((f) => f.application_id === appId) ?? null;
        return {
          ...app,
          full_name: prof?.full_name ?? "Unnamed applicant",
          phone: prof?.phone ?? null,
          cnic_masked: last4 ? maskCnicLast4(last4) : null,
          verified_doc_count: docCount,
          fee_status: latestFee?.status ?? "missing",
          fee_amount_pkr: latestFee?.amount_pkr ?? null,
        };
      });

      await writeAuditLog(env, {
        actorUserId: user.id,
        actorRole: primaryRole,
        action: "admin_applications_listed",
        targetTable: "professional_applications",
        outcome: "allowed",
        requestIpHash: ipHash,
        metadata: { count: enriched.length, status_filter: statusFilter ?? "all" },
      });

      return jsonResponse({ applications: enriched }, 200, cors, true);
    }

    // 6. Admin full applicant detail (all data, consents, doc list, fee proofs)
    const detailMatch = path.match(/^\/api\/day2\/admin\/applications\/([0-9a-f-]{36})$/i);
    if (detailMatch && request.method === "GET") {
      const applicantUserId = detailMatch[1];
      if (!UUID_RE.test(applicantUserId)) {
        return jsonResponse({ error: "Invalid applicant user_id" }, 400, cors, true);
      }

      const [apps, profiles, consents, cnicRows, docs, fees] = await Promise.all([
        supabaseServiceGet(
          env,
          "professional_applications",
          new URLSearchParams({
            select: "*",
            user_id: `eq.${applicantUserId}`,
            limit: "1",
          })
        ),
        supabaseServiceGet(
          env,
          "profiles",
          new URLSearchParams({
            select: "user_id,full_name,phone,preferred_language,city,zone,account_status,terms_accepted_at,created_at",
            user_id: `eq.${applicantUserId}`,
            limit: "1",
          })
        ),
        supabaseServiceGet(
          env,
          "consent_records",
          new URLSearchParams({
            select: "policy_slug,policy_version,accepted,accepted_at,ip_hash",
            user_id: `eq.${applicantUserId}`,
            order: "accepted_at.desc",
          })
        ),
        supabaseServiceGet<{ cnic_last4: string; cnic_key_version: number; updated_at: string }>(
          env,
          "cnic_records",
          new URLSearchParams({
            select: "cnic_last4,cnic_key_version,updated_at",
            user_id: `eq.${applicantUserId}`,
            limit: "1",
          })
        ),
        supabaseServiceGet(
          env,
          "documents",
          new URLSearchParams({
            select:
              "id,category,original_filename,verified_mime_type,verified_size_bytes,sha256_hex,status,rejection_reason,created_at,verified_at",
            owner_user_id: `eq.${applicantUserId}`,
            order: "created_at.desc",
          })
        ),
        supabaseServiceGet(
          env,
          "registration_fee_payments",
          new URLSearchParams({
            select:
              "id,application_id,method,amount_pkr,transaction_ref,sender_account_last4,receipt_document_id,status,review_note,reviewed_by,reviewed_at,created_at",
            user_id: `eq.${applicantUserId}`,
            order: "created_at.desc",
          })
        ),
      ]);

      const cnicRow = cnicRows[0] ?? null;

      await writeAuditLog(env, {
        actorUserId: user.id,
        actorRole: primaryRole,
        action: "admin_application_viewed",
        targetTable: "professional_applications",
        targetId: applicantUserId,
        purpose: "credential_verification_review",
        outcome: "allowed",
        requestIpHash: ipHash,
      });

      return jsonResponse(
        {
          application: apps[0] ?? null,
          profile: profiles[0] ?? null,
          consents,
          cnic: cnicRow
            ? {
                last4: cnicRow.cnic_last4,
                masked: maskCnicLast4(cnicRow.cnic_last4),
                key_version: cnicRow.cnic_key_version,
                updated_at: cnicRow.updated_at,
              }
            : null,
          documents: docs,
          fee_payments: fees,
        },
        200,
        cors,
        true
      );
    }

    // 7. Authorised Admin Decrypt Full CNIC (Worker decrypts + mandatory audit log!)
    const cnicMatch = path.match(/^\/api\/day2\/admin\/cnic\/([0-9a-f-]{36})$/i);
    if (cnicMatch && request.method === "GET") {
      const targetUserId = cnicMatch[1];
      const purpose = (request.headers.get("X-Access-Purpose") ?? "").trim().slice(0, 140);
      if (purpose.length < 5) {
        return jsonResponse(
          { error: "Provide X-Access-Purpose header (min 5 chars) to view full CNIC." },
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
          user_id: `eq.${targetUserId}`,
          limit: "1",
        })
      );
      const record = rows[0];
      if (!record) {
        return jsonResponse({ error: "CNIC record not found" }, 404, cors, true);
      }

      const fullCnic = await decryptCnic(record, env.CNIC_ENCRYPTION_KEY_BASE64);

      await writeAuditLog(env, {
        actorUserId: user.id,
        actorRole: primaryRole,
        action: "admin_cnic_decrypted_view",
        targetTable: "cnic_records",
        targetId: targetUserId,
        purpose,
        outcome: "allowed",
        requestIpHash: ipHash,
        metadata: { last4: record.cnic_last4 },
      });

      return jsonResponse(
        {
          user_id: targetUserId,
          cnic: fullCnic,
          last4: record.cnic_last4,
          audit_logged: true,
        },
        200,
        cors,
        true
      );
    }

    // 8. Admin Decision: approve, reject, or request document re-upload
    const decisionMatch = path.match(/^\/api\/day2\/admin\/applications\/([0-9a-f-]{36})\/decision$/i);
    if (decisionMatch && request.method === "POST") {
      const targetUserId = decisionMatch[1];
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      if (!body) return jsonResponse({ error: "Invalid JSON body" }, 400, cors, true);

      const parsed = validateAdminDecisionInput(body);
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, 400, cors, true);

      const nowIso = new Date().toISOString();
      const updatedApps = await supabaseServicePatch<{ id: string; status: string }>(
        env,
        "professional_applications",
        new URLSearchParams({ user_id: `eq.${targetUserId}` }),
        {
          status: parsed.data.decision,
          admin_note: parsed.data.admin_note,
          internal_reviewer_note: parsed.data.internal_reviewer_note,
          requested_doc_categories: parsed.data.requested_doc_categories,
          reviewed_by: user.id,
          reviewed_at: nowIso,
        }
      );

      if (updatedApps.length === 0) {
        return jsonResponse({ error: "Application not found" }, 404, cors, true);
      }

      const providerStatus =
        parsed.data.decision === "approved"
          ? "verified"
          : parsed.data.decision === "changes_requested"
            ? "changes_requested"
            : "rejected";

      await supabaseServicePatch(
        env,
        "provider_profiles",
        new URLSearchParams({ user_id: `eq.${targetUserId}` }),
        {
          verification_status: providerStatus,
          verified_at: parsed.data.decision === "approved" ? nowIso : null,
          verified_by: parsed.data.decision === "approved" ? user.id : null,
          is_directory_visible: parsed.data.decision === "approved",
          rejection_reason: parsed.data.decision === "approved" ? null : parsed.data.admin_note,
        }
      );

      // Non-blocking Brevo status notification (never fails the DB decision)
      const [applicantEmail, applicantProfiles] = await Promise.all([
        lookupApplicantEmail(env as ExtendedEnv, targetUserId),
        supabaseServiceGet<{ full_name: string }>(
          env,
          "profiles",
          new URLSearchParams({ select: "full_name", user_id: `eq.${targetUserId}`, limit: "1" })
        ).catch(() => []),
      ]);
      const recipientName = applicantProfiles[0]?.full_name ?? "Healthcare Professional";
      const emailPayload = buildApplicationStatusEmail({
        recipientName,
        status: parsed.data.decision,
        note: parsed.data.admin_note,
      });
      const emailResult = applicantEmail
        ? await sendBrevoEmail(env as ExtendedEnv, {
            toEmail: applicantEmail,
            toName: recipientName,
            ...emailPayload,
          })
        : { sent: false, skipped: true, reason: "Applicant email unavailable" };

      await writeAuditLog(env, {
        actorUserId: user.id,
        actorRole: primaryRole,
        action: `admin_application_${parsed.data.decision}`,
        targetTable: "professional_applications",
        targetId: updatedApps[0].id,
        purpose: parsed.data.admin_note ?? "credential_decision",
        outcome: "allowed",
        requestIpHash: ipHash,
        metadata: {
          applicant_user_id: targetUserId,
          requested_doc_categories: parsed.data.requested_doc_categories,
          email_sent: emailResult.sent,
          email_skipped: emailResult.skipped,
        },
      });

      return jsonResponse(
        {
          application: updatedApps[0],
          provider_verification_status: providerStatus,
          email_notification: { sent: emailResult.sent, skipped: emailResult.skipped },
        },
        200,
        cors,
        true
      );
    }

    // 9. Admin Registration Fee Receipt Verification
    const feeMatch = path.match(/^\/api\/day2\/admin\/fee-payments\/([0-9a-f-]{36})\/decision$/i);
    if (feeMatch && request.method === "POST") {
      const paymentId = feeMatch[1];
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      if (!body) return jsonResponse({ error: "Invalid JSON body" }, 400, cors, true);

      const parsed = validateFeeDecisionInput(body);
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, 400, cors, true);

      const nowIso = new Date().toISOString();
      const updated = await supabaseServicePatch<{ id: string; status: string }>(
        env,
        "registration_fee_payments",
        new URLSearchParams({ id: `eq.${paymentId}` }),
        {
          status: parsed.data.decision,
          review_note: parsed.data.review_note,
          reviewed_by: user.id,
          reviewed_at: nowIso,
        }
      );

      if (updated.length === 0) {
        return jsonResponse({ error: "Payment record not found" }, 404, cors, true);
      }

      await writeAuditLog(env, {
        actorUserId: user.id,
        actorRole: primaryRole,
        action: `admin_fee_${parsed.data.decision}`,
        targetTable: "registration_fee_payments",
        targetId: paymentId,
        purpose: parsed.data.review_note ?? "registration_fee_review",
        outcome: "allowed",
        requestIpHash: ipHash,
      });

      return jsonResponse({ fee_payment: updated[0] }, 200, cors, true);
    }

    // 10. Admin Audit Log viewer
    if (path === "/api/day2/admin/audit-logs" && request.method === "GET") {
      const limitNum = Math.min(200, Math.max(1, Number(url.searchParams.get("limit") ?? 60)));
      const logs = await supabaseServiceGet(
        env,
        "audit_logs",
        new URLSearchParams({
          select:
            "id,actor_user_id,actor_role,action,target_table,target_id,purpose,outcome,metadata,created_at",
          order: "created_at.desc",
          limit: String(limitNum),
        })
      );
      return jsonResponse({ audit_logs: logs }, 200, cors, true);
    }
  }

  return null;
}
