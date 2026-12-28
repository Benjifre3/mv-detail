import { defineConfig, devices } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

// Saját, eldobható adatbázissal és jelszóval fut, a helyi adatokhoz nem nyúl. Előtte: npm run build.
process.env.E2E_DATA ??= mkdtempSync(path.join(tmpdir(), "mv-e2e-"));
process.env.E2E_PASSWORD ??= `e2e-${Math.random().toString(36).slice(2)}`;
const port = 3472;
export default defineConfig({
  testDir: "e2e", workers: 1, timeout: 90_000, reporter: "list",
  use: { baseURL: `http://localhost:${port}`, channel: "chrome", locale: "hu-HU", timezoneId: "Europe/Budapest", trace: "retain-on-failure" },
  projects: [{ name: "telefon", use: { ...devices["Pixel 7"], channel: "chrome", viewport: { width: 390, height: 844 } } }],
  webServer: {
    command: `npx next start -p ${port}`, url: `http://localhost:${port}`, reuseExistingServer: false, timeout: 60_000,
    env: { DATA_DIR: process.env.E2E_DATA, ADMIN_PASSWORD: process.env.E2E_PASSWORD, SITE_URL: `http://localhost:${port}`, DATABASE_URL: "", SMTP_URL: "" },
  },
});
