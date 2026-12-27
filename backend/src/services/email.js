/**
 * Transactional email delivery for password resets.
 * Uses the Resend HTTP API when RESEND_API_KEY and EMAIL_FROM are configured.
 * Falls back to a safe console notice in non-production environments.
 */
export async function sendPasswordResetEmail({ to, username, resetUrl }) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (!apiKey || !from) {
    if (process.env.NODE_ENV !== "production") {
      console.log(
        `[Huddle Email - Dev Preview] Password reset link for @${username} (${to}): ${resetUrl}`,
      );
      return { delivered: false, mode: "dev-console" };
    }
    console.warn(
      "[Huddle Email] RESEND_API_KEY or EMAIL_FROM is not configured; password reset email was not sent.",
    );
    return { delivered: false, mode: "unconfigured" };
  }

  const subject = "Reset your Huddle password";
  const text = [
    `Hi @${username},`,
    "",
    "We received a request to reset your Huddle password.",
    `Open this link within 30 minutes to choose a new password:\n${resetUrl}`,
    "",
    "If you did not request this, you can safely ignore this email.",
    "",
    "— The Huddle Team",
  ].join("\n");

  const safeUsername = escapeHtml(username);
  const safeUrl = escapeHtml(resetUrl);

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 520px; margin: 0 auto; padding: 28px 24px; color: #111827; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px;">
      <div style="font-size: 24px; font-weight: 800; letter-spacing: -0.03em; margin-bottom: 18px;">
        Huddle<span style="color: #2563EB;">.</span>
      </div>
      <h1 style="font-size: 20px; margin: 0 0 12px;">Reset your password</h1>
      <p style="font-size: 14px; line-height: 1.6; color: #374151; margin: 0 0 20px;">
        Hi <strong>@${safeUsername}</strong>, we received a request to reset the password for your Huddle account. This link expires in 30 minutes.
      </p>
      <a href="${safeUrl}" style="display: inline-block; background: #2563EB; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 11px 22px; border-radius: 8px; margin-bottom: 20px;">
        Reset password
      </a>
      <p style="font-size: 12px; line-height: 1.5; color: #6b7280; margin: 0 0 8px;">
        Or copy and paste this URL into your browser:<br />
        <a href="${safeUrl}" style="color: #2563EB; word-break: break-all;">${safeUrl}</a>
      </p>
      <p style="font-size: 12px; color: #6b7280; margin: 16px 0 0;">
        If you didn't request this, you can safely ignore this email.
      </p>
    </div>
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
    return { delivered: false, mode: "provider-error" };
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
