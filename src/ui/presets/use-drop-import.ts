// Rôle : glisser-déposer d'un fichier JSON n'importe où dans la page : rend l'état « un glisser est en cours » (pour la surcouche) et passe le fichier accepté à `onFile`.
// Contrainte : écouteurs sur `document` comme l'origine (compteur dragenter/dragleave, tout `dragenter` ouvre la surcouche) ; un fichier qui n'est pas `application/json` est ignoré sans bruit.
import { useEffect, useRef, useState } from "react";

import { isDroppableJson } from "./import-flow";

export function useDropImport(onFile: (file: File) => void): boolean {
  const [over, setOver] = useState(false);
  const handler = useRef(onFile);
  handler.current = onFile;
  useEffect(() => {
    let depth = 0;
    const enter = (e: DragEvent) => {
      e.preventDefault();
      depth++;
      if (depth === 1) setOver(true);
    };
    const hover = (e: DragEvent) => e.preventDefault();
    const leave = (e: DragEvent) => {
      e.preventDefault();
      depth = Math.max(0, depth - 1);
      if (depth === 0) setOver(false);
    };
    const drop = (e: DragEvent) => {
      e.preventDefault();
      depth = 0;
      setOver(false);
      const file = e.dataTransfer?.files[0];
      if (file && isDroppableJson(file)) handler.current(file);
    };
    document.addEventListener("dragenter", enter);
    document.addEventListener("dragover", hover);
    document.addEventListener("dragleave", leave);
    document.addEventListener("drop", drop);
    return () => {
      document.removeEventListener("dragenter", enter);
      document.removeEventListener("dragover", hover);
      document.removeEventListener("dragleave", leave);
      document.removeEventListener("drop", drop);
    };
  }, []);
  return over;
}
