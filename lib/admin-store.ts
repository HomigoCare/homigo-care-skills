'use client';

import type { LocalUser } from './auth-core';
import { getUsers, updateUser } from './local-store';
import { getAllBookings } from './patient-store';
import type { PaymentStatus, PaymentSubmission, ProviderProfile, VerificationStatus } from './provider-core';
import { getAllProviderProfiles, saveProviderProfile } from './provider-store';
import {
  buildSafeExportSnapshot,
  DEFAULT_FEE_CONFIG,
  DEFAULT_POLICIES,
  type AuditEntry,
  type FeeConfig,
  type PolicyEntry,
} from './admin-core';

const KEYS = {
  feeConfig: 'homigo_next_fee_config_v1',
  policies: 'homigo_next_policies_v1',
  audit: 'homigo_next_audit_v1',
  payments: 'homigo_next_payments_v1',
};

let auditSeq = 0;

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function getFeeConfig(): FeeConfig {
  const saved = read<Partial<FeeConfig> | null>(KEYS.feeConfig, null);
  return saved ? { ...DEFAULT_FEE_CONFIG, ...saved } : { ...DEFAULT_FEE_CONFIG };
}

export function saveFeeConfig(cfg: FeeConfig): FeeConfig {
  const next: FeeConfig = { ...cfg, updatedAt: new Date().toISOString() };
  write(KEYS.feeConfig, next);
  return next;
}

export function getPolicies(): PolicyEntry[] {
  const saved = read<PolicyEntry[] | null>(KEYS.policies, null);
  if (!Array.isArray(saved) || saved.length === 0) return DEFAULT_POLICIES.map((p) => ({ ...p }));
  return DEFAULT_POLICIES.map((def) => {
    const match = saved.find((s) => s.key === def.key);
    return match ? { ...def, ...match } : { ...def };
  });
}

export function savePolicies(list: PolicyEntry[]): PolicyEntry[] {
  write(KEYS.policies, list);
  return list;
}

export function resetPolicies(): PolicyEntry[] {
  const fresh = DEFAULT_POLICIES.map((p) => ({ ...p, updatedAt: '' }));
  write(KEYS.policies, fresh);
  return fresh;
}

export function getAuditLog(): AuditEntry[] {
  const list = read<AuditEntry[]>(KEYS.audit, []);
  return Array.isArray(list) ? list : [];
}

export function appendAudit(entry: Omit<AuditEntry, 'id' | 'createdAt'>): AuditEntry {
  auditSeq += 1;
  const full: AuditEntry = {
    ...entry,
    id: `aud_${Date.now()}_${auditSeq}`,
    createdAt: new Date().toISOString(),
  };
  const list = getAuditLog();
  list.unshift(full);
  write(KEYS.audit, list.slice(0, 120));
  return full;
}

export function getAllPayments(): PaymentSubmission[] {
  const list = read<PaymentSubmission[]>(KEYS.payments, []);
  return Array.isArray(list)
    ? [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];
}

export function reviewPaymentSubmission(
  paymentId: string,
  status: PaymentStatus,
  actor: Pick<LocalUser, 'id' | 'name'>,
): PaymentSubmission | null {
  const list = read<PaymentSubmission[]>(KEYS.payments, []);
  if (!Array.isArray(list)) return null;
  const idx = list.findIndex((p) => p.id === paymentId);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], status };
  write(KEYS.payments, list);
  appendAudit({
    actorId: actor.id,
    actorName: actor.name,
    action: status === 'verified' ? 'payment_verified' : 'payment_rejected',
    target: `${list[idx].providerName} (${list[idx].transactionId})`,
    detail: `PKR ${list[idx].amountPkr}`,
  });
  return list[idx];
}

export function reviewProviderAccount(
  providerUser: LocalUser,
  decision: VerificationStatus,
  actor: Pick<LocalUser, 'id' | 'name'>,
): void {
  const userStatus = decision === 'verified' ? 'active' : 'pending';
  updateUser(providerUser.id, { status: userStatus });
  const profiles = getAllProviderProfiles();
  const existing: ProviderProfile | undefined = profiles[providerUser.id];
  if (existing) {
    saveProviderProfile({ ...existing, verificationStatus: decision });
  }
  appendAudit({
    actorId: actor.id,
    actorName: actor.name,
    action: decision === 'verified' ? 'provider_approved' : 'provider_rejected',
    target: providerUser.name,
    detail: `${providerUser.role} · ${providerUser.city}`,
  });
}

export function exportSafeBackupJson(): string {
  const snap = buildSafeExportSnapshot({
    users: getUsers(),
    providers: getAllProviderProfiles(),
    payments: getAllPayments(),
    bookings: getAllBookings(),
    feeConfig: getFeeConfig(),
    policies: getPolicies(),
    audit: getAuditLog(),
  });
  return JSON.stringify(snap, null, 2);
}
