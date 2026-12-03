// Rôle : config Vitest, tests unitaires (cœur sans navigateur, feuille de style),.
// Contrainte : le rendu React se teste en e2e Playwright, pas ici : le cœur doit rester testable sans DOM.
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": new URL("./src", import.meta.url).pathname,
      "#zxcvbn-worker": new URL("./src/ui/zxcvbn-worker-factory.ts", import.meta.url).pathname,
    },
  },
  test: { include: ["src/**/*.test.ts"] },
});
