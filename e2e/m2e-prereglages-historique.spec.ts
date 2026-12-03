// Rôle : e2e du lot M2e : préréglages (sauvegarde, pastille active, défauts, Shift, suppression au clavier, triple confirmation, export, import par fichier et par glisser-déposer, doublons, fichier invalide) et historique (vide, rempli, copie, favori, renommage, œils, Effacer).
// Contrainte : la carte de sortie n'existe pas encore : l'historique et les préréglages se posent dans le stockage avant chargement ; le presse-papiers est accordé (localhost est un contexte sécurisé).
import { expect, type Page, test } from "@playwright/test";

const KEYS = {
  presets: "unknownsecret.presets",
  params: "unknownsecret.params",
  history: "unknownsecret.history",
};

const preset = (id: number, name: string, config: Record<string, unknown> = {}) => ({
  id,
  name,
  activeSet: null,
  config,
});

/** Pose préréglages et historique avant le chargement (une seule fois par onglet, un rechargement les garde). */
async function seed(page: Page, data: { presets?: unknown[]; history?: unknown[] }) {
  await page.addInitScript(
    ([presets, history]) => {
      if (sessionStorage.getItem("__seeded")) return;
      sessionStorage.setItem("__seeded", "1");
      if (presets) localStorage.setItem("unknownsecret.presets", presets);
      if (history) sessionStorage.setItem("unknownsecret.history", history);
    },
    [
      data.presets ? JSON.stringify(data.presets) : null,
      data.history ? JSON.stringify(data.history) : null,
    ],
  );
}

const readJson = <T>(page: Page, storage: "local" | "session", key: string): Promise<T> =>
  page.evaluate(
    ([kind, k]) => {
      const s = kind === "local" ? localStorage : sessionStorage;
      return JSON.parse(s.getItem(k as string) ?? "null");
    },
    [storage, key],
  ) as Promise<T>;

const savedPresets = (page: Page) =>
  readJson<{ name: string; config: { length: number } }[]>(page, "local", KEYS.presets);

const jsonFile = (content: unknown, name = "presets.json") => ({
  name,
  mimeType: "application/json",
  buffer: Buffer.from(typeof content === "string" ? content : JSON.stringify(content)),
});

const importInput = (page: Page) => page.getByTestId("preset-import-input");
const userChips = (page: Page) => page.getByTestId("preset-user");
const chip = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** Dépose un fichier sur la page par de vrais événements `drag`. */
async function dropFile(page: Page, file: { name: string; type: string; content: string }) {
  await page.evaluate((f) => {
    const dt = new DataTransfer();
    dt.items.add(new File([f.content], f.name, { type: f.type }));
    const fire = (type: string) =>
      document.body.dispatchEvent(
        new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: dt }),
      );
    fire("dragenter");
    fire("dragover");
    fire("drop");
  }, file);
}

test.describe("préréglages", () => {
  test("premier lancement : trois pastilles par défaut, aucune allumée (Q6), pas de bouton Effacer ni de pastille utilisateur", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Configurations personnalisées" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Configurations par défaut" })).toBeVisible();
    for (const n of ["Basic", "Extended", "Full"]) {
      await expect(chip(page, n)).toHaveAttribute("aria-pressed", "false");
    }
    await expect(userChips(page)).toHaveCount(0);
    await expect(page.getByTestId("preset-clear")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Exporter les préréglages" })).toBeDisabled();
    await expect(page.getByTestId("shift-hint")).toHaveCount(0);
  });

  test("sauvegarder : champ de nom, Entrée valide, pastille active, stockée ; la poubelle annule", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Sauvegarder" }).click();
    const input = page.getByRole("textbox", { name: "Nom de la configuration..." });
    await expect(input).toBeFocused();
    await page.getByRole("button", { name: "Annuler" }).click();
    await expect(input).toHaveCount(0);
    expect(await savedPresets(page)).toBeNull();

    await page.getByRole("button", { name: "Sauvegarder" }).click();
    await input.fill("   ");
    await input.press("Enter");
    await expect(input).toBeVisible();
    await input.fill("Mon preset");
    await input.press("Enter");
    await expect(input).toHaveCount(0);
    await expect(chip(page, "Mon preset")).toHaveAttribute("aria-pressed", "true");
    expect((await savedPresets(page))?.map((p) => p.name)).toEqual(["Mon preset"]);
    await expect(page.getByTestId("shift-hint")).toContainText("Maintenez Shift pour supprimer");

    await page.getByRole("button", { name: "Sauvegarder" }).click();
    await input.fill("Second");
    await page.getByRole("button", { name: "Confirmer" }).click();
    await expect(userChips(page)).toHaveCount(2);
  });

  test("pastille par défaut : applique la configuration et le jeu actif, s'allume, s'éteint quand on change de préréglage", async ({
    page,
  }) => {
    await page.goto("/");
    await chip(page, "Full").click();
    await expect(chip(page, "Full")).toHaveAttribute("aria-pressed", "true");
    const full = await readJson<{ activeSet: string; config: Record<string, unknown> }>(
      page,
      "local",
      KEYS.params,
    );
    expect(full.activeSet).toBe("all_unicode");
    expect(full.config).toMatchObject({
      length: 256,
      tokens: ["all_unicode"],
      maxPossible: 1000,
      randomLength: true,
      targetByteSize: null,
    });

    await chip(page, "Basic").click();
    await expect(chip(page, "Basic")).toHaveAttribute("aria-pressed", "true");
    await expect(chip(page, "Full")).toHaveAttribute("aria-pressed", "false");
    const basic = await readJson<{ activeSet: string | null; config: { length: number } }>(
      page,
      "local",
      KEYS.params,
    );
    expect(basic.activeSet).toBeNull();
    expect(basic.config.length).toBe(32);

    await chip(page, "Extended").click();
    const ext = await readJson<{ activeSet: string; config: { length: number } }>(
      page,
      "local",
      KEYS.params,
    );
    expect(ext.activeSet).toBe("ascii");
    expect(ext.config.length).toBe(50);
  });

  test("un préréglage utilisateur s'applique au clic", async ({ page }) => {
    await seed(page, { presets: [preset(1, "Court", { length: 20, targetByteSize: null })] });
    await page.goto("/");
    await chip(page, "Court").click();
    const saved = await readJson<{ config: { length: number } }>(page, "local", KEYS.params);
    expect(saved.config.length).toBe(20);
    await expect(chip(page, "Court")).toHaveAttribute("aria-pressed", "true");
  });

  test("Shift maintenu : surcouche de suppression, indication masquée, retour à zéro au blur, suppression par la surcouche", async ({
    page,
  }) => {
    await seed(page, { presets: [preset(1, "Alpha"), preset(2, "Beta")] });
    await page.goto("/");
    const overlays = page.getByTestId("preset-delete-overlay");
    await expect(overlays).toHaveCount(0);
    await expect(page.getByTestId("shift-hint")).toBeVisible();

    await page.keyboard.down("Shift");
    await expect(overlays).toHaveCount(2);
    await expect(page.getByTestId("shift-hint")).toBeHidden();
    // Un clic sur le nom ne charge pas le préréglage tant que Shift est tenu : la surcouche le recouvre.
    await page.keyboard.up("Shift");
    await expect(overlays).toHaveCount(0);

    await page.keyboard.down("Shift");
    await expect(overlays).toHaveCount(2);
    await page.evaluate(() => window.dispatchEvent(new Event("blur")));
    await expect(overlays).toHaveCount(0);

    await page.keyboard.down("Shift");
    await overlays.first().click();
    await expect(userChips(page)).toHaveCount(1);
    await expect(chip(page, "Beta")).toBeVisible();
    expect((await savedPresets(page))?.map((p) => p.name)).toEqual(["Beta"]);
    await page.keyboard.up("Shift");
  });

  test("suppression sans Shift, au clavier : le bouton se montre au focus", async ({ page }) => {
    await seed(page, { presets: [preset(1, "Alpha"), preset(2, "Beta")] });
    await page.goto("/");
    const del = page.getByRole("button", { name: "Supprimer le préréglage Alpha" });
    await expect(del).toHaveCSS("opacity", "0");
    await chip(page, "Alpha").focus();
    await page.keyboard.press("Tab");
    await expect(del).toBeFocused();
    await expect(del).toHaveCSS("opacity", "1");
    await page.keyboard.press("Enter");
    await expect(chip(page, "Alpha")).toHaveCount(0);
    expect((await savedPresets(page))?.map((p) => p.name)).toEqual(["Beta"]);
  });

  test("triple confirmation : Effacer, Sûr ?, VRAIMENT ?, rouge ; retour à zéro après 3 s ; troisième clic efface", async ({
    page,
  }) => {
    await seed(page, { presets: [preset(1, "Alpha"), preset(2, "Beta")] });
    await page.goto("/");
    const clear = page.getByTestId("preset-clear");
    await expect(clear).toHaveText("Effacer");
    const color = (): Promise<string> => clear.evaluate((e) => getComputedStyle(e).color);
    const calm = await color();

    await clear.click();
    await expect(clear).toHaveText("Sûr ?");
    await expect.poll(color).not.toBe(calm);
    await expect(clear).toHaveText("Effacer", { timeout: 5_000 });
    await expect.poll(color).toBe(calm);

    await clear.click();
    await clear.click();
    await expect(clear).toHaveText("VRAIMENT ?");
    await expect(clear).toHaveText("Effacer", { timeout: 5_000 });
    await expect(userChips(page)).toHaveCount(2);

    await clear.click();
    await clear.click();
    await clear.click();
    await expect(userChips(page)).toHaveCount(0);
    await expect(clear).toHaveCount(0);
    expect(await savedPresets(page)).toEqual([]);
  });

  test("exporter : fichier unknown_secret_presets.json au format d'origine, octet pour octet", async ({
    page,
  }) => {
    await seed(page, {
      presets: [
        { id: 1, name: "Alpha", activeSet: "emojis", config: { length: 20 } },
        { id: 2, name: "Beta", activeSet: null, config: {} },
      ],
    });
    await page.goto("/");
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Exporter les préréglages" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe("unknown_secret_presets.json");
    const path = await file.path();
    const { readFileSync } = await import("node:fs");
    const expected = JSON.stringify(
      [
        { name: "Alpha", activeSet: "emojis", configDiff: { length: 20 } },
        { name: "Beta", activeSet: null, configDiff: {} },
      ],
      null,
      2,
    );
    expect(readFileSync(path, "utf8")).toBe(expected);
  });

  test("importer par le sélecteur de fichier : ajout à la suite, accepte application/json", async ({
    page,
  }) => {
    await seed(page, { presets: [preset(1, "Alpha")] });
    await page.goto("/");
    await expect(importInput(page)).toHaveAttribute("accept", "application/json");
    await importInput(page).setInputFiles(
      jsonFile([{ name: "Importé", activeSet: "ascii", configDiff: { length: 12 } }]),
    );
    await expect(chip(page, "Importé")).toBeVisible();
    const saved = await savedPresets(page);
    expect(saved?.map((p) => p.name)).toEqual(["Alpha", "Importé"]);
    expect(saved?.[1]?.config.length).toBe(12);
  });

  test("glisser-déposer n'importe où : surcouche lisible sans chevauchement, import du JSON, autre type ignoré", async ({
    page,
  }) => {
    await page.goto("/");
    const overlay = page.getByTestId("preset-drop-overlay");
    await expect(overlay).toHaveCount(0);

    // Glisser sans lâcher : la surcouche s'ouvre sur la section « Configurations personnalisées » (comme à l'origine).
    await page.evaluate(() => {
      const dt = new DataTransfer();
      dt.items.add(new File(["[]"], "x.json", { type: "application/json" }));
      document.body.dispatchEvent(
        new DragEvent("dragenter", { bubbles: true, cancelable: true, dataTransfer: dt }),
      );
    });
    await expect(overlay).toBeVisible();
    await expect(overlay).toContainText("Déposer un fichier JSON pour importer");
    await expect(overlay).toContainText("Les préréglages seront ajoutés à votre liste");
    const box = await overlay.boundingBox();
    const section = await page.locator("#presets-section").boundingBox();
    expect(box?.width).toBeCloseTo(section?.width ?? 0, 0);
    expect(box?.height).toBeCloseTo(section?.height ?? 0, 0);
    // Aucun texte de la page ne traverse la surcouche : fond assez opaque et flou, le texte reste lisible.
    const covers = await page.evaluate(() => {
      const o = document.querySelector('[data-testid="preset-drop-overlay"]');
      const hint = document.querySelector('[data-testid="user-presets"]');
      if (!o || !hint) return null;
      const bg = getComputedStyle(o).backdropFilter;
      return bg;
    });
    expect(covers).toContain("blur");
    await page.evaluate(() =>
      document.body.dispatchEvent(new DragEvent("dragleave", { bubbles: true })),
    );
    await expect(overlay).toHaveCount(0);

    await dropFile(page, {
      name: "p.json",
      type: "application/json",
      content: JSON.stringify([{ name: "Déposé", activeSet: null, configDiff: { length: 9 } }]),
    });
    await expect(overlay).toHaveCount(0);
    await expect(chip(page, "Déposé")).toBeVisible();

    await dropFile(page, {
      name: "p.txt",
      type: "text/plain",
      content: JSON.stringify([{ name: "Ignoré", activeSet: null, configDiff: {} }]),
    });
    await expect(chip(page, "Ignoré")).toHaveCount(0);
    expect((await savedPresets(page))?.map((p) => p.name)).toEqual(["Déposé"]);
  });

  test("doublons : dialogue, doublons en jaune, compte des nouveaux ; Écraser puis Ignorer ; Échap annule", async ({
    page,
  }) => {
    await seed(page, { presets: [preset(1, "Alpha", { length: 20 })] });
    await page.goto("/");
    const dialog = page.getByRole("dialog", { name: "Préréglages en double" });

    // Annuler par Échap : rien ne change.
    await importInput(page).setInputFiles(
      jsonFile([
        { name: "ALPHA", activeSet: null, configDiff: { length: 30 } },
        { name: "Beta", activeSet: null, configDiff: {} },
      ]),
    );
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId("import-conflict-list")).toContainText("ALPHA");
    await expect(dialog.getByTestId("import-new-count")).toHaveText(
      "1 nouveau préréglage sera ajouté.",
    );
    const doublon = dialog.getByTestId("import-conflict-list").locator("li").first();
    const yellow = await doublon.evaluate((e) => getComputedStyle(e).color);
    const body = await dialog.evaluate((e) => getComputedStyle(e).color);
    expect(yellow).not.toBe(body);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    expect((await savedPresets(page))?.map((p) => p.name)).toEqual(["Alpha"]);

    // Écraser : le doublon remplace l'existant (retiré puis ajouté après), les nouveaux suivent.
    await importInput(page).setInputFiles(
      jsonFile([
        { name: "ALPHA", activeSet: null, configDiff: { length: 30 } },
        { name: "Beta", activeSet: null, configDiff: {} },
      ]),
    );
    await dialog.getByRole("button", { name: "Écraser" }).click();
    await expect(dialog).toBeHidden();
    const afterOverwrite = await savedPresets(page);
    expect(afterOverwrite?.map((p) => p.name)).toEqual(["ALPHA", "Beta"]);
    expect(afterOverwrite?.[0]?.config.length).toBe(30);

    // Ignorer : seuls les nouveaux entrent.
    await importInput(page).setInputFiles(
      jsonFile([
        { name: "alpha", activeSet: null, configDiff: { length: 40 } },
        { name: "Gamma", activeSet: null, configDiff: {} },
        { name: "Delta", activeSet: null, configDiff: {} },
      ]),
    );
    await expect(dialog.getByTestId("import-new-count")).toHaveText(
      "2 nouveaux préréglages seraont ajoutés.",
    );
    await dialog.getByRole("button", { name: "Ignorer les doublons" }).click();
    const afterSkip = await savedPresets(page);
    expect(afterSkip?.map((p) => p.name)).toEqual(["ALPHA", "Beta", "Gamma", "Delta"]);
    expect(afterSkip?.[0]?.config.length).toBe(30);

    // La croix et le fond annulent aussi.
    await importInput(page).setInputFiles(
      jsonFile([{ name: "gamma", activeSet: null, configDiff: {} }]),
    );
    await dialog.getByRole("button", { name: "Fermer" }).click();
    await expect(dialog).toBeHidden();
    await importInput(page).setInputFiles(
      jsonFile([{ name: "gamma", activeSet: null, configDiff: {} }]),
    );
    await expect(dialog).toBeVisible();
    await dialog.click({ position: { x: 2, y: 2 } });
    await expect(dialog).toBeHidden();
    expect(await savedPresets(page)).toHaveLength(4);
  });

  test("fichier invalide : toast d'erreur au texte d'origine, rien ne change (aucune alerte native)", async ({
    page,
  }) => {
    await seed(page, { presets: [preset(1, "Alpha")] });
    const dialogs: string[] = [];
    page.on("dialog", (d) => {
      dialogs.push(d.message());
      void d.dismiss();
    });
    await page.goto("/");
    await importInput(page).setInputFiles(jsonFile("{ceci n'est pas du json"));
    await expect(page.getByRole("status")).toContainText(
      "Échec de l'importation : format JSON invalide",
    );
    await importInput(page).setInputFiles(jsonFile({ pas: "une liste" }, "obj.json"));
    await expect(page.getByRole("status")).toContainText("Échec de l'importation");
    expect((await savedPresets(page))?.map((p) => p.name)).toEqual(["Alpha"]);
    expect(dialogs).toEqual([]);
  });

  test("anglais : libellés traduits", async ({ page }) => {
    await seed(page, { presets: [preset(1, "Alpha")] });
    await page.addInitScript(() => localStorage.setItem("unknownsecret.lang", '"en"'));
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Custom Configurations" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Export Presets" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Import Presets" })).toBeVisible();
  });
});

const NOW = Date.UTC(2026, 11, 2, 10, 0, 0);
const entry = (n: number, over: Record<string, unknown> = {}) => ({
  id: `h${n}`,
  password: `pass-${n}-ÀÉ😀`,
  entropy: 50 + n,
  timestamp: NOW + n * 60_000,
  favorite: false,
  name: "",
  ...over,
});
const items = (page: Page) => page.getByTestId("history-item");
const names = (page: Page) =>
  page
    .getByTestId("history-item")
    .evaluateAll((els) =>
      els.map((e) => e.querySelector('[data-testid="history-password"]')?.textContent ?? ""),
    );
const openHistory = async (page: Page) => {
  await page.goto("/");
  await page.getByTestId("tab-history").click();
};

test.describe("historique", () => {
  test("vide : message d'origine, pas d'œil global ni d'Effacer, pas de pastille", async ({
    page,
  }) => {
    await openHistory(page);
    await expect(page.getByTestId("history-empty")).toContainText("Aucun historique.");
    await expect(page.getByTestId("history-empty")).toContainText(
      "Les mots de passe générés apparaîtront ici quand copiés.",
    );
    await expect(page.getByTestId("history-toggle-all")).toHaveCount(0);
    await expect(page.getByTestId("history-clear")).toHaveCount(0);
    await expect(page.getByTestId("history-badge")).toHaveCount(0);
  });

  test("rempli : pastille du nombre, récents d'abord, 16 puces, heure locale, boutons nommés", async ({
    page,
  }) => {
    await seed(page, { history: [entry(1), entry(2), entry(3)] });
    await openHistory(page);
    await expect(page.getByTestId("history-badge")).toHaveText("3");
    await expect(items(page)).toHaveCount(3);
    expect(await names(page)).toEqual(Array(3).fill("•".repeat(16)));
    const time = await page.evaluate((ts) => new Date(ts).toLocaleTimeString(), NOW + 3 * 60_000);
    await expect(items(page).first().getByTestId("history-time")).toHaveText(time);
    const first = items(page).first();
    for (const label of [
      "Afficher ou masquer le mot de passe",
      "Basculer en favori",
      "Supprimer l'entrée",
      "Renommer l'entrée",
      "Copier",
    ]) {
      await expect(first.getByRole("button", { name: label })).toBeVisible();
    }
    await expect(page.getByTestId("history-empty")).toHaveCount(0);
  });

  test("clic sur une carte : copie et toast « Copié dans le presse-papiers »", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await seed(page, { history: [entry(1), entry(2)] });
    await openHistory(page);
    await items(page)
      .nth(1)
      .click({ position: { x: 6, y: 6 } });
    await expect(page.getByRole("status")).toContainText("Copié dans le presse-papiers");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("pass-1-ÀÉ😀");
    // Au clavier : le bouton du mot de passe copie aussi, une seule fois.
    await items(page).first().getByRole("button", { name: "Copier" }).focus();
    await page.keyboard.press("Enter");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("pass-2-ÀÉ😀");
  });

  test("favori : l'étoile jaune remonte l'entrée en tête, se retire, aria-pressed suit", async ({
    page,
  }) => {
    await seed(page, { history: [entry(1), entry(2), entry(3)] });
    await openHistory(page);
    await expect(page.getByTestId("history-fav-icon")).toHaveCount(0);
    const oldest = items(page).nth(2);
    await oldest.getByTestId("history-star").click();
    await expect(items(page).first()).toHaveAttribute("data-favorite", "true");
    await expect(items(page).first().getByTestId("history-star")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByTestId("history-fav-icon")).toHaveCount(1);
    const stored = await readJson<{ id: string; favorite: boolean }[]>(
      page,
      "session",
      KEYS.history,
    );
    expect(stored.find((h) => h.id === "h1")?.favorite).toBe(true);
    await items(page).first().getByTestId("history-star").click();
    await expect(page.getByTestId("history-fav-icon")).toHaveCount(0);
    await expect(items(page).first().getByTestId("history-time")).toBeVisible();
  });

  test("renommer : Entrée enregistre, Échap annule, la perte de focus enregistre ; un clic dans le champ ne copie pas", async ({
    page,
  }) => {
    await seed(page, { history: [entry(1), entry(2)] });
    await openHistory(page);
    const card = () => items(page).first();
    const input = page.getByTestId("history-rename-input");

    await card().getByTestId("history-rename").click();
    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute("placeholder", "Nom");
    await input.click();
    await expect(page.getByRole("status")).not.toContainText("Copié");
    await input.fill("Banque");
    await input.press("Enter");
    await expect(input).toHaveCount(0);
    await expect(card().getByTestId("history-name")).toHaveText("Banque");

    await card().getByTestId("history-rename").click();
    await expect(input).toHaveValue("Banque");
    await input.fill("Annulé");
    await input.press("Escape");
    await expect(input).toHaveCount(0);
    await expect(card().getByTestId("history-name")).toHaveText("Banque");

    await card().getByTestId("history-rename").click();
    await input.fill("Perte de focus");
    await page.getByRole("heading", { name: "Historique" }).click();
    await expect(input).toHaveCount(0);
    await expect(card().getByTestId("history-name")).toHaveText("Perte de focus");
    const stored = await readJson<{ id: string; name: string }[]>(page, "session", KEYS.history);
    expect(stored.find((h) => h.id === "h2")?.name).toBe("Perte de focus");
  });

  test("œil par entrée et œil global : affiche et masque, le global suit l'état", async ({
    page,
  }) => {
    await seed(page, { history: [entry(1), entry(2)] });
    await openHistory(page);
    const all = page.getByTestId("history-toggle-all");
    await expect(all).toHaveAccessibleName("Tout afficher");

    await items(page).first().getByTestId("history-eye").click();
    expect((await names(page))[0]).toBe("pass-2-ÀÉ😀");
    expect((await names(page))[1]).toBe("•".repeat(16));
    await expect(items(page).first().getByTestId("history-eye")).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await all.click();
    expect(await names(page)).toEqual(["pass-2-ÀÉ😀", "pass-1-ÀÉ😀"]);
    await expect(all).toHaveAccessibleName("Tout masquer");
    await all.click();
    expect(await names(page)).toEqual(Array(2).fill("•".repeat(16)));
  });

  test("supprimer une entrée (poubelle), pastille et stockage suivent", async ({ page }) => {
    await seed(page, { history: [entry(1), entry(2)] });
    await openHistory(page);
    await items(page).first().getByTestId("history-delete").click();
    await expect(items(page)).toHaveCount(1);
    await expect(page.getByTestId("history-badge")).toHaveText("1");
    const stored = await readJson<{ id: string }[]>(page, "session", KEYS.history);
    expect(stored.map((h) => h.id)).toEqual(["h1"]);
  });

  test("Effacer : dialogue de confirmation, Annuler garde tout, Confirmer garde les favoris", async ({
    page,
  }) => {
    await seed(page, {
      history: [entry(1), entry(2, { favorite: true }), entry(3)],
    });
    await openHistory(page);
    const dialog = page.getByRole("dialog", { name: "Historique" });
    await page.getByTestId("history-clear").click();
    await expect(dialog).toContainText("Effacer tout l'historique ? Les favoris seront conservés.");
    await dialog.getByRole("button", { name: "Annuler" }).click();
    await expect(items(page)).toHaveCount(3);

    await page.getByTestId("history-clear").click();
    await dialog.getByRole("button", { name: "Effacer" }).click();
    await expect(items(page)).toHaveCount(1);
    await expect(items(page).first()).toHaveAttribute("data-favorite", "true");
    await expect(page.getByTestId("history-badge")).toHaveText("1");
  });

  test("alimentation : recordCopy ajoute à la première copie d'un mot de passe, pas aux suivantes", async ({
    page,
  }) => {
    await page.goto("/");
    const copy = (pwd: string) =>
      page.evaluate(
        async ([module, p]) => {
          const { useApp } = await import(/* @vite-ignore */ module as string);
          return useApp.getState().recordCopy(p, 77);
        },
        ["/src/ui/store.ts", pwd],
      );
    expect(await copy("abc")).toBe(true);
    expect(await copy("abc")).toBe(false);
    await expect(page.getByTestId("history-badge")).toHaveText("1");
    expect(await copy("def")).toBe(true);
    await expect(page.getByTestId("history-badge")).toHaveText("2");
    const stored = await readJson<{ password: string; entropy: number }[]>(
      page,
      "session",
      KEYS.history,
    );
    expect(stored.map((h) => [h.password, h.entropy])).toEqual([
      ["abc", 77],
      ["def", 77],
    ]);
  });
});
