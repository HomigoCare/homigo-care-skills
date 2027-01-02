/**
 * Brevo transactional email adapter (server-side ONLY — BREVO_API_KEY never in browser).
 * Privacy rule: NEVER include CNIC numbers, passwords, or medical details in emails.
 */
import type { ExtendedEnv } from "./config.ts";
import { getReadinessSummary } from "./config.ts";

export interface EmailSendResult {
  sent: boolean;
  skipped: boolean;
  reason?: string;
  messageId?: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function buildApplicationStatusEmail(params: {
  recipientName: string;
  status: "approved" | "changes_requested" | "rejected";
  note?: string | null;
  lang?: "en" | "ur";
}): { subject: string; textContent: string; htmlContent: string } {
  const safeName = escapeHtml(params.recipientName || "Healthcare Professional");
  const safeNote = params.note ? escapeHtml(params.note.slice(0, 400)) : "";

  if (params.status === "approved") {
    return {
      subject: "HOMIGO CARE — Your Professional Application Is Approved",
      textContent: `Assalam-o-Alaikum ${params.recipientName}, your HOMIGO CARE professional application has been verified and approved. Sign in to view your active status.`,
      htmlContent: `<div style="font-family:Inter,Arial,sans-serif;color:#1F2D33;line-height:1.6;">
        <h2 style="color:#065664;margin:0 0 12px;">HOMIGO CARE</h2>
        <p>Assalam-o-Alaikum ${safeName},</p>
        <p>Your professional application has been <strong>approved</strong> by our verification team.</p>
        ${safeNote ? `<p><strong>Reviewer note:</strong> ${safeNote}</p>` : ""}
        <p>Please sign in to your HOMIGO CARE workspace for next steps.</p>
      </div>`,
    };
  }

  if (params.status === "changes_requested") {
    return {
      subject: "HOMIGO CARE — Action Needed: Please Re-upload Requested Documents",
      textContent: `Assalam-o-Alaikum ${params.recipientName}, our verification team requested updated documents for your HOMIGO CARE application.${params.note ? ` Note: ${params.note}` : ""}`,
      htmlContent: `<div style="font-family:Inter,Arial,sans-serif;color:#1F2D33;line-height:1.6;">
        <h2 style="color:#065664;margin:0 0 12px;">HOMIGO CARE</h2>
        <p>Assalam-o-Alaikum ${safeName},</p>
        <p>Our verification team reviewed your application and needs updated documents before approval.</p>
        ${safeNote ? `<p><strong>Details:</strong> ${safeNote}</p>` : ""}
        <p>Please sign in to your portal to upload the requested files.</p>
      </div>`,
    };
  }

  return {
    subject: "HOMIGO CARE — Update on Your Professional Application",
    textContent: `Assalam-o-Alaikum ${params.recipientName}, your HOMIGO CARE application was not approved at this time.${params.note ? ` Reason: ${params.note}` : ""}`,
    htmlContent: `<div style="font-family:Inter,Arial,sans-serif;color:#1F2D33;line-height:1.6;">
      <h2 style="color:#065664;margin:0 0 12px;">HOMIGO CARE</h2>
      <p>Assalam-o-Alaikum ${safeName},</p>
      <p>We were unable to approve your professional application at this time.</p>
      ${safeNote ? `<p><strong>Reason:</strong> ${safeNote}</p>` : ""}
      <p>You may sign in to view the decision details or contact support to appeal.</p>
    </div>`,
  };
}

export function buildFeeStatusEmail(params: {
  recipientName: string;
  status: "verified" | "rejected";
  amountPkr?: number | null;
  note?: string | null;
}): { subject: string; textContent: string; htmlContent: string } {
  const safeName = escapeHtml(params.recipientName || "Applicant");
  const safeNote = params.note ? escapeHtml(params.note.slice(0, 300)) : "";
  const amtText = params.amountPkr ? `PKR ${params.amountPkr.toLocaleString()}` : "your fee submission";

  if (params.status === "verified") {
    return {
      subject: "HOMIGO CARE — Registration Fee Receipt Verified",
      textContent: `Assalam-o-Alaikum ${params.recipientName}, we have verified ${amtText}.`,
      htmlContent: `<div style="font-family:Inter,Arial,sans-serif;color:#1F2D33;line-height:1.6;">
        <h2 style="color:#065664;margin:0 0 12px;">HOMIGO CARE</h2>
        <p>Assalam-o-Alaikum ${safeName},</p>
        <p>Your registration fee proof (${escapeHtml(amtText)}) has been <strong>verified</strong>.</p>
      </div>`,
    };
  }

  return {
    subject: "HOMIGO CARE — Registration Fee Receipt Needs Attention",
    textContent: `Assalam-o-Alaikum ${params.recipientName}, your registration fee receipt (${amtText}) could not be verified.${params.note ? ` Reason: ${params.note}` : ""}`,
    htmlContent: `<div style="font-family:Inter,Arial,sans-serif;color:#1F2D33;line-height:1.6;">
      <h2 style="color:#065664;margin:0 0 12px;">HOMIGO CARE</h2>
      <p>Assalam-o-Alaikum ${safeName},</p>
      <p>Your registration fee receipt (${escapeHtml(amtText)}) was <strong>rejected</strong>.</p>
      ${safeNote ? `<p><strong>Reason:</strong> ${safeNote}</p>` : ""}
      <p>Please sign in and upload a clear receipt with matching transaction details.</p>
    </div>`,
  };
}

export async function sendBrevoEmail(
  env: ExtendedEnv,
  params: {
    toEmail: string;
    toName: string;
    subject: string;
    textContent: string;
    htmlContent: string;
  }
): Promise<EmailSendResult> {
  const ready = getReadinessSummary(env);
  if (!ready.brevoEmailConfigured || !env.BREVO_API_KEY || !env.BREVO_SENDER_EMAIL) {
    return { sent: false, skipped: true, reason: "Brevo is not configured yet" };
  }

  const trimmedEmail = params.toEmail.trim();
  if (!trimmedEmail || !trimmedEmail.includes("@") || trimmedEmail.endsWith(".invalid")) {
    return { sent: false, skipped: true, reason: "Recipient email missing or synthetic test domain" };
  }

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": env.BREVO_API_KEY,
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: {
          name: env.BREVO_SENDER_NAME?.trim() || "HOMIGO CARE",
          email: env.BREVO_SENDER_EMAIL.trim(),
        },
        to: [{ email: trimmedEmail, name: params.toName.trim().slice(0, 80) || "User" }],
        subject: params.subject,
        textContent: params.textContent,
        htmlContent: params.htmlContent,
      }),
    });

    if (!res.ok) {
      return { sent: false, skipped: false, reason: `Brevo API error (${res.status})` };
    }

    const data = (await res.json().catch(() => ({}))) as { messageId?: string };
    return { sent: true, skipped: false, messageId: data.messageId };
  } catch {
    return { sent: false, skipped: false, reason: "Network error reaching Brevo API" };
  }
}
