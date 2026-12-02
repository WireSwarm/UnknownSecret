// Rôle : vérifie la triple confirmation « Effacer » : trois appuis effacent, 3 s sans appui remettent à zéro à chaque étape.
import { describe, expect, it, vi } from "vitest";

import { createClearConfirm } from "./clear-confirm";

function setup() {
  vi.useFakeTimers();
  const levels: number[] = [];
  let cleared = 0;
  const c = createClearConfirm({ onLevel: (l) => levels.push(l), onClear: () => cleared++ });
  return { c, levels, cleared: () => cleared };
}

describe("createClearConfirm", () => {
  it("trois appuis rapprochés effacent, puis retour à zéro", () => {
    const { c, levels, cleared } = setup();
    c.press();
    c.press();
    expect(cleared()).toBe(0);
    c.press();
    expect(cleared()).toBe(1);
    expect(levels).toEqual([1, 2, 0]);
    vi.advanceTimersByTime(10_000);
    expect(levels).toEqual([1, 2, 0]);
    vi.useRealTimers();
  });

  it("3 s sans appui remettent à zéro à l'étape 1 et à l'étape 2", () => {
    const { c, levels, cleared } = setup();
    c.press();
    vi.advanceTimersByTime(2_999);
    expect(c.level()).toBe(1);
    vi.advanceTimersByTime(1);
    expect(c.level()).toBe(0);
    c.press();
    c.press();
    vi.advanceTimersByTime(3_000);
    expect(c.level()).toBe(0);
    c.press();
    expect(c.level()).toBe(1);
    expect(cleared()).toBe(0);
    expect(levels).toEqual([1, 0, 1, 2, 0, 1]);
    vi.useRealTimers();
  });

  it("un appui à l'étape 2 repousse le minuteur : l'étape 1 ne remet pas à zéro l'étape 2", () => {
    const { c } = setup();
    c.press();
    vi.advanceTimersByTime(2_000);
    c.press();
    vi.advanceTimersByTime(2_000);
    expect(c.level()).toBe(2);
    vi.advanceTimersByTime(1_000);
    expect(c.level()).toBe(0);
    vi.useRealTimers();
  });

  it("dispose annule le minuteur en attente", () => {
    const { c, levels } = setup();
    c.press();
    c.dispose();
    vi.advanceTimersByTime(5_000);
    expect(levels).toEqual([1]);
    vi.useRealTimers();
  });
});
