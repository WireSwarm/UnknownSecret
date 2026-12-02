// Rôle : point d'entrée du cœur pur (sans React ni DOM) : génération, entropie, clés de stockage, configuration, préréglages, statistiques, cassage, vérification Unicode, historique, traductions.
// Contrainte : `src/core` n'importe ni React, ni `src/ui`, ni `src/app` ; se teste sans navigateur.

export {
  type BuildCharsetParams,
  buildCharset,
  CHAR_SETS,
  getCharsetSizes,
  HIERARCHY,
  type HierarchyId,
  isInDenyList,
} from "./charsets";
export * from "./config";
export * from "./crack";
export {
  BAR_LABEL_OFFSET_PX,
  BIGINT_LENGTH_LIMIT,
  barWidthCss,
  computeEntropy,
  type EntropyResult,
  formatCombinations,
  type Halo,
  STRENGTH_TIERS,
  type Strength,
  type StrengthTierId,
  strengthTier,
} from "./entropy";
export {
  type ActiveGroups,
  charByteSize,
  type GenerateParams,
  type GenerateResult,
  generatePassword,
} from "./generate";
export * from "./history";
export * from "./i18n";
export { buildPool, customCopies, type PoolParams } from "./pool";
export * from "./presets";
export { cryptoRandomInt, cryptoUint32, makeRandomInt, type RandomInt } from "./random";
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
