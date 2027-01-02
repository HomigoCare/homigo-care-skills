"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Languages,
  Loader2,
  LogOut,
  Moon,
  ShieldCheck,
  Stethoscope,
  Sun,
} from "lucide-react";
import {
  isDay2Configured,
  loadDay2Session,
  saveDay2Session,
  supabaseEmailSignIn,
  supabaseEmailSignUp,
  workerFetchJson,
  type Day2Session,
} from "@/lib/day2-api";
import { ProfessionalPanel } from "./ProfessionalPanel";
import { AdminReviewPanel } from "./AdminReviewPanel";

const DEFAULT_POLICY_VERSION = "draft-v1.0";

export function Day2Workspace() {
  const configured = isDay2Configured();
  const [lang, setLang] = useState<"en" | "ur">("en");
  const [dark, setDark] = useState(false);
  const [session, setSession] = useState<Day2Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState<"professional" | "admin">("professional");

  // Auth form
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [intendedCategory, setIntendedCategory] = useState<
    "doctor" | "nurse_degree" | "nurse_diploma"
  >("doctor");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [policyVersion, setPolicyVersion] = useState(DEFAULT_POLICY_VERSION);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const existing = loadDay2Session();
      if (existing) setSession(existing);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!configured) return;
    let active = true;
    workerFetchJson<{ version?: string }>("/api/day2/policies")
      .then((res) => {
        if (active && res.version) setPolicyVersion(res.version);
      })
      .catch(() => {
        // Keep default draft version identifier if Worker is offline
      });
    return () => {
      active = false;
    };
  }, [configured]);

  useEffect(() => {
    if (!session || !configured) return;
    let active = true;
    workerFetchJson<{ user: { isAdmin: boolean } }>("/api/day2/professional/me", {
      token: session.accessToken,
    })
      .then((res) => {
        if (!active) return;
        setIsAdmin(Boolean(res.user?.isAdmin));
        if (res.user?.isAdmin) setActiveTab("admin");
      })
      .catch(() => {
        if (active) setIsAdmin(false);
      });
    return () => {
      active = false;
    };
  }, [session, configured]);

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!configured) return;
    setAuthError(null);
    setAuthMessage(null);

    if (authMode === "signup" && (!termsAccepted || !privacyAccepted)) {
      setAuthError("Please accept both Terms of Service and Privacy Notice to continue.");
      return;
    }

    setAuthBusy(true);
    try {
      if (authMode === "signup") {
        const res = await supabaseEmailSignUp(email.trim(), password);
        if (res.needsEmailConfirmation || !res.session) {
          setAuthMessage(
            "Check your email to confirm your account, then sign in here to save your consent and complete your PMDC/PNC application."
          );
          setAuthMode("signin");
          return;
        }
        // Record immutable Terms & Privacy consent + initial doctor/nurse role via Worker
        await workerFetchJson("/api/day2/onboarding/consent", {
          method: "POST",
          token: res.session.accessToken,
          body: {
            terms_accepted: true,
            privacy_accepted: true,
            policy_version: policyVersion,
            intended_category: intendedCategory,
          },
        });
        saveDay2Session(res.session);
        setSession(res.session);
      } else {
        const loggedIn = await supabaseEmailSignIn(email.trim(), password);
        // If user just confirmed email and hasn't recorded consent yet, allow recording on next action
        if (termsAccepted && privacyAccepted) {
          await workerFetchJson("/api/day2/onboarding/consent", {
            method: "POST",
            token: loggedIn.accessToken,
            body: {
              terms_accepted: true,
              privacy_accepted: true,
              policy_version: policyVersion,
              intended_category: intendedCategory,
            },
          }).catch(() => {});
        }
        saveDay2Session(loggedIn);
        setSession(loggedIn);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setAuthBusy(false);
    }
  }

  function handleSignOut() {
    saveDay2Session(null);
    setSession(null);
    setIsAdmin(false);
    setActiveTab("professional");
  }

  return (
    <div className={dark ? "dark" : ""}>
      <div
        dir={lang === "ur" ? "rtl" : "ltr"}
        className="min-h-screen bg-[#F5F8F9] text-[#1F2D33] transition-colors dark:bg-[#07161A] dark:text-slate-100"
      >
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[#065664]/15 bg-white/95 backdrop-blur dark:border-white/10 dark:bg-[#0A1B20]/95">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-[#065664] hover:bg-[#E6F5F6] dark:border-white/15 dark:text-[#27B3BC] dark:hover:bg-white/10"
                aria-label="Back to main site"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div>
                <p className="text-sm font-bold tracking-tight text-[#065664] dark:text-white">
                  HOMIGO CARE
                </p>
                <p className="text-xs text-[#5B6B73] dark:text-slate-300">
                  {lang === "ur"
                    ? "Day 2 — ڈاکٹرز، نرسز اور ایڈمن ویریفکیشن"
                    : "Day 2 — Professionals (Doctor & Nurse) & Admin Verification"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLang((p) => (p === "en" ? "ur" : "en"))}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium hover:bg-slate-50 dark:border-white/15 dark:hover:bg-white/10"
              >
                <Languages className="h-4 w-4" />
                {lang === "en" ? "اردو" : "EN"}
              </button>
              <button
                type="button"
                onClick={() => setDark((p) => !p)}
                aria-label="Toggle theme"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-50 dark:border-white/15 dark:hover:bg-white/10"
              >
                {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              {session && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#C62828]/30 px-3 text-xs font-medium text-[#A01D1D] hover:bg-[#C62828]/10 dark:text-[#FF9E9E]"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
          {/* Honest Backend Configuration Notice */}
          {!configured && (
            <div className="flex items-start gap-3 rounded-xl border border-[#B7791F]/40 bg-[#B7791F]/10 p-4 text-sm text-[#6F470A] dark:border-[#F6C873]/40 dark:bg-[#B7791F]/15 dark:text-[#F6C873]">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Backend environment variables are not connected yet
                </p>
                <p className="text-xs leading-relaxed">
                  To run live signup, uploads, decryption, and admin approvals, add{" "}
                  <code className="rounded bg-black/10 px-1 py-0.5">NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
                  <code className="rounded bg-black/10 px-1 py-0.5">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and{" "}
                  <code className="rounded bg-black/10 px-1 py-0.5">NEXT_PUBLIC_WORKER_API_URL</code>{" "}
                  to your environment and deploy the Cloudflare Worker + Supabase migrations. No fake accounts or mock approvals are shown here.
                </p>
              </div>
            </div>
          )}

          {!session ? (
            <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-12">
              <div className="space-y-4 md:col-span-5">
                <div className="rounded-xl bg-[#065664] p-6 text-white">
                  <Stethoscope className="h-8 w-8 text-[#27B3BC]" />
                  <h1 className="mt-3 text-xl font-bold leading-snug">
                    {lang === "ur"
                      ? "ڈاکٹر اور نرس ویریفکیشن پورٹل"
                      : "Doctor, Nurse & Admin Portal"}
                  </h1>
                  <p className="mt-2 text-xs leading-relaxed text-[#E6F5F6]">
                    Scope: Professionals (PMDC / PNC) and authorized Admins only. Patient workflows are excluded in Day 2.
                  </p>
                  <ul className="mt-4 space-y-2 text-xs text-[#E6F5F6]">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#27B3BC]" />
                      CNIC stored encrypted only (AES-256-GCM)
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#27B3BC]" />
                      6 private documents checked by server magic bytes
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#27B3BC]" />
                      Every admin view & download recorded in audit log
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#27B3BC]" />
                      Terms & Privacy consent saved with version & timestamp
                    </li>
                  </ul>
                </div>
              </div>

              <div className="md:col-span-7">
                <form
                  onSubmit={handleAuthSubmit}
                  className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0D2126]"
                >
                  <div className="flex gap-2 rounded-lg bg-[#F5F8F9] p-1 dark:bg-[#07161A]">
                    <button
                      type="button"
                      onClick={() => setAuthMode("signup")}
                      className={`min-h-10 flex-1 rounded-md text-xs font-semibold ${
                        authMode === "signup"
                          ? "bg-white text-[#065664] shadow-sm dark:bg-[#0D2126] dark:text-white"
                          : "text-[#5B6B73] dark:text-slate-400"
                      }`}
                    >
                      Professional Sign Up
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthMode("signin")}
                      className={`min-h-10 flex-1 rounded-md text-xs font-semibold ${
                        authMode === "signin"
                          ? "bg-white text-[#065664] shadow-sm dark:bg-[#0D2126] dark:text-white"
                          : "text-[#5B6B73] dark:text-slate-400"
                      }`}
                    >
                      Sign In (Professional / Admin)
                    </button>
                  </div>

                  {authError && (
                    <div className="rounded-lg border border-[#C62828]/30 bg-[#C62828]/10 px-3 py-2 text-xs text-[#A01D1D] dark:text-[#FF9E9E]">
                      {authError}
                    </div>
                  )}
                  {authMessage && (
                    <div className="rounded-lg border border-[#2E9E5B]/30 bg-[#2E9E5B]/10 px-3 py-2 text-xs text-[#1F7040] dark:text-[#7CE0A0]">
                      {authMessage}
                    </div>
                  )}

                  <label className="block space-y-1 text-xs font-medium">
                    <span>Email Address *</span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="doctor@example.com"
                      className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-white/15 dark:bg-[#07161A] dark:text-white"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-medium">
                    <span>Password *</span>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-white/15 dark:bg-[#07161A] dark:text-white"
                    />
                  </label>

                  {authMode === "signup" && (
                    <>
                      <label className="block space-y-1 text-xs font-medium">
                        <span>Applying As *</span>
                        <select
                          value={intendedCategory}
                          onChange={(e) =>
                            setIntendedCategory(
                              e.target.value as "doctor" | "nurse_degree" | "nurse_diploma"
                            )
                          }
                          className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-white/15 dark:bg-[#07161A] dark:text-white"
                        >
                          <option value="doctor">Doctor (PMDC)</option>
                          <option value="nurse_degree">Nurse — Degree BSN / Post-RN (PNC)</option>
                          <option value="nurse_diploma">Nurse — Diploma / LHV / CMW / CNA (PNC)</option>
                        </select>
                      </label>

                      <div className="space-y-2 rounded-lg border border-slate-200 bg-[#F5F8F9] p-3 text-xs dark:border-white/10 dark:bg-[#07161A]">
                        <p className="font-semibold text-[#1F2D33] dark:text-white">
                          Consent Required (Version: <span className="font-mono">{policyVersion}</span>)
                        </p>
                        <p className="text-[11px] text-[#5B6B73] dark:text-slate-400">
                          Draft placeholder — final legal Terms & Privacy wording will be supplied by a qualified lawyer before public launch.
                        </p>
                        <label className="flex cursor-pointer items-start gap-2.5 pt-1">
                          <input
                            type="checkbox"
                            checked={termsAccepted}
                            onChange={(e) => setTermsAccepted(e.target.checked)}
                            className="mt-0.5 h-4 w-4 accent-[#065664]"
                          />
                          <span>
                            I agree to the <strong>Terms of Service</strong> (version {policyVersion}).
                          </span>
                        </label>
                        <label className="flex cursor-pointer items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={privacyAccepted}
                            onChange={(e) => setPrivacyAccepted(e.target.checked)}
                            className="mt-0.5 h-4 w-4 accent-[#065664]"
                          />
                          <span>
                            I agree to the <strong>Privacy Notice</strong> (version {policyVersion}), including encrypted CNIC storage and audited admin review.
                          </span>
                        </label>
                      </div>
                    </>
                  )}

                  <button
                    type="submit"
                    disabled={!configured || authBusy}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#065664] px-5 text-sm font-semibold text-white hover:bg-[#0A3F44] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {authBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                    {authMode === "signup" ? "Create Professional Account" : "Sign In"}
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setActiveTab("professional")}
                  className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold ${
                    activeTab === "professional"
                      ? "bg-[#065664] text-white"
                      : "border border-slate-200 bg-white text-[#1F2D33] dark:border-white/15 dark:bg-[#0D2126] dark:text-slate-200"
                  }`}
                >
                  <Stethoscope className="h-4 w-4" />
                  Professional Application
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("admin")}
                    className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold ${
                      activeTab === "admin"
                        ? "bg-[#FF7D43] text-white"
                        : "border border-slate-200 bg-white text-[#1F2D33] dark:border-white/15 dark:bg-[#0D2126] dark:text-slate-200"
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Admin Review Console
                  </button>
                )}
              </div>

              {activeTab === "admin" && isAdmin ? (
                <AdminReviewPanel token={session.accessToken} lang={lang} />
              ) : (
                <ProfessionalPanel
                  token={session.accessToken}
                  lang={lang}
                  defaultCategory={intendedCategory}
                />
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
