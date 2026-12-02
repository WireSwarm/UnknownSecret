// Rôle : config Playwright, parcours e2e contre le serveur Vite lancé par Playwright.
// Contrainte : chromium pour tout, Firefox pour les tests @firefox seulement, port 5188 (le 5187 reste le serveur de dev ; jamais 5173, 5174, 5176, 5180, 5183).
import { defineConfig, devices } from "@playwright/test";

const PORT = 5188;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { trace: "retain-on-failure", locale: "fr-FR" },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], baseURL: `http://localhost:${PORT}` },
    },
    {
      // Firefox : seulement les tests étiquetés @firefox (masquage et inspection, bugs 1 et 2), pour ne pas alourdir le reste.
      name: "firefox",
      grep: /@firefox/,
      use: { ...devices["Desktop Firefox"], baseURL: `http://localhost:${PORT}` },
    },
  ],
  webServer: {
    command: `bun run dev --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
