/**
 * Pure validation rules for Day 2 (Professionals: Doctor & Nurse + Admin Review).
 * Zero external dependencies so every rule is unit-tested directly with node:test.
 */

export const CURRENT_POLICY_VERSION = "draft-v1.0";

export type ProfessionalCategory = "doctor" | "nurse_diploma" | "nurse_degree";
export type LicensingBody = "PMDC" | "PNC";
export type AdminDecision = "approved" | "rejected" | "changes_requested";
export type FeePaymentMethod = "bank_transfer" | "jazzcash" | "easypaisa";
export type FeeDecision = "verified" | "rejected";

export const PROFESSIONAL_CATEGORIES = new Set<ProfessionalCategory>([
  "doctor",
  "nurse_diploma",
  "nurse_degree",
]);

export const REQUIRED_PROFESSIONAL_DOC_CATEGORIES = [
  "cnic_front",
  "cnic_back",
  "license_cert",
  "cv",
  "certificate",
  "registration_fee_receipt",
] as const;

export const ALLOWED_DOC_CATEGORIES = new Set<string>([
  ...REQUIRED_PROFESSIONAL_DOC_CATEGORIES,
  "degree_diploma",
  "medical_report",
  "payment_proof",
  "profile_photo",
]);

export interface ConsentValidationInput {
  terms_accepted?: unknown;
  privacy_accepted?: unknown;
  policy_version?: unknown;
  intended_category?: unknown;
}

export function validateConsentInput(input: ConsentValidationInput): {
  ok: true;
  policyVersion: string;
  intendedCategory: ProfessionalCategory;
} | { ok: false; error: string } {
  if (input.terms_accepted !== true || input.privacy_accepted !== true) {
    return {
      ok: false,
      error: "Both Terms of Service and Privacy Notice checkboxes must be accepted.",
    };
  }
  const policyVersion =
    typeof input.policy_version === "string" && input.policy_version.trim().length >= 2
      ? input.policy_version.trim().slice(0, 40)
      : "";
  if (!policyVersion) {
    return { ok: false, error: "Policy version is required." };
  }
  const cat = String(input.intended_category ?? "");
  if (!PROFESSIONAL_CATEGORIES.has(cat as ProfessionalCategory)) {
    return {
      ok: false,
      error: "Select a valid professional category (doctor, nurse_diploma, or nurse_degree).",
    };
  }
  return {
    ok: true,
    policyVersion,
    intendedCategory: cat as ProfessionalCategory,
  };
}

export interface ProfessionalApplicationInput {
  full_name?: unknown;
  phone?: unknown;
  preferred_language?: unknown;
  category?: unknown;
  qualification_pathway?: unknown;
  licensing_body?: unknown;
  registration_number?: unknown;
  specialization?: unknown;
  institution_name?: unknown;
  years_experience?: unknown;
  city?: unknown;
  zone?: unknown;
}

export function expectedLicensingBody(category: ProfessionalCategory): LicensingBody {
  return category === "doctor" ? "PMDC" : "PNC";
}

export function validateProfessionalApplicationInput(input: ProfessionalApplicationInput): {
  ok: true;
  data: {
    full_name: string;
    phone: string;
    preferred_language: "en" | "ur";
    category: ProfessionalCategory;
    qualification_pathway: string;
    licensing_body: LicensingBody;
    registration_number: string;
    specialization: string | null;
    institution_name: string | null;
    years_experience: number;
    city: string;
    zone: string | null;
  };
} | { ok: false; error: string } {
  const fullName = typeof input.full_name === "string" ? input.full_name.trim() : "";
  if (fullName.length < 2 || fullName.length > 100) {
    return { ok: false, error: "Full name must be between 2 and 100 characters." };
  }

  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  if (!/^\+?[0-9\s-]{10,16}$/.test(phone)) {
    return { ok: false, error: "Enter a valid Pakistani phone number (e.g. +923001234567)." };
  }

  const category = String(input.category ?? "");
  if (!PROFESSIONAL_CATEGORIES.has(category as ProfessionalCategory)) {
    return { ok: false, error: "Invalid professional category." };
  }
  const typedCategory = category as ProfessionalCategory;
  const requiredBody = expectedLicensingBody(typedCategory);
  const providedBody = String(input.licensing_body ?? requiredBody).toUpperCase();
  if (providedBody !== requiredBody) {
    return {
      ok: false,
      error: `${typedCategory === "doctor" ? "Doctors" : "Nurses"} must register under ${requiredBody}.`,
    };
  }

  const pathway =
    typeof input.qualification_pathway === "string" ? input.qualification_pathway.trim() : "";
  if (pathway.length < 2 || pathway.length > 80) {
    return { ok: false, error: "Qualification pathway is required (e.g. MBBS, BSN, Diploma Nursing)." };
  }

  const regNumber =
    typeof input.registration_number === "string" ? input.registration_number.trim() : "";
  if (!/^[A-Za-z0-9/_-]{3,40}$/.test(regNumber)) {
    return { ok: false, error: `Enter a valid ${requiredBody} registration number.` };
  }

  const yearsNum = Number(input.years_experience ?? 0);
  if (!Number.isInteger(yearsNum) || yearsNum < 0 || yearsNum > 70) {
    return { ok: false, error: "Years of experience must be a whole number between 0 and 70." };
  }

  const city =
    typeof input.city === "string" && input.city.trim().length >= 2
      ? input.city.trim().slice(0, 60)
      : "Islamabad";
  const zone =
    typeof input.zone === "string" && input.zone.trim().length > 0
      ? input.zone.trim().slice(0, 60)
      : null;
  const specialization =
    typeof input.specialization === "string" && input.specialization.trim().length > 0
      ? input.specialization.trim().slice(0, 80)
      : null;
  const institutionName =
    typeof input.institution_name === "string" && input.institution_name.trim().length > 0
      ? input.institution_name.trim().slice(0, 120)
      : null;
  const preferredLanguage = input.preferred_language === "ur" ? "ur" : "en";

  return {
    ok: true,
    data: {
      full_name: fullName,
      phone,
      preferred_language: preferredLanguage,
      category: typedCategory,
      qualification_pathway: pathway,
      licensing_body: requiredBody,
      registration_number: regNumber.toUpperCase(),
      specialization,
      institution_name: institutionName,
      years_experience: yearsNum,
      city,
      zone,
    },
  };
}

export interface FeePaymentInput {
  method?: unknown;
  amount_pkr?: unknown;
  transaction_ref?: unknown;
  sender_account_last4?: unknown;
  receipt_document_id?: unknown;
}

const VALID_METHODS = new Set<FeePaymentMethod>(["bank_transfer", "jazzcash", "easypaisa"]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateFeePaymentInput(input: FeePaymentInput): {
  ok: true;
  data: {
    method: FeePaymentMethod;
    amount_pkr: number;
    transaction_ref: string;
    sender_account_last4: string | null;
    receipt_document_id: string;
  };
} | { ok: false; error: string } {
  const method = String(input.method ?? "");
  if (!VALID_METHODS.has(method as FeePaymentMethod)) {
    return { ok: false, error: "Select bank_transfer, jazzcash, or easypaisa." };
  }

  const amount = Number(input.amount_pkr);
  if (!Number.isInteger(amount) || amount <= 0 || amount > 500000) {
    return { ok: false, error: "Amount must be a positive whole PKR value." };
  }

  const ref = typeof input.transaction_ref === "string" ? input.transaction_ref.trim() : "";
  if (ref.length < 4 || ref.length > 60) {
    return { ok: false, error: "Transaction ID / reference must be at least 4 characters." };
  }

  let last4: string | null = null;
  if (typeof input.sender_account_last4 === "string" && input.sender_account_last4.trim().length > 0) {
    const cleaned = input.sender_account_last4.trim();
    if (!/^\d{4}$/.test(cleaned)) {
      return { ok: false, error: "Sender account last 4 digits must be exactly 4 numbers." };
    }
    last4 = cleaned;
  }

  const receiptDocId =
    typeof input.receipt_document_id === "string" ? input.receipt_document_id.trim() : "";
  if (!UUID_RE.test(receiptDocId)) {
    return { ok: false, error: "Upload a valid registration fee receipt file first." };
  }

  return {
    ok: true,
    data: {
      method: method as FeePaymentMethod,
      amount_pkr: amount,
      transaction_ref: ref,
      sender_account_last4: last4,
      receipt_document_id: receiptDocId,
    },
  };
}

export interface AdminDecisionInput {
  decision?: unknown;
  admin_note?: unknown;
  internal_reviewer_note?: unknown;
  requested_doc_categories?: unknown;
}

const VALID_DECISIONS = new Set<AdminDecision>(["approved", "rejected", "changes_requested"]);

export function validateAdminDecisionInput(input: AdminDecisionInput): {
  ok: true;
  data: {
    decision: AdminDecision;
    admin_note: string | null;
    internal_reviewer_note: string | null;
    requested_doc_categories: string[];
  };
} | { ok: false; error: string } {
  const decision = String(input.decision ?? "");
  if (!VALID_DECISIONS.has(decision as AdminDecision)) {
    return { ok: false, error: "Decision must be approved, rejected, or changes_requested." };
  }

  const adminNote =
    typeof input.admin_note === "string" && input.admin_note.trim().length > 0
      ? input.admin_note.trim().slice(0, 600)
      : null;
  const internalNote =
    typeof input.internal_reviewer_note === "string" && input.internal_reviewer_note.trim().length > 0
      ? input.internal_reviewer_note.trim().slice(0, 600)
      : null;

  if ((decision === "rejected" || decision === "changes_requested") && (!adminNote || adminNote.length < 5)) {
    return {
      ok: false,
      error: "Please provide a clear reason (at least 5 characters) when rejecting or requesting changes.",
    };
  }

  let requestedDocs: string[] = [];
  if (Array.isArray(input.requested_doc_categories)) {
    requestedDocs = input.requested_doc_categories
      .map((x) => String(x).trim())
      .filter((x) => REQUIRED_PROFESSIONAL_DOC_CATEGORIES.includes(x as (typeof REQUIRED_PROFESSIONAL_DOC_CATEGORIES)[number]));
  }

  if (decision === "changes_requested" && requestedDocs.length === 0) {
    return {
      ok: false,
      error: "Select at least one document category to request re-upload.",
    };
  }

  return {
    ok: true,
    data: {
      decision: decision as AdminDecision,
      admin_note: adminNote,
      internal_reviewer_note: internalNote,
      requested_doc_categories: decision === "changes_requested" ? requestedDocs : [],
    },
  };
}

export function validateFeeDecisionInput(input: {
  decision?: unknown;
  review_note?: unknown;
}): { ok: true; data: { decision: FeeDecision; review_note: string | null } } | { ok: false; error: string } {
  const decision = String(input.decision ?? "");
  if (decision !== "verified" && decision !== "rejected") {
    return { ok: false, error: "Fee decision must be verified or rejected." };
  }
  const note =
    typeof input.review_note === "string" && input.review_note.trim().length > 0
      ? input.review_note.trim().slice(0, 400)
      : null;
  if (decision === "rejected" && (!note || note.length < 4)) {
    return { ok: false, error: "Provide a short reason when rejecting a fee receipt." };
  }
  return { ok: true, data: { decision, review_note: note } };
}
