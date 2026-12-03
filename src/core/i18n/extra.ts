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

  // Coquille (lot M2a) : thème, langue, menu, palette, aide, onglets, emplacements, boîtes de dialogue.
  theme_label: "Thème",
  theme_system: "Système",
  theme_light: "Clair",
  theme_dark: "Sombre",
  menu_shortcuts: "Raccourcis clavier",
  erp_back: "Retour à l'ERP",
  palette_title: "Palette de commandes",
  palette_input: "Rechercher une commande",
  palette_placeholder: "Tape une commande",
  palette_none: "Aucune commande ne correspond",
  palette_open: "Ouvrir la palette de commandes",
  palette_group_nav: "Panneaux",
  palette_group_action: "Mot de passe",
  palette_group_display: "Affichage",
  help_title: "Raccourcis clavier",
  help_group_general: "Général",
  help_palette: "Palette de commandes",
  help_help: "Cette aide",
  help_tab_config: "Onglet Configuration",
  help_tab_history: "Onglet Historique",
  help_theme: "Changer de thème",
  help_lang: "Changer de langue",
  help_regenerate: "Régénérer le mot de passe",
  help_copy: "Copier le mot de passe",
  help_not_in_field: "Les touches seules sont ignorées quand tu écris dans un champ.",
  right_panel_label: "Panneaux de réglages et d'historique",
  slot_pending: "À venir",
  slot_output: "Carte de sortie",
  slot_stats: "Statistiques et sécurité",
  slot_presets: "Préréglages",
  slot_unicode_check: "Vérification Unicode",
  confirm_ok: "Confirmer",
  confirm_cancel: "Annuler",
  toast_dismiss: "Fermer la notification",
  copy_failed: "Copie impossible",

  // Lot M2d : états des cartes lus par les lecteurs d'écran (la couleur seule ne suffit pas) et marque de l'affichage provisoire.
  stat_state_ok: "Sans risque",
  stat_state_caution: "Prudence",

  // Lot M2b : carte de sortie (masquage rendu par nos soins, mode inspection au clavier).
  password_hidden_label: (n: number) => `mot de passe masqué, ${n} caractères`,
  inspect_group_label:
    "Caractères du mot de passe : flèches pour passer de l'un à l'autre, Entrée pour inspecter, Échap pour quitter",
  inspect_char_hidden: (n: number) => `Caractère ${n}`,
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

  theme_label: "Theme",
  theme_system: "System",
  theme_light: "Light",
  theme_dark: "Dark",
  menu_shortcuts: "Keyboard shortcuts",
  erp_back: "Back to the ERP",
  palette_title: "Command palette",
  palette_input: "Search a command",
  palette_placeholder: "Type a command",
  palette_none: "No matching command",
  palette_open: "Open the command palette",
  palette_group_nav: "Panels",
  palette_group_action: "Password",
  palette_group_display: "Display",
  help_title: "Keyboard shortcuts",
  help_group_general: "General",
  help_palette: "Command palette",
  help_help: "This help",
  help_tab_config: "Configuration tab",
  help_tab_history: "History tab",
  help_theme: "Change theme",
  help_lang: "Change language",
  help_regenerate: "Regenerate the password",
  help_copy: "Copy the password",
  help_not_in_field: "Single keys are ignored while you type in a field.",
  right_panel_label: "Settings and history panels",
  slot_pending: "Coming soon",
  slot_output: "Output card",
  slot_stats: "Statistics and security",
  slot_presets: "Presets",
  slot_unicode_check: "Unicode check",
  confirm_ok: "Confirm",
  confirm_cancel: "Cancel",
  toast_dismiss: "Dismiss notification",
  copy_failed: "Copy failed",

  stat_state_ok: "No risk",
  stat_state_caution: "Caution",

  password_hidden_label: (n: number) => `hidden password, ${n} characters`,
  inspect_group_label:
    "Password characters: arrow keys to move between them, Enter to inspect, Escape to leave",
  inspect_char_hidden: (n: number) => `Character ${n}`,
} as const;
