"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  FileCheck2,
  Loader2,
  Lock,
  Receipt,
  RefreshCw,
  Upload,
} from "lucide-react";
import {
  DOC_LABELS,
  REQUIRED_DOCS,
  formatBytes,
  statusColorClass,
  workerFetchDocumentBlob,
  workerFetchJson,
  workerUploadDocument,
} from "@/lib/day2-api";
import { DocumentPreviewModal, type PreviewDocItem } from "./DocumentPreviewModal";

interface ProfessionalMeResponse {
  user: { id: string; email: string | null; roles: string[]; isAdmin: boolean };
  profile: {
    full_name: string;
    phone: string | null;
    preferred_language: string;
    city: string;
    zone: string | null;
  } | null;
  consents: Array<{
    policy_slug: string;
    policy_version: string;
    accepted_at: string;
  }>;
  cnic: { last4: string; masked: string; updated_at: string } | null;
  application: {
    id: string;
    category: "doctor" | "nurse_diploma" | "nurse_degree";
    qualification_pathway: string;
    licensing_body: "PMDC" | "PNC";
    registration_number: string;
    specialization: string | null;
    institution_name: string | null;
    years_experience: number;
    city: string;
    zone: string | null;
    status: string;
    requested_doc_categories: string[];
    admin_note: string | null;
    submitted_at: string | null;
  } | null;
  documents: Array<{
    id: string;
    category: string;
    original_filename: string;
    verified_mime_type: string | null;
    verified_size_bytes: number | null;
    status: string;
    created_at: string;
  }>;
  fee_payments: Array<{
    id: string;
    method: string;
    amount_pkr: number;
    transaction_ref: string;
    sender_account_last4: string | null;
    receipt_document_id: string | null;
    status: string;
    review_note: string | null;
    created_at: string;
  }>;
}

const PATHWAYS: Record<"doctor" | "nurse_diploma" | "nurse_degree", string[]> = {
  doctor: ["MBBS", "BDS", "FCPS / Specialist"],
  nurse_degree: ["BSN (4-Year)", "Post-RN BSN", "MSN"],
  nurse_diploma: ["Diploma Nursing (3-Year)", "LHV", "CMW", "CNA"],
};

export function ProfessionalPanel({
  token,
  lang,
  defaultCategory,
}: {
  token: string;
  lang: "en" | "ur";
  defaultCategory: "doctor" | "nurse_diploma" | "nurse_degree";
}) {
  const [data, setData] = useState<ProfessionalMeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Application form fields
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState<"doctor" | "nurse_diploma" | "nurse_degree">(defaultCategory);
  const [pathway, setPathway] = useState(PATHWAYS[defaultCategory][0]);
  const [regNumber, setRegNumber] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [institution, setInstitution] = useState("");
  const [experience, setExperience] = useState("0");
  const [city, setCity] = useState("Islamabad");
  const [zone, setZone] = useState("");
  const [savingApp, setSavingApp] = useState(false);

  // CNIC form
  const [cnicInput, setCnicInput] = useState("");
  const [savingCnic, setSavingCnic] = useState(false);

  // Document uploads & preview
  const [uploadingCat, setUploadingCat] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<PreviewDocItem | null>(null);

  // Registration fee form
  const [feeMethod, setFeeMethod] = useState<"jazzcash" | "easypaisa" | "bank_transfer">("jazzcash");
  const [feeAmount, setFeeAmount] = useState("2000");
  const [feeRef, setFeeRef] = useState("");
  const [feeLast4, setFeeLast4] = useState("");
  const [savingFee, setSavingFee] = useState(false);

  const loadMe = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await workerFetchJson<ProfessionalMeResponse>("/api/day2/professional/me", {
        token,
      });
      setData(res);
      if (res.profile) {
        setFullName(res.profile.full_name ?? "");
        setPhone(res.profile.phone ?? "");
        setCity(res.profile.city ?? "Islamabad");
        setZone(res.profile.zone ?? "");
      }
      if (res.application) {
        setCategory(res.application.category);
        setPathway(res.application.qualification_pathway);
        setRegNumber(res.application.registration_number);
        setSpecialization(res.application.specialization ?? "");
        setInstitution(res.application.institution_name ?? "");
        setExperience(String(res.application.years_experience ?? 0));
      } else {
        const assigned = res.user.roles.find(
          (r): r is "doctor" | "nurse_diploma" | "nurse_degree" =>
            r === "doctor" || r === "nurse_diploma" || r === "nurse_degree"
        );
        if (assigned) {
          setCategory(assigned);
          setPathway(PATHWAYS[assigned][0]);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your profile");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadMe();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadMe]);

  const licensingBody = category === "doctor" ? "PMDC" : "PNC";
  const latestReceiptDoc = data?.documents.find((d) => d.category === "registration_fee_receipt") ?? null;

  async function handleSaveApplication(e: React.FormEvent) {
    e.preventDefault();
    setSavingApp(true);
    setError(null);
    setNotice(null);
    try {
      await workerFetchJson("/api/day2/professional/application", {
        method: "POST",
        token,
        body: {
          full_name: fullName,
          phone,
          preferred_language: lang,
          category,
          qualification_pathway: pathway,
          licensing_body: licensingBody,
          registration_number: regNumber,
          specialization,
          institution_name: institution,
          years_experience: Number(experience) || 0,
          city,
          zone,
        },
      });
      setNotice(
        lang === "ur"
          ? "آپ کی PMDC/PNC درخواست محفوظ اور جمع ہو گئی۔"
          : `${licensingBody} profile & application submitted for admin review.`
      );
      await loadMe();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit application");
    } finally {
      setSavingApp(false);
    }
  }

  async function handleSaveCnic(e: React.FormEvent) {
    e.preventDefault();
    setSavingCnic(true);
    setError(null);
    setNotice(null);
    try {
      const res = await workerFetchJson<{ masked: string }>("/api/cnic", {
        method: "POST",
        token,
        body: { cnic: cnicInput },
      });
      setCnicInput("");
      setNotice(`CNIC encrypted and saved securely (${res.masked}). Plain number is never stored.`);
      await loadMe();
    } catch (err) {
      setError(err instanceof Error ? err.message : "CNIC encryption failed");
    } finally {
      setSavingCnic(false);
    }
  }

  async function handleUpload(cat: string, file: File | null) {
    if (!file) return;
    setUploadingCat(cat);
    setError(null);
    setNotice(null);
    try {
      await workerUploadDocument({ token, category: cat, file });
      setNotice(`${DOC_LABELS[cat]?.en ?? cat} uploaded & verified by server.`);
      await loadMe();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload rejected by server");
    } finally {
      setUploadingCat(null);
    }
  }

  async function handleDownload(docId: string, filename: string) {
    setError(null);
    try {
      const res = await workerFetchDocumentBlob({
        token,
        docId,
        mode: "download",
        purpose: "applicant_own_download",
      });
      const url = URL.createObjectURL(res.blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = res.filename || filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed");
    }
  }

  async function handleFeeSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!latestReceiptDoc) {
      setError("Upload your registration fee receipt document first.");
      return;
    }
    setSavingFee(true);
    setError(null);
    setNotice(null);
    try {
      await workerFetchJson("/api/day2/professional/fee-payment", {
        method: "POST",
        token,
        body: {
          method: feeMethod,
          amount_pkr: Number(feeAmount),
          transaction_ref: feeRef,
          sender_account_last4: feeLast4 || undefined,
          receipt_document_id: latestReceiptDoc.id,
        },
      });
      setFeeRef("");
      setFeeLast4("");
      setNotice("Registration fee proof submitted for admin verification.");
      await loadMe();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fee submission failed");
    } finally {
      setSavingFee(false);
    }
  }

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-12 text-sm text-[#5B6B73] dark:border-white/10 dark:bg-[#0D2126] dark:text-slate-300">
        <Loader2 className="h-5 w-5 animate-spin text-[#0D8C93]" />
        Loading your professional verification workspace…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[#065664]/15 bg-white p-5 dark:border-white/10 dark:bg-[#0D2126]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-semibold text-[#1F2D33] dark:text-white">
              {lang === "ur" ? "پروفیشنل ویریفکیشن" : "Doctor / Nurse Onboarding"}
            </h2>
            <span
              className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold capitalize ${statusColorClass(
                data?.application?.status ?? "draft"
              )}`}
            >
              {(data?.application?.status ?? "draft").replaceAll("_", " ")}
            </span>
          </div>
          <p className="text-xs text-[#5B6B73] dark:text-slate-300">
            Signed in as <span className="font-medium">{data?.user.email}</span> · Consent records saved:{" "}
            <span className="font-medium">{data?.consents.length ?? 0}</span>
          </p>
          {data?.application?.admin_note && (
            <div className="mt-2 rounded-lg border border-[#B7791F]/30 bg-[#B7791F]/10 px-3 py-2 text-xs text-[#8A5A12] dark:text-[#F6C873]">
              <strong>Admin note:</strong> {data.application.admin_note}
              {data.application.requested_doc_categories.length > 0 && (
                <div className="mt-1">
                  Please re-upload:{" "}
                  <span className="font-semibold">
                    {data.application.requested_doc_categories
                      .map((c) => DOC_LABELS[c]?.en ?? c)
                      .join(", ")}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => void loadMe()}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 text-xs font-medium text-[#1F2D33] hover:bg-slate-50 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-[#C62828]/30 bg-[#C62828]/10 px-4 py-3 text-sm text-[#A01D1D] dark:text-[#FF9E9E]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="flex items-start gap-2 rounded-lg border border-[#2E9E5B]/30 bg-[#2E9E5B]/10 px-4 py-3 text-sm text-[#1F7040] dark:text-[#7CE0A0]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* 1. Profile & PMDC/PNC Application Form */}
      <form
        onSubmit={handleSaveApplication}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0D2126]"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-white/10">
          <h3 className="text-base font-semibold text-[#1F2D33] dark:text-white">
            1. {lang === "ur" ? "پروفائل اور PMDC / PNC درخواست" : "Profile & PMDC / PNC Application"}
          </h3>
          <span className="text-xs font-semibold text-[#065664] dark:text-[#27B3BC]">
            Licensing body: {licensingBody}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1 text-xs font-medium text-[#1F2D33] dark:text-slate-200">
            <span>Full Legal Name *</span>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Dr. Ayesha Khan"
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#1F2D33] focus:border-[#0D8C93] focus:outline-none dark:border-white/15 dark:bg-[#07161A] dark:text-white"
            />
          </label>
          <label className="block space-y-1 text-xs font-medium text-[#1F2D33] dark:text-slate-200">
            <span>Mobile Number *</span>
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+923001234567"
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#1F2D33] focus:border-[#0D8C93] focus:outline-none dark:border-white/15 dark:bg-[#07161A] dark:text-white"
            />
          </label>
          <label className="block space-y-1 text-xs font-medium text-[#1F2D33] dark:text-slate-200">
            <span>Category *</span>
            <select
              value={category}
              onChange={(e) => {
                const next = e.target.value as "doctor" | "nurse_diploma" | "nurse_degree";
                setCategory(next);
                setPathway(PATHWAYS[next][0]);
              }}
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#1F2D33] focus:border-[#0D8C93] focus:outline-none dark:border-white/15 dark:bg-[#07161A] dark:text-white"
            >
              <option value="doctor">Doctor (PMDC)</option>
              <option value="nurse_degree">Nurse — Degree BSN / Post-RN (PNC)</option>
              <option value="nurse_diploma">Nurse — Diploma / LHV / CMW / CNA (PNC)</option>
            </select>
          </label>
          <label className="block space-y-1 text-xs font-medium text-[#1F2D33] dark:text-slate-200">
            <span>Qualification Pathway *</span>
            <select
              value={pathway}
              onChange={(e) => setPathway(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#1F2D33] focus:border-[#0D8C93] focus:outline-none dark:border-white/15 dark:bg-[#07161A] dark:text-white"
            >
              {PATHWAYS[category].map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 text-xs font-medium text-[#1F2D33] dark:text-slate-200">
            <span>{licensingBody} Registration Number *</span>
            <input
              required
              value={regNumber}
              onChange={(e) => setRegNumber(e.target.value)}
              placeholder={licensingBody === "PMDC" ? "e.g. 12345-P" : "e.g. PNC-98765"}
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#1F2D33] focus:border-[#0D8C93] focus:outline-none dark:border-white/15 dark:bg-[#07161A] dark:text-white"
            />
          </label>
          <label className="block space-y-1 text-xs font-medium text-[#1F2D33] dark:text-slate-200">
            <span>Years of Experience *</span>
            <input
              type="number"
              min={0}
              max={70}
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#1F2D33] focus:border-[#0D8C93] focus:outline-none dark:border-white/15 dark:bg-[#07161A] dark:text-white"
            />
          </label>
          <label className="block space-y-1 text-xs font-medium text-[#1F2D33] dark:text-slate-200">
            <span>Specialization / Focus</span>
            <input
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              placeholder="e.g. General Medicine, Post-op Care"
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#1F2D33] focus:border-[#0D8C93] focus:outline-none dark:border-white/15 dark:bg-[#07161A] dark:text-white"
            />
          </label>
          <label className="block space-y-1 text-xs font-medium text-[#1F2D33] dark:text-slate-200">
            <span>Hospital / Institute</span>
            <input
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="Current or recent institution"
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#1F2D33] focus:border-[#0D8C93] focus:outline-none dark:border-white/15 dark:bg-[#07161A] dark:text-white"
            />
          </label>
          <label className="block space-y-1 text-xs font-medium text-[#1F2D33] dark:text-slate-200">
            <span>City *</span>
            <input
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#1F2D33] focus:border-[#0D8C93] focus:outline-none dark:border-white/15 dark:bg-[#07161A] dark:text-white"
            />
          </label>
          <label className="block space-y-1 text-xs font-medium text-[#1F2D33] dark:text-slate-200">
            <span>Area / Zone</span>
            <input
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              placeholder="e.g. F-8, Saddar, Bahria"
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#1F2D33] focus:border-[#0D8C93] focus:outline-none dark:border-white/15 dark:bg-[#07161A] dark:text-white"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={savingApp}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#065664] px-5 text-sm font-medium text-white hover:bg-[#0A3F44] disabled:opacity-60"
        >
          {savingApp && <Loader2 className="h-4 w-4 animate-spin" />}
          Save & Submit {licensingBody} Application
        </button>
      </form>

      {/* 2. Encrypted CNIC Submission */}
      <form
        onSubmit={handleSaveCnic}
        className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0D2126]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-base font-semibold text-[#1F2D33] dark:text-white">
            <Lock className="h-4 w-4 text-[#0D8C93]" />
            2. {lang === "ur" ? "CNIC نمبر (صرف Encrypted محفوظ ہوگا)" : "CNIC Number (Encrypted Only)"}
          </h3>
          {data?.cnic && (
            <span className="rounded-md bg-[#E6F5F6] px-2.5 py-1 font-mono text-xs font-semibold text-[#065664] dark:bg-[#0D8C93]/20 dark:text-[#6EE2EA]">
              Saved: {data.cnic.masked}
            </span>
          )}
        </div>
        <p className="text-xs text-[#5B6B73] dark:text-slate-300">
          Your CNIC is encrypted immediately on the server (AES-256-GCM). Only the last 4 digits are kept visible; authorized admins are audit-logged every time they decrypt it.
        </p>
        <div className="flex flex-wrap gap-3">
          <input
            required
            value={cnicInput}
            onChange={(e) => setCnicInput(e.target.value)}
            placeholder="XXXXX-XXXXXXX-X"
            className="min-h-11 flex-1 min-w-[200px] rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-[#1F2D33] focus:border-[#0D8C93] focus:outline-none dark:border-white/15 dark:bg-[#07161A] dark:text-white"
          />
          <button
            type="submit"
            disabled={savingCnic}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#0D8C93] px-5 text-sm font-medium text-white hover:bg-[#065664] disabled:opacity-60"
          >
            {savingCnic && <Loader2 className="h-4 w-4 animate-spin" />}
            Encrypt & Save CNIC
          </button>
        </div>
      </form>

      {/* 3. Required 6 Document Uploads */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0D2126]">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-white/10">
          <h3 className="flex items-center gap-2 text-base font-semibold text-[#1F2D33] dark:text-white">
            <FileCheck2 className="h-4 w-4 text-[#0D8C93]" />
            3. {lang === "ur" ? "مطلوبہ دستاویزات اپ لوڈ" : "Required Document Uploads"}
          </h3>
          <span className="text-xs text-[#5B6B73] dark:text-slate-300">
            JPEG / PNG / WebP / PDF · Max 5 MB
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {REQUIRED_DOCS.map((cat) => {
            const uploaded = data?.documents.find((d) => d.category === cat);
            const needsReupload = data?.application?.requested_doc_categories.includes(cat);
            const label = DOC_LABELS[cat]?.[lang] ?? cat;
            return (
              <div
                key={cat}
                className={`rounded-lg border p-3.5 ${
                  needsReupload
                    ? "border-[#B7791F] bg-[#B7791F]/5"
                    : uploaded
                      ? "border-[#2E9E5B]/35 bg-[#2E9E5B]/5"
                      : "border-slate-200 bg-[#F5F8F9] dark:border-white/10 dark:bg-[#07161A]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1F2D33] dark:text-white">{label}</p>
                    {uploaded ? (
                      <p className="truncate text-xs text-[#5B6B73] dark:text-slate-300">
                        {uploaded.original_filename} · {formatBytes(uploaded.verified_size_bytes)}
                      </p>
                    ) : (
                      <p className="text-xs text-[#5B6B73] dark:text-slate-400">Not uploaded yet</p>
                    )}
                    {needsReupload && (
                      <p className="mt-1 text-xs font-medium text-[#8A5A12] dark:text-[#F6C873]">
                        Re-upload requested by admin
                      </p>
                    )}
                  </div>
                  <label className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#065664] px-3 text-xs font-medium text-white hover:bg-[#0A3F44]">
                    {uploadingCat === cat ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {uploaded ? "Replace" : "Upload"}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                      className="sr-only"
                      disabled={uploadingCat !== null}
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        void handleUpload(cat, file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>

                {uploaded && (
                  <div className="mt-2.5 flex items-center gap-2 border-t border-slate-200/70 pt-2 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewDoc({
                          id: uploaded.id,
                          label,
                          filename: uploaded.original_filename,
                          mimeType: uploaded.verified_mime_type ?? "application/octet-stream",
                        })
                      }
                      className="inline-flex min-h-8 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-[#1F2D33] hover:bg-slate-50 dark:border-white/15 dark:bg-[#0D2126] dark:text-slate-200"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDownload(uploaded.id, uploaded.original_filename)}
                      className="inline-flex min-h-8 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-[#1F2D33] hover:bg-slate-50 dark:border-white/15 dark:bg-[#0D2126] dark:text-slate-200"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Registration Fee Payment Details */}
      <form
        onSubmit={handleFeeSubmit}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0D2126]"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-white/10">
          <h3 className="flex items-center gap-2 text-base font-semibold text-[#1F2D33] dark:text-white">
            <Receipt className="h-4 w-4 text-[#FF7D43]" />
            4. {lang === "ur" ? "رجسٹریشن فیس کی تفصیل" : "Registration Fee Payment Proof"}
          </h3>
          <span className="text-xs text-[#5B6B73] dark:text-slate-300">
            {latestReceiptDoc ? "Receipt linked ✓" : "Upload receipt above first"}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block space-y-1 text-xs font-medium text-[#1F2D33] dark:text-slate-200">
            <span>Method</span>
            <select
              value={feeMethod}
              onChange={(e) => setFeeMethod(e.target.value as "jazzcash" | "easypaisa" | "bank_transfer")}
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-white/15 dark:bg-[#07161A] dark:text-white"
            >
              <option value="jazzcash">JazzCash</option>
              <option value="easypaisa">EasyPaisa</option>
              <option value="bank_transfer">Bank Transfer</option>
            </select>
          </label>
          <label className="block space-y-1 text-xs font-medium text-[#1F2D33] dark:text-slate-200">
            <span>Amount (PKR)</span>
            <input
              type="number"
              min={1}
              required
              value={feeAmount}
              onChange={(e) => setFeeAmount(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-white/15 dark:bg-[#07161A] dark:text-white"
            />
          </label>
          <label className="block space-y-1 text-xs font-medium text-[#1F2D33] dark:text-slate-200">
            <span>Transaction ID (TID) *</span>
            <input
              required
              value={feeRef}
              onChange={(e) => setFeeRef(e.target.value)}
              placeholder="e.g. JC-2027-001122"
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-white/15 dark:bg-[#07161A] dark:text-white"
            />
          </label>
          <label className="block space-y-1 text-xs font-medium text-[#1F2D33] dark:text-slate-200">
            <span>Sender Last 4 Digits</span>
            <input
              maxLength={4}
              value={feeLast4}
              onChange={(e) => setFeeLast4(e.target.value.replace(/\D/g, ""))}
              placeholder="e.g. 4321"
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm dark:border-white/15 dark:bg-[#07161A] dark:text-white"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={savingFee || !latestReceiptDoc}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#FF7D43] px-5 text-sm font-medium text-white hover:bg-[#e56831] disabled:opacity-50"
        >
          {savingFee && <Loader2 className="h-4 w-4 animate-spin" />}
          Submit Fee Receipt for Admin Verification
        </button>

        {data?.fee_payments && data.fee_payments.length > 0 && (
          <div className="space-y-2 pt-2">
            {data.fee_payments.map((fp) => (
              <div
                key={fp.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F5F8F9] px-3 py-2 text-xs dark:border-white/10 dark:bg-[#07161A]"
              >
                <div>
                  <span className="font-semibold uppercase">{fp.method.replace("_", " ")}</span> · PKR{" "}
                  {fp.amount_pkr.toLocaleString()} · Ref: <span className="font-mono">{fp.transaction_ref}</span>
                  {fp.review_note && <div className="text-[#8A5A12] dark:text-[#F6C873]">Admin: {fp.review_note}</div>}
                </div>
                <span className={`rounded-md border px-2 py-0.5 font-semibold capitalize ${statusColorClass(fp.status)}`}>
                  {fp.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </form>

      <DocumentPreviewModal
        token={token}
        doc={previewDoc}
        purpose="applicant_own_document_preview"
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}
