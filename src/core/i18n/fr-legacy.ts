// Rôle : dictionnaire français repris mot pour mot de `translations.js`, fichier de l'origine (`origin/main`, v1.0.2, `1c6a2d4`) ; ne pas retoucher : le test de parité le compare à la fixture figée `__fixtures__/parite-i18n.json`.
// Contrainte : texte d'origine inchangé, même quand il vouvoie ou contient une erreur (liste dans `src/core/PARITE-ETAT.md`).
export const frLegacy = {
  app_subtitle: "Générateur de mots de passe premium",
  tab_config: "Configuration",
  tab_history: "Historique",

  menu_lang: "Langue",
  menu_source_code: "Code source",
  menu_about: "À propos",
  about_title: "À propos",
  about_close: "Fermer",
  about_desc:
    "UnknownSecret génère des mots de passe cryptographiquement sûrs via window.crypto.getRandomValues(). Supporte les caractères ASCII, Unicode étendu, emojis et plus de 60 langues.",

  stop_inspecting: "Arrêter l'inspection",
  hide: "Masquer",
  show: "Afficher",
  regenerate: "Régénérer",
  inspect_characters: "Inspecter les caractères",
  copy_password: "Copier",
  copied: "Copié !",
  toggle_statistics: "Afficher les statistiques",

  custom_configurations: "Configurations personnalisées",
  preset_name_placeholder: "Nom de la configuration...",
  drop_json_import: "Déposer un fichier JSON pour importer",
  presets_added_to_list: "Les préréglages seront ajoutés à votre liste",
  clear: "Effacer",
  sure: "Sûr ?",
  really: "VRAIMENT ?",
  save_current: "Sauvegarder",
  hold_shift_pre: "Maintenez ",
  hold_shift_post: " pour supprimer des préréglages",
  import_presets_title: "Importer des préréglages",
  export_presets_title: "Exporter les préréglages",
  default_configurations: "Configurations par défaut",

  duplicate_presets_title: "Préréglages en double",
  duplicate_presets_exist: "Les préréglages suivants existent déjà :",
  new_presets_added_n: (n: number) =>
    `${n} nouveau${n > 1 ? "x" : ""} pr\xE9r\xE9glage${n > 1 ? "s" : ""} sera${n > 1 ? "ont" : ""} ajout\xE9${n > 1 ? "s" : ""}.`,
  overwrite: "Écraser",
  skip_duplicates: "Ignorer les doublons",

  confirm_save: "Confirmer",
  cancel_save: "Annuler",
  delete_preset_title: "Supprimer le préréglage",

  configuration: "Configuration",
  reset_config: "Réinitialiser",
  reset_config_title: "Réinitialiser la configuration par défaut",

  password_length: "Longueur du mot de passe",
  click_edit_length: "Cliquer pour modifier la longueur",
  click_edit_max: "Cliquer pour modifier le maximum",

  charset_title: "Jeu de caractères",
  lowercase: "Minuscules",
  uppercase: "Majuscules",
  numbers: "Chiffres",
  basic_symbols: "Symboles basiques",
  advanced_symbols: "Symboles avancés",

  set_title_ascii_extended: "ASCII Étendu",
  set_title_symbols_set: "Avec Symboles",
  set_title_active_languages: "Langues Actives",
  set_title_emojis: "Avec Emojis",
  set_title_all_unicode: "Tout Unicode",

  set_desc_ascii_extended: "+ Plus de symboles (Latin étendu A & B (U+0100-024F))",
  set_desc_symbols_set: "+ Flèches, Maths, Monnaie (→∑€...)",
  set_desc_active_languages: "+ Grec, Cyrillique, Hébreu, Arabe (αБא...)",
  set_desc_emojis: "+ Emojis (🎉🔥💻...)",
  set_desc_all_unicode: "+ BMP complet (CJK, Technique...)",
  charset_characters: "caractères",
  included_by: "Inclus dans ",

  options_title: "Options",
  randomize_length_label: "Longueur aléatoire (jusqu'à -",
  click_change_deviation: "Cliquer pour modifier l'écart %",
  randomize_length_help_title: "Longueur aléatoire",
  randomize_length_help:
    "Obscurcit les patterns d'utilisation en randomisant légèrement la longueur. Utile contre les attaques en boîte blanche ou pour éviter des patterns de longueur fixe.",
  ensure_compat_label: "Assurer la compatibilité",
  ensure_compat_help_title: "Assurer la compatibilité",
  ensure_compat_help:
    "Restreint le jeu de caractères pour garantir la présence d'au moins un caractère de chaque bloc actif (minuscules, majuscules, chiffres, symboles).",
  compat_desc: "Garantit au moins un caractère de chaque option de jeu de caractères actif.",

  advanced_title: "Avancé",
  post_quantum_label: "Résistance Post-Quantique",
  post_quantum_help_title: "Résistance Post-Quantique",
  post_quantum_help:
    "Estime la sécurité face aux futures attaques quantiques. L'algorithme de Grover divise l'entropie effective par deux (racine carrée), donc nous divisons l'entropie par 2.",
  post_quantum_desc:
    "Simule l'impact de l'algorithme de Grover : l'entropie effective est divisée par deux (N/2).",
  guarantee_ascii_label: "Garantir ASCII (>=",
  click_change_ascii: "Cliquer pour modifier le % ASCII minimum",
  custom_charset_label: "Jeu de caractères personnalisé",
  custom_charset_desc: "Le mot de passe sera uniquement composé des caractères suivants :",
  add_chars_label: "Ajouter des caractères au jeu",
  add_chars_desc: "J'ajoute les caractères suivants dans les mots de passe :",
  custom_charset_help_title: "Jeu de caractères personnalisé",
  custom_charset_help:
    "Permet un contrôle précis des caractères autorisés pour des exigences spécifiques.",
  add_chars_help_title: "Ajouter des caractères",
  add_chars_help: "Injecte manuellement des caractères spécifiques dans le pool de génération.",
  custom_charset_placeholder: "Ajouter des caractères (ex. ñçµ...)",
  enable_std_charset: "Inclure les caractères standards",
  boost_custom_label: "Augmenter prob. personnalisée (~",
  click_change_weight: "Cliquer pour modifier le poids %",
  boost_custom_help_title: "Augmenter la probabilité personnalisée",
  boost_custom_help:
    "Augmente significativement la probabilité d'apparition de vos caractères personnalisés. Utile quand le pool de base est immense (ex. Unicode).",
  must_include_label: "Caractères obligatoires",
  must_include_help_title: "Caractères obligatoires",
  must_include_help:
    "Garantit la présence de ces caractères dans le mot de passe final. Peut aussi servir de liste autorisée.",
  must_include_placeholder: "ex. @ö5",
  forbidden_label: "Caractères interdits",
  forbidden_help_title: "Caractères interdits",
  forbidden_help:
    "Supprime des caractères spécifiques du pool, empêchant leur rejet par des services avec des contraintes strictes.",
  forbidden_placeholder: "ex. I1l0O",
  remove_forbidden_dupe: "Supprimer les caractères présents dans 'Interdits'",
  remove_include_dupe: "Supprimer les caractères présents dans 'Obligatoires'",
  remove_duplicate: "Supprimer le doublon",
  conflict_title: "Conflit détecté",
  conflict_desc_pre:
    "Certains caractères apparaissent dans les deux champs « Obligatoires » et « Interdits ». C'est impossible à satisfaire (",
  conflict_desc_post: ").",
  import_failed: "Échec de l'importation : format JSON invalide",

  history_title: "Historique",
  hide_all: "Tout masquer",
  show_all: "Tout afficher",
  clear_history: "Effacer",
  clear_history_confirm: "Effacer tout l'historique ? Les favoris seront conservés.",
  no_history: "Aucun historique.",
  no_history_sub: "Les mots de passe générés apparaîtront ici quand copiés.",
  copied_clipboard: "Copié dans le presse-papiers",
  name_placeholder: "Nom",

  stat_lowercase: "Minuscules",
  stat_uppercase: "Majuscules",
  stat_numbers: "Chiffres",
  stat_emojis: "Emojis",
  stat_symbols: "Symboles",
  stat_bcrypt: "Bcrypt",
  stat_compatibility: "Compatibilité",
  bcrypt_compat_title: "Compatibilité Bcrypt",
  bcrypt_compat_desc:
    "Bcrypt est un algorithme de hachage legacy courant avec une limite technique stricte : il ignore toute entrée dépassant 72 octets.",
  bcrypt_exceeded_title: "Limite d'octets dépassée",
  bcrypt_exceeded_desc:
    "Vos caractères multi-octets complexes (emojis, symboles) ont dépassé la limite de 72 octets. Le site cible pourrait tronquer silencieusement le mot de passe.",
  set_to_72: "Limiter à 72 octets",
  unicode_compat_title: "Compatibilité Unicode",
  unicode_compat_desc:
    "Tous les backends ne supportent pas pleinement UTF-8. Les systèmes legacy peuvent remplacer ou rejeter des symboles complexes, réduisant la force du mot de passe.",
  compat_risk_title: "Risque de compatibilité détecté",
  compat_risk_desc:
    "Votre jeu de caractères inclut des caractères Unicode complexes non supportés par tous les systèmes. Suivez les étapes dans la vérification de compatibilité Unicode ci-dessous.",
  goto_compat_check: "Aller à la vérification",
  security_analysis: "Analyse de sécurité",
  algorithm_zxcvbn: "Algorithme : zxcvbn",
  zxcvbn_desc:
    "Conçu pour détecter les mots de passe facilement mémorisables en analysant les mots du dictionnaire, répétitions et patterns communs souvent manqués par les calculateurs d'entropie traditionnels.",
  zxcvbn_note:
    "Note : Cette analyse est moins pertinente pour les mots de passe purement aléatoires générés par cet outil.",
  warning: "Avertissement",
  crack_offline_fast_label: "Fuite de données (Sécurité faible)",
  crack_offline_fast_tooltip:
    "La base de données a fuité et l'algorithme de hachage (ex. MD5) est très rapide. L'attaquant teste 10 milliards de combinaisons par seconde.",
  crack_offline_slow_label: "Fuite de données (Sécurité forte)",
  crack_offline_slow_tooltip:
    "La base de données a fuité, mais le mot de passe est protégé par un algorithme lent (ex. Bcrypt, Argon2). L'attaquant est limité à ~10 000 tests par seconde.",
  crack_unthrottled_label: "Tentatives de connexion (Illimitées)",
  crack_unthrottled_tooltip:
    "Attaque en ligne : le formulaire de connexion n'a pas de protection contre les bots.",
  crack_throttled_label: "Tentatives de connexion (Limitées)",
  crack_throttled_tooltip:
    "Attaque en ligne : le système bloque ou ralentit l'attaquant après quelques tentatives (rate limiting).",

  size_utf8: "Taille (utf-8) :",
  bytes_unit: "octets",
  comb: "Comb. :",
  entropy_label: "Entropie :",
  security_strength: "Niveau de sécurité",
  strength_very_weak: "Très Faible",
  strength_weak: "Faible",
  strength_medium: "Moyen",
  strength_strong: "Fort",
  strength_excellent: "Excellent",
  strength_overkill: "Excessif",
  strength_paranoiac: "Paranoïaque",
  strength_absolute_demon: "Démon Absolu",

  time_instantly: "Instantanément",
  time_seconds: (n: number) => `${n} secondes`,
  time_minutes: (n: number) => `${n} minutes`,
  time_hours: (n: number) => `${n} heures`,
  time_days: (n: number) => `${n} jours`,
  time_years: (n: number) => `${n} ans`,
  time_centuries: "Des siècles",
  time_millennia: "Des millénaires",
  time_millions_years: "Des millions d'années",
  time_billions_years: "Des milliards d'années",
  time_universe_age: "Âge de l'univers",

  unicode_check_title: "Vérification de compatibilité Unicode",
  unicode_check_sub: "Testez si votre service gère correctement les caractères rares",
  lockout_warning_title: "Avertissement : Risque de blocage de compte",
  lockout_warning_desc:
    "Assurez-vous d'avoir toujours des options de récupération de compte (numéro de téléphone, email de secours). Si le mot de passe Unicode n'est pas supporté lors de la connexion, il sera considéré comme perdu et il deviendra impossible de se reconnecter.",
  step1_title: "Créer un compte ou changer de mot de passe",
  step1_desc:
    "Utilisez ce mot de passe pour créer un nouveau compte ou modifier votre mot de passe actuel.",
  step2_title: "Se déconnecter et se reconnecter",
  step2_desc: "Déconnectez-vous, puis tentez de vous reconnecter avec le même mot de passe.",
  step3_title: "Vérifier que ces variantes sont refusées",
  step3_desc:
    "Ces deux mots de passe doivent être rejetés par le système. S'ils sont acceptés, le service ne gère pas l'Unicode correctement.",
  compat_confirmed:
    "Si les 3 étapes réussissent, votre système est compatible Unicode, vous pouvez utiliser des mots de passe contenant des caractères rares en toute sécurité.",
  field1_label: "Mot de passe Unicode",
  field1_status: "✅ UTF-8 valide",
  field2_label: "Avec U+FFFD (caractère de remplacement)",
  field2_status: "❌ Contient \uFFFD (U+FFFD)",
  field3_label: "Sans suffixe Unicode",
  field3_status: "❌ Caractère requis manquant",
} as const;
