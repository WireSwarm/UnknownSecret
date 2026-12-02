// Rôle : source d'aléa injectable du cœur (type RandomInt) et sa version cryptographique à tirage par rejet.
// Contrainte : sans DOM ni React ; `globalThis.crypto.getRandomValues` est la seule source de production.

/** Entier aléatoire dans [0, maxExclusive). Injecté partout : la production passe `cryptoRandomInt`. */
export type RandomInt = (maxExclusive: number) => number;

const UINT32_RANGE = 2 ** 32;

/** Un uint32 tiré de `crypto.getRandomValues`. */
export function cryptoUint32(): number {
  const array = new Uint32Array(1);
  globalThis.crypto.getRandomValues(array);
  return array[0] as number;
}

/**
 * Entier uniforme dans [0, max) à partir d'une source uint32, par rejet (correction C3) :
 * les valeurs au-dessus du plus grand multiple de `max` sont écartées au lieu d'être repliées
 * par `% max`, ce qui biaiserait les premiers résultats.
 */
export function makeRandomInt(nextUint32: () => number): RandomInt {
  return (maxExclusive) => {
    if (!Number.isInteger(maxExclusive) || maxExclusive < 1 || maxExclusive > UINT32_RANGE) {
      throw new RangeError(`maxExclusive invalide : ${maxExclusive}`);
    }
    const limit = Math.floor(UINT32_RANGE / maxExclusive) * maxExclusive;
    let value = nextUint32();
    while (value >= limit) value = nextUint32();
    return value % maxExclusive;
  };
}

export const cryptoRandomInt: RandomInt = makeRandomInt(cryptoUint32);
