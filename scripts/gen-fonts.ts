// Rôle : génère `src/app/fonts-noto.css` : les @font-face des quatre familles Noto d'origine, en woff2 seul et par plages `unicode-range`.
// Contrainte : se relance après une mise à jour des paquets @fontsource ; ne garde que le poids 400 normal (celui de l'ancien outil).
import { readFileSync, writeFileSync } from "node:fs";

const PACKAGES = ["noto-sans", "noto-sans-math", "noto-sans-symbols", "noto-sans-symbols-2"];
const out: string[] = [
  "/* Rôle : @font-face des quatre Noto d'origine (woff2, poids 400, découpés par unicode-range).\n   Fichier GÉNÉRÉ par scripts/gen-fonts.ts depuis les paquets @fontsource : ne pas l'éditer à la main. */",
];

for (const pkg of PACKAGES) {
  const css = readFileSync(`node_modules/@fontsource/${pkg}/400.css`, "utf8");
  for (const block of css.match(/@font-face\s*\{[^}]*\}/g) ?? []) {
    const woff2 = /url\(\.\/files\/([^)]+\.woff2)\)/.exec(block)?.[1];
    const family = /font-family:\s*([^;]+);/.exec(block)?.[1];
    const range = /unicode-range:\s*([^;]+);/.exec(block)?.[1];
    if (!woff2 || !family || !range) throw new Error(`bloc illisible dans ${pkg}`);
    out.push(
      `@font-face {\n  font-family: ${family};\n  font-style: normal;\n  font-display: swap;\n  font-weight: 400;\n  src: url("@fontsource/${pkg}/files/${woff2}") format("woff2");\n  unicode-range: ${range};\n}`,
    );
  }
}
writeFileSync("src/app/fonts-noto.css", `${out.join("\n\n")}\n`);
console.log(`${out.length - 1} @font-face écrits`);
