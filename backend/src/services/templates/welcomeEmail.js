/**
 * Premium responsive HTML + plain-text Welcome Email template for Huddle.
 * - Max width 600px, table-based for Gmail, Outlook, and Apple Mail
 * - Inline CSS only (no JS, no Tailwind, no external broken images)
 * - Dark-mode friendly via prefers-color-scheme media query
 * - Graceful rendering even when images are blocked
 */

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function extractFirstName(displayName, username) {
  const cleanDisplay = String(displayName || "").trim();
  if (cleanDisplay) {
    return cleanDisplay.split(/\s+/)[0].slice(0, 40);
  }
  const cleanUser = String(username || "there")
    .trim()
    .replace(/^@/, "")
    .split(/[._-]+/)[0];
  if (!cleanUser) return "there";
  return cleanUser.charAt(0).toUpperCase() + cleanUser.slice(1, 40);
}

export function buildWelcomeEmail({ username, displayName, clientUrl }) {
  const baseUrl = String(clientUrl || "http://localhost:5173").replace(/\/$/, "");
  const feedUrl = `${baseUrl}/feed`;
  const profileUrl = `${baseUrl}/profile`;

  const firstName = extractFirstName(displayName, username);
  const safeFirstName = escapeHtml(firstName);
  const safeUsername = escapeHtml(username);
  const safeFeedUrl = escapeHtml(feedUrl);
  const safeProfileUrl = escapeHtml(profileUrl);
  const year = new Date().getFullYear();

  const subject = "Welcome to Huddle — Your people. Your space.";
  const preheader = "Your new social space is ready. Let's get connected.";

  const textContent = [
    `Welcome to Huddle, ${firstName}!`,
    "",
    "You've just joined a space where ideas, conversations and connections come together.",
    "",
    "Whether you're sharing your thoughts, discovering something new or connecting with people who share your interests, Huddle is your space to be yourself.",
    "",
    "Get started with Huddle:",
    "- Share your first post.",
    "- Discover interesting conversations.",
    "- Connect with the community.",
    "- Personalize your profile.",
    "",
    `Explore Huddle: ${feedUrl}`,
    `Complete Your Profile: ${profileUrl}`,
    "",
    "See you in the feed!",
    "The Huddle Team",
    "",
    `© ${year} Huddle · Sent to your new account (@${username}).`,
  ].join("\n");

  const htmlContent = `
<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="color-scheme" content="light dark" />
    <meta name="supported-color-schemes" content="light dark" />
    <title>${escapeHtml(subject)}</title>
    <style>
      @media only screen and (max-width: 600px) {
        .hd-wrap { padding: 16px 10px !important; }
        .hd-pad { padding-left: 22px !important; padding-right: 22px !important; }
        .hd-h1 { font-size: 26px !important; }
        .hd-btn-cell { display: block !important; width: 100% !important; padding: 0 0 10px 0 !important; }
        .hd-btn-link { display: block !important; text-align: center !important; }
      }
      @media (prefers-color-scheme: dark) {
        .hd-bg { background-color: #09090B !important; }
        .hd-card { background-color: #111318 !important; border-color: #27272A !important; }
        .hd-ink { color: #FAFAFA !important; }
        .hd-muted { color: #A1A1AA !important; }
        .hd-panel { background-color: #181B22 !important; border-color: #27272A !important; }
        .hd-divider { border-color: #27272A !important; }
        .hd-btn-sec { background-color: #181B22 !important; color: #FAFAFA !important; border-color: #3F3F46 !important; }
        .hd-footer { background-color: #0C0E12 !important; border-color: #27272A !important; }
      }
    </style>
  </head>
  <body class="hd-bg" style="margin:0;padding:36px 14px;background-color:#F4F5F8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111318;-webkit-font-smoothing:antialiased;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
      ${escapeHtml(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
    </div>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="hd-wrap">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="hd-card" style="max-width:600px;background-color:#FFFFFF;border:1px solid #E5E7EE;border-radius:20px;overflow:hidden;border-collapse:separate;">
            <!-- Header -->
            <tr>
              <td class="hd-pad" style="padding:26px 40px 20px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td valign="middle">
                      <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                        <tr>
                          <td width="34" height="34" align="center" valign="middle" style="width:34px;height:34px;background-color:#0A0C10;border-radius:10px;font-size:17px;font-weight:800;letter-spacing:-0.04em;color:#FFFFFF;line-height:34px;">
                            H<span style="color:#4563FF;">.</span>
                          </td>
                          <td valign="middle" class="hd-ink" style="padding-left:10px;font-size:16px;font-weight:800;letter-spacing:0.14em;color:#0A0C10;">
                            HUDDLE<span style="color:#3454F5;">.</span>
                          </td>
                        </tr>
                      </table>
                    </td>
                    <td align="right" valign="middle">
                      <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#EEF2FF;color:#3454F5;font-size:10.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">
                        Member
                      </span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Pure HTML/Table Community Constellation Hero Illustration -->
            <tr>
              <td style="padding:0 20px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" role="img" aria-label="Huddle community connection illustration" style="background-color:#0A0C10;border-radius:16px;overflow:hidden;">
                  <tr>
                    <td align="center" style="padding:36px 24px 34px;">
                      <table role="presentation" align="center" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto 18px;">
                        <tr>
                          <td width="40" height="40" align="center" valign="middle" style="width:40px;height:40px;border-radius:999px;background-color:#1E293B;border:2px solid #0A0C10;color:#E2E8F0;font-size:13px;font-weight:700;">ML</td>
                          <td width="10" style="width:10px;border-top:2px solid #334155;">&nbsp;</td>
                          <td width="52" height="52" align="center" valign="middle" style="width:52px;height:52px;border-radius:999px;background-color:#3454F5;border:3px solid #607BFF;color:#FFFFFF;font-size:18px;font-weight:800;">H.</td>
                          <td width="10" style="width:10px;border-top:2px solid #334155;">&nbsp;</td>
                          <td width="40" height="40" align="center" valign="middle" style="width:40px;height:40px;border-radius:999px;background-color:#1E3A8A;border:2px solid #0A0C10;color:#DBEAFE;font-size:13px;font-weight:700;">AR</td>
                        </tr>
                      </table>
                      <p style="margin:0;font-size:11.5px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#93A4FF;">
                        Your people &middot; Your space
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Main Content -->
            <tr>
              <td class="hd-pad" style="padding:34px 40px 28px;">
                <h1 class="hd-h1 hd-ink" style="margin:0 0 14px;font-size:30px;font-weight:800;line-height:1.15;letter-spacing:-0.035em;color:#0A0C10;">
                  Welcome to Huddle, ${safeFirstName}<span style="color:#3454F5;">!</span>
                </h1>
                <p class="hd-muted" style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#4B5563;">
                  You&apos;ve just joined a space where ideas, conversations and connections come together.
                </p>
                <p class="hd-muted" style="margin:0 0 28px;font-size:15px;line-height:1.65;color:#4B5563;">
                  Whether you&apos;re sharing your thoughts, discovering something new or connecting with people who share your interests, Huddle is your space to be yourself.
                </p>

                <!-- Get Started Panel -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="hd-panel" style="margin:0 0 30px;background-color:#F8F9FC;border:1px solid #E5E7EE;border-radius:14px;">
                  <tr>
                    <td style="padding:22px 24px 10px;">
                      <p class="hd-ink" style="margin:0 0 12px;font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#0A0C10;">
                        Get started with Huddle
                      </p>
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                        <tr>
                          <td width="24" valign="top" style="padding:7px 0;font-size:13px;font-weight:700;color:#3454F5;">01</td>
                          <td valign="top" class="hd-ink" style="padding:7px 0;font-size:14.5px;line-height:1.5;color:#1F2937;">Share your first post.</td>
                        </tr>
                        <tr>
                          <td width="24" valign="top" class="hd-divider" style="padding:7px 0;border-top:1px solid #ECEEF3;font-size:13px;font-weight:700;color:#3454F5;">02</td>
                          <td valign="top" class="hd-ink hd-divider" style="padding:7px 0;border-top:1px solid #ECEEF3;font-size:14.5px;line-height:1.5;color:#1F2937;">Discover interesting conversations.</td>
                        </tr>
                        <tr>
                          <td width="24" valign="top" class="hd-divider" style="padding:7px 0;border-top:1px solid #ECEEF3;font-size:13px;font-weight:700;color:#3454F5;">03</td>
                          <td valign="top" class="hd-ink hd-divider" style="padding:7px 0;border-top:1px solid #ECEEF3;font-size:14.5px;line-height:1.5;color:#1F2937;">Connect with the community.</td>
                        </tr>
                        <tr>
                          <td width="24" valign="top" class="hd-divider" style="padding:7px 0 12px;border-top:1px solid #ECEEF3;font-size:13px;font-weight:700;color:#3454F5;">04</td>
                          <td valign="top" class="hd-ink hd-divider" style="padding:7px 0 12px;border-top:1px solid #ECEEF3;font-size:14.5px;line-height:1.5;color:#1F2937;">Personalize your profile.</td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>

                <!-- CTAs -->
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 28px;">
                  <tr>
                    <td class="hd-btn-cell" style="padding-right:10px;">
                      <a href="${safeFeedUrl}" class="hd-btn-link" style="display:inline-block;padding:13px 26px;background-color:#3454F5;color:#FFFFFF;text-decoration:none;font-size:14.5px;font-weight:600;border-radius:999px;letter-spacing:-0.01em;">
                        Explore Huddle
                      </a>
                    </td>
                    <td class="hd-btn-cell">
                      <a href="${safeProfileUrl}" class="hd-btn-link hd-btn-sec" style="display:inline-block;padding:12px 24px;background-color:#FFFFFF;color:#0A0C10;text-decoration:none;font-size:14.5px;font-weight:600;border-radius:999px;border:1px solid #D1D5DB;letter-spacing:-0.01em;">
                        Complete Your Profile
                      </a>
                    </td>
                  </tr>
                </table>

                <p class="hd-muted" style="margin:0;font-size:14.5px;line-height:1.65;color:#4B5563;">
                  See you in the feed!<br />
                  <strong class="hd-ink" style="color:#0A0C10;">The Huddle Team</strong>
                </p>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td class="hd-footer hd-pad" style="padding:20px 40px 26px;background-color:#FAFAFC;border-top:1px solid #ECEEF3;">
                <p class="hd-muted" style="margin:0;font-size:12px;line-height:1.6;color:#6B7280;">
                  Sent to your new Huddle account (<strong class="hd-ink" style="color:#111827;">@${safeUsername}</strong>).<br />
                  &copy; ${year} Huddle. All rights reserved. If you didn&apos;t create this account, you can safely ignore this email.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
  `.trim();

  return { subject, preheader, textContent, htmlContent, firstName };
}
