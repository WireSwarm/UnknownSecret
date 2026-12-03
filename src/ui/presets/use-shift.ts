// Rôle : suit la touche Shift (maintenue ou non) sur toute la fenêtre ; retombe à faux quand la fenêtre perd le focus (jamais bloquée).
// Contrainte : mêmes écouteurs que l'origine (`keydown`, `keyup`, `blur` sur `window`).
import { useEffect, useState } from "react";

export function useShiftHeld(): boolean {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "Shift") setHeld(true);
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "Shift") setHeld(false);
    };
    const blur = () => setHeld(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);
  return held;
}
