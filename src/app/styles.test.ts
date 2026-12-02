// Rôle : vérifie que chaque couleur de texte porteuse de sens tient un contraste de 4,5:1 sur le panneau, en clair et en sombre.
// Contrainte : lit styles.css tel quel (oklch ou hex), aucune valeur recopiée ici.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("./styles.css", import.meta.url), "utf8");

function block(opening: string): Record<string, string> {
  const start = css.indexOf(opening);
  const end = css.indexOf("\n}", start);
  const tokens: Record<string, string> = {};
  for (const match of css.slice(start, end).matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    tokens[match[1] as string] = (match[2] as string).trim();
  }
  return tokens;
}

const light = block("@theme static {");
const dark = { ...light, ...block('[data-theme="dark"] {') };

type Rgb = [number, number, number];

function oklchToRgb(l: number, c: number, hue: number): Rgb {
  const a = c * Math.cos((hue * Math.PI) / 180);
  const b = c * Math.sin((hue * Math.PI) / 180);
  const lp = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const mp = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const sp = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return [
    clamp(4.0767416621 * lp - 3.3077115913 * mp + 0.2309699292 * sp),
    clamp(-1.2684380046 * lp + 2.6097574011 * mp - 0.3413193965 * sp),
    clamp(-0.0041960863 * lp - 0.7034186147 * mp + 1.707614701 * sp),
  ];
}

function parse(value: string): Rgb {
  const oklch = /^oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)/.exec(value);
  if (oklch) return oklchToRgb(Number(oklch[1]) / 100, Number(oklch[2]), Number(oklch[3]));
  const hex = /^#([0-9a-f]{6})$/i.exec(value);
  if (hex) {
    const n = Number.parseInt(hex[1] as string, 16);
    const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => toLinear(v / 255)) as Rgb;
  }
  throw new Error(`valeur illisible : ${value}`);
}

const luminance = ([r, g, b]: Rgb): number => 0.2126 * r + 0.7152 * g + 0.0722 * b;

function contrast(foreground: string, background: string): number {
  const x = luminance(parse(foreground));
  const y = luminance(parse(background));
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// Les couleurs de texte porteuses de sens, plus le texte atténué.
const TEXT_TOKENS = ["ok", "warn", "danger-ink", "caution", "info", "muted"].map(
  (name) => `--color-${name}`,
);

describe.each([
  ["clair", light],
  ["sombre", dark],
] as const)("contraste en thème %s", (_name, theme) => {
  it.each(TEXT_TOKENS)("%s tient 4,5:1 sur le panneau", (token) => {
    const value = theme[token];
    expect(value, `${token} manque`).toBeDefined();
    expect(contrast(value as string, theme["--color-panel"] as string)).toBeGreaterThanOrEqual(4.5);
  });
});

// Lot M2e : l'étoile de favori est un composant graphique porteur de sens, seuil de 3:1 (WCAG 1.4.11) sur le panneau.
describe.each([
  ["clair", light],
  ["sombre", dark],
] as const)("contraste du favori en thème %s", (_name, theme) => {
  it("fav tient 3:1 sur le panneau", () => {
    const value = theme["--color-fav"];
    expect(value, "--color-fav manque").toBeDefined();
    expect(contrast(value as string, theme["--color-panel"] as string)).toBeGreaterThanOrEqual(3);
  });
});
