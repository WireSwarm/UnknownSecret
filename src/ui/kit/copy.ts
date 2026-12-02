// Rôle : copier un texte dans le presse-papiers, avec repli hors contexte sécurisé (http://10.160.1.100:<port>).
// Contrainte : renvoie vrai SEULEMENT si la copie a réussi (le « Copié ! » de l'interface en dépend) ; ne lève jamais.

/** Ce dont la copie a besoin du navigateur, injectable pour les tests. */
export interface CopyEnv {
  /** `navigator.clipboard.writeText`, absent hors contexte sécurisé. */
  writeText?: (text: string) => Promise<void>;
  /** Repli : copie par un `textarea` et `execCommand("copy")`. */
  legacyCopy: (text: string) => boolean;
}

/** Copie `text` avec l'environnement donné. */
export async function copyWith(env: CopyEnv, text: string): Promise<boolean> {
  if (env.writeText) {
    try {
      await env.writeText(text);
      return true;
    } catch {
      // Refus (permission, document sans focus) : on tente le repli.
    }
  }
  try {
    return env.legacyCopy(text);
  } catch {
    return false;
  }
}

function legacyCopy(text: string): boolean {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  const active = document.activeElement;
  document.body.appendChild(area);
  area.select();
  try {
    return document.execCommand("copy");
  } finally {
    area.remove();
    if (active instanceof HTMLElement) active.focus();
  }
}

/** Copie `text` : presse-papiers moderne, sinon repli. Vrai si la copie a réussi. */
export function copyText(text: string): Promise<boolean> {
  const clipboard = typeof navigator === "undefined" ? undefined : navigator.clipboard;
  return copyWith(
    { writeText: clipboard ? (t) => clipboard.writeText(t) : undefined, legacyCopy },
    text,
  );
}
