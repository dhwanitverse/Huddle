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

function brandLogoMarkup({ dark = false } = {}) {
  const boxBg = dark ? "#141821" : "#0A0C10";
  const boxBorder = dark ? "1px solid rgba(255,255,255,0.16)" : "none";
  const wordColor = dark ? "#FFFFFF" : "#0A0C10";
  const dotColor = dark ? "#7890FF" : "#3454F5";
  return `
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
      <tr>
        <td width="34" height="34" align="center" valign="middle" style="width:34px;height:34px;background:${boxBg};border:${boxBorder};border-radius:9px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:17px;font-weight:800;letter-spacing:-0.04em;color:#FFFFFF;line-height:34px;">
          H<span style="color:#4563FF;">.</span>
        </td>
        <td valign="middle" style="padding-left:10px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:18px;font-weight:800;letter-spacing:0.08em;color:${wordColor};line-height:1;">
          HUDDLE<span style="color:${dotColor};">.</span>
        </td>
      </tr>
    </table>
  `.trim();
}

function emailFooterMarkup() {
  const year = new Date().getFullYear();
  return `
    <tr>
      <td style="padding:18px 36px 26px;background:#FAFAFC;border-top:1px solid #ECEEF3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
        <p style="margin:0;font-size:12px;line-height:1.55;color:#6B7280;">
          Sent by <strong style="color:#111827;">Huddle.</strong> &middot; A calmer social home for curious minds.<br />
          &copy; ${year} Huddle. If this wasn&apos;t you, you can safely ignore this message.
        </p>
      </td>
    </tr>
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

  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Reset your Huddle password</title>
  </head>
  <body style="margin:0;padding:32px 14px;background:#F3F4F8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0A0C10;-webkit-font-smoothing:antialiased;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
      Reset your Huddle password. This single-use link expires in 15 minutes.
    </div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E7EE;border-radius:16px;overflow:hidden;border-collapse:separate;">
      <tr>
        <td style="padding:26px 36px;border-bottom:1px solid #ECEEF3;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td valign="middle">${brandLogoMarkup({ dark: false })}</td>
              <td align="right" valign="middle">
                <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#EEF2FF;color:#3454F5;font-size:10.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">
                  Security
                </span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:36px 36px 32px;">
          <h1 style="margin:0 0 12px;font-size:26px;font-weight:800;line-height:1.18;letter-spacing:-0.03em;color:#0A0C10;">
            Reset your password.
          </h1>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.65;color:#4B5563;">
            Hi <strong style="color:#0A0C10;">@${safeUsername}</strong>, we received a request to reset the password on your Huddle account. Click the button below to choose a new password.
          </p>

          <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px;">
            <tr>
              <td style="border-radius:999px;background:#3454F5;">
                <a href="${safeUrl}" style="display:inline-block;padding:13px 28px;font-size:14.5px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:999px;letter-spacing:-0.01em;">
                  Reset password &rarr;
                </a>
              </td>
            </tr>
          </table>

          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px;background:#F8F9FC;border:1px solid #E5E7EE;border-radius:10px;">
            <tr>
              <td style="padding:12px 16px;font-size:12.5px;line-height:1.5;color:#4B5563;">
                <strong style="color:#0A0C10;">Single-use link</strong> &middot; Expires in <strong style="color:#3454F5;">15 minutes</strong>. Resetting your password signs out all other active sessions.
              </td>
            </tr>
          </table>

          <p style="margin:0 0 8px;font-size:12px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:#6B7280;">
            Or copy this link
          </p>
          <p style="margin:0;padding:10px 12px;background:#F8F9FC;border:1px solid #ECEEF3;border-radius:8px;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:11.5px;line-height:1.5;word-break:break-all;color:#374151;">
            <a href="${safeUrl}" style="color:#3454F5;text-decoration:none;">${safeUrl}</a>
          </p>
        </td>
      </tr>
      ${emailFooterMarkup()}
    </table>
  </body>
</html>
  `.trim();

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

  const subject = "Welcome to Huddle.";
  const textContent = [
    `Welcome to Huddle, ${greetingName}!`,
    "",
    `Your account (@${username}) is ready. We're glad you're here.`,
    "",
    "Here's what you can do first:",
    "01. Share your first post with text, photos, videos, or PDF slides",
    "02. Explore topics and follow conversations from the community",
    "03. Customize your profile with a photo and 3:1 cover banner",
    "",
    `Open your feed: ${feedUrl}`,
    `Customize your profile: ${profileUrl}`,
    "",
    "— The Huddle Team",
  ].join("\n");

  const safeGreeting = escapeHtml(greetingName);
  const safeUsername = escapeHtml(username);
  const safeFeedUrl = escapeHtml(feedUrl);
  const safeProfileUrl = escapeHtml(profileUrl);

  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Welcome to Huddle</title>
  </head>
  <body style="margin:0;padding:32px 14px;background:#F3F4F8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0A0C10;-webkit-font-smoothing:antialiased;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
      Your Huddle account @${safeUsername} is ready. Come share what matters.
    </div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E7EE;border-radius:16px;overflow:hidden;border-collapse:separate;">
      <tr>
        <td style="padding:32px 36px 34px;background:#0A0C10;background-image:radial-gradient(circle at 88% 12%, rgba(69,99,255,0.34) 0%, rgba(10,12,16,0) 58%);">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:28px;">
            <tr>
              <td valign="middle">${brandLogoMarkup({ dark: true })}</td>
              <td align="right" valign="middle">
                <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14);color:#C7D2FE;font-size:10.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">
                  Welcome
                </span>
              </td>
            </tr>
          </table>
          <h1 style="margin:0 0 10px;font-size:30px;font-weight:800;line-height:1.12;letter-spacing:-0.035em;color:#FFFFFF;">
            Welcome to Huddle,<br />${safeGreeting}<span style="color:#4563FF;">.</span>
          </h1>
          <p style="margin:0;font-size:14.5px;line-height:1.55;color:#A1A7B5;">
            Your space <strong style="color:#FFFFFF;">@${safeUsername}</strong> is live and ready to explore.
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:34px 36px 30px;">
          <p style="margin:0 0 24px;font-size:15px;line-height:1.65;color:#4B5563;">
            Huddle is a calmer corner of the internet built for thoughtful conversations, photography, writing, and ideas worth keeping.
          </p>

          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 28px;border-top:1px solid #ECEEF3;">
            <tr>
              <td width="34" valign="top" style="padding:16px 0;border-bottom:1px solid #ECEEF3;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;font-weight:700;color:#3454F5;">01</td>
              <td valign="top" style="padding:16px 0;border-bottom:1px solid #ECEEF3;">
                <strong style="display:block;font-size:14px;color:#0A0C10;margin-bottom:2px;">Share your perspective</strong>
                <span style="font-size:13px;line-height:1.5;color:#6B7280;">Publish text, crisp photos, short videos, or PDF slide decks straight from the feed.</span>
              </td>
            </tr>
            <tr>
              <td width="34" valign="top" style="padding:16px 0;border-bottom:1px solid #ECEEF3;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;font-weight:700;color:#3454F5;">02</td>
              <td valign="top" style="padding:16px 0;border-bottom:1px solid #ECEEF3;">
                <strong style="display:block;font-size:14px;color:#0A0C10;margin-bottom:2px;">Discover curious minds</strong>
                <span style="font-size:13px;line-height:1.5;color:#6B7280;">Browse curated topics, follow hashtags, and bookmark the posts that inspire you.</span>
              </td>
            </tr>
            <tr>
              <td width="34" valign="top" style="padding:16px 0;border-bottom:1px solid #ECEEF3;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;font-weight:700;color:#3454F5;">03</td>
              <td valign="top" style="padding:16px 0;border-bottom:1px solid #ECEEF3;">
                <strong style="display:block;font-size:14px;color:#0A0C10;margin-bottom:2px;">Make it yours</strong>
                <span style="font-size:13px;line-height:1.5;color:#6B7280;">Add a profile photo, write a short bio, and crop a 3:1 cover banner anytime.</span>
              </td>
            </tr>
          </table>

          <table role="presentation" cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td style="padding-right:10px;">
                <a href="${safeFeedUrl}" style="display:inline-block;padding:13px 26px;background:#0A0C10;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:14px;border-radius:999px;letter-spacing:-0.01em;">
                  Open your feed &rarr;
                </a>
              </td>
              <td>
                <a href="${safeProfileUrl}" style="display:inline-block;padding:12px 22px;background:#FFFFFF;color:#0A0C10;text-decoration:none;font-weight:600;font-size:14px;border-radius:999px;border:1px solid #D1D5DB;letter-spacing:-0.01em;">
                  Edit profile
                </a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
      ${emailFooterMarkup()}
    </table>
  </body>
</html>
  `.trim();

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
