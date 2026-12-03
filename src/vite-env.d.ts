// Rôle : types d'environnement Vite (import.meta.env.BASE_URL).
/// <reference types="vite/client" />

/** Version du paquet, injectée par Vite. */
declare const __APP_VERSION__: string;
/** Lien de retour vers l'ERP (vide = aucun bouton), fourni par le build. */
declare const __LIEN_ERP__: string;
/** Lien vers le diagramme (vide = aucun bouton), fourni par le build. */
declare const __LIEN_DIAGRAMME__: string;
