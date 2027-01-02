"use client";

import { useEffect, useState } from "react";
import { Download, FileText, Loader2, ShieldCheck, X } from "lucide-react";
import { workerFetchDocumentBlob } from "@/lib/day2-api";

export interface PreviewDocItem {
  id: string;
  label: string;
  filename: string;
  mimeType: string;
}

export function DocumentPreviewModal({
  token,
  doc,
  purpose,
  onClose,
}: {
  token: string;
  doc: PreviewDocItem | null;
  purpose: string;
  onClose: () => void;
}) {
  const [previewState, setPreviewState] = useState<{
    docId: string;
    objectUrl: string | null;
    contentType: string;
    downloadName: string;
    error: string | null;
  } | null>(null);

  const objectUrl = doc && previewState?.docId === doc.id ? previewState.objectUrl : null;
  const contentType = doc && previewState?.docId === doc.id ? previewState.contentType : "";
  const downloadName = doc && previewState?.docId === doc.id ? previewState.downloadName : "";
  const error = doc && previewState?.docId === doc.id ? previewState.error : null;
  const loading = Boolean(doc && previewState?.docId !== doc.id);

  useEffect(() => {
    if (!doc) return;
    let active = true;
    let createdUrl: string | null = null;
    const currentId = doc.id;

    workerFetchDocumentBlob({
      token,
      docId: currentId,
      mode: "preview",
      purpose,
    })
      .then((res) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(res.blob);
        setPreviewState({
          docId: currentId,
          objectUrl: createdUrl,
          contentType: res.contentType,
          downloadName: res.filename,
          error: null,
        });
      })
      .catch((err) => {
        if (!active) return;
        setPreviewState({
          docId: currentId,
          objectUrl: null,
          contentType: "",
          downloadName: "",
          error: err instanceof Error ? err.message : "Failed to load preview",
        });
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [doc, token, purpose]);

  if (!doc) return null;

  async function handleDownload() {
    if (!doc) return;
    try {
      const res = await workerFetchDocumentBlob({
        token,
        docId: doc.id,
        mode: "download",
        purpose: `${purpose} (download)`,
      });
      const url = URL.createObjectURL(res.blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = res.filename || downloadName || doc.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setPreviewState({
        docId: doc.id,
        objectUrl,
        contentType,
        downloadName,
        error: err instanceof Error ? err.message : "Download failed",
      });
    }
  }

  const isPdf = contentType.includes("pdf") || doc.mimeType.includes("pdf");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${doc.label}`}
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#065664]/20 bg-white shadow-2xl dark:border-white/15 dark:bg-[#0D2126]">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-white/10">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileText className="h-5 w-5 shrink-0 text-[#065664] dark:text-[#27B3BC]" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#1F2D33] dark:text-white">
                {doc.label}
              </p>
              <p className="flex items-center gap-1 truncate text-xs text-[#5B6B73] dark:text-slate-300">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2E9E5B]" />
                {doc.filename} · Private preview logged in audit trail
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#065664] px-3.5 text-xs font-medium text-white hover:bg-[#0A3F44]"
            >
              <Download className="h-4 w-4" />
              Download
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex min-h-[360px] flex-1 items-center justify-center overflow-auto bg-[#F5F8F9] p-4 dark:bg-[#07161A]">
          {loading && (
            <div className="flex items-center gap-2 text-sm text-[#5B6B73] dark:text-slate-300">
              <Loader2 className="h-5 w-5 animate-spin text-[#0D8C93]" />
              Loading private file securely…
            </div>
          )}
          {error && (
            <div className="max-w-md rounded-lg border border-[#C62828]/30 bg-[#C62828]/10 px-4 py-3 text-sm text-[#A01D1D] dark:text-[#FF9E9E]">
              {error}
            </div>
          )}
          {!loading && !error && objectUrl && (
            isPdf ? (
              <iframe
                src={objectUrl}
                title={doc.label}
                className="h-[68vh] w-full rounded-lg border border-slate-200 bg-white dark:border-white/10"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={objectUrl}
                alt={doc.label}
                className="max-h-[68vh] w-auto rounded-lg border border-slate-200 bg-white object-contain shadow-sm dark:border-white/10"
              />
            )
          )}
        </div>
      </div>
    </div>
  );
}
