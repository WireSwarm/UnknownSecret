import { describe, expect, it } from "vitest";
import { readFixture } from "../parite.test-utils";
import { enExtra, frExtra } from "./extra";
import {
  detectLanguage,
  EXTRA_KEYS,
  en,
  fr,
  resolveLanguage,
  serializeLanguage,
  translate,
} from "./index";

const FORBIDDEN_DASHES = new RegExp(
  `[${String.fromCharCode(0x2010)}-${String.fromCharCode(0x2015)}${String.fromCharCode(0x2212)}]`,
);
type Dict = Record<string, string | ((n: number) => string)>;

type FrozenEntry = { key: string; value: string } | { key: string; fn: [number | null, string][] };

/** Dictionnaires d'origine (`translations.js`, v1.0.2) reconstruits depuis la fixture figée : les fonctions rendent les sorties capturées. */
function frozenDict(entries: FrozenEntry[]): Dict {
  const dict: Dict = {};
  for (const entry of entries) {
    if ("value" in entry) {
      dict[entry.key] = entry.value;
      continue;
    }
    const outputs = new Map(entry.fn.map(([arg, out]) => [arg, out]));
    dict[entry.key] = (n: number) => {
      const out = outputs.get(n === undefined ? null : n);
      if (out === undefined) throw new Error(`sortie non figée pour ${entry.key}(${n})`);
      return out;
    };
  }
  return dict;
}

const frozen = readFixture<{ fr: FrozenEntry[]; en: FrozenEntry[] }>("i18n");
const oracle = { fr: frozenDict(frozen.fr), en: frozenDict(frozen.en) };
const legacy = oracle;

describe("parité des dictionnaires avec translations.js", () => {
  for (const lang of ["fr", "en"] as const) {
    const mine: Dict = lang === "fr" ? fr : en;
    const ref = oracle[lang];
    it(`${lang} : aucune clé perdue`, () => {
      expect(Object.keys(ref).filter((k) => !(k in mine))).toEqual([]);
    });
    it(`${lang} : mêmes valeurs pour toutes les chaînes`, () => {
      for (const [key, value] of Object.entries(ref)) {
        if (typeof value === "string") expect(mine[key], key).toBe(value);
      }
    });
    it(`${lang} : valeurs-fonctions de même sortie`, () => {
      const fns = Object.entries(ref).filter(([, v]) => typeof v === "function");
      expect(fns.length).toBeGreaterThan(0);
      for (const [key, value] of fns) {
        const mineFn = mine[key];
        expect(typeof mineFn, key).toBe("function");
        for (const n of [0, 1, 2, 3, 10, 59, 100, 1000])
          expect((mineFn as (n: number) => string)(n), `${key}(${n})`).toBe(
            (value as (n: number) => string)(n),
          );
      }
    });
    it(`${lang} : ordre des clés d'origine conservé`, () => {
      const originalOrder = Object.keys(mine).filter((k) => k in ref);
      expect(originalOrder).toEqual(Object.keys(ref));
    });
  }
  it("les deux langues ont exactement les mêmes clés (d'origine et nouvelles)", () => {
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
    expect(Object.keys(oracle.fr).sort()).toEqual(Object.keys(oracle.en).sort());
  });
  it("les clés nouvelles sont exactement celles de extra.ts, absentes de l'oracle", () => {
    expect(Object.keys(frExtra).sort()).toEqual(Object.keys(enExtra).sort());
    expect([...EXTRA_KEYS].sort()).toEqual(Object.keys(frExtra).sort());
    for (const k of EXTRA_KEYS) expect(k in oracle.fr).toBe(false);
    expect(Object.keys(fr)).toHaveLength(Object.keys(oracle.fr).length + EXTRA_KEYS.length);
  });
  it("le seul cadratin d'origine est conservé dans la valeur (écrit \\u2014 dans la source)", () => {
    expect(en.compat_confirmed).toBe(oracle.en.compat_confirmed);
    expect(String(en.compat_confirmed)).toContain(String.fromCharCode(0x2014));
  });
  it("les clés nouvelles ne sont jamais vides et le FR diffère de l'EN (sauf unités identiques)", () => {
    for (const k of EXTRA_KEYS) {
      const f = fr[k];
      const e = en[k];
      const sample = (v: string | ((n: number) => string)) => (typeof v === "function" ? v(9) : v);
      expect(sample(f).length).toBeGreaterThan(0);
      expect(sample(e).length).toBeGreaterThan(0);
      if (k !== "bits_unit") expect(sample(f), k).not.toBe(sample(e));
    }
  });
  it("le texte anglais des clés nouvelles est le texte d'origine codé en dur", () => {
    expect(en.inspect_click).toBe("Click to inspect");
    expect(en.copy).toBe("Copy");
    expect(en.help).toBe("Help");
    expect(en.toggle_menu).toBe("Toggle menu");
    expect(en.ascii_group_tooltip).toBe("All the basic symbols (U+0000-00FF)");
    expect(translate("en", "chars_count", 26)).toBe("26 characters");
    expect(translate("fr", "chars_count", 26)).toBe("26 caractères");
  });
  it("aucun cadratin ni demi-cadratin brut dans les nouveaux textes", () => {
    for (const v of [...Object.values(frExtra), ...Object.values(enExtra)]) {
      const s = typeof v === "function" ? v(1) : v;
      expect(FORBIDDEN_DASHES.test(s)).toBe(false);
    }
  });
});

describe("translate (i18n/index.jsx:9-12)", () => {
  // Référence recopiée de l'oracle.
  const oracleT = (language: string, key: string, arg?: number) => {
    const val =
      (legacy as Record<string, Dict>)[language]?.[key] ??
      (legacy as Record<string, Dict>).en?.[key] ??
      key;
    if (typeof val === "function") return val(arg as number);
    return val;
  };
  it("même sortie que l'oracle pour toute clé d'origine, dans les deux langues", () => {
    for (const lang of ["fr", "en"])
      for (const key of Object.keys(oracle.fr))
        for (const arg of [undefined, 1, 5])
          expect(translate(lang, key, arg), `${lang}.${key}`).toBe(oracleT(lang, key, arg));
  });
  it("langue inconnue : repli sur l'anglais", () => {
    expect(translate("de", "copied")).toBe("Copied!");
    expect(translate("de", "copied")).toBe(oracleT("de", "copied"));
  });
  it("clé inconnue : la clé elle-même", () => {
    expect(translate("fr", "n_existe_pas")).toBe("n_existe_pas");
    expect(translate("en", "n_existe_pas")).toBe("n_existe_pas");
  });
  it("valeur-fonction : l'argument est passé tel quel", () => {
    expect(translate("fr", "time_seconds", 7)).toBe("7 secondes");
    expect(translate("en", "time_years", 3)).toBe("3 years");
  });
  it("surprise (Q19) : « sera » + « ont » donne « seraont » au pluriel français", () => {
    expect(translate("fr", "new_presets_added_n", 1)).toBe("1 nouveau préréglage sera ajouté.");
    expect(translate("fr", "new_presets_added_n", 3)).toBe(
      "3 nouveaux préréglages seraont ajoutés.",
    );
    expect(translate("en", "new_presets_added_n", 3)).toBe(
      "3 new presets will be added regardless.",
    );
  });
});

describe("langue", () => {
  it("navigator.language commençant par fr = FR, sinon EN (App.jsx:15)", () => {
    expect(detectLanguage("fr")).toBe("fr");
    expect(detectLanguage("fr-FR")).toBe("fr");
    expect(detectLanguage("fr-CA")).toBe("fr");
    expect(detectLanguage("en-US")).toBe("en");
    expect(detectLanguage("de")).toBe("en");
    expect(detectLanguage("")).toBe("en");
    expect(detectLanguage(undefined)).toBe("en");
    expect(detectLanguage(null)).toBe("en");
  });
  it("même règle que l'oracle, y compris la sensibilité à la casse", () => {
    const oracle = (l: string | undefined) => (l?.startsWith("fr") ? "fr" : "en");
    for (const l of ["fr", "FR", "Fr-fr", "fra", "en", "frisian", undefined, ""])
      expect(detectLanguage(l)).toBe(oracle(l));
  });
  it("la valeur enregistrée (JSON d'une chaîne) prime sur la détection", () => {
    expect(resolveLanguage('"en"', "fr-FR")).toBe("en");
    expect(resolveLanguage('"fr"', "en-US")).toBe("fr");
  });
  it("valeur absente, illisible ou inconnue : détection", () => {
    expect(resolveLanguage(null, "fr")).toBe("fr");
    expect(resolveLanguage(undefined, "en")).toBe("en");
    expect(resolveLanguage("fr", "en")).toBe("en");
    expect(resolveLanguage('"de"', "fr")).toBe("fr");
    expect(resolveLanguage("", "fr")).toBe("fr");
  });
  it("forme écrite compatible avec useLocalStorage", () => {
    expect(serializeLanguage("fr")).toBe('"fr"');
    expect(resolveLanguage(serializeLanguage("en"), "fr")).toBe("en");
  });
});
