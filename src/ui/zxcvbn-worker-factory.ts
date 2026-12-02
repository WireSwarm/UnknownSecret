// Rôle : fabrique du Worker zxcvbn (build normal) ; remplacée par `zxcvbn-worker-none.ts` dans le build `single` par l'alias `#zxcvbn-worker`.
// Contrainte : `new Worker(new URL(...))` est reconnu par Vite, qui émet le fichier du worker à part ; ce fichier ne doit donc pas entrer dans le build `single`.
export const createZxcvbnWorker: (() => Worker) | null = () =>
  new Worker(new URL("./zxcvbn.worker.ts", import.meta.url), { type: "module" });
