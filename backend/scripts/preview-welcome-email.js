import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildWelcomeEmail } from "../src/services/templates/welcomeEmail.js";
import { sendWelcomeEmail } from "../src/services/email.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, "..", "tmp");
const outPath = path.join(outDir, "welcome-email-preview.html");

const nameArg = process.argv.find((a) => a.startsWith("--name="));
const sendIdx = process.argv.indexOf("--send");
const targetEmail = sendIdx !== -1 ? process.argv[sendIdx + 1]?.trim() : "";

const displayName = nameArg ? nameArg.slice(7) : "Dhwanit Patel";
const username = "dhwanit_dev";

const email = buildWelcomeEmail({
  username,
  displayName,
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
});

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outPath, email.htmlContent, "utf8");
console.log(`Preview saved: ${outPath}`);
console.log(`Subject: ${email.subject}`);

if (sendIdx !== -1) {
  if (!targetEmail || !targetEmail.includes("@")) {
    console.error("Usage: node scripts/preview-welcome-email.js --send you@example.com");
    process.exit(1);
  }
  const result = await sendWelcomeEmail({
    to: targetEmail,
    username,
    displayName,
  });
  console.log("Test email result:", result);
}
