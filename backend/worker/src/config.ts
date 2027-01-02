/**
 * Clean Phase 1 configuration & safe readiness diagnostics.
 * NEVER returns secret values — only boolean readiness flags.
 */
import type { Env } from "./auth.ts";

export interface ExtendedEnv extends Env {
  BREVO_API_KEY?: string;
  BREVO_SENDER_EMAIL?: string;
  BREVO_SENDER_NAME?: string;
}

export interface ReadinessSummary {
  supabaseUrlConfigured: boolean;
  supabaseKeysConfigured: boolean;
  r2BucketBound: boolean;
  cnicEncryptionKeysConfigured: boolean;
  allowedOriginConfigured: boolean;
  brevoEmailConfigured: boolean;
}

function isRealValue(value?: string): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (trimmed.length < 4) return false;
  if (trimmed.includes("YOUR_PROJECT_REF") || trimmed.startsWith("replace_with_")) {
    return false;
  }
  return true;
}

export function getReadinessSummary(env: ExtendedEnv): ReadinessSummary {
  return {
    supabaseUrlConfigured:
      isRealValue(env.SUPABASE_URL) && env.SUPABASE_URL.startsWith("https://"),
    supabaseKeysConfigured:
      isRealValue(env.SUPABASE_ANON_KEY) && isRealValue(env.SUPABASE_SERVICE_ROLE_KEY),
    r2BucketBound: Boolean(env.PRIVATE_FILES_BUCKET),
    cnicEncryptionKeysConfigured:
      isRealValue(env.CNIC_ENCRYPTION_KEY_BASE64) && isRealValue(env.CNIC_HMAC_KEY_BASE64),
    allowedOriginConfigured: isRealValue(env.ALLOWED_ORIGIN),
    brevoEmailConfigured:
      isRealValue(env.BREVO_API_KEY) &&
      isRealValue(env.BREVO_SENDER_EMAIL) &&
      String(env.BREVO_SENDER_EMAIL).includes("@"),
  };
}
