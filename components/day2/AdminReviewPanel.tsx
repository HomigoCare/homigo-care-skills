"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Loader2,
  Receipt,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import {
  DOC_LABELS,
  REQUIRED_DOCS,
  formatBytes,
  statusColorClass,
  workerFetchDocumentBlob,
  workerFetchJson,
} from "@/lib/day2-api";
import { DocumentPreviewModal, type PreviewDocItem } from "./DocumentPreviewModal";

interface AdminAppRow {
  id: string;
  user_id: string;
  full_name: string;
  phone: string | null;
  category: string;
  qualification_pathway: string;
  licensing_body: string;
  registration_number: string;
  city: string;
  status: string;
  cnic_masked: string | null;
  verified_doc_count: number;
  fee_status: string;
  fee_amount_pkr: number | null;
  updated_at: string;
}

interface AdminAppDetail {
  application: {
    id: string;
    user_id: string;
    category: string;
    qualification_pathway: string;
    licensing_body: string;
    registration_number: string;
    specialization: string | null;
    institution_name: string | null;
    years_experience: number;
    city: string;
    zone: string | null;
    status: string;
    requested_doc_categories: string[];
    admin_note: string | null;
    internal_reviewer_note: string | null;
    submitted_at: string | null;
  } | null;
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
  cnic: { last4: string; masked: string; key_version: number } | null;
  documents: Array<{
    id: string;
    category: string;
    original_filename: string;
    verified_mime_type: string | null;
    verified_size_bytes: number | null;
    status: string;
    rejection_reason: string | null;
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

interface AuditLogRow {
  id: string;
  actor_role: string;
  action: string;
  target_table: string;
  target_id: string | null;
  purpose: string | null;
  outcome: string;
  created_at: string;
}

export function AdminReviewPanel({ token, lang }: { token: string; lang: "en" | "ur" }) {
  const [subTab, setSubTab] = useState<"queue" | "audit">("queue");
  const [statusFilter, setStatusFilter] = useState("all");
  const [apps, setApps] = useState<AdminAppRow[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminAppDetail | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Full CNIC decrypt state (never persisted in storage!)
  const [decryptPurpose, setDecryptPurpose] = useState("PMDC/PNC identity match review");
  const [revealedCnic, setRevealedCnic] = useState<string | null>(null);
  const [decrypting, setDecrypting] = useState(false);

  // Admin decision state
  const [adminNote, setAdminNote] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [reuploadDocs, setReuploadDocs] = useState<string[]>([]);
  const [deciding, setDeciding] = useState(false);
  const [feeNote, setFeeNote] = useState("");

  const [previewDoc, setPreviewDoc] = useState<PreviewDocItem | null>(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = statusFilter === "all" ? "" : `?status=${encodeURIComponent(statusFilter)}`;
      const res = await workerFetchJson<{ applications: AdminAppRow[] }>(
        `/api/day2/admin/applications${qs}`,
        { token }
      );
      setApps(res.applications);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load applications queue");
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter]);

  const loadAudit = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await workerFetchJson<{ audit_logs: AuditLogRow[] }>(
        "/api/day2/admin/audit-logs?limit=100",
        { token }
      );
      setAuditLogs(res.audit_logs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load audit log");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (subTab === "queue") void loadQueue();
      else void loadAudit();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [subTab, loadQueue, loadAudit]);

  async function openApplicant(userId: string) {
    setSelectedUserId(userId);
    setRevealedCnic(null);
    setAdminNote("");
    setInternalNote("");
    setReuploadDocs([]);
    setFeeNote("");
    setDetailLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await workerFetchJson<AdminAppDetail>(
        `/api/day2/admin/applications/${userId}`,
        { token }
      );
      setDetail(res);
      setInternalNote(res.application?.internal_reviewer_note ?? "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load applicant details");
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleRevealCnic() {
    if (!selectedUserId) return;
    setDecrypting(true);
    setError(null);
    setNotice(null);
    try {
      const res = await workerFetchJson<{ cnic: string }>(
        `/api/day2/admin/cnic/${selectedUserId}`,
        { token, purpose: decryptPurpose }
      );
      setRevealedCnic(res.cnic);
      setNotice("Full CNIC decrypted by Worker and recorded in audit log.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not decrypt CNIC");
    } finally {
      setDecrypting(false);
    }
  }

  async function handleDownloadDoc(docId: string, filename: string) {
    setError(null);
    try {
      const res = await workerFetchDocumentBlob({
        token,
        docId,
        mode: "download",
        purpose: decryptPurpose || "admin_credential_download",
      });
      const url = URL.createObjectURL(res.blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = res.filename || filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice("Document downloaded and logged in audit trail.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed");
    }
  }

  async function handleDecision(decision: "approved" | "rejected" | "changes_requested") {
    if (!selectedUserId) return;
    setDeciding(true);
    setError(null);
    setNotice(null);
    try {
      await workerFetchJson(`/api/day2/admin/applications/${selectedUserId}/decision`, {
        method: "POST",
        token,
        body: {
          decision,
          admin_note: adminNote || undefined,
          internal_reviewer_note: internalNote || undefined,
          requested_doc_categories: reuploadDocs,
        },
      });
      setNotice(`Application marked "${decision.replaceAll("_", " ")}" and logged.`);
      await Promise.all([loadQueue(), openApplicant(selectedUserId)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Decision failed");
    } finally {
      setDeciding(false);
    }
  }

  async function handleFeeDecision(paymentId: string, decision: "verified" | "rejected") {
    if (!selectedUserId) return;
    setError(null);
    setNotice(null);
    try {
      await workerFetchJson(`/api/day2/admin/fee-payments/${paymentId}/decision`, {
        method: "POST",
        token,
        body: { decision, review_note: feeNote || undefined },
      });
      setFeeNote("");
      setNotice(`Registration fee receipt marked "${decision}".`);
      await Promise.all([loadQueue(), openApplicant(selectedUserId)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fee verification failed");
    }
  }

  function toggleReupload(cat: string) {
    setReuploadDocs((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0D2126]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab("queue")}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold ${
              subTab === "queue"
                ? "bg-[#065664] text-white"
                : "border border-slate-200 text-[#1F2D33] dark:border-white/15 dark:text-slate-200"
            }`}
          >
            <ClipboardList className="h-4 w-4" />
            {lang === "ur" ? "درخواستیں" : "Applicant Queue"}
          </button>
          <button
            type="button"
            onClick={() => setSubTab("audit")}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold ${
              subTab === "audit"
                ? "bg-[#065664] text-white"
                : "border border-slate-200 text-[#1F2D33] dark:border-white/15 dark:text-slate-200"
            }`}
          >
            <ShieldAlert className="h-4 w-4" />
            {lang === "ur" ? "آڈٹ لاگ" : "Audit Logs"}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {subTab === "queue" && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium dark:border-white/15 dark:bg-[#07161A] dark:text-white"
            >
              <option value="all">All statuses</option>
              <option value="submitted">Submitted</option>
              <option value="changes_requested">Changes Requested</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          )}
          <button
            type="button"
            onClick={() => void (subTab === "queue" ? loadQueue() : loadAudit())}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium dark:border-white/15 dark:text-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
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

      {subTab === "audit" ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#0D2126]">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-[#F5F8F9] text-[#5B6B73] dark:border-white/10 dark:bg-[#07161A] dark:text-slate-300">
              <tr>
                <th className="px-4 py-3 font-semibold">Time (UTC)</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Table</th>
                <th className="px-4 py-3 font-semibold">Purpose</th>
                <th className="px-4 py-3 font-semibold">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#5B6B73]">
                    Loading audit trail…
                  </td>
                </tr>
              ) : auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#5B6B73]">
                    No audit log entries recorded yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id} className="text-[#1F2D33] dark:text-slate-200">
                    <td className="px-4 py-2.5 font-mono text-[11px]">
                      {new Date(log.created_at).toISOString().replace("T", " ").slice(0, 19)}
                    </td>
                    <td className="px-4 py-2.5">{log.actor_role}</td>
                    <td className="px-4 py-2.5 font-medium">{log.action}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px]">{log.target_table}</td>
                    <td className="px-4 py-2.5">{log.purpose ?? "—"}</td>
                    <td className="px-4 py-2.5 capitalize">{log.outcome}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left Queue */}
          <div className="space-y-2.5 lg:col-span-5">
            {loading ? (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-10 text-sm text-[#5B6B73] dark:border-white/10 dark:bg-[#0D2126]">
                <Loader2 className="h-4 w-4 animate-spin text-[#0D8C93]" />
                Loading applicants…
              </div>
            ) : apps.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-[#5B6B73] dark:border-white/10 dark:bg-[#0D2126] dark:text-slate-300">
                No professional applications found for this filter.
              </div>
            ) : (
              apps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => void openApplicant(app.user_id)}
                  className={`w-full rounded-xl border p-4 text-start transition ${
                    selectedUserId === app.user_id
                      ? "border-[#0D8C93] bg-[#E6F5F6]/70 dark:border-[#27B3BC] dark:bg-[#0D8C93]/20"
                      : "border-slate-200 bg-white hover:border-[#0D8C93]/50 dark:border-white/10 dark:bg-[#0D2126]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#1F2D33] dark:text-white">
                        {app.full_name}
                      </p>
                      <p className="text-xs text-[#5B6B73] dark:text-slate-300">
                        {app.licensing_body}: {app.registration_number} · {app.qualification_pathway}
                      </p>
                    </div>
                    <span className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${statusColorClass(app.status)}`}>
                      {app.status.replaceAll("_", " ")}
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-3 text-[11px] text-[#5B6B73] dark:text-slate-400">
                    <span>CNIC: {app.cnic_masked ?? "Missing"}</span>
                    <span>Docs: {app.verified_doc_count}/6</span>
                    <span className="capitalize">Fee: {app.fee_status}</span>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Right Applicant Detail */}
          <div className="lg:col-span-7">
            {!selectedUserId ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-[#5B6B73] dark:border-white/15 dark:bg-[#0D2126] dark:text-slate-300">
                Select a doctor or nurse applicant to inspect full details, documents, CNIC, and fee proof.
              </div>
            ) : detailLoading || !detail ? (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-10 text-sm text-[#5B6B73] dark:border-white/10 dark:bg-[#0D2126]">
                <Loader2 className="h-4 w-4 animate-spin text-[#0D8C93]" />
                Loading applicant details…
              </div>
            ) : (
              <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0D2126]">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3 dark:border-white/10">
                  <div>
                    <h3 className="text-lg font-semibold text-[#1F2D33] dark:text-white">
                      {detail.profile?.full_name ?? "Applicant"}
                    </h3>
                    <p className="text-xs text-[#5B6B73] dark:text-slate-300">
                      {detail.application?.licensing_body} #{detail.application?.registration_number} ·{" "}
                      {detail.application?.qualification_pathway} · {detail.profile?.phone ?? "No phone"} ·{" "}
                      {detail.profile?.city}
                    </p>
                  </div>
                  <span className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold capitalize ${statusColorClass(detail.application?.status)}`}>
                    {(detail.application?.status ?? "draft").replaceAll("_", " ")}
                  </span>
                </div>

                {/* Consent proof */}
                <div className="rounded-lg bg-[#F5F8F9] p-3 text-xs dark:bg-[#07161A]">
                  <p className="font-semibold text-[#1F2D33] dark:text-white">
                    Terms & Privacy Consent Proof
                  </p>
                  {detail.consents.length === 0 ? (
                    <p className="text-[#C62828]">No consent records found.</p>
                  ) : (
                    <div className="mt-1 space-y-0.5 text-[#5B6B73] dark:text-slate-300">
                      {detail.consents.map((c, idx) => (
                        <div key={`${c.policy_slug}-${idx}`}>
                          <span className="font-medium capitalize">{c.policy_slug}</span> · Version{" "}
                          <span className="font-mono">{c.policy_version}</span> ·{" "}
                          {new Date(c.accepted_at).toLocaleString()}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Authorized Admin CNIC Decrypt */}
                <div className="space-y-2.5 rounded-lg border border-[#065664]/25 bg-[#E6F5F6]/50 p-3.5 dark:border-[#27B3BC]/30 dark:bg-[#0D8C93]/10">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#065664] dark:text-[#6EE2EA]">
                      <KeyRound className="h-4 w-4" />
                      CNIC (Encrypted in DB — Worker Decrypts on Demand)
                    </p>
                    <span className="font-mono text-sm font-bold text-[#1F2D33] dark:text-white">
                      {revealedCnic ?? detail.cnic?.masked ?? "Not submitted"}
                    </span>
                  </div>
                  {detail.cnic && (
                    <div className="flex flex-wrap gap-2">
                      <input
                        value={decryptPurpose}
                        onChange={(e) => setDecryptPurpose(e.target.value)}
                        placeholder="Reason for viewing full CNIC"
                        className="min-h-9 flex-1 min-w-[180px] rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-white/15 dark:bg-[#07161A] dark:text-white"
                      />
                      {revealedCnic ? (
                        <button
                          type="button"
                          onClick={() => setRevealedCnic(null)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-[#1F2D33] dark:border-white/15 dark:bg-[#0D2126] dark:text-white"
                        >
                          <EyeOff className="h-3.5 w-3.5" />
                          Hide CNIC
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={decrypting}
                          onClick={() => void handleRevealCnic()}
                          className="inline-flex min-h-9 items-center gap-1 rounded-md bg-[#065664] px-3 text-xs font-medium text-white hover:bg-[#0A3F44] disabled:opacity-60"
                        >
                          {decrypting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Eye className="h-3.5 w-3.5" />}
                          View Full CNIC (Audit Logged)
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Documents Preview & Download */}
                <div className="space-y-2">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-[#1F2D33] dark:text-white">
                    <FileText className="h-4 w-4 text-[#0D8C93]" />
                    Uploaded Documents ({detail.documents.length})
                  </p>
                  {detail.documents.length === 0 ? (
                    <p className="text-xs text-[#5B6B73]">No documents uploaded yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {detail.documents.map((doc) => {
                        const label = DOC_LABELS[doc.category]?.en ?? doc.category;
                        return (
                          <div
                            key={doc.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F5F8F9] px-3 py-2 text-xs dark:border-white/10 dark:bg-[#07161A]"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-[#1F2D33] dark:text-white">{label}</p>
                              <p className="truncate text-[#5B6B73] dark:text-slate-300">
                                {doc.original_filename} · {formatBytes(doc.verified_size_bytes)} ·{" "}
                                <span className="capitalize">{doc.status}</span>
                              </p>
                            </div>
                            {doc.status === "verified" && (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewDoc({
                                      id: doc.id,
                                      label,
                                      filename: doc.original_filename,
                                      mimeType: doc.verified_mime_type ?? "application/octet-stream",
                                    })
                                  }
                                  className="inline-flex min-h-8 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 font-medium text-[#1F2D33] dark:border-white/15 dark:bg-[#0D2126] dark:text-slate-200"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  Preview
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDownloadDoc(doc.id, doc.original_filename)}
                                  className="inline-flex min-h-8 items-center gap-1 rounded-md bg-[#065664] px-2.5 font-medium text-white hover:bg-[#0A3F44]"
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
                  )}
                </div>

                {/* Fee Receipt Verification */}
                <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-white/10">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-[#1F2D33] dark:text-white">
                    <Receipt className="h-4 w-4 text-[#FF7D43]" />
                    Registration Fee Verification
                  </p>
                  {detail.fee_payments.length === 0 ? (
                    <p className="text-xs text-[#5B6B73]">No fee payment proof submitted yet.</p>
                  ) : (
                    detail.fee_payments.map((fp) => (
                      <div
                        key={fp.id}
                        className="space-y-2 rounded-lg border border-slate-200 bg-[#F5F8F9] p-3 text-xs dark:border-white/10 dark:bg-[#07161A]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-semibold uppercase">{fp.method.replace("_", " ")}</span> · PKR{" "}
                            {fp.amount_pkr.toLocaleString()} · TID:{" "}
                            <span className="font-mono">{fp.transaction_ref}</span>
                          </div>
                          <span className={`rounded-md border px-2 py-0.5 font-semibold capitalize ${statusColorClass(fp.status)}`}>
                            {fp.status}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <input
                            value={feeNote}
                            onChange={(e) => setFeeNote(e.target.value)}
                            placeholder="Optional note (required on reject)"
                            className="min-h-9 flex-1 min-w-[160px] rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-white/15 dark:bg-[#0D2126] dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => void handleFeeDecision(fp.id, "verified")}
                            className="min-h-9 rounded-md bg-[#2E9E5B] px-3 font-medium text-white hover:opacity-90"
                          >
                            Verify Fee
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleFeeDecision(fp.id, "rejected")}
                            className="min-h-9 rounded-md bg-[#C62828] px-3 font-medium text-white hover:opacity-90"
                          >
                            Reject Fee
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Approve / Reject / Request Re-upload */}
                <div className="space-y-3 border-t border-slate-100 pt-3 dark:border-white/10">
                  <p className="text-sm font-semibold text-[#1F2D33] dark:text-white">
                    Admin Decision
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {REQUIRED_DOCS.map((cat) => {
                      const active = reuploadDocs.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleReupload(cat)}
                          className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                            active
                              ? "border-[#B7791F] bg-[#B7791F]/15 text-[#8A5A12] dark:text-[#F6C873]"
                              : "border-slate-300 text-[#5B6B73] dark:border-white/15 dark:text-slate-300"
                          }`}
                        >
                          {active ? "✓ " : ""}
                          {DOC_LABELS[cat]?.en ?? cat}
                        </button>
                      );
                    })}
                  </div>
                  <textarea
                    rows={2}
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    placeholder="Reason / instructions shown to applicant (required for Reject or Re-upload)"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-white/15 dark:bg-[#07161A] dark:text-white"
                  />
                  <textarea
                    rows={2}
                    value={internalNote}
                    onChange={(e) => setInternalNote(e.target.value)}
                    placeholder="Private internal reviewer note (hidden from applicant)"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-white/15 dark:bg-[#07161A] dark:text-white"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={deciding}
                      onClick={() => void handleDecision("approved")}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#2E9E5B] px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve Provider
                    </button>
                    <button
                      type="button"
                      disabled={deciding}
                      onClick={() => void handleDecision("changes_requested")}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#B7791F] px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Request Re-upload
                    </button>
                    <button
                      type="button"
                      disabled={deciding}
                      onClick={() => void handleDecision("rejected")}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#C62828] px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <DocumentPreviewModal
        token={token}
        doc={previewDoc}
        purpose={decryptPurpose || "admin_credential_preview"}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}
