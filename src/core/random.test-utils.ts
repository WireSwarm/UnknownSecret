// Rôle : sources d'aléa déterministes pour les tests (suite uint32 à graine fixe, modulo).
// Contrainte : jamais importé par du code de production ; la même graine donne la même suite des deux côtés d'un test de parité.

/** Générateur uint32 déterministe (mulberry32). */
export function seededUint32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) >>> 0;
  };
}

/** `RandomInt` par modulo sur une suite uint32 : le comportement exact de l'oracle `% max`. */
export function moduloRandomInt(next: () => number): (maxExclusive: number) => number {
  return (maxExclusive) => next() % maxExclusive;
}

/** `RandomInt` déterministe à graine fixe, au sens de l'oracle (modulo). */
export function seededRandomInt(seed: number): (maxExclusive: number) => number {
  return moduloRandomInt(seededUint32(seed));
}
