// Rôle : config Vite, plugins React et Tailwind, préfixe de déploiement variable (UNKNOWNSECRET_BASE), build en fichier unique.
// Contrainte : base `/` par défaut ; `/secret/` derrière le Caddy de l'ERP. Une image = un préfixe : la base est un
// paramètre de build, jamais de runtime. Aucune hypothèse « je tourne sous l'ERP » dans le code.
// Le build `single` (VITE_SINGLE_FILE=true) produit un dist/index.html autonome, déplaçable n'importe où.

import { readFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const single = process.env.VITE_SINGLE_FILE === "true";
// Le fichier unique doit marcher ouvert depuis le disque : chemins relatifs.
const base = single ? "./" : (process.env.UNKNOWNSECRET_BASE ?? "/");
const version = (JSON.parse(readFileSync("./package.json", "utf8")) as { version: string }).version;
// Adresse de retour vers l'ERP : fournie par le build, jamais écrite en dur (l'instance publique n'en a pas).
const lienErp = process.env.UNKNOWNSECRET_LIEN_ERP ?? "";

/** Build `single` : le logo de `index.html` (favicon, écran de démarrage) passe en data URI, sinon le fichier unique dépend d'un SVG voisin. */
function inlineLogoInHtml(): Plugin {
  return {
    name: "us-inline-logo-in-html",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const svg = readFileSync("./src/app/logo-mark.svg");
        const uri = `data:image/svg+xml;base64,${svg.toString("base64")}`;
        return html.replaceAll("/src/app/logo-mark.svg", uri);
      },
    },
  };
}

export default defineConfig({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __LIEN_ERP__: JSON.stringify(lienErp),
  },
  plugins: [
    tailwindcss(),
    react(),
    single ? inlineLogoInHtml() : null,
    single ? viteSingleFile() : null,
  ],
  resolve: {
    alias: {
      "@": new URL("./src", import.meta.url).pathname,
      // Polices : embarquées en build normal ; en `single` aucune (fichier léger, repli sur les polices du système).
      "#fonts": new URL(
        single ? "./src/app/fonts-none.css" : "./src/app/fonts.css",
        import.meta.url,
      ).pathname,
      // Worker zxcvbn : fabrique en build normal ; en `single` aucun Worker (le fichier unique ne le contiendrait pas).
      "#zxcvbn-worker": new URL(
        single ? "./src/ui/zxcvbn-worker-none.ts" : "./src/ui/zxcvbn-worker-factory.ts",
        import.meta.url,
      ).pathname,
    },
  },
  server: { host: true, port: 5187 },
  preview: { host: true, port: 5187 },
});
