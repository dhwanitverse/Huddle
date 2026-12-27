import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  timeout: 90000,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:5174",
    channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
    viewport: { width: 1440, height: 980 },
  },
  webServer: [
    {
      command: "node scripts/browser-fixture.js",
      cwd: "../backend",
      url: "http://127.0.0.1:4001/api/health",
      timeout: 180000,
    },
    {
      command: "npm run build && npm run preview -- --host 127.0.0.1 --port 5174 --strictPort",
      env: { VITE_API_URL: "/api", HUDDLE_API_TARGET: "http://127.0.0.1:4001" },
      url: "http://127.0.0.1:5174",
      timeout: 180000,
    },
  ],
});
