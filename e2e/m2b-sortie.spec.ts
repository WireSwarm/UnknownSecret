// Rôle : e2e du lot M2b : carte de sortie (copie, « Copié ! », historique, régénération, octets, scramble, jauge), masquage rendu par nos soins (bug 2) et mode inspection réécrit (bug 1).
// Contrainte : les tests étiquetés @firefox (masquage et inspection) tournent aussi sous Firefox ; la configuration se pose par le stockage local avant chargement ; masqué, le mot de passe n'est pas dans le DOM, on le lit dans le magasin.
import { expect, type Locator, type Page, test } from "@playwright/test";

import { DEFAULT_CONFIG } from "../src/core/config";

type Seed = { config?: Record<string, unknown>; activeSet?: string | null };

const SETS = {
  ascii: { config: { targetByteSize: null, length: 160, maxPossible: 300 }, activeSet: null },
  emojis: {
    config: { targetByteSize: null, length: 160, maxPossible: 300, tokens: ["emojis"] },
    activeSet: "emojis",
  },
  unicode: {
    config: { targetByteSize: null, length: 160, maxPossible: 300, tokens: ["all_unicode"] },
    activeSet: "all_unicode",
  },
} satisfies Record<string, Seed>;

async function open(page: Page, seed: Seed = {}) {
  const params = JSON.stringify({
    config: { ...DEFAULT_CONFIG, ...seed.config },
    activeSet: seed.activeSet ?? null,
  });
  await page.addInitScript((value) => {
    if (!localStorage.getItem("unknownsecret.params")) {
      localStorage.setItem("unknownsecret.params", value);
    }
  }, params);
  await page.goto("/");
  await expect(page.getByTestId("password-field")).not.toHaveAttribute("data-length", "0");
}

const store = <T>(page: Page, read: string): Promise<T> =>
  page.evaluate(
    async ([module, code]) => {
      const { useApp } = await import(/* @vite-ignore */ module as string);
      return new Function("s", `return ${code}`)(useApp.getState());
    },
    ["/src/ui/store.ts", read],
  ) as Promise<T>;
const call = (page: Page, code: string) =>
  page.evaluate(
    async ([module, body]) => {
      const { useApp } = await import(/* @vite-ignore */ module as string);
      return new Function("s", body as string)(useApp.getState());
    },
    ["/src/ui/store.ts", code],
  );
const current = (page: Page) => store<string>(page, "s.result.password");
const card = (page: Page) => page.getByTestId("output-card");
const field = (page: Page) => page.getByTestId("password-field");
const cells = (page: Page) => page.getByTestId("inspect-cell");
const box = async (loc: Locator) => {
  const b = await loc.boundingBox();
  if (!b) throw new Error("boîte introuvable");
  return b;
};

test.describe("masquage (bug 2)", () => {
  test("masqué par défaut : des points, aucun mot de passe dans le DOM, libellé pour lecteur d'écran @firefox", async ({
    page,
  }) => {
    await open(page);
    const secret = await current(page);
    expect(secret.length).toBe(72);
    await expect(page.getByTestId("password-dots")).toHaveText("•".repeat(72));
    await expect(field(page)).toHaveAttribute("aria-label", "mot de passe masqué, 72 caractères");
    expect(await page.locator("input[type=password]").count()).toBe(0);
    // Ni texte, ni attribut, ni valeur : le mot de passe n'est nulle part dans le DOM.
    const html = await page.evaluate(() => document.documentElement.outerHTML);
    expect(html).not.toContain(secret);
    const attrs = await page.evaluate(() =>
      [...document.querySelectorAll("*")].flatMap((el) => [...el.attributes].map((a) => a.value)),
    );
    expect(attrs.some((v) => v.includes(secret))).toBe(false);
    // L'œil le montre, puis le masque à nouveau.
    await page.getByTestId("toggle-visibility").click();
    await expect(page.getByTestId("password-text")).toHaveText(secret);
    await expect(page.getByTestId("password-dots")).toHaveCount(0);
    await page.getByTestId("toggle-visibility").click();
    await expect(page.getByTestId("password-dots")).toHaveCount(1);
  });

  test("même boîte pour N points : glyphe U+2022 en Inter, 9 px par point, quel que soit le moteur @firefox", async ({
    page,
  }) => {
    for (const n of [10, 40]) {
      await page.addInitScript(() => localStorage.removeItem("unknownsecret.params"));
      await page.goto("/");
      await page.evaluate(
        async ([module, length]) => {
          const { useApp } = await import(/* @vite-ignore */ module as string);
          useApp.getState().setConfig({
            ...useApp.getState().config,
            targetByteSize: null,
            length,
            maxPossible: 128,
          });
        },
        ["/src/ui/store.ts", n] as const,
      );
      await expect(field(page)).toHaveAttribute("data-length", String(n));
      const b = await page.getByTestId("password-dots").evaluate((el) => {
        const cells = [...el.children].map((c) => c.getBoundingClientRect());
        const first = cells[0];
        const last = cells[cells.length - 1];
        const cs = getComputedStyle(el);
        return {
          count: cells.length,
          span: (last?.right ?? 0) - (first?.left ?? 0),
          widths: [...new Set(cells.map((c) => Math.round(c.width * 100)))],
          family: cs.fontFamily,
          size: cs.fontSize,
        };
      });
      // Une cellule de 9 px par point (8 d'avance + 1 d'interlettrage dans l'origine sous Chromium), police Inter embarquée :
      // la boîte de N points ne dépend plus de l'arrondi des avances propre à chaque moteur.
      expect(b.count).toBe(n);
      expect(b.widths).toEqual([900]);
      expect(Math.abs(b.span - n * 9)).toBeLessThan(0.01);
      expect(b.family).toContain("Inter");
      expect(b.size).toBe("16.5px");
    }
  });

  test("la boîte du texte masqué a la même hauteur que le texte visible (la carte ne saute pas)", async ({
    page,
  }) => {
    await open(page);
    const hidden = await box(card(page));
    await page.getByTestId("toggle-visibility").click();
    const shown = await box(card(page));
    expect(Math.abs(hidden.height - shown.height)).toBeLessThan(0.5);
  });
});

test.describe("copie, historique, régénération, octets", () => {
  test("un clic sur le champ copie, « Copié ! » 2 s, une seule entrée d'historique", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    // Horloge de la page figée avant le clic : les 2 s de « Copié ! » ne dépendent plus de la charge de la machine.
    await page.clock.install();
    await open(page);
    await page.clock.pauseAt(new Date(Date.now() + 1000));
    const secret = await current(page);
    const copyButton = page.getByTestId("copy-button");
    await expect(copyButton).toHaveText("Copier");
    await field(page).click();
    await expect(copyButton).toHaveText("Copié !");
    await expect(copyButton).toHaveAttribute("data-copied", "true");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(secret);
    await expect
      .poll(() => copyButton.evaluate((el) => getComputedStyle(el).color))
      .toBe("rgb(16, 185, 129)");
    await page.clock.runFor(1000);
    await expect(copyButton).toHaveText("Copié !");
    await page.clock.runFor(1100);
    await expect(copyButton).toHaveText("Copier");
    // Une seule entrée, même après une seconde copie du même mot de passe.
    expect(await store<number>(page, "s.history.length")).toBe(1);
    await copyButton.click();
    await expect(copyButton).toHaveText("Copié !");
    expect(await store<number>(page, "s.history.length")).toBe(1);
    expect(await store<string>(page, "s.history[0].password")).toBe(secret);
  });

  test("régénérer : nouveau mot de passe, le bouton revient à « Copier », nouvelle copie = nouvelle entrée", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page);
    const first = await current(page);
    await page.getByTestId("copy-button").click();
    await expect(page.getByTestId("copy-button")).toHaveText("Copié !");
    await page.getByTestId("regenerate").click();
    await expect.poll(() => current(page)).not.toBe(first);
    await expect(page.getByTestId("copy-button")).toHaveText("Copier");
    await page.getByTestId("copy-button").click();
    await expect(page.getByTestId("copy-button")).toHaveText("Copié !");
    expect(await store<number>(page, "s.history.length")).toBe(2);
  });

  test("hors contexte sécurisé (pas de navigator.clipboard) : la copie marche par le repli", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
      const w = window as unknown as { __copied: string[] };
      w.__copied = [];
      document.execCommand = (cmd: string) => {
        const area = document.activeElement as HTMLTextAreaElement | null;
        if (cmd === "copy" && area && "value" in area) w.__copied.push(area.value);
        return true;
      };
    });
    await open(page);
    const secret = await current(page);
    await page.getByTestId("copy-button").click();
    await expect(page.getByTestId("copy-button")).toHaveText("Copié !");
    expect(
      await page.evaluate(() => (window as unknown as { __copied: string[] }).__copied),
    ).toEqual([secret]);
    expect(await store<number>(page, "s.history.length")).toBe(1);
  });

  test("les raccourcis de la coquille copient et régénèrent", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page);
    const first = await current(page);
    await page.keyboard.press("c");
    await expect(page.getByTestId("copy-button")).toHaveText("Copié !");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(first);
    await page.keyboard.press("r");
    await expect.poll(() => current(page)).not.toBe(first);
  });

  test("clic sur « N octets » : saisie numérique, le mode octets prend la cible", async ({
    page,
  }) => {
    await open(page);
    await expect(page.getByTestId("meter-bytes")).toContainText("72 octets");
    await page.getByTestId("meter-bytes").click();
    const input = page.getByTestId("meter-bytes-input");
    await expect(input).toBeFocused();
    await input.fill("40");
    await input.press("Enter");
    await expect(page.getByTestId("meter-bytes")).toContainText("40 octets");
    expect(await store<number>(page, "s.config.targetByteSize")).toBe(40);
    expect(await store<number>(page, "new TextEncoder().encode(s.result.password).length")).toBe(
      40,
    );
    // Une saisie invalide ne change rien.
    await page.getByTestId("meter-bytes").click();
    await page.getByTestId("meter-bytes-input").fill("-3");
    await page.getByTestId("meter-bytes-input").press("Enter");
    expect(await store<number>(page, "s.config.targetByteSize")).toBe(40);
  });

  test("le bouton statistiques ouvre et ferme les statistiques, sur le même fond que le mot de passe", async ({
    page,
  }) => {
    await open(page);
    await expect(page.getByTestId("stat-lowercase")).not.toBeVisible();
    await page.getByTestId("toggle-stats").click();
    await expect(page.getByTestId("stat-lowercase")).toBeVisible();
    // Les statistiques vivent DANS la carte de sortie : un seul fond.
    expect(await card(page).getByTestId("stats-panel").count()).toBe(1);
    await page.getByTestId("toggle-stats").click();
    await expect(page.getByTestId("stat-lowercase")).not.toBeVisible();
  });
});

test.describe("scramble", () => {
  test("visible : texte aléatoire de la longueur du curseur qui change, pulsation ; masqué : des points", async ({
    page,
  }) => {
    await open(page);
    const secret = await current(page);
    await page.getByTestId("toggle-visibility").click();
    await call(page, "s.setSliderDrag({ active: true, length: 30 })");
    const text = page.getByTestId("password-text");
    await expect(text).toHaveText(/^.{30}$/);
    const a = await text.innerText();
    await expect.poll(async () => text.innerText()).not.toBe(a);
    expect((await text.innerText()).length).toBe(30);
    expect(await text.innerText()).not.toContain(secret);
    expect(await field(page).evaluate((el) => getComputedStyle(el).animationName)).toBe("pulse");
    // Masqué : des points sur la longueur du curseur.
    await page.getByTestId("toggle-visibility").click();
    await expect(page.getByTestId("password-dots")).toHaveText("•".repeat(30));
    await expect(field(page)).toHaveAttribute("aria-label", "mot de passe masqué, 30 caractères");
    // Fin du glisser : le mot de passe revient.
    await call(page, "s.setSliderDrag({ active: false, length: 0 })");
    await expect(page.getByTestId("password-dots")).toHaveText("•".repeat(72));
  });

  test("sans animation demandée, la pulsation est coupée", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    await call(page, "s.setSliderDrag({ active: true, length: 20 })");
    await expect(page.getByTestId("password-dots")).toHaveText("•".repeat(20));
    expect(await field(page).evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  });
});

test.describe("jauge d'entropie", () => {
  const TIERS: [string, Seed, string, string][] = [
    [
      "very_weak",
      { config: { length: 2, ensureCommon: false, targetByteSize: null } },
      "Très Faible",
      "rgb(239, 68, 68)",
    ],
    [
      "weak",
      { config: { length: 4, ensureCommon: false, targetByteSize: null } },
      "Faible",
      "rgb(249, 115, 22)",
    ],
    [
      "medium",
      { config: { length: 8, ensureCommon: false, targetByteSize: null } },
      "Moyen",
      "rgb(251, 191, 36)",
    ],
    [
      "strong",
      { config: { length: 12, ensureCommon: false, targetByteSize: null } },
      "Fort",
      "rgb(79, 216, 255)",
    ],
    [
      "excellent",
      { config: { length: 50, targetByteSize: null } },
      "Excellent",
      "rgb(16, 185, 129)",
    ],
    [
      "overkill",
      {
        config: { length: 50, targetByteSize: null, tokens: ["all_unicode"] },
        activeSet: "all_unicode",
      },
      "Excessif",
      "rgb(139, 92, 246)",
    ],
    [
      "paranoiac",
      {
        config: { length: 500, maxPossible: 600, targetByteSize: null, tokens: ["all_unicode"] },
        activeSet: "all_unicode",
      },
      "Paranoïaque",
      "rgb(217, 70, 239)",
    ],
    [
      "absolute_demon",
      {
        config: { length: 1000, maxPossible: 1200, targetByteSize: null, tokens: ["all_unicode"] },
        activeSet: "all_unicode",
      },
      "Démon Absolu",
      "rgb(10, 10, 10)",
    ],
  ];

  for (const [tier, seed, label, color] of TIERS) {
    test(`palier ${label} : libellé, couleur exacte, barre`, async ({ page }) => {
      await open(page, seed);
      const strength = page.getByTestId("meter-strength");
      await expect(strength).toHaveAttribute("data-tier", tier);
      await expect(strength).toHaveText(label);
      expect(await strength.evaluate((el) => getComputedStyle(el).color)).toBe(color);
      const fill = await box(page.getByTestId("meter-fill"));
      const track = await box(page.locator("#entropy-meter-bar-track"));
      if (tier === "paranoiac" || tier === "absolute_demon") {
        // Débordement volontaire : 2,56 fois la piste.
        expect(fill.width / track.width).toBeGreaterThan(2.4);
      } else if (tier === "overkill") {
        expect(fill.width / track.width).toBeGreaterThan(1.6);
      } else {
        expect(fill.width).toBeLessThanOrEqual(track.width + 1);
      }
      const dim = await page
        .locator("#entropy-meter-bar-track")
        .evaluate((el) => getComputedStyle(el).opacity);
      const dimmed = ["excellent", "overkill", "paranoiac", "absolute_demon"].includes(tier);
      expect(Number(dim)).toBe(dimmed ? 0.3 : 1);
      if (tier === "absolute_demon") {
        await expect(page.getByTestId("meter-helix")).toHaveCount(1);
        expect(
          await page
            .getByTestId("meter-helix")
            .evaluate((el) => getComputedStyle(el).animationDuration),
        ).toBe("60s");
        expect(await strength.evaluate((el) => getComputedStyle(el).textShadow)).toContain(
          "255, 215, 0",
        );
      } else {
        await expect(page.getByTestId("meter-helix")).toHaveCount(0);
      }
    });
  }

  test("lignes de détail : octets, combinaisons scientifiques, entropie, (PQ) en ambre", async ({
    page,
  }) => {
    await open(page);
    await expect(page.getByTestId("meter-bytes")).toContainText("72 octets");
    await expect(page.getByTestId("meter-combinations")).toHaveText(/^\d\.\d{1,2}E\d+$/);
    await expect(page.getByTestId("meter-entropy")).toContainText("bits");
    await expect(page.getByTestId("meter-entropy")).not.toContainText("(PQ)");
    await call(page, "s.setConfig({ ...s.config, isPostQuantum: true })");
    await expect(page.getByTestId("meter-entropy")).toContainText("(PQ)");
    const pq = page.getByTestId("meter-entropy").getByText("(PQ)");
    const [pqColor, mutedColor] = await Promise.all([
      pq.evaluate((el) => getComputedStyle(el).color),
      page.getByTestId("meter-bytes").evaluate((el) => getComputedStyle(el).color),
    ]);
    expect(pqColor).not.toBe(mutedColor);
  });
});

const WIDTHS = [1440, 1099, 768, 390];

for (const [name, seed] of Object.entries(SETS)) {
  test.describe(`inspection (bug 1), ${name}`, () => {
    test(`une bande, un nœud de texte par caractère, cellules sans trou ni recouvrement, bords et agrandissement @firefox`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await open(page, seed);
      const secret = await current(page);
      const count = [...secret].length;
      expect(count).toBeGreaterThanOrEqual(128);
      const normalHeight = (await box(card(page))).height;
      await page.getByTestId("toggle-inspect").click();
      const strip = page.getByTestId("inspect-strip");
      await expect(strip).toBeVisible();
      // La loupe force l'affichage.
      await expect(cells(page)).toHaveCount(count);
      expect(await cells(page).first().innerText()).toBe([...secret][0]?.replace(" ", " "));

      // Le texte n'est peint qu'une fois : un seul nœud de texte par caractère, aucun champ dessous, un seul dégradé.
      const painted = await field(page).evaluate((el) => {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let nodes = 0;
        let chars = 0;
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          if (n.textContent) {
            nodes++;
            chars += [...n.textContent].length;
          }
        }
        return {
          nodes,
          chars,
          inputs: el.querySelectorAll("input, textarea").length,
          radiant: el.querySelectorAll(".us-radiant").length,
          containerRadiant: el.matches(".us-radiant")
            ? 1
            : el.querySelectorAll(".us-inspect-strip.us-radiant, .us-inspect-list.us-radiant")
                .length,
          nested: el.querySelectorAll(".us-radiant .us-radiant").length,
        };
      });
      expect(painted).toEqual({
        nodes: count,
        chars: count,
        inputs: 0,
        radiant: count,
        containerRadiant: 0,
        nested: 0,
      });

      // Au repos : boîtes contiguës, sans trou ni recouvrement, toutes de largeur non nulle.
      const rects = await cells(page).evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect();
          return { l: r.left, r: r.right, w: r.width, t: r.top, b: r.bottom };
        }),
      );
      for (const [i, r] of rects.entries()) {
        expect(r.w, `cellule ${i} sans largeur`).toBeGreaterThan(4);
        if (i > 0)
          expect(
            Math.abs(r.l - (rects[i - 1]?.r ?? 0)),
            `trou ou recouvrement avant ${i}`,
          ).toBeLessThan(0.6);
      }

      // La hauteur de la carte reste celle du mode normal.
      expect(Math.abs((await box(card(page))).height - normalHeight)).toBeLessThan(0.5);

      // Bord droit puis gauche : la bande défile, le caractère survolé reste entièrement visible.
      const sb = await box(strip);
      const content = await strip.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }));
      expect(content.sw).toBeGreaterThan(content.cw);
      const midY = sb.y + sb.height / 2;
      const visibleHover = async () => {
        const info = await page.evaluate(
          ([x, y]) => {
            const el = document
              .elementFromPoint(x as number, y as number)
              ?.closest("[data-testid=inspect-cell]");
            const s = document
              .querySelector("[data-testid=inspect-strip]")
              ?.getBoundingClientRect();
            if (!el || !s) return null;
            const r = el.getBoundingClientRect();
            return {
              l: r.left - s.left,
              r: s.right - r.right,
              t: r.top - s.top,
              b: s.bottom - r.bottom,
              w: r.width,
            };
          },
          [sb.x + sb.width - 11, midY],
        );
        return info;
      };
      await page.mouse.move(sb.x + sb.width / 2, midY);
      await page.mouse.move(sb.x + sb.width - 12, midY, { steps: 5 });
      await page.waitForTimeout(1500);
      // Le défilement a fini de déplacer le texte sous la souris : un petit mouvement rafraîchit le survol.
      await page.mouse.move(sb.x + sb.width - 11, midY);
      await page.waitForTimeout(400);
      const afterRight = await strip.evaluate((el) => el.scrollLeft);
      expect(afterRight).toBeGreaterThan(20);
      // On amène la bande près de la fin pour que le défilement automatique y arrive vite : le caractère survolé s'y
      // fixe, agrandi, contre le bord (sans cela il change toutes les quelques images et n'a pas fini de grossir).
      await strip.evaluate((el) => {
        el.scrollLeft = el.scrollWidth - el.clientWidth - 40;
      });
      await page.waitForTimeout(1200);
      await page.mouse.move(sb.x + sb.width - 12, midY);
      await page.mouse.move(sb.x + sb.width - 11, midY);
      await page.waitForTimeout(500);
      const hovered = await visibleHover();
      expect(hovered).not.toBeNull();
      if (hovered) {
        expect(hovered.l).toBeGreaterThanOrEqual(-0.6);
        expect(hovered.r).toBeGreaterThanOrEqual(-0.6);
        expect(hovered.t).toBeGreaterThanOrEqual(-0.6);
        expect(hovered.b).toBeGreaterThanOrEqual(-0.6);
        // Agrandi : nettement plus large qu'une cellule au repos.
        expect(hovered.w).toBeGreaterThan(20);
      }
      const atEnd = await strip.evaluate((el) => el.scrollLeft);
      await page.mouse.move(sb.x + 12, midY, { steps: 8 });
      await page.waitForTimeout(1500);
      const afterLeft = await strip.evaluate((el) => el.scrollLeft);
      expect(afterLeft).toBeLessThan(atEnd);
      await strip.evaluate((el) => {
        el.scrollLeft = 40;
      });
      await page.waitForTimeout(1200);
      await page.mouse.move(sb.x + 13, midY);
      await page.mouse.move(sb.x + 12, midY);
      await page.waitForTimeout(500);
      const hoveredLeft = await page.evaluate(
        ([x, y]) => {
          const el = document
            .elementFromPoint(x as number, y as number)
            ?.closest("[data-testid=inspect-cell]");
          const s = document.querySelector("[data-testid=inspect-strip]")?.getBoundingClientRect();
          if (!el || !s) return null;
          const r = el.getBoundingClientRect();
          return { l: r.left - s.left, r: s.right - r.right };
        },
        [sb.x + 13, midY],
      );
      expect(hoveredLeft).not.toBeNull();
      if (hoveredLeft) {
        expect(hoveredLeft.l).toBeGreaterThanOrEqual(-0.6);
        expect(hoveredLeft.r).toBeGreaterThanOrEqual(-0.6);
      }
      // Toujours un seul nœud de texte par caractère après le défilement.
      expect(
        await field(page).evaluate((el) => {
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          let n = 0;
          while (walker.nextNode()) n++;
          return n;
        }),
      ).toBe(count);
      // Les trois boutons restent visibles dans l'écran.
      for (const id of ["toggle-inspect", "toggle-visibility", "regenerate"]) {
        const b = await box(page.getByTestId(id));
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width).toBeLessThanOrEqual(1440);
      }
    });
  });
}

test.describe("inspection : mise en page, clavier, sortie", () => {
  test("la colonne ne s'élargit jamais (1440, 1099, 768, 390), les trois boutons restent dans l'écran @firefox", async ({
    page,
  }) => {
    await open(page, SETS.unicode);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(150);
      const before = await box(card(page));
      await page.getByTestId("toggle-inspect").click();
      await expect(page.getByTestId("inspect-strip")).toBeVisible();
      const after = await box(card(page));
      expect(Math.abs(after.width - before.width), `largeur à ${width}`).toBeLessThan(0.5);
      expect(Math.abs(after.height - before.height), `hauteur à ${width}`).toBeLessThan(0.5);
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth, `page plus large que l'écran à ${width}`).toBeLessThanOrEqual(width);
      for (const id of ["toggle-inspect", "toggle-visibility", "regenerate"]) {
        const b = await box(page.getByTestId(id));
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width).toBeLessThanOrEqual(width);
      }
      // La bande défile même en colonne étroite (le texte déborde de la bande, pas de la page).
      const strip = await page
        .getByTestId("inspect-strip")
        .evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }));
      expect(strip.sw).toBeGreaterThan(strip.cw);
      await page.getByTestId("toggle-inspect").click();
      await expect(page.getByTestId("inspect-strip")).toHaveCount(0);
    }
  });

  test("infobulle U+XXXX traduite, clic = compart.com dans un nouvel onglet avec noopener, puis sortie", async ({
    page,
  }) => {
    await open(page, SETS.ascii);
    const secret = await current(page);
    await page.getByTestId("toggle-inspect").click();
    const first = cells(page).first();
    const hex = (secret.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0");
    await expect(first).toHaveAttribute("title", `U+${hex} - Clique pour inspecter`);
    const popupPromise = page.waitForEvent("popup");
    await first.click({ force: true });
    const popup = await popupPromise;
    expect(popup.url()).toBe(`https://www.compart.com/en/unicode/U+${hex}`);
    expect(await popup.evaluate(() => window.opener)).toBeNull();
    await expect(page.getByTestId("inspect-strip")).toHaveCount(0);
    await expect(page.getByTestId("password-text")).toHaveText(secret);
  });

  test("masqué pendant l'inspection : points, aucun code ni caractère dans le DOM", async ({
    page,
  }) => {
    await open(page, SETS.ascii);
    const secret = await current(page);
    await page.getByTestId("toggle-inspect").click();
    await page.getByTestId("toggle-visibility").click();
    await expect(cells(page).first()).toHaveText("•");
    await expect(cells(page).first()).toHaveAttribute(
      "title",
      "Clique pour révéler les infos Unicode",
    );
    const html = await page.evaluate(() => document.documentElement.outerHTML);
    expect(html).not.toContain(secret);
  });

  test("clavier : flèches d'une cellule à l'autre, Entrée ouvre, Échap quitte", async ({
    page,
  }) => {
    await open(page, SETS.ascii);
    const secret = [...(await current(page))];
    await page.getByTestId("toggle-inspect").click();
    await cells(page).first().focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    expect(
      await page.evaluate(
        () => document.activeElement === document.querySelectorAll("[data-testid=inspect-cell]")[2],
      ),
    ).toBe(true);
    await page.keyboard.press("ArrowLeft");
    expect(
      await page.evaluate(
        () => document.activeElement === document.querySelectorAll("[data-testid=inspect-cell]")[1],
      ),
    ).toBe(true);
    await page.keyboard.press("End");
    expect(
      await page.evaluate(
        (n) =>
          document.activeElement === document.querySelectorAll("[data-testid=inspect-cell]")[n - 1],
        secret.length,
      ),
    ).toBe(true);
    await page.keyboard.press("Home");
    const hex = (secret[0]?.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0");
    const popupPromise = page.waitForEvent("popup");
    await page.keyboard.press("Enter");
    expect((await popupPromise).url()).toBe(`https://www.compart.com/en/unicode/U+${hex}`);
    await expect(page.getByTestId("inspect-strip")).toHaveCount(0);
    // Échap sort aussi.
    await page.getByTestId("toggle-inspect").click();
    await cells(page).nth(3).focus();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("inspect-strip")).toHaveCount(0);
  });

  test("sans animation demandée : pas de défilement automatique, le défilement manuel reste", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, SETS.ascii);
    await page.getByTestId("toggle-inspect").click();
    const strip = page.getByTestId("inspect-strip");
    const sb = await box(strip);
    await page.mouse.move(sb.x + sb.width - 10, sb.y + sb.height / 2, { steps: 4 });
    await page.waitForTimeout(800);
    expect(await strip.evaluate((el) => el.scrollLeft)).toBe(0);
    await strip.evaluate((el) => {
      el.scrollLeft = 200;
    });
    expect(await strip.evaluate((el) => el.scrollLeft)).toBe(200);
  });

  test("le curseur suiveur apparaît au survol d'un caractère", async ({ page }) => {
    await open(page, SETS.ascii);
    await page.getByTestId("toggle-inspect").click();
    const b = await box(cells(page).nth(5));
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 3 });
    await expect
      .poll(() => page.locator(".us-follower").evaluate((el) => getComputedStyle(el).opacity))
      .toBe("1");
    await page.mouse.move(5, 5);
    await expect
      .poll(() => page.locator(".us-follower").evaluate((el) => getComputedStyle(el).opacity))
      .toBe("0");
  });
});
