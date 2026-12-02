// Rôle : vérifie que l'avertissement de fermeture n'a lieu que s'il existe un favori, et qu'on peut le retirer.
import { describe, expect, it } from "vitest";

import type { HistoryEntry } from "@/core";
import { startBeforeUnload } from "./unload";

const entry = (favorite: boolean): HistoryEntry => ({
  id: "1",
  password: "p",
  entropy: 1,
  timestamp: 1,
  favorite,
  name: "",
});

function fakeWindow() {
  const listeners = new Set<(e: BeforeUnloadEvent) => void>();
  return {
    listeners,
    addEventListener: (_: string, l: (e: BeforeUnloadEvent) => void) => void listeners.add(l),
    removeEventListener: (_: string, l: (e: BeforeUnloadEvent) => void) => void listeners.delete(l),
  };
}

function fire(win: ReturnType<typeof fakeWindow>) {
  let prevented = false;
  const event = {
    preventDefault: () => {
      prevented = true;
    },
    returnValue: undefined as unknown,
  } as unknown as BeforeUnloadEvent;
  for (const l of win.listeners) l(event);
  return { prevented, returnValue: event.returnValue };
}

describe("startBeforeUnload", () => {
  it("avertit seulement s'il existe un favori", () => {
    const win = fakeWindow();
    let history = [entry(false)];
    startBeforeUnload(() => history, win as unknown as Window);
    expect(fire(win).prevented).toBe(false);
    history = [entry(false), entry(true)];
    expect(fire(win)).toEqual({ prevented: true, returnValue: "" });
  });
  it("se retire", () => {
    const win = fakeWindow();
    const stop = startBeforeUnload(() => [entry(true)], win as unknown as Window);
    stop();
    expect(win.listeners.size).toBe(0);
  });
});
