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
  const boxBg = dark ? "#09090B" : "#0f172a";
  const boxBorder = dark ? "1px solid rgba(255,255,255,0.18)" : "none";
  const wordColor = dark ? "#FFFFFF" : "#0f172a";
  const dotColor = dark ? "#60a5fa" : "#2563EB";
  return `
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
      <tr>
        <td width="40" height="40" align="center" valign="middle" style="width:40px;height:40px;background:${boxBg};border:${boxBorder};border-radius:11px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:20px;font-weight:800;letter-spacing:-0.04em;color:#FFFFFF;line-height:40px;">
          H<span style="color:#2563EB;">.</span>
        </td>
        <td valign="middle" style="padding-left:11px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:24px;font-weight:800;letter-spacing:-0.03em;color:${wordColor};line-height:1;">
          Huddle<span style="color:${dotColor};">.</span>
        </td>
      </tr>
    </table>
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
  <body style="margin:0;padding:24px 12px;background:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:14px;overflow:hidden;">
      <tr>
        <td style="padding:28px 28px 8px;">
          ${brandLogoMarkup({ dark: false })}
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

  const subject = "Welcome to Huddle! 🎉";
  const textContent = [
    `Welcome to Huddle, ${greetingName}!`,
    "",
    `Your account (@${username}) is ready. We're glad you're here.`,
    "",
    "Here's what you can do first:",
    "- Share your first post with text, photos, videos, or PDF slides",
    "- Explore topics and follow conversations from the community",
    "- Customize your profile with a photo and 3:1 cover banner",
    "- Chat directly with other Huddle members",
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
  <body style="margin:0;padding:24px 12px;background:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;">
      <tr>
        <td style="padding:28px 28px 22px;background:#0f172a;background-image:linear-gradient(135deg,#0f172a 0%,#1e3a8a 100%);">
          <div style="margin-bottom:16px;">
            ${brandLogoMarkup({ dark: true })}
          </div>
          <h1 style="font-size:24px;font-weight:700;line-height:1.25;margin:0 0 8px;color:#ffffff;">
            Welcome to the community, ${safeGreeting}!
          </h1>
          <p style="font-size:14px;line-height:1.55;margin:0;color:#dbeafe;">
            Your account <strong>@${safeUsername}</strong> is all set and ready to go.
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:26px 28px 28px;">
          <p style="font-size:14px;line-height:1.6;color:#374151;margin:0 0 18px;">
            Huddle is where thoughtful conversations happen — share ideas, photos, videos, documents, and connect directly with builders and creators.
          </p>

          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:22px;">
            <tr>
              <td style="padding:14px 18px;border-bottom:1px solid #e2e8f0;">
                <strong style="font-size:13px;color:#0f172a;display:block;margin-bottom:2px;">1. Publish your first post</strong>
                <span style="font-size:12.5px;color:#64748b;">Share text, photos, MP4/WebM videos, or PDF slide decks right from the feed.</span>
              </td>
            </tr>
            <tr>
              <td style="padding:14px 18px;border-bottom:1px solid #e2e8f0;">
                <strong style="font-size:13px;color:#0f172a;display:block;margin-bottom:2px;">2. Explore trending topics</strong>
                <span style="font-size:12.5px;color:#64748b;">Use the topic bar and Explore page to discover new discussions and members.</span>
              </td>
            </tr>
            <tr>
              <td style="padding:14px 18px;">
                <strong style="font-size:13px;color:#0f172a;display:block;margin-bottom:2px;">3. Make your profile yours</strong>
                <span style="font-size:12.5px;color:#64748b;">Add your avatar, bio, and crop a 3:1 cover banner anytime from your profile page.</span>
              </td>
            </tr>
          </table>

          <table role="presentation" cellspacing="0" cellpadding="0" style="margin-bottom:20px;">
            <tr>
              <td style="padding-right:10px;">
                <a href="${safeFeedUrl}" style="display:inline-block;background:#2563EB;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 22px;border-radius:10px;">
                  Open Huddle
                </a>
              </td>
              <td>
                <a href="${safeProfileUrl}" style="display:inline-block;background:#ffffff;color:#0f172a;text-decoration:none;font-weight:600;font-size:14px;padding:11px 20px;border-radius:10px;border:1px solid #d1d5db;">
                  Edit profile
                </a>
              </td>
            </tr>
          </table>

          <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0 14px;" />
          <p style="font-size:12px;line-height:1.5;color:#6b7280;margin:0;">
            You received this email because you just created a Huddle account with this address.
            If that wasn&apos;t you, please ignore this message.
          </p>
        </td>
      </tr>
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
