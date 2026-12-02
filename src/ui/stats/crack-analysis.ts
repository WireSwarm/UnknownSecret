// Rôle : décide comment un mot de passe est analysé (raccourci du cœur ou zxcvbn) pour la section « Analyse de sécurité ».
// Contrainte : sans React ; l'analyseur est injecté (production : `analyzePassword`, Worker puis repli sur le fil principal).
import { type ZxcvbnResult as CoreResult, shortcutResult, shouldShortcut } from "@/core";

export type Analyze = (password: string) => Promise<CoreResult | null>;

/** Raccourci pour les mots de passe longs (≥ 40 caractères ou > 130 bits estimés), sinon zxcvbn. Vide : `null`. */
export async function analyzeCrack(password: string, analyze: Analyze): Promise<CoreResult | null> {
  if (!password) return null;
  if (shouldShortcut(password)) return shortcutResult();
  return analyze(password);
}
