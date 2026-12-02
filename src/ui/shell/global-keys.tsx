// Rôle : une seule écoute clavier pour toute la coquille (table de `shortcuts.ts`) et l'avertissement de fermeture quand des favoris existent.
// Contrainte : les touches nues sont ignorées dans un champ ou un dialogue ; `Ctrl+K` marche partout.
import { useEffect, useRef } from "react";

import { commandFor, isTyping } from "../shortcuts";
import { useApp } from "../store";
import { startBeforeUnload } from "../unload";
import { runCommand } from "./commands";

export function GlobalEffects() {
  const armed = useRef(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const r = commandFor(e, armed.current, isTyping(e.target));
      armed.current = r.armed;
      if (!r.command) return;
      e.preventDefault();
      runCommand(r.command);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => startBeforeUnload(() => useApp.getState().history, window), []);
  return null;
}
