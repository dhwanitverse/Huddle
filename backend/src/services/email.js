/**
 * Transactional email delivery for Huddle using the Brevo HTTP API.
 * Requires BREVO_API_KEY and BREVO_SENDER_EMAIL (or EMAIL_FROM) in env.
 * Uses built-in fetch (Node 22+) with zero extra dependencies and works
 * on hosts where outbound SMTP ports are restricted (e.g. Render free tier).
 */
function parseSender() {
  const explicitEmail = process.env.BREVO_SENDER_EMAIL?.trim();
  const explicitName = process.env.BREVO_SENDER_NAME?.trim();
  if (explicitEmail) {
    return { email: explicitEmail, name: explicitName || "Huddle" };
  }

  const rawFrom = process.env.EMAIL_FROM?.trim();
  if (!rawFrom) return null;

  const angleMatch = rawFrom.match(/^(.*?)\s*<([^>]+)>$/);
  if (angleMatch) {
    return {
      name: angleMatch[1].trim() || "Huddle",
      email: angleMatch[2].trim(),
    };
  }
  return { name: "Huddle", email: rawFrom };
}

async function sendBrevoEmail({ to, name, subject, textContent, htmlContent }) {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const sender = parseSender();

  if (!apiKey || !sender?.email) {
    throw Object.assign(
      new Error(
        "Email service is not configured. Set BREVO_API_KEY and BREVO_SENDER_EMAIL in backend/.env.",
      ),
      { status: 503, code: "EMAIL_NOT_CONFIGURED" },
    );
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      accept: "application/json",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to, name: name || to }],
      subject,
      textContent,
      htmlContent,
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    console.error(
      `[Huddle Email] Brevo API error (${response.status}):`,
      body.slice(0, 300),
    );
    throw Object.assign(
      new Error("Unable to send email right now. Please try again later."),
      { status: 502, code: "EMAIL_DELIVERY_FAILED" },
    );
  }

  return { delivered: true, mode: "brevo" };
}

function brandLogoMarkup() {
  return `
    <table role="presentation" align="center" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto;border-collapse:collapse;">
      <tr>
        <td width="38" height="38" align="center" valign="middle" style="width:38px;height:38px;background:#0A0C10;border-radius:11px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:19px;font-weight:800;letter-spacing:-0.05em;color:#FFFFFF;line-height:38px;">
          H<span style="color:#4563FF;">.</span>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding-top:10px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:12px;font-weight:800;letter-spacing:0.22em;color:#0A0C10;text-transform:uppercase;">
          HUDDLE<span style="color:#3454F5;">.</span>
        </td>
      </tr>
    </table>
  `.trim();
}

function emailShell({ preheader, title, bodyHtml, footerNote }) {
  const year = new Date().getFullYear();
  return `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:40px 16px;background:#F4F4F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111113;-webkit-font-smoothing:antialiased;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:480px;margin:0 auto;background:#FFFFFF;border:1px solid #E4E4E7;border-radius:20px;border-collapse:separate;">
      <tr>
        <td align="center" style="padding:36px 32px 16px;">
          ${brandLogoMarkup()}
        </td>
      </tr>
      <tr>
        <td style="padding:12px 36px 36px;text-align:center;">
          ${bodyHtml}
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:20px 32px 26px;border-top:1px solid #F1F1F3;font-size:11.5px;line-height:1.6;color:#71717A;">
          ${footerNote}<br />
          &copy; ${year} Huddle &middot; Made for real conversations.
        </td>
      </tr>
    </table>
  </body>
</html>
  `.trim();
}

export async function sendPasswordResetEmail({ to, username, resetUrl }) {
  const subject = "Reset your Huddle password";
  const textContent = [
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

  const htmlContent = emailShell({
    preheader: "Reset your Huddle password. This single-use link expires in 15 minutes.",
    title: "Reset your Huddle password",
    bodyHtml: `
      <h1 style="margin:0 0 10px;font-size:24px;font-weight:750;line-height:1.2;letter-spacing:-0.03em;color:#0A0C10;">
        Reset your password
      </h1>
      <p style="margin:0 0 26px;font-size:14.5px;line-height:1.65;color:#52525B;">
        Hi <strong style="color:#0A0C10;">@${safeUsername}</strong>, tap below to choose a new password. This link expires in <strong style="color:#0A0C10;">15 minutes</strong> and works once.
      </p>
      <table role="presentation" align="center" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto 24px;">
        <tr>
          <td style="border-radius:999px;background:#3454F5;">
            <a href="${safeUrl}" style="display:inline-block;padding:13px 32px;font-size:14.5px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:999px;">
              Reset password
            </a>
          </td>
        </tr>
      </table>
      <p style="margin:0 0 6px;font-size:11.5px;color:#71717A;">
        Or paste this link into your browser:
      </p>
      <p style="margin:0;font-size:11.5px;line-height:1.5;word-break:break-all;">
        <a href="${safeUrl}" style="color:#3454F5;text-decoration:none;">${safeUrl}</a>
      </p>
    `,
    footerNote: "Didn't request this? You can safely ignore this email — your password stays unchanged.",
  });

  return sendBrevoEmail({ to, name: username, subject, textContent, htmlContent });
}

export async function sendWelcomeEmail({ to, username, displayName }) {
  const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(
    /\/$/,
    "",
  );
  const feedUrl = `${clientUrl}/feed`;
  const profileUrl = `${clientUrl}/profile`;
  const greetingName = displayName?.trim() || `@${username}`;

  const subject = "Welcome to Huddle";
  const textContent = [
    `Welcome to Huddle, ${greetingName}!`,
    "",
    `Your account (@${username}) is ready. We're glad you're here.`,
    "",
    "Open your feed: " + feedUrl,
    "Customize your profile: " + profileUrl,
    "",
    "— The Huddle Team",
  ].join("\n");

  const safeGreeting = escapeHtml(greetingName);
  const safeUsername = escapeHtml(username);
  const safeFeedUrl = escapeHtml(feedUrl);
  const safeProfileUrl = escapeHtml(profileUrl);

  const htmlContent = emailShell({
    preheader: `Welcome to Huddle, ${greetingName}. Your space @${username} is ready.`,
    title: "Welcome to Huddle",
    bodyHtml: `
      <h1 style="margin:0 0 10px;font-size:26px;font-weight:750;line-height:1.18;letter-spacing:-0.035em;color:#0A0C10;">
        Hey ${safeGreeting},<br />welcome in.
      </h1>
      <p style="margin:0 0 28px;font-size:14.5px;line-height:1.65;color:#52525B;">
        Your Huddle account <strong style="color:#0A0C10;">@${safeUsername}</strong> is live. Share what you're building, photographing, or thinking about — without the noise.
      </p>
      <table role="presentation" align="center" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto 14px;">
        <tr>
          <td style="border-radius:999px;background:#0A0C10;">
            <a href="${safeFeedUrl}" style="display:inline-block;padding:13px 32px;font-size:14.5px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:999px;">
              Open your feed
            </a>
          </td>
        </tr>
      </table>
      <p style="margin:0;font-size:13px;">
        <a href="${safeProfileUrl}" style="color:#3454F5;text-decoration:none;font-weight:600;">Customize your profile &rarr;</a>
      </p>
    `,
    footerNote: `You received this email for your Huddle account (@${safeUsername}).`,
  });

  return sendBrevoEmail({
    to,
    name: displayName || username,
    subject,
    textContent,
    htmlContent,
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
