// Rôle : build `single` : pas de Worker (le fichier du worker ne ferait pas partie du fichier unique, et un `file://` le refuserait), l'analyse passe par le fil principal.
export const createZxcvbnWorker: (() => Worker) | null = null;
