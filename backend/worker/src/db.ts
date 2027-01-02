import type { Env } from "./auth.ts";

export interface AuditLogInput {
  actorUserId: string | null;
  actorRole: string;
  action: string;
  targetTable: string;
  targetId?: string | null;
  purpose?: string | null;
  outcome: "allowed" | "denied" | "rejected_file" | "error";
  requestIpHash?: string | null;
  metadata?: Record<string, unknown>;
}

function serviceHeaders(env: Env, extra?: Record<string, string>): Record<string, string> {
  return {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

export async function writeAuditLog(env: Env, entry: AuditLogInput): Promise<void> {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/audit_logs`, {
    method: "POST",
    headers: serviceHeaders(env, { Prefer: "return=minimal" }),
    body: JSON.stringify({
      actor_user_id: entry.actorUserId,
      actor_role: entry.actorRole,
      action: entry.action,
      target_table: entry.targetTable,
      target_id: entry.targetId ?? null,
      purpose: entry.purpose ?? null,
      outcome: entry.outcome,
      request_ip_hash: entry.requestIpHash ?? null,
      metadata: entry.metadata ?? {},
    }),
  });

  if (!res.ok) {
    throw new Error(`Audit log write failed with status ${res.status}`);
  }
}

export async function supabaseServiceGet<T>(
  env: Env,
  tableOrView: string,
  query: URLSearchParams
): Promise<T[]> {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/${tableOrView}?${query.toString()}`, {
    method: "GET",
    headers: serviceHeaders(env),
  });
  if (!res.ok) {
    throw new Error(`Database read failed for ${tableOrView} (${res.status})`);
  }
  return (await res.json()) as T[];
}

export async function supabaseServiceInsert<T>(
  env: Env,
  table: string,
  payload: Record<string, unknown>,
  upsertOnConflict?: string
): Promise<T[]> {
  const url = upsertOnConflict
    ? `${env.SUPABASE_URL}/rest/v1/${table}?on_conflict=${encodeURIComponent(upsertOnConflict)}`
    : `${env.SUPABASE_URL}/rest/v1/${table}`;

  const prefer = upsertOnConflict
    ? "return=representation,resolution=merge-duplicates"
    : "return=representation";

  const res = await fetch(url, {
    method: "POST",
    headers: serviceHeaders(env, { Prefer: prefer }),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Database write failed for ${table} (${res.status})`);
  }
  return (await res.json()) as T[];
}

export async function supabaseServicePatch<T>(
  env: Env,
  table: string,
  matchQuery: URLSearchParams,
  payload: Record<string, unknown>
): Promise<T[]> {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/${table}?${matchQuery.toString()}`, {
    method: "PATCH",
    headers: serviceHeaders(env, { Prefer: "return=representation" }),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Database update failed for ${table} (${res.status})`);
  }
  return (await res.json()) as T[];
}
