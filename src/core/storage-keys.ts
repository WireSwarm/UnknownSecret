// Rôle : clés de stockage du navigateur pour les NOUVELLES données, toutes préfixées `unknownsecret.`.
// Contrainte : les clés de l'ancien outil (usr_gen_params, usr_gen_presets, app_language) ne sont pas ici : elles se reprennent en M1 et M2.
export const STORAGE_KEYS = {
  prefs: "unknownsecret.prefs",
} as const;
