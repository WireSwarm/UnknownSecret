// Rôle : source d'aléa injectable du cœur (type RandomInt) et sa version cryptographique de production.
// Contrainte : sans DOM ni React ; `globalThis.crypto.getRandomValues` est la seule source de production.

/** Entier aléatoire dans [0, maxExclusive). Injecté partout : la production passe `cryptoRandomInt`. */
export type RandomInt = (maxExclusive: number) => number;

/** Un uint32 tiré de `crypto.getRandomValues`. */
export function cryptoUint32(): number {
  const array = new Uint32Array(1);
  globalThis.crypto.getRandomValues(array);
  return array[0] as number;
}

/** Version d'origine, avec le biais de modulo (`% max`). */
export const cryptoRandomInt: RandomInt = (maxExclusive) => cryptoUint32() % maxExclusive;
