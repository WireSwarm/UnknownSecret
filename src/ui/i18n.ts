// Rôle : fournisseur de langue : le hook `useT` branche `translate` du cœur sur la langue du magasin (`<html lang>` suit, posé par le magasin).
// Contrainte : aucune chaîne n'est écrite ici, tout vient des dictionnaires du cœur ; une valeur-fonction (durées, pluriels) reçoit son nombre.
import { useCallback } from "react";

import { type Language, type TranslationKey, translate } from "@/core";
import { useApp } from "./store";

export type TFunction = (key: TranslationKey, arg?: number) => string;

/** Langue courante. */
export function useLang(): Language {
  return useApp((s) => s.lang);
}

/** Fonction de traduction liée à la langue courante : `const t = useT(); t("tab_config")`. */
export function useT(): TFunction {
  const lang = useApp((s) => s.lang);
  return useCallback((key, arg) => translate(lang, key, arg), [lang]);
}
