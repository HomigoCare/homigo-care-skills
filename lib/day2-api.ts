/**
 * Real client API wrapper for Day 2 (Supabase Auth + Cloudflare Worker API).
 * ZERO mock data, ZERO hardcoded keys, ZERO secrets in client code.
 */

export const DAY2_ENV = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  workerApiUrl: (process.env.NEXT_PUBLIC_WORKER_API_URL ?? "").replace(/\/$/, ""),
};

export function isDay2Configured(): boolean {
  return Boolean(
    DAY2_ENV.supabaseUrl &&
      DAY2_ENV.supabaseAnonKey &&
      DAY2_ENV.workerApiUrl &&
      !DAY2_ENV.supabaseUrl.includes("YOUR_PROJECT_REF")
  );
}

export interface Day2Session {
  accessToken: string;
  email: string;
  userId: string;
}

const SESSION_KEY = "homigo_day2_session_v1";

export function loadDay2Session(): Day2Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Day2Session;
    return parsed?.accessToken && parsed?.userId ? parsed : null;
  } catch {
    return null;
  }
}

export function saveDay2Session(session: Day2Session | null): void {
  if (typeof window === "undefined") return;
  if (!session) {
    window.sessionStorage.removeItem(SESSION_KEY);
    return;
  }
  window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export async function supabaseEmailSignUp(email: string, password: string): Promise<{
  session: Day2Session | null;
  needsEmailConfirmation: boolean;
}> {
  const res = await fetch(`${DAY2_ENV.supabaseUrl}/auth/v1/signup`, {
    method: "POST",
    headers: {
      apikey: DAY2_ENV.supabaseAnonKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    user?: { id?: string; email?: string };
    msg?: string;
    error_description?: string;
    message?: string;
  };

  if (!res.ok) {
    throw new Error(data.error_description || data.msg || data.message || "Sign up failed");
  }

  if (data.access_token && data.user?.id) {
    return {
      session: {
        accessToken: data.access_token,
        userId: data.user.id,
        email: data.user.email ?? email,
      },
      needsEmailConfirmation: false,
    };
  }

  return { session: null, needsEmailConfirmation: true };
}

export async function supabaseEmailSignIn(email: string, password: string): Promise<Day2Session> {
  const res = await fetch(`${DAY2_ENV.supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: {
      apikey: DAY2_ENV.supabaseAnonKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    user?: { id?: string; email?: string };
    error_description?: string;
    msg?: string;
  };

  if (!res.ok || !data.access_token || !data.user?.id) {
    throw new Error(data.error_description || data.msg || "Invalid email or password");
  }

  return {
    accessToken: data.access_token,
    userId: data.user.id,
    email: data.user.email ?? email,
  };
}

export async function workerFetchJson<T>(
  path: string,
  options: {
    method?: string;
    token?: string;
    body?: unknown;
    purpose?: string;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.purpose) headers["X-Access-Purpose"] = options.purpose;
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(`${DAY2_ENV.workerApiUrl}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function workerUploadDocument(params: {
  token: string;
  category: string;
  file: File;
}): Promise<{
  document: {
    id: string;
    category: string;
    status: string;
    verified_mime_type: string;
    verified_size_bytes: number;
  };
}> {
  const form = new FormData();
  form.append("category", params.category);
  form.append("file", params.file);

  const res = await fetch(`${DAY2_ENV.workerApiUrl}/api/files/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${params.token}` },
    body: form,
  });

  const data = (await res.json().catch(() => ({}))) as {
    document?: {
      id: string;
      category: string;
      status: string;
      verified_mime_type: string;
      verified_size_bytes: number;
    };
    error?: string;
  };
  if (!res.ok || !data.document) {
    throw new Error(data.error || `Upload failed (${res.status})`);
  }
  return { document: data.document };
}

export async function workerFetchDocumentBlob(params: {
  token: string;
  docId: string;
  mode: "preview" | "download";
  purpose: string;
}): Promise<{ blob: Blob; contentType: string; filename: string }> {
  const res = await fetch(
    `${DAY2_ENV.workerApiUrl}/api/files/${params.docId}?mode=${params.mode}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${params.token}`,
        "X-Access-Purpose": params.purpose,
      },
    }
  );
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || `Document fetch failed (${res.status})`);
  }
  const contentType = res.headers.get("Content-Type") ?? "application/octet-stream";
  const disp = res.headers.get("Content-Disposition") ?? "";
  const match = disp.match(/filename="([^"]+)"/i);
  const filename = match?.[1] ?? `document-${params.docId}`;
  const blob = await res.blob();
  return { blob, contentType, filename };
}

export const DOC_LABELS: Record<string, { en: string; ur: string }> = {
  cnic_front: { en: "CNIC Front", ur: "شناختی کارڈ فرنٹ" },
  cnic_back: { en: "CNIC Back", ur: "شناختی کارڈ بیک" },
  license_cert: { en: "PMDC / PNC License", ur: "PMDC / PNC لائسنس" },
  cv: { en: "CV / Resume", ur: "سی وی / ریزیومے" },
  certificate: { en: "Certificates", ur: "سرٹیفکیٹس" },
  registration_fee_receipt: { en: "Registration Fee Receipt", ur: "رجسٹریشن فیس رسید" },
};

export const REQUIRED_DOCS = [
  "cnic_front",
  "cnic_back",
  "license_cert",
  "cv",
  "certificate",
  "registration_fee_receipt",
] as const;

export function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function statusColorClass(status?: string | null): string {
  switch (status) {
    case "approved":
    case "verified":
      return "bg-[#2E9E5B]/15 text-[#1F7040] dark:text-[#7CE0A0] border-[#2E9E5B]/30";
    case "rejected":
      return "bg-[#C62828]/15 text-[#A01D1D] dark:text-[#FF9E9E] border-[#C62828]/30";
    case "changes_requested":
      return "bg-[#B7791F]/15 text-[#8A5A12] dark:text-[#F6C873] border-[#B7791F]/30";
    case "submitted":
    case "under_review":
      return "bg-[#0D8C93]/15 text-[#065664] dark:text-[#6EE2EA] border-[#0D8C93]/30";
    default:
      return "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-400/30";
  }
}
