// Rôle : lecture de l'oracle `legacy/` pour les tests de parité (texte source de GeneratorPanel.jsx).
// Contrainte : réservé aux tests (`legacy/` est gelé et disparaît en fin de M2) ; jamais importé par du code de production.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export function legacyPath(relative: string): string {
  return fileURLToPath(new URL(`../../legacy/src/${relative}`, import.meta.url));
}

/** `DEFAULT_CONFIG` tel qu'écrit dans `GeneratorPanel.jsx` (l.78-99), évalué depuis le texte source. */
export function legacyDefaultConfig(): Record<string, unknown> {
  const src = readFileSync(legacyPath("components/generator/GeneratorPanel.jsx"), "utf8");
  const start = src.indexOf("const DEFAULT_CONFIG = {");
  const end = src.indexOf("};", start);
  return new Function(`return ${src.slice(start + "const DEFAULT_CONFIG = ".length, end + 1)}`)();
}
