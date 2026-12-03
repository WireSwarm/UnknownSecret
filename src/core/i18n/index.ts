// Rôle : dictionnaires FR et EN, fonction `translate` (repli EN puis clé) et détection de la langue.
// Contrainte : même résolution que l'origine (`origin/main`, v1.0.2, `1c6a2d4`), `i18n/index.jsx` ; la langue du navigateur est passée en paramètre (pas de DOM).

import { enLegacy } from "./en-legacy";
import { enExtra, frExtra } from "./extra";
import { frLegacy } from "./fr-legacy";

export type Language = "fr" | "en";
export const LANGUAGES: readonly Language[] = ["fr", "en"];

/** Une valeur de dictionnaire : un texte, ou une fonction du nombre (durées, pluriels). */
export type TranslationValue = string | ((n: number) => string);

export const fr = { ...frLegacy, ...frExtra };
export const en = { ...enLegacy, ...enExtra };

export type TranslationKey = keyof typeof fr;

export const DICTIONARIES: Record<Language, Record<string, TranslationValue>> = { fr, en };

/** Clés ajoutées par la refonte (absentes de l'oracle). */
export const EXTRA_KEYS = Object.keys(frExtra) as (keyof typeof frExtra)[];

/**
 * Traduit `key` : langue demandée, puis anglais, puis la clé elle-même (`i18n/index.jsx:9-12`).
 * Une valeur-fonction reçoit `arg` tel quel, sans le contrôler (comme l'oracle).
 */
export function translate(lang: string, key: TranslationKey | (string & {}), arg?: number): string {
  const val = DICTIONARIES[lang as Language]?.[key] ?? DICTIONARIES.en[key] ?? key;
  if (typeof val === "function") return val(arg as number);
  return val;
}

/** `navigator.language` commençant par `fr` = FR, sinon EN (`App.jsx:15`, sensible à la casse comme l'oracle). */
export function detectLanguage(navigatorLanguage: string | undefined | null): Language {
  return navigatorLanguage?.startsWith("fr") ? "fr" : "en";
}

/**
 * Langue à utiliser : la valeur enregistrée (JSON d'une chaîne, comme l'écrivait `useLocalStorage`)
 * si c'est `fr` ou `en`, sinon la détection. Une valeur illisible ou inconnue retombe sur la détection.
 */
export function resolveLanguage(
  stored: string | null | undefined,
  navigatorLanguage: string | undefined | null,
): Language {
  if (stored) {
    try {
      const parsed: unknown = JSON.parse(stored);
      if (parsed === "fr" || parsed === "en") return parsed;
    } catch {
      // valeur illisible : on retombe sur la détection
    }
  }
  return detectLanguage(navigatorLanguage);
}

/** Forme écrite en stockage : JSON d'une chaîne, compatible avec l'ancien `useLocalStorage`. */
export function serializeLanguage(lang: Language): string {
  return JSON.stringify(lang);
}
