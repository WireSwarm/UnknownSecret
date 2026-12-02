// Rôle : point d'entrée du cœur pur (sans React ni DOM), vide pour l'instant : le cœur arrive en M1.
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
export { buildPool, customCopies, type PoolParams } from "./pool";
export { cryptoRandomInt, cryptoUint32, makeRandomInt, type RandomInt } from "./random";
export { STORAGE_KEYS } from "./storage-keys";
