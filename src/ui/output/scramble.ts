// Rôle : texte du « scramble » (mot de passe brouillé pendant le glisser du curseur de longueur) et son hook d'animation.
// Contrainte : `Math.random` permis ici, c'est cosmétique (spec 8) ; même alphabet que l'origine (GeneratorPanel.jsx:292).
import { useEffect, useState } from "react";

export const SCRAMBLE_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=[]{}|;:,.<>?";

/** Texte aléatoire de `length` caractères de l'alphabet du scramble. */
export function scrambleText(length: number, rand: () => number = Math.random): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += SCRAMBLE_ALPHABET.charAt(Math.floor(rand() * SCRAMBLE_ALPHABET.length));
  }
  return out;
}

/** Texte brouillé renouvelé à chaque image tant que `active` ; vide sinon. Masqué : l'écran dessine des points. */
export function useScrambleText(active: boolean, length: number, visible: boolean): string {
  const [text, setText] = useState("");
  useEffect(() => {
    if (!active || !visible) {
      setText("");
      return;
    }
    let frame = 0;
    const tick = () => {
      setText(scrambleText(length));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, length, visible]);
  return text;
}
