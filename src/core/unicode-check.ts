// Rôle : mot de passe de test de la vérification de compatibilité Unicode, ses variantes et leurs statuts.
// Contrainte : l'aléa est injecté (`RandomInt`) ; correction C2 : la production passe une source `crypto`, jamais `Math.random`.

/** Tirage d'un entier dans `[0, maxExclusive)`. M1a fournit `cryptoRandomInt` ; les tests passent une source déterministe. */
export type RandomInt = (maxExclusive: number) => number;

/** Alphabet des 10 caractères de base (`UnicodeChecker.jsx:38`). */
export const BASE_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=[]{}|;:,.<>?";
export const BASE_LENGTH = 10;

/** Les 17 suffixes (cunéiforme et hiéroglyphe, `UnicodeChecker.jsx:33-36`). */
export const SPECIAL_SUFFIXES: readonly string[] = [
  "𒁦",
  "𒃯",
  "𒀌",
  "𒂐",
  "𒇰",
  "𒅒",
  "𒄆",
  "𒆮",
  "𒅋",
  "𒆝",
  "𒈰",
  "𒉲",
  "𒈷",
  "𒉹",
  "𒊼",
  "𒎉",
  "𓁑",
];

/** Caractère de remplacement U+FFFD de la variante « avec U+FFFD ». */
export const REPLACEMENT_CHAR = "�";

export type CheckSample = { base: string; suffix: string };

/** 10 caractères tirés un à un dans l'alphabet (alphabet ASCII : unités UTF-16 = points de code). */
export function generateBase(rng: RandomInt): string {
  let pwd = "";
  for (let i = 0; i < BASE_LENGTH; i++) pwd += BASE_ALPHABET.charAt(rng(BASE_ALPHABET.length));
  return pwd;
}

/** Un suffixe parmi les 17. */
export function pickSuffix(rng: RandomInt): string {
  return SPECIAL_SUFFIXES[rng(SPECIAL_SUFFIXES.length)] as string;
}

/** Nouveau mot de passe de test : la base d'abord, le suffixe ensuite (même ordre de tirage que l'oracle). */
export function newCheckSample(rng: RandomInt): CheckSample {
  const base = generateBase(rng);
  return { base, suffix: pickSuffix(rng) };
}

export type UnicodeCheckFieldId = "unicode" | "replacement" | "no-suffix";

export type UnicodeCheckField = {
  id: UnicodeCheckFieldId;
  /** Index d'affichage (`unicode-checker-field-${index}`, 1 à 3). */
  index: 1 | 2 | 3;
  value: string;
  /** « valid » pour le mot de passe Unicode, « invalid » pour les deux variantes qui doivent être refusées. */
  status: "valid" | "invalid";
  labelKey: "field1_label" | "field2_label" | "field3_label";
  statusKey: "field1_status" | "field2_status" | "field3_status";
};

/** Les trois champs : Unicode (base + suffixe), « avec U+FFFD » (base + U+FFFD), « sans suffixe » (base seule). */
export function checkFields(
  sample: CheckSample,
): [UnicodeCheckField, UnicodeCheckField, UnicodeCheckField] {
  return [
    {
      id: "unicode",
      index: 1,
      value: sample.base + sample.suffix,
      status: "valid",
      labelKey: "field1_label",
      statusKey: "field1_status",
    },
    {
      id: "replacement",
      index: 2,
      value: sample.base + REPLACEMENT_CHAR,
      status: "invalid",
      labelKey: "field2_label",
      statusKey: "field2_status",
    },
    {
      id: "no-suffix",
      index: 3,
      value: sample.base,
      status: "invalid",
      labelKey: "field3_label",
      statusKey: "field3_status",
    },
  ];
}
