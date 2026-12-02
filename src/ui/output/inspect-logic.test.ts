import { describe, expect, it } from "vitest";

import {
  cellText,
  codePointHex,
  compartUrl,
  edgeScrollSpeed,
  hoverShift,
  isInvisibleCodePoint,
  nextIndex,
  splitCodePoints,
  unicodeLabel,
} from "./inspect-logic";

describe("découpage en points de code", () => {
  it("garde un emoji entier et compte une paire de substitution pour un caractère", () => {
    expect(splitCodePoints("a😀b")).toEqual(["a", "😀", "b"]);
    expect(splitCodePoints("😀".repeat(3))).toHaveLength(3);
  });
  it("sépare une marque combinante (c'est un point de code inspectable)", () => {
    expect(splitCodePoints("é")).toEqual(["e", "́"]);
  });
  it("texte vide : aucune cellule", () => {
    expect(splitCodePoints("")).toEqual([]);
  });
});

describe("code U+XXXX", () => {
  it("au moins 4 chiffres hexadécimaux, en majuscules", () => {
    expect(codePointHex("w")).toBe("0077");
    expect(unicodeLabel("A")).toBe("U+0041");
    expect(unicodeLabel("é")).toBe("U+00E9");
    expect(unicodeLabel("😀")).toBe("U+1F600");
    expect(unicodeLabel("\u{10FFFF}")).toBe("U+10FFFF");
  });
  it("adresse compart.com", () => {
    expect(compartUrl("w")).toBe("https://www.compart.com/en/unicode/U+0077");
    expect(compartUrl("😀")).toBe("https://www.compart.com/en/unicode/U+1F600");
  });
});

describe("caractères invisibles", () => {
  it.each(["​", "­", "́", "\u0000", " ", "　", "﻿", " ", ""])("U+%#x est invisible", (char) => {
    expect(isInvisibleCodePoint(char)).toBe(true);
  });
  it.each(["a", "Z", "5", "é", "中", "😀", "€"])("%s est visible", (char) => {
    expect(isInvisibleCodePoint(char)).toBe(false);
  });
});

describe("texte de la cellule", () => {
  it("espace rendue insécable, point quand masqué", () => {
    expect(cellText(" ", true)).toBe(" ");
    expect(cellText("a", true)).toBe("a");
    expect(cellText("a", false)).toBe("•");
  });
});

describe("vitesse de défilement aux bords", () => {
  const box = { left: 100, right: 600, top: 50, bottom: 80 };
  it("nulle au milieu et hors de la bande verticale", () => {
    expect(edgeScrollSpeed({ x: 350, y: 65 }, box)).toBe(0);
    expect(edgeScrollSpeed({ x: 595, y: 200 }, box)).toBe(0);
    expect(edgeScrollSpeed({ x: 595, y: 20 }, box)).toBe(0);
  });
  it("maximale (6) sur le bord, vers la droite ou la gauche", () => {
    expect(edgeScrollSpeed({ x: 600, y: 65 }, box)).toBe(6);
    expect(edgeScrollSpeed({ x: 100, y: 65 }, box)).toBe(-6);
  });
  it("proportionnelle dans la zone de 60 px", () => {
    expect(edgeScrollSpeed({ x: 570, y: 65 }, box)).toBeCloseTo(3);
    expect(edgeScrollSpeed({ x: 130, y: 65 }, box)).toBeCloseTo(-3);
    expect(edgeScrollSpeed({ x: 541, y: 65 }, box)).toBeCloseTo(6 * (1 - 59 / 60));
  });
  it("tolère 20 px au-dessus et au-dessous de la bande", () => {
    expect(edgeScrollSpeed({ x: 600, y: 31 }, box)).toBe(6);
    expect(edgeScrollSpeed({ x: 600, y: 99 }, box)).toBe(6);
    expect(edgeScrollSpeed({ x: 600, y: 29 }, box)).toBe(0);
  });
  it("hors de la bande à gauche et à droite : rien", () => {
    expect(edgeScrollSpeed({ x: 50, y: 65 }, box)).toBe(0);
    expect(edgeScrollSpeed({ x: 650, y: 65 }, box)).toBe(0);
  });
});

describe("décalage de l'agrandissement", () => {
  const strip = { left: 0, right: 500 };
  it("0 quand la cellule agrandie tient", () => {
    expect(hoverShift({ left: 240, right: 260 }, strip)).toBe(0);
  });
  it("pousse vers la droite ce qui dépasse à gauche", () => {
    // Cellule de 20 px centrée en 10 : agrandie elle va de -15 à 35.
    expect(hoverShift({ left: 0, right: 20 }, strip)).toBeCloseTo(15);
  });
  it("pousse vers la gauche ce qui dépasse à droite", () => {
    expect(hoverShift({ left: 480, right: 500 }, strip)).toBeCloseTo(-15);
  });
  it("garde le pointeur sur la cellule agrandie", () => {
    const cell = { left: 495, right: 509 };
    const dx = hoverShift(cell, strip);
    const c = 502;
    const half = 7 * 2.5;
    expect(c + dx - half).toBeGreaterThanOrEqual(0);
    expect(c + dx + half).toBeLessThanOrEqual(500);
    expect(c + dx - half).toBeLessThanOrEqual(cell.left + 7);
  });
});

describe("flèches", () => {
  it("avance, recule et s'arrête aux extrémités", () => {
    expect(nextIndex(3, "ArrowRight", 10)).toBe(4);
    expect(nextIndex(3, "ArrowLeft", 10)).toBe(2);
    expect(nextIndex(0, "ArrowLeft", 10)).toBe(0);
    expect(nextIndex(9, "ArrowRight", 10)).toBe(9);
    expect(nextIndex(5, "Home", 10)).toBe(0);
    expect(nextIndex(5, "End", 10)).toBe(9);
    expect(nextIndex(5, "x", 10)).toBe(5);
    expect(nextIndex(0, "ArrowRight", 0)).toBe(0);
  });
});

describe("décalage avec marge", () => {
  it("garde la marge demandée contre le bord", () => {
    const strip = { left: 0, right: 500 };
    expect(hoverShift({ left: 0, right: 20 }, strip, 2.5, 2)).toBeCloseTo(17);
    expect(hoverShift({ left: 480, right: 500 }, strip, 2.5, 2)).toBeCloseTo(-17);
    expect(hoverShift({ left: 240, right: 260 }, strip, 2.5, 2)).toBe(0);
  });
});
