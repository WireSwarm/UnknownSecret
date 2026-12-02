// Rôle : accès au stockage du navigateur (`localStorage`, `sessionStorage`) sans jamais lever, et sa forme injectable pour les tests.
// Contrainte : un stockage refusé (navigation privée, quota, contexte sans stockage) = lecture vide et écriture ignorée, l'outil continue en mémoire.

/** Ce dont le magasin a besoin d'un stockage : lire et écrire une chaîne. */
export interface KeyValueStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
}

/** Stockage du navigateur, tolérant : `get` rend `null` et `set` se tait si le navigateur refuse. */
export function browserStore(kind: "local" | "session"): KeyValueStore {
  const storage = (): Storage | null => {
    try {
      if (typeof window === "undefined") return null;
      return kind === "local" ? window.localStorage : window.sessionStorage;
    } catch {
      return null;
    }
  };
  return {
    get(key) {
      try {
        return storage()?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        storage()?.setItem(key, value);
      } catch {
        // Refus : la valeur vit le temps de la page, c'est voulu.
      }
    },
  };
}

/** Stockage en mémoire, pour les tests et pour le repli. */
export function memoryStore(initial: Record<string, string> = {}): KeyValueStore & {
  data: Map<string, string>;
} {
  const data = new Map(Object.entries(initial));
  return {
    data,
    get: (key) => data.get(key) ?? null,
    set: (key, value) => void data.set(key, value),
  };
}
