// Rôle : config Vite, plugins React et Tailwind, préfixe de déploiement variable (UNKNOWNSECRET_BASE), build en fichier unique.
// Contrainte : base `/` par défaut ; `/secret/` derrière le Caddy de l'ERP. Une image = un préfixe : la base est un
// paramètre de build, jamais de runtime. Aucune hypothèse « je tourne sous l'ERP » dans le code.
// Le build `single` (VITE_SINGLE_FILE=true) produit un dist/index.html autonome, déplaçable n'importe où.

import { readFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const single = process.env.VITE_SINGLE_FILE === "true";
// Le fichier unique doit marcher ouvert depuis le disque : chemins relatifs.
const base = single ? "./" : (process.env.UNKNOWNSECRET_BASE ?? "/");
const version = (JSON.parse(readFileSync("./package.json", "utf8")) as { version: string }).version;
// Adresse de retour vers l'ERP : fournie par le build, jamais écrite en dur (l'instance publique n'en a pas).
const lienErp = process.env.UNKNOWNSECRET_LIEN_ERP ?? "";

export default defineConfig({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __LIEN_ERP__: JSON.stringify(lienErp),
  },
  plugins: [tailwindcss(), react(), single ? viteSingleFile() : null],
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  server: { host: true, port: 5187 },
  preview: { host: true, port: 5187 },
});
