// Rôle : résultat zxcvbn d'un mot de passe, avec anti-rebond de 600 ms et état « en calcul » (indicateur de chargement).
// Contrainte : même séquence que l'oracle (minuterie, puis deux images d'animation pour que l'état « en calcul » soit peint) ; une réponse périmée est ignorée.
import { useEffect, useState } from "react";

import { ZXCVBN_DEBOUNCE_MS, type ZxcvbnResult } from "@/core";
import { analyzePassword } from "../zxcvbn-client";
import { analyzeCrack } from "./crack-analysis";

export function useCrackResult(password: string): {
  result: ZxcvbnResult | null;
  calculating: boolean;
} {
  const [result, setResult] = useState<ZxcvbnResult | null>(null);
  const [calculating, setCalculating] = useState(false);

  useEffect(() => {
    if (!password) {
      setResult(null);
      setCalculating(false);
      return;
    }
    setCalculating(true);
    let stale = false;
    let frame = 0;
    const timer = setTimeout(() => {
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          void analyzeCrack(password, analyzePassword).then((r) => {
            if (stale) return;
            setResult(r);
            setCalculating(false);
          });
        });
      });
    }, ZXCVBN_DEBOUNCE_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [password]);

  return { result, calculating };
}
