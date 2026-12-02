// Rôle : temps de cassage zxcvbn (raccourci, scénarios, racine post-quantique, mise en forme des durées en clés de traduction).
// Contrainte : règle du raccourci à l'identique de `PasswordStats.jsx:36-47` (unités UTF-16 pour la longueur) ; aucun texte ici, que des clés.

/** Anti-rebond avant le calcul (`PasswordStats.jsx:49`). */
export const ZXCVBN_DEBOUNCE_MS = 600;

/** Au-delà, zxcvbn n'est pas lancé et le résultat est fixe (inv. §6.10). */
export const SHORTCUT_MIN_LENGTH = 40;
export const SHORTCUT_MIN_BITS = 130;
export const SHORTCUT_SECONDS = 1e25;

/** Les quatre temps de `crack_times_seconds` de zxcvbn utilisés par l'outil. */
export type CrackTimes = {
  online_throttling_100_per_hour: number;
  online_no_throttling_10_per_second: number;
  offline_fast_hashing_1e10_per_second: number;
  offline_slow_hashing_1e4_per_second: number;
};

/** Sous-ensemble du résultat zxcvbn que l'outil lit (`score` et `suggestions` ne sont pas affichés). */
export type ZxcvbnResult = {
  score: number;
  crack_times_seconds: CrackTimes;
  feedback: { warning: string; suggestions: string[] };
};

/**
 * Raccourci : `true` si l'estimation `length × log2(caractères distincts)` dépasse 130 bits ou si la
 * longueur atteint 40. `length` est en unités UTF-16, les distincts en points de code (comme l'oracle).
 */
export function shouldShortcut(password: string): boolean {
  const uniqueChars = new Set(password).size;
  const estimatedEntropy = password.length * Math.log2(uniqueChars || 1);
  return estimatedEntropy > SHORTCUT_MIN_BITS || password.length >= SHORTCUT_MIN_LENGTH;
}

/** Résultat fixe du raccourci : 1e25 s partout, aucun avertissement. */
export function shortcutResult(): ZxcvbnResult {
  return {
    score: 4,
    crack_times_seconds: {
      online_throttling_100_per_hour: SHORTCUT_SECONDS,
      online_no_throttling_10_per_second: SHORTCUT_SECONDS,
      offline_fast_hashing_1e10_per_second: SHORTCUT_SECONDS,
      offline_slow_hashing_1e4_per_second: SHORTCUT_SECONDS,
    },
    feedback: { warning: "", suggestions: [] },
  };
}

/** Temps affichés pendant le calcul : zéros (`PasswordStats.jsx:353-358`), masqués par un texte brouillé. */
export function loadingTimes(): CrackTimes {
  return {
    online_throttling_100_per_hour: 0,
    online_no_throttling_10_per_second: 0,
    offline_fast_hashing_1e10_per_second: 0,
    offline_slow_hashing_1e4_per_second: 0,
  };
}

/** Longueur du texte brouillé d'un panneau : 10 à 14 caractères (`PasswordStats.jsx:563`). */
export function scrambleLength(random: () => number): number {
  return 10 + Math.floor(random() * 5);
}

/** Un scénario de cassage : clé du temps zxcvbn, clés de libellé et d'aide, cadence affichée, identifiant stable. */
export type CrackScenario = {
  id: "offline-fast" | "offline-slow" | "unthrottled" | "throttled";
  timesKey: keyof CrackTimes;
  labelKey: string;
  tooltipKey: string;
  /** Cadence affichée entre parenthèses (identique dans les deux langues). */
  rate: string;
};

/** Les quatre scénarios, dans l'ordre d'affichage (`PasswordStats.jsx:593-598`). */
export const CRACK_SCENARIOS: readonly CrackScenario[] = [
  {
    id: "offline-fast",
    timesKey: "offline_fast_hashing_1e10_per_second",
    labelKey: "crack_offline_fast_label",
    tooltipKey: "crack_offline_fast_tooltip",
    rate: "10B/sec",
  },
  {
    id: "offline-slow",
    timesKey: "offline_slow_hashing_1e4_per_second",
    labelKey: "crack_offline_slow_label",
    tooltipKey: "crack_offline_slow_tooltip",
    rate: "10k/sec",
  },
  {
    id: "unthrottled",
    timesKey: "online_no_throttling_10_per_second",
    labelKey: "crack_unthrottled_label",
    tooltipKey: "crack_unthrottled_tooltip",
    rate: "10/sec",
  },
  {
    id: "throttled",
    timesKey: "online_throttling_100_per_hour",
    labelKey: "crack_throttled_label",
    tooltipKey: "crack_throttled_tooltip",
    rate: "100/hour",
  },
];

export type DurationKey =
  | "time_instantly"
  | "time_seconds"
  | "time_minutes"
  | "time_hours"
  | "time_days"
  | "time_years"
  | "time_centuries"
  | "time_millennia"
  | "time_millions_years"
  | "time_billions_years"
  | "time_universe_age";

/** Durée rendue : une clé de traduction et, pour les clés à valeur-fonction, le nombre. */
export type Duration = { key: DurationKey; n?: number };

/** Post-quantique : la durée affichée est la racine carrée des secondes (`PasswordStats.jsx:577`). */
export function effectiveSeconds(seconds: number, postQuantum: boolean): number {
  return postQuantum ? Math.sqrt(seconds) : seconds;
}

const YEAR = 31536000;

/** Mise en forme d'une durée, mêmes seuils que `formatTime` (`PasswordStats.jsx:576-591`). */
export function formatDuration(seconds: number, postQuantum: boolean): Duration {
  const val = effectiveSeconds(seconds, postQuantum);
  if (val < 1) return { key: "time_instantly" };
  if (val < 60) return { key: "time_seconds", n: Math.round(val) };
  if (val < 3600) return { key: "time_minutes", n: Math.round(val / 60) };
  if (val < 86400) return { key: "time_hours", n: Math.round(val / 3600) };
  if (val < YEAR) return { key: "time_days", n: Math.round(val / 86400) };
  if (val < YEAR * 100) return { key: "time_years", n: Math.round(val / YEAR) };
  if (val < YEAR * 1000) return { key: "time_centuries" };
  if (val < YEAR * 1e6) return { key: "time_millennia" };
  if (val < YEAR * 1e9) return { key: "time_millions_years" };
  if (val < YEAR * 14e9) return { key: "time_billions_years" };
  return { key: "time_universe_age" };
}
