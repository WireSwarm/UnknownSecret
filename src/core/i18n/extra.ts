// Rôle : clés NOUVELLES de la refonte, pour les textes qui étaient codés en dur dans les composants d'origine.
// Contrainte : séparées des dictionnaires d'origine pour que ceux-ci restent comparables mot pour mot à l'oracle ; FR au tutoiement.

/** Libellés français des textes autrefois en dur (inventaire §5). */
export const frExtra = {
  // Mode inspection (GeneratorPanel.jsx:940 et 1.941) : l'infobulle se compose en `U+XXXX - <texte>`.
  inspect_click: "Clique pour inspecter",
  inspect_reveal: "Clique pour révéler les infos Unicode",

  // Infobulles de la jauge d'entropie (EntropyMeter.jsx:120, 153, 158, 160).
  tip_size_utf8:
    "Taille encodée en UTF-8. Clique pour fixer une taille cible en octets (pour bcrypt, etc.).",
  tip_combinations:
    "Nombre total de mots de passe possibles avec le jeu de caractères et la longueur actuels.",
  tip_entropy:
    "Le degré d'aléa et d'imprévisibilité, mesuré en bits. Plus il est élevé, plus le mot de passe est solide.",
  tip_post_quantum: "Résistance post-quantique (ajustée selon l'algorithme de Grover)",
  bits_unit: "bits",

  // Boutons et étiquettes d'accessibilité (UnicodeChecker.jsx:90 et 299, HelpPopover.jsx:179, TopMenu.jsx:64).
  copy: "Copier",
  help: "Aide",
  toggle_menu: "Ouvrir ou fermer le menu",

  // Comptes des cases ASCII (GeneratorPanel.jsx, `26 characters`...) et infobulle du groupe ASCII (l.1561).
  chars_count: (n: number) => `${n} caractères`,
  ascii_group_tooltip: "Tous les symboles de base (U+0000-00FF)",

  // Historique : infobulle du mot de passe masqué (HistoryPanel.jsx:170) et étiquettes des boutons-icônes (sans libellé à l'origine).
  history_reveal_hint: "Clique sur l'œil pour révéler",
  history_toggle_reveal: "Afficher ou masquer le mot de passe",
  history_toggle_favorite: "Basculer en favori",
  history_delete_entry: "Supprimer l'entrée",
  history_rename_entry: "Renommer l'entrée",
} as const;

/** Libellés anglais des mêmes textes : le texte anglais d'origine, tel qu'il était en dur. */
export const enExtra = {
  inspect_click: "Click to inspect",
  inspect_reveal: "Click to reveal Unicode info",

  tip_size_utf8: "UTF-8 Encoded Size. Click to set target byte size (for bcrypt, etc).",
  tip_combinations:
    "Total number of possible password combinations with the current character set and length.",
  tip_entropy:
    "The degree of randomness and unpredictability measured in bits. Higher is stronger.",
  tip_post_quantum: "Post-Quantum Strength (Grover's Algorithm adjusted)",
  bits_unit: "bits",

  copy: "Copy",
  help: "Help",
  toggle_menu: "Toggle menu",

  chars_count: (n: number) => `${n} characters`,
  ascii_group_tooltip: "All the basic symbols (U+0000-00FF)",

  history_reveal_hint: "Click eye to reveal",
  history_toggle_reveal: "Show or hide the password",
  history_toggle_favorite: "Toggle favorite",
  history_delete_entry: "Delete entry",
  history_rename_entry: "Rename entry",
} as const;
