import { defineConfig } from "@playwright/test";

/** Průchod aplikací v prohlížeči. Model se nevolá, odpovědi serveru nahrazují testy. */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: "http://localhost:5199", locale: "cs-CZ", trace: "off" },
  projects: [
    { name: "pocitac", use: { viewport: { width: 1440, height: 900 } } },
    { name: "mobil", use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
  webServer: { command: "npx vite --port 5199 --strictPort", url: "http://localhost:5199", reuseExistingServer: !process.env.CI },
});
