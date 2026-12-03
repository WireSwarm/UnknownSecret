// Rôle : analyse zxcvbn asynchrone : par Web Worker (zxcvbn hors du paquet principal), avec repli sur un import dynamique sur le fil principal si le Worker est absent, refusé ou en erreur.
// Contrainte : pas d'interface ici (lot M2d) ; ne lève jamais pour un mot de passe vide (résultat `null`, comme l'ancien outil) ; le repli est silencieux et définitif pour la session.
import type { ZxcvbnResult } from "zxcvbn";
import { createZxcvbnWorker } from "#zxcvbn-worker";

export type { ZxcvbnResult };

/** Ce qu'on attend d'un Worker : de quoi lui parler, l'écouter et l'arrêter. */
export interface WorkerLike {
  postMessage(message: { id: number; password: string }): void;
  addEventListener(type: "message", listener: (e: MessageEvent) => void): void;
  addEventListener(type: "error" | "messageerror", listener: (e: Event) => void): void;
  terminate(): void;
}

export interface AnalyzerDeps {
  /** Crée le Worker ; `null` ou une exception = pas de Worker, on analyse sur le fil principal. */
  makeWorker: (() => WorkerLike) | null;
  /** Import dynamique de zxcvbn pour le fil principal. */
  loadMain: () => Promise<(password: string) => ZxcvbnResult>;
}

export interface Analyzer {
  (password: string): Promise<ZxcvbnResult | null>;
  /** Mode courant, pour les tests et le diagnostic. */
  mode(): "idle" | "worker" | "main";
  dispose(): void;
}

/** Fabrique un analyseur ; un seul Worker, créé à la première demande. */
export function createAnalyzer(deps: AnalyzerDeps): Analyzer {
  let worker: WorkerLike | null = null;
  let broken = deps.makeWorker === null;
  let nextId = 1;
  const pending = new Map<
    number,
    { resolve: (r: ZxcvbnResult | null) => void; password: string }
  >();
  let mainImpl: Promise<(password: string) => ZxcvbnResult> | null = null;

  const onMain = async (password: string): Promise<ZxcvbnResult | null> => {
    mainImpl ??= deps.loadMain();
    const fn = await mainImpl;
    return password ? fn(password) : null;
  };

  /** Le Worker a échoué : on le jette, et les demandes en attente repartent sur le fil principal. */
  const fail = () => {
    broken = true;
    worker?.terminate();
    worker = null;
    const waiting = [...pending.values()];
    pending.clear();
    for (const p of waiting) void onMain(p.password).then(p.resolve);
  };

  const ensureWorker = (): WorkerLike | null => {
    if (broken) return null;
    if (worker) return worker;
    try {
      const w = deps.makeWorker?.() ?? null;
      if (!w) {
        broken = true;
        return null;
      }
      w.addEventListener("message", (e) => {
        const { id, result } = e.data as { id: number; result: ZxcvbnResult | null };
        pending.get(id)?.resolve(result);
        pending.delete(id);
      });
      w.addEventListener("error", fail);
      w.addEventListener("messageerror", fail);
      worker = w;
      return w;
    } catch {
      broken = true;
      return null;
    }
  };

  const analyze = ((password: string) => {
    if (!password) return Promise.resolve(null);
    const w = ensureWorker();
    if (!w) return onMain(password);
    return new Promise<ZxcvbnResult | null>((resolve) => {
      const id = nextId++;
      pending.set(id, { resolve, password });
      try {
        w.postMessage({ id, password });
      } catch {
        fail();
      }
    });
  }) as Analyzer;
  analyze.mode = () => (worker ? "worker" : broken ? "main" : "idle");
  analyze.dispose = () => {
    worker?.terminate();
    worker = null;
    pending.clear();
  };
  return analyze;
}

/** Analyseur de l'application : Worker si possible, sinon fil principal. */
export const analyzePassword: Analyzer = createAnalyzer({
  makeWorker: createZxcvbnWorker,
  loadMain: async () => (await import("zxcvbn")).default,
});
