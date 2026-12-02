// Rôle : lecture des fixtures de parité figées (sorties de l'ancien code d'origine, `origin/main` v1.0.2, `1c6a2d4`) pour les tests du cœur.
// Contrainte : réservé aux tests, jamais importé par du code de production ; les fixtures ne se réécrivent pas à la main.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export function fixturePath(name: string): string {
  return new URL(`./__fixtures__/parite-${name}.json`, import.meta.url).pathname;
}

export function readFixture<T>(name: string): T {
  return JSON.parse(readFileSync(fixturePath(name), "utf8")) as T;
}

/** Empreinte stable d'une valeur JSON (clé de recherche, ou preuve d'égalité pour les gros tableaux). */
export function digest(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

const tables = new Map<string, Record<string, unknown>>();
function table<T>(name: string): Record<string, T> {
  const known = tables.get(name);
  if (known) return known as Record<string, T>;
  const loaded = readFixture<Record<string, unknown>>(name);
  tables.set(name, loaded);
  return loaded as Record<string, T>;
}

function lookup<T>(name: string, key: string): T {
  const row = table<T>(name)[key];
  if (row === undefined) throw new Error(`fixture de parité "${name}" : entrée absente (${key})`);
  return row;
}

interface GenerateRow {
  password: string;
  entropy: number;
  combinations: string | null;
  next: number;
}

export interface OracleGenerated {
  password: string;
  entropy: number;
  combinations?: bigint;
  /** Prochain tirage de la suite après l'appel : prouve la même consommation de l'aléa. */
  next: number;
}

/** Sortie figée de `generatePassword` d'origine pour (paramètres, graine). */
export async function oracleGenerate(
  params: Record<string, unknown>,
  seed: number,
): Promise<OracleGenerated> {
  const key = digest({ params, seed });
  const row = lookup<GenerateRow>("generate", key);
  const out: OracleGenerated = { password: row.password, entropy: row.entropy, next: row.next };
  if (row.combinations !== null) out.combinations = BigInt(row.combinations);
  return out;
}

/** Sortie figée de `buildCharset` d'origine : empreinte du tableau (élément par élément) et taille. */
export function oracleCharsetProof(p: {
  tokens?: string[];
  excludeChars?: string;
  includeChars?: string;
}): { sha: string; size: number } {
  const key = digest(p);
  return lookup("charsets-build", key);
}

export function proof(set: readonly string[]): { sha: string; size: number } {
  return { sha: digest(set), size: set.length };
}

export interface PoolConfig {
  tokens: string[];
  exclude: string;
  include: string;
  customCharset: string;
  standardCharsetDisabled: boolean;
  customWeight: number;
}

/** Empreinte figée du pool construit comme `handleGenerate` d'origine (GeneratorPanel.jsx:384-425). */
export function oraclePoolProof(
  config: PoolConfig,
  options: { fixForbiddenOnStandardSet?: boolean } = {},
): { sha: string; size: number } {
  const key = digest({ config, options });
  return lookup("pool", key);
}
