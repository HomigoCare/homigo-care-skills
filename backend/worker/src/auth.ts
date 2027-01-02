export interface R2ObjectBodyLike {
  arrayBuffer(): Promise<ArrayBuffer>;
  readonly body: ReadableStream<Uint8Array>;
}

export interface R2BucketLike {
  put(
    key: string,
    value: Uint8Array | ArrayBuffer | ReadableStream,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<unknown>;
  get(key: string): Promise<R2ObjectBodyLike | null>;
  delete(key: string): Promise<void>;
}

export interface Env {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  CNIC_ENCRYPTION_KEY_BASE64: string;
  CNIC_HMAC_KEY_BASE64: string;
  ALLOWED_ORIGIN: string;
  MAX_UPLOAD_BYTES?: string;
  PRIVATE_FILES_BUCKET: R2BucketLike;
}

export interface AuthUser {
  id: string;
  email: string | null;
  roles: string[];
  isAdmin: boolean;
}

export function buildCorsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get("Origin") ?? "";
  const allowedOrigins = env.ALLOWED_ORIGIN.split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  const headers: Record<string, string> = {
    Vary: "Origin",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
    "Access-Control-Allow-Headers": "Authorization,Content-Type,X-Access-Purpose",
    "Access-Control-Expose-Headers": "Content-Disposition,X-Audit-Logged",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  };

  if (origin && allowedOrigins.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }

  return headers;
}

export function jsonResponse(
  body: unknown,
  status: number,
  corsHeaders: Record<string, string>,
  sensitive = false
): Response {
  const headers: Record<string, string> = {
    "Content-Type": "application/json; charset=utf-8",
    ...corsHeaders,
  };
  if (sensitive) {
    headers["Cache-Control"] = "private, no-store";
    headers["Pragma"] = "no-cache";
  }
  return new Response(JSON.stringify(body), { status, headers });
}

export async function hashIpForAudit(request: Request): Promise<string | null> {
  const ip = request.headers.get("CF-Connecting-IP");
  if (!ip) return null;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 24);
}

/**
 * Verifies the caller's Bearer JWT with Supabase Auth and loads authoritative
 * roles from public.user_roles (never trusts client user_metadata).
 */
export async function authenticateRequest(
  request: Request,
  env: Env
): Promise<AuthUser | null> {
  const authHeader = request.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (token.length < 20) return null;

  const userRes = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    method: "GET",
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
    },
  });

  if (!userRes.ok) return null;
  const userData = (await userRes.json()) as { id?: string; email?: string | null };
  if (!userData.id) return null;

  const roleParams = new URLSearchParams({
    select: "role",
    user_id: `eq.${userData.id}`,
    is_active: "eq.true",
  });

  const rolesRes = await fetch(`${env.SUPABASE_URL}/rest/v1/user_roles?${roleParams.toString()}`, {
    method: "GET",
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    },
  });

  if (!rolesRes.ok) return null;
  const roleRows = (await rolesRes.json()) as Array<{ role: string }>;
  const roles = roleRows.map((r) => r.role);
  const isAdmin = roles.includes("admin") || roles.includes("super_admin");

  return {
    id: userData.id,
    email: userData.email ?? null,
    roles,
    isAdmin,
  };
}
