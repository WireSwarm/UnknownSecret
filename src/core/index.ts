// Rôle : point d'entrée du cœur pur (sans React ni DOM) : clés de stockage, configuration, préréglages, statistiques, cassage, vérification Unicode, historique, traductions.
// Contrainte : `src/core` n'importe ni React, ni `src/ui`, ni `src/app` ; se teste sans navigateur.
export * from "./config";
export * from "./crack";
export * from "./history";
export * from "./i18n";
export * from "./presets";
export * from "./stats";
export * from "./storage-keys";
// `RandomInt` y est déclaré localement : M1a l'exporte depuis `random.ts`, on ne le réexporte pas ici.
export {
  BASE_ALPHABET,
  BASE_LENGTH,
  type CheckSample,
  checkFields,
  generateBase,
  newCheckSample,
  pickSuffix,
  REPLACEMENT_CHAR,
  SPECIAL_SUFFIXES,
  type UnicodeCheckField,
  type UnicodeCheckFieldId,
} from "./unicode-check";
