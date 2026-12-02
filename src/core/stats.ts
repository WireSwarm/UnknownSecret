// Rôle : statistiques d'un mot de passe (comptes par classe, taille UTF-8, états Bcrypt et Compatibilité).
// Contrainte : identifiants stables (indépendants de la langue, contrairement aux `stat-${label}` de l'oracle) ; sans DOM.

/** Plafond de Bcrypt en octets (`PasswordStats.jsx`, seuil 72). */
export const BCRYPT_MAX_BYTES = 72;

export type CharCounts = {
  lower: number;
  upper: number;
  number: number;
  emoji: number;
  symbol: number;
  bytes: number;
};

const EMOJI_RE = /\p{Extended_Pictographic}|\p{Emoji_Presentation}/u;

/** Taille UTF-8 en octets (`TextEncoder`). */
export function utf8Size(password: string): number {
  return new TextEncoder().encode(password).length;
}

/** Longueur en points de code (`[...password].length`, affichée entre parenthèses en longueur aléatoire). */
export function codePointLength(password: string): number {
  return [...password].length;
}

/**
 * Comptes par classe (`PasswordStats.jsx:64-85`) : a-z, A-Z, 0-9, puis les emojis (seulement si
 * `enableEmojiStats`), et « Symboles » = tout le reste (é et α compris).
 */
export function countCharacters(password: string, enableEmojiStats: boolean): CharCounts {
  if (!password) return { lower: 0, upper: 0, number: 0, emoji: 0, symbol: 0, bytes: 0 };
  const chars = Array.from(password);
  let lower = 0;
  let upper = 0;
  let number = 0;
  let emoji = 0;
  for (const char of chars) {
    if (/^[a-z]$/.test(char)) lower++;
    else if (/^[A-Z]$/.test(char)) upper++;
    else if (/^[0-9]$/.test(char)) number++;
    else if (enableEmojiStats && EMOJI_RE.test(char)) emoji++;
  }
  const symbol = chars.length - (lower + upper + number + emoji);
  return { lower, upper, number, emoji, symbol, bytes: utf8Size(password) };
}

/** Identifiants stables des sept cartes, et clé de traduction de leur libellé. */
export const STAT_CARD_IDS = [
  "lowercase",
  "uppercase",
  "numbers",
  "emojis",
  "symbols",
  "bcrypt",
  "compatibility",
] as const;
export type StatCardId = (typeof STAT_CARD_IDS)[number];

export const STAT_LABEL_KEYS = {
  lowercase: "stat_lowercase",
  uppercase: "stat_uppercase",
  numbers: "stat_numbers",
  emojis: "stat_emojis",
  symbols: "stat_symbols",
  bcrypt: "stat_bcrypt",
  compatibility: "stat_compatibility",
} as const satisfies Record<StatCardId, string>;

/** Vert (actif), jaune (prudence) ou gris (neutre) : le code couleur des cartes. */
export type CardStatus = "active" | "caution" | "neutral";

export type StatCard = {
  id: StatCardId;
  labelKey: (typeof STAT_LABEL_KEYS)[StatCardId];
  /** Compte affiché (cartes de ligne 1) ou 0/1 pour Bcrypt et Compatibilité (compte non affiché). */
  count: number;
  /** Les deux cartes de la ligne 2 ne montrent pas leur compte et s'ouvrent au clic. */
  showCount: boolean;
  interactive: boolean;
  status: CardStatus;
};

/** État Bcrypt : vert si le mot de passe tient dans 72 octets, jaune au-delà (`PasswordStats.jsx:96-104`). */
export function bcryptState(password: string): {
  status: CardStatus;
  bytes: number;
  exceeded: boolean;
} {
  const bytes = utf8Size(password);
  const exceeded = Boolean(password) && bytes > BCRYPT_MAX_BYTES;
  const active = Boolean(password) && bytes <= BCRYPT_MAX_BYTES;
  return { status: exceeded ? "caution" : active ? "active" : "neutral", bytes, exceeded };
}

/** État Compatibilité : vert sans risque Unicode, jaune avec (`PasswordStats.jsx:105-113`). */
export function compatibilityState(password: string, hasUnicodeCompat: boolean): CardStatus {
  if (!password) return "neutral";
  return hasUnicodeCompat ? "caution" : "active";
}

/** Les sept cartes dans l'ordre d'affichage : cinq comptes (ligne 1), puis Bcrypt et Compatibilité (ligne 2). */
export function buildStatCards(
  password: string,
  options: { enableEmojiStats: boolean; hasUnicodeCompat: boolean },
): StatCard[] {
  const counts = countCharacters(password, options.enableEmojiStats);
  const countCard = (id: StatCardId, count: number): StatCard => ({
    id,
    labelKey: STAT_LABEL_KEYS[id],
    count,
    showCount: true,
    interactive: false,
    status: count > 0 ? "active" : "neutral",
  });
  const bcrypt = bcryptState(password);
  const compat = compatibilityState(password, options.hasUnicodeCompat);
  return [
    countCard("lowercase", counts.lower),
    countCard("uppercase", counts.upper),
    countCard("numbers", counts.number),
    countCard("emojis", counts.emoji),
    countCard("symbols", counts.symbol),
    {
      id: "bcrypt",
      labelKey: STAT_LABEL_KEYS.bcrypt,
      count: bcrypt.status === "active" ? 1 : 0,
      showCount: false,
      interactive: true,
      status: bcrypt.status,
    },
    {
      id: "compatibility",
      labelKey: STAT_LABEL_KEYS.compatibility,
      count: compat === "active" ? 1 : 0,
      showCount: false,
      interactive: true,
      status: compat,
    },
  ];
}
