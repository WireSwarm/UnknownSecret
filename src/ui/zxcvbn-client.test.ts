// Rôle : vérifie le client zxcvbn : Worker utilisé quand il répond, repli sur le fil principal quand il est absent, refusé à la création ou en erreur, mot de passe vide.
import { describe, expect, it } from "vitest";

import { createAnalyzer, type WorkerLike, type ZxcvbnResult } from "./zxcvbn-client";

const fake = (score: number): ZxcvbnResult => ({
  score: score as ZxcvbnResult["score"],
  guesses: 1,
  crack_times_seconds: {
    online_throttling_100_per_hour: 1,
    online_no_throttling_10_per_second: 1,
    offline_slow_hashing_1e4_per_second: 1,
    offline_fast_hashing_1e10_per_second: 1,
  },
  feedback: { warning: "", suggestions: [] },
});

/** Worker simulé : répond avec le score 3, ou tombe en erreur à la demande. */
function fakeWorker(mode: "ok" | "error") {
  const handlers: Record<string, ((e: never) => void)[]> = {};
  const w: WorkerLike & { terminated: boolean } = {
    terminated: false,
    postMessage(message) {
      queueMicrotask(() => {
        if (mode === "ok") {
          for (const h of handlers.message ?? []) {
            h({ data: { id: message.id, result: fake(3) } } as never);
          }
        } else {
          for (const h of handlers.error ?? []) h({} as never);
        }
      });
    },
    addEventListener(type: string, listener: (e: never) => void) {
      const list = handlers[type] ?? [];
      list.push(listener);
      handlers[type] = list;
    },
    terminate() {
      this.terminated = true;
    },
  };
  return w;
}

const loadMain = async () => () => fake(1);

describe("createAnalyzer", () => {
  it("passe par le Worker quand il répond", async () => {
    const analyze = createAnalyzer({ makeWorker: () => fakeWorker("ok"), loadMain });
    expect(analyze.mode()).toBe("idle");
    expect((await analyze("abc"))?.score).toBe(3);
    expect(analyze.mode()).toBe("worker");
  });

  it("relie chaque réponse à sa demande quand plusieurs partent à la suite", async () => {
    const analyze = createAnalyzer({ makeWorker: () => fakeWorker("ok"), loadMain });
    const both = await Promise.all([analyze("a"), analyze("b")]);
    expect(both.map((r) => r?.score)).toEqual([3, 3]);
  });

  it("sans Worker (build single) : fil principal", async () => {
    const analyze = createAnalyzer({ makeWorker: null, loadMain });
    expect((await analyze("abc"))?.score).toBe(1);
    expect(analyze.mode()).toBe("main");
  });

  it("Worker refusé à la création (SecurityError) : fil principal", async () => {
    const analyze = createAnalyzer({
      makeWorker: () => {
        throw new DOMException("refusé", "SecurityError");
      },
      loadMain,
    });
    expect((await analyze("abc"))?.score).toBe(1);
    expect(analyze.mode()).toBe("main");
  });

  it("Worker en erreur après la création (file://) : la demande en cours repart sur le fil principal, puis tout y reste", async () => {
    const w = fakeWorker("error");
    const analyze = createAnalyzer({ makeWorker: () => w, loadMain });
    expect((await analyze("abc"))?.score).toBe(1);
    expect(w.terminated).toBe(true);
    expect(analyze.mode()).toBe("main");
    expect((await analyze("def"))?.score).toBe(1);
  });

  it("mot de passe vide : null, sans rien créer", async () => {
    let made = 0;
    const analyze = createAnalyzer({
      makeWorker: () => {
        made++;
        return fakeWorker("ok");
      },
      loadMain,
    });
    expect(await analyze("")).toBeNull();
    expect(made).toBe(0);
  });
});
