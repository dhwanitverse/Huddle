/**
 * Transactional email delivery for Huddle using the Resend HTTP API.
 * Requires RESEND_API_KEY and EMAIL_FROM in environment variables.
 * Uses built-in fetch (Node 22+) with zero extra dependencies and works
 * on hosts where outbound SMTP ports are restricted (e.g. Render free tier).
 */
export async function sendPasswordResetEmail({ to, username, resetUrl }) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (!apiKey || !from) {
    throw Object.assign(
      new Error(
        "Email service is not configured. Set RESEND_API_KEY and EMAIL_FROM in backend/.env.",
      ),
      { status: 503, code: "EMAIL_NOT_CONFIGURED" },
    );
  }

  const subject = "Reset your Huddle password";
  const text = [
    `Hi @${username},`,
    "",
    "We received a request to reset your Huddle password.",
    `Open this link within 15 minutes to choose a new password:\n${resetUrl}`,
    "",
    "This link can only be used once. After you reset your password, all existing login sessions will be signed out.",
    "",
    "If you did not request this, you can safely ignore this email.",
    "",
    "— The Huddle Team",
  ].join("\n");

  const safeUsername = escapeHtml(username);
  const safeUrl = escapeHtml(resetUrl);

  const html = `
<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:24px 12px;background:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:14px;overflow:hidden;">
      <tr>
        <td style="padding:28px 28px 8px;">
          <div style="font-size:26px;font-weight:800;letter-spacing:-0.03em;color:#0f172a;">
            Huddle<span style="color:#2563EB;">.</span>
          </div>
        </td>
      </tr>
      <tr>
        <td style="padding:12px 28px 28px;">
          <h1 style="font-size:21px;font-weight:700;margin:0 0 12px;color:#0f172a;">
            Reset your password
          </h1>
          <p style="font-size:14px;line-height:1.6;color:#374151;margin:0 0 22px;">
            Hi <strong>@${safeUsername}</strong>, we received a request to reset the password for your Huddle account. For your security, this link expires in <strong>15 minutes</strong> and can only be used once.
          </p>
          <a href="${safeUrl}" style="display:inline-block;background:#2563EB;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 24px;border-radius:10px;margin-bottom:22px;">
            Reset password
          </a>
          <p style="font-size:12px;line-height:1.55;color:#6b7280;margin:0 0 12px;">
            Button not working? Copy and paste this URL into your browser:<br />
            <a href="${safeUrl}" style="color:#2563EB;word-break:break-all;">${safeUrl}</a>
          </p>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0 14px;" />
          <p style="font-size:12px;line-height:1.5;color:#6b7280;margin:0;">
            If you didn&apos;t request a password reset, you can safely ignore this email — your password will remain unchanged.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>
  `.trim();

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    console.error(
      `[Huddle Email] Resend API error (${response.status}):`,
      body.slice(0, 300),
    );
    throw Object.assign(
      new Error("Unable to send reset email right now. Please try again later."),
      { status: 502, code: "EMAIL_DELIVERY_FAILED" },
    );
  }

  return { delivered: true, mode: "resend" };
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
