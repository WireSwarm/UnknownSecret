// Rôle : clés de stockage du navigateur (nouvelles `unknownsecret.*` et anciennes de l'outil d'origine) et migration à la lecture.
// Contrainte : les anciennes clés sont lues si la nouvelle est absente, jamais supprimées ni réécrites ici.
export const STORAGE_KEYS = {
  prefs: "unknownsecret.prefs",
  params: "unknownsecret.params",
  presets: "unknownsecret.presets",
  lang: "unknownsecret.lang",
  /** `sessionStorage` : l'historique ne survit pas à l'onglet. */
  history: "unknownsecret.history",
} as const;

/** Clés de l'outil d'origine (pages.dev), reprises à la première lecture. */
export const LEGACY_STORAGE_KEYS = {
  params: "usr_gen_params",
  presets: "usr_gen_presets",
  lang: "app_language",
  /** `sessionStorage`. */
  history: "password_history",
} as const;

/**
 * Lit `newKey` ; si elle est absente (`null` ou `undefined`), lit `oldKey`. Ne supprime ni n'écrit rien :
 * un utilisateur de l'outil d'origine retrouve ses préréglages le jour d'une bascule.
 * Une chaîne vide présente sous la nouvelle clé compte comme une valeur (elle masque l'ancienne).
 */
export function readWithLegacy(
  get: (key: string) => string | null | undefined,
  newKey: string,
  oldKey: string,
): string | null {
  const current = get(newKey);
  if (current !== null && current !== undefined) return current;
  return get(oldKey) ?? null;
}
