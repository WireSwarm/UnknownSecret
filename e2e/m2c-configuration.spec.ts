// Rôle : e2e du lot M2c : panneau Configuration (longueur et maximum éditables, curseur au relâchement, cases ASCII, jeux emboîtés et désélection, options, avancé, jeu personnalisé, poids, conflit et doublon, réinitialiser, popover d'aide, persistance).
// Contrainte : la carte de sortie du lot M2b n'est pas requise : la configuration se lit dans le stockage (`unknownsecret.params`) et le mot de passe dans l'affichage provisoire.
import { expect, type Page, test } from "@playwright/test";

type Params = {
  activeSet: string | null;
  config: Record<string, unknown> & {
    length: number;
    maxPossible: number;
    tokens: string[];
    targetByteSize: number | null;
  };
};

const params = (page: Page) =>
  page.evaluate(() =>
    JSON.parse(localStorage.getItem("unknownsecret.params") ?? "null"),
  ) as Promise<Params>;
const cfg = async (page: Page) => (await params(page)).config;
const password = async (page: Page) => {
  // Le mot de passe est masqué par défaut : on l'affiche par l'œil avant de le lire.
  if (!(await page.getByTestId("password-text").count())) {
    await page.getByTestId("toggle-visibility").click();
  }
  return page.getByTestId("password-text").innerText();
};
// Mot de passe réellement généré (magasin) : pendant le glisser, l'écran montre le scramble, pas le mot de passe.
const generated = (page: Page) =>
  page.evaluate(async (module) => {
    const { useApp } = await import(/* @vite-ignore */ module as string);
    return useApp.getState().result.password as string;
  }, "/src/ui/store.ts");
const adv = (page: Page) => page.locator("#advanced-title");
const openAdvanced = async (page: Page) => {
  await adv(page).click();
  await expect(page.locator("#opt-post-quantum")).toBeVisible();
};
const set = (page: Page, key: string) => page.locator(`#charset-btn-${key}`);
const toggleBox = (page: Page, id: string) => page.locator(`#${id}`);

test.use({ viewport: { width: 1440, height: 1100 } });

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#config-portal-content")).toBeVisible();
});

test.describe("en-tête, longueur et maximum", () => {
  test("premier lancement : titre, Réinitialiser, 72 / 128, avancé replié", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Configuration", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Réinitialiser" })).toBeVisible();
    // Mode octets 72 : le curseur se cale sur la longueur du mot de passe tiré.
    await expect(page.locator("#current-length-val")).toHaveText("72");
    await expect(page.locator("#max-length-display")).toHaveText("128");
    await expect(page.locator("#opt-post-quantum")).toHaveCount(0);
    await expect(page.locator("#charset-selectors button")).toHaveCount(5);
  });

  test("longueur : clic, saisie, Entrée : sort du mode octets et relève le maximum", async ({
    page,
  }) => {
    await page.locator("#current-length-val").click();
    const input = page.locator("#length-editor");
    await expect(input).toBeFocused();
    await input.fill("200");
    await input.press("Enter");
    await expect(page.locator("#length-editor")).toHaveCount(0);
    const c = await cfg(page);
    expect(c.length).toBe(200);
    expect(c.maxPossible).toBe(200);
    expect(c.targetByteSize).toBeNull();
    await expect(page.locator("#current-length-val")).toHaveText("200");
    expect([...(await password(page))].length).toBe(200);
  });

  test("longueur : validation par la perte de focus, minimum 4 avec la compatibilité, saisie invalide ignorée", async ({
    page,
  }) => {
    await page.locator("#current-length-val").click();
    await page.locator("#length-editor").fill("2");
    await page.locator("#length-label").click();
    expect((await cfg(page)).length).toBe(4);
    await page.locator("#current-length-val").click();
    await page.locator("#length-editor").fill("abc");
    await page.locator("#length-editor").press("Enter");
    expect((await cfg(page)).length).toBe(4);
    await page.locator("#current-length-val").click();
    await page.locator("#length-editor").fill("-5");
    await page.locator("#length-editor").press("Enter");
    expect((await cfg(page)).length).toBe(4);
  });

  test("maximum : la longueur est ramenée au maximum, sortie du mode octets", async ({ page }) => {
    await page.locator("#max-length-display").click();
    const input = page.locator("#max-length-editor");
    await expect(input).toBeFocused();
    await input.fill("20");
    await input.press("Enter");
    const c = await cfg(page);
    expect(c.maxPossible).toBe(20);
    expect(c.length).toBe(20);
    expect(c.targetByteSize).toBeNull();
    await expect(page.locator("#length-slider")).toHaveAttribute("max", "20");
  });

  test("curseur : bornes du cœur (1 sans la compatibilité, 4 avec)", async ({ page }) => {
    await expect(page.locator("#length-slider")).toHaveAttribute("min", "4");
    await toggleBox(page, "compat-toggle").click();
    await expect(page.locator("#length-slider")).toHaveAttribute("min", "1");
  });

  test("longueur aléatoire : `~N (longueur réelle)`", async ({ page }) => {
    await toggleBox(page, "opt-random-length").click();
    const text = (await page.locator("#current-length-val").textContent()) ?? "";
    expect(text).toMatch(/^~\d+ \(\d+\)$/);
  });
});

test.describe("curseur", () => {
  async function toLengthMode(page: Page, length: number) {
    await page.locator("#current-length-val").click();
    await page.locator("#length-editor").fill(String(length));
    await page.locator("#length-editor").press("Enter");
    await expect(page.locator("#current-length-val")).toHaveText(String(length));
  }
  async function thumbAt(page: Page, ratio: number) {
    const box = await page.locator("#length-slider").boundingBox();
    if (!box) throw new Error("curseur introuvable");
    return { x: box.x + 12 + ratio * (box.width - 24), y: box.y + box.height / 2 };
  }

  test("souris : rien n'est généré pendant le glisser, tout au relâchement ; le scramble est signalé", async ({
    page,
  }) => {
    await toLengthMode(page, 60);
    const before = await generated(page);
    const start = await thumbAt(page, 60 / 128);
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    const mid = await thumbAt(page, 0.8);
    await page.mouse.move(mid.x, mid.y, { steps: 6 });
    await expect(page.locator("#config-portal-content")).toHaveAttribute("data-scramble", "true");
    expect((await cfg(page)).length).toBe(60);
    expect(await generated(page)).toBe(before);
    const shown = Number(await page.locator("#current-length-val").innerText());
    expect(shown).toBeGreaterThan(60);
    await page.mouse.up();
    await expect.poll(async () => (await cfg(page)).length).toBe(shown);
    await expect(page.locator("#config-portal-content")).toHaveAttribute("data-scramble", "false");
    expect(await generated(page)).not.toBe(before);
    expect([...(await password(page))].length).toBe(shown);
  });

  test("souris depuis le mode octets : le glisser repasse en mode longueur", async ({ page }) => {
    expect((await cfg(page).catch(() => null))?.targetByteSize ?? 72).toBe(72);
    const start = await thumbAt(page, 0.5);
    await page.mouse.click(start.x, start.y);
    await expect.poll(async () => (await cfg(page)).targetByteSize).toBeNull();
  });

  test("clavier : la génération part au relâchement de la touche", async ({ page }) => {
    await toLengthMode(page, 60);
    const before = await generated(page);
    await page.locator("#length-slider").focus();
    await page.keyboard.down("ArrowRight");
    await expect(page.locator("#length-slider")).toHaveValue("61");
    expect((await cfg(page)).length).toBe(60);
    expect(await generated(page)).toBe(before);
    await page.keyboard.up("ArrowRight");
    await expect.poll(async () => (await cfg(page)).length).toBe(61);
    await expect(page.locator("#config-portal-content")).toHaveAttribute("data-scramble", "false");
  });
});

test.describe("groupe ASCII", () => {
  test("cinq cases cochées, comptes en infobulle, étiquette ASCII", async ({ page }) => {
    for (const id of ["lower", "upper", "numbers", "basic", "advanced"]) {
      await expect(page.locator(`#chk-${id}`)).toBeChecked();
    }
    await expect(page.locator("label[for=chk-lower]")).toHaveAttribute("title", "26 caractères");
    await expect(page.locator("label[for=chk-numbers]")).toHaveAttribute("title", "10 caractères");
    await expect(page.locator("label[for=chk-basic]")).toHaveAttribute("title", "9 caractères");
    await expect(page.locator("label[for=chk-advanced]")).toHaveAttribute("title", "24 caractères");
    await expect(page.locator("#ascii-group-label")).toContainText("ASCII");
    expect(await page.locator("#ascii-group-label").getAttribute("title")).toMatch(
      /U\+0000-00FF\)\n[\d\s\u202f\u00a0,.]+ caractères$/,
    );
  });

  test("décocher une case : jetons reconstruits, plus de jeu ; tout recocher : jeu ascii", async ({
    page,
  }) => {
    const before = await password(page);
    await page.locator("label[for=chk-lower]").click();
    await expect(page.locator("#chk-lower")).not.toBeChecked();
    const p1 = await params(page);
    expect(p1.config.tokens).toEqual(["uppercase", "numbers", "basic_symbols", "advanced_symbols"]);
    expect(p1.activeSet).toBeNull();
    await expect.poll(() => password(page)).not.toBe(before);
    expect(await password(page)).not.toMatch(/[a-z]/);
    await page.locator("label[for=chk-lower]").click();
    const p2 = await params(page);
    expect(p2.activeSet).toBe("ascii");
    expect(p2.config.tokens).toHaveLength(5);
  });

  test("clavier : une case se coche à l'Espace", async ({ page }) => {
    await page.locator("#chk-upper").focus();
    await page.keyboard.press("Space");
    await expect(page.locator("#chk-upper")).not.toBeChecked();
    expect((await cfg(page)).upper).toBe(false);
  });

  test("avec un jeu étendu : cases estompées, badge « Inclus dans », toujours cliquables (Q21)", async ({
    page,
  }) => {
    await set(page, "emojis").click();
    await expect(page.locator("#ascii-included-by-msg")).toContainText("Inclus dans");
    await expect(page.locator("#ascii-included-by-msg")).toContainText("Avec Emojis");
    await expect(page.locator("label[for=chk-lower]")).toHaveAttribute("data-included", "");
    await page.locator("label[for=chk-lower]").click();
    expect((await params(page)).activeSet).toBeNull();
    await expect(page.locator("#ascii-included-by-msg")).toHaveCount(0);
  });
});

test.describe("jeux de caractères", () => {
  test("du plus grand au plus petit, avec nom et pourcentage de Tout Unicode", async ({ page }) => {
    const ids = await page
      .locator("#charset-selectors button")
      .evaluateAll((els) => els.map((e) => e.id));
    expect(ids).toEqual([
      "charset-btn-all_unicode",
      "charset-btn-emojis",
      "charset-btn-active_languages",
      "charset-btn-symbols_set",
      "charset-btn-ascii_extended",
    ]);
    await expect(set(page, "all_unicode")).toContainText("Tout Unicode");
    await expect(set(page, "all_unicode")).toContainText("100%");
    await expect(set(page, "emojis")).toContainText(/Avec Emojis\s*\d+\.\d{2}%/);
    await expect(set(page, "ascii_extended")).toContainText("ASCII Étendu");
    await expect(set(page, "ascii_extended")).toContainText(/0\.\d{2}%/);
    const title = await set(page, "emojis").getAttribute("title");
    expect(title).toMatch(/^\+ Emojis \(.*\)\n[\d\s  ,.]+ caractères$/);
  });

  test("clic : jeu actif, jeton unique, cases cochées ; reclic : désélection et retour aux cinq cases", async ({
    page,
  }) => {
    await set(page, "symbols_set").click();
    await expect(set(page, "symbols_set")).toHaveAttribute("aria-pressed", "true");
    let p = await params(page);
    expect(p.activeSet).toBe("symbols_set");
    expect(p.config.tokens).toEqual(["symbols_set"]);
    await set(page, "symbols_set").click();
    await expect(set(page, "symbols_set")).toHaveAttribute("aria-pressed", "false");
    p = await params(page);
    expect(p.activeSet).toBeNull();
    expect(p.config.tokens).toEqual([
      "lowercase",
      "uppercase",
      "numbers",
      "basic_symbols",
      "advanced_symbols",
    ]);
    expect(p.config.ensureMinAscii).toBe(false);
  });

  test("états visuels : actif, enfant (plus petits), repos (plus grands)", async ({ page }) => {
    await set(page, "emojis").click();
    await page.mouse.move(0, 0);
    await expect(set(page, "emojis")).toHaveAttribute("data-look", "active");
    await expect(set(page, "active_languages")).toHaveAttribute("data-look", "child");
    await expect(set(page, "symbols_set")).toHaveAttribute("data-look", "child");
    await expect(set(page, "ascii_extended")).toHaveAttribute("data-look", "child");
    await expect(set(page, "all_unicode")).toHaveAttribute("data-look", "idle");
  });

  test("survol : le survolé grossit (1.08), ses voisins plus petits sont « inclus » (1.02)", async ({
    page,
  }) => {
    await set(page, "emojis").click();
    await page.mouse.move(0, 0);
    await set(page, "all_unicode").hover();
    await expect(set(page, "all_unicode")).toHaveAttribute("data-look", "hover");
    await expect(set(page, "all_unicode")).toHaveAttribute("data-scale", "hover");
    await expect(set(page, "active_languages")).toHaveAttribute("data-look", "included");
    await expect(set(page, "active_languages")).toHaveAttribute("data-scale", "included");
    await expect(set(page, "emojis")).toHaveAttribute("data-look", "active");
    await expect(set(page, "emojis")).toHaveAttribute("data-scale", "none");
    await expect
      .poll(() => set(page, "all_unicode").evaluate((e) => getComputedStyle(e).transform))
      .toBe("matrix(1.08, 0, 0, 1.08, 0, 0)");
  });

  test("« Garantir ASCII » : coupé en quittant Emojis et Tout Unicode", async ({ page }) => {
    await openAdvanced(page);
    await expect(page.locator("#opt-min-ascii")).toHaveCount(0);
    await set(page, "emojis").click();
    await expect(page.locator("#opt-min-ascii")).toBeVisible();
    await page.locator("#opt-min-ascii").click();
    expect((await cfg(page)).ensureMinAscii).toBe(true);
    await set(page, "symbols_set").click();
    await expect(page.locator("#opt-min-ascii")).toHaveCount(0);
    expect((await cfg(page)).ensureMinAscii).toBe(false);
  });
});

test.describe("options", () => {
  test("longueur aléatoire : interrupteur, pourcentage éditable au clic (0 à 100)", async ({
    page,
  }) => {
    await toggleBox(page, "opt-random-length").click();
    expect((await cfg(page)).randomLength).toBe(true);
    const label = page.locator("label:has(#opt-random-length)");
    await expect(label).toContainText("Longueur aléatoire");
    await label.getByTitle("Cliquer pour modifier l'écart %").click();
    // Le clic sur le pourcentage n'a pas basculé l'interrupteur.
    expect((await cfg(page)).randomLength).toBe(true);
    const input = label.locator("input[type=text], input:not([type])");
    await input.fill("10");
    await input.press("Enter");
    expect((await cfg(page)).lengthDeviation).toBe(10);
    await expect(label).toContainText("10%");
    await label.getByTitle("Cliquer pour modifier l'écart %").click();
    await label.locator("input:not([type=checkbox])").fill("150");
    await label.locator("input:not([type=checkbox])").press("Enter");
    expect((await cfg(page)).lengthDeviation).toBe(10);
  });

  test("assurer la compatibilité : carte avec description, interrupteur", async ({ page }) => {
    await expect(page.locator("#compatibility-section")).toBeVisible();
    await expect(page.locator("#compat-desc")).toContainText(
      "au moins un caractère de chaque option",
    );
    await toggleBox(page, "compat-toggle").click();
    expect((await cfg(page)).ensureCommon).toBe(false);
    await toggleBox(page, "compat-toggle").click();
    expect((await cfg(page)).ensureCommon).toBe(true);
  });

  test("activer la compatibilité remonte une longueur trop courte à 4", async ({ page }) => {
    await toggleBox(page, "compat-toggle").click();
    await page.locator("#current-length-val").click();
    await page.locator("#length-editor").fill("2");
    await page.locator("#length-editor").press("Enter");
    expect((await cfg(page)).length).toBe(2);
    await toggleBox(page, "compat-toggle").click();
    expect((await cfg(page)).length).toBe(4);
  });
});

test.describe("avancé", () => {
  test("replié par défaut, se déplie et se replie", async ({ page }) => {
    await expect(page.locator("#opt-post-quantum")).toHaveCount(0);
    await adv(page).click();
    await expect(page.locator("#opt-post-quantum")).toBeVisible();
    await expect(page.locator("#custom-charset-input")).toBeVisible();
    await expect(page.locator("#must-include-input")).toBeVisible();
    await expect(page.locator("#forbidden-input")).toBeVisible();
    await adv(page).click();
    await expect(page.locator("#opt-post-quantum")).toHaveCount(0);
  });

  test("résistance post-quantique", async ({ page }) => {
    await openAdvanced(page);
    await page.locator("#opt-post-quantum").click();
    expect((await cfg(page)).isPostQuantum).toBe(true);
  });

  test("jeu personnalisé : désactive le standard à la frappe, le libellé change, poids", async ({
    page,
  }) => {
    await openAdvanced(page);
    await expect(page.locator("#custom-charset-input-label")).toContainText(
      "Jeu de caractères personnalisé",
    );
    await expect(page.locator("#opt-enable-std")).toHaveCount(0);
    await page.locator("#custom-charset-input").fill("ABC");
    let c = await cfg(page);
    expect(c.customCharset).toBe("ABC");
    expect(c.standardCharsetDisabled).toBe(true);
    await expect(page.locator("#opt-enable-std")).not.toBeChecked();
    await expect(page.locator("#opt-custom-weight")).toHaveCount(0);
    // Seuls quelques caractères injectés par « Assurer la compatibilité » sortent de ABC.
    await expect
      .poll(async () => [...(await password(page))].filter((ch) => !"ABC".includes(ch)).length)
      .toBeLessThanOrEqual(4);

    await page.locator("#opt-enable-std").click();
    c = await cfg(page);
    expect(c.standardCharsetDisabled).toBe(false);
    expect((await params(page)).activeSet).toBeNull();
    await expect(page.locator("#custom-charset-input-label")).toContainText(
      "Ajouter des caractères",
    );
    await expect(page.locator("#opt-custom-weight")).toBeVisible();

    await page.locator("#opt-custom-weight").click();
    expect((await cfg(page)).customWeight).toBe(5);
    const w = page.locator("label:has(#opt-custom-weight)");
    await w.getByTitle("Cliquer pour modifier le poids %").click();
    await w.locator("input:not([type=checkbox])").fill("30");
    await w.locator("input:not([type=checkbox])").press("Enter");
    expect((await cfg(page)).customWeight).toBe(30);
    await expect(w).toContainText("30%");
    await page.locator("#opt-custom-weight").click();
    expect((await cfg(page)).customWeight).toBe(0);
    await w.locator("input").first().waitFor();

    await page.locator("#custom-charset-input").fill("");
    c = await cfg(page);
    expect(c.customCharset).toBe("");
    expect(c.standardCharsetDisabled).toBe(false);
    expect(c.customWeight).toBe(0);
    await expect(page.locator("#opt-enable-std")).toHaveCount(0);
  });

  test("réactiver puis éteindre le standard efface le jeu actif", async ({ page }) => {
    await openAdvanced(page);
    await set(page, "emojis").click();
    await page.locator("#custom-charset-input").fill("é");
    await page.locator("#opt-enable-std").click();
    await expect(set(page, "emojis")).toHaveAttribute("aria-pressed", "true");
    await page.locator("#opt-enable-std").click();
    expect((await params(page)).activeSet).toBeNull();
    expect((await cfg(page)).standardCharsetDisabled).toBe(true);
  });

  test("caractères obligatoires : injectés dans le mot de passe ; interdits : jamais présents", async ({
    page,
  }) => {
    await openAdvanced(page);
    await page.locator("#must-include-input").fill("é€");
    await expect.poll(() => password(page)).toContain("é");
    expect(await password(page)).toContain("€");
    await page.locator("#forbidden-input").fill("aeiou");
    await expect.poll(async () => /[aeiou]/.test(await password(page))).toBe(false);
    const c = await cfg(page);
    expect(c.include).toBe("é€");
    expect(c.exclude).toBe("aeiou");
  });

  test("conflit : champs rouges, encadré jaune, « Supprimer le doublon » sur chaque champ", async ({
    page,
  }) => {
    await openAdvanced(page);
    await expect(page.locator(".cfg-warn")).toHaveCount(0);
    await page.locator("#must-include-input").fill("xy@");
    await page.locator("#forbidden-input").fill("@y!");
    await expect(page.locator("#must-include-input")).toHaveAttribute("data-conflict", "");
    await expect(page.locator("#forbidden-input")).toHaveAttribute("data-conflict", "");
    await expect(page.locator(".cfg-warn")).toContainText("Conflit détecté");
    await expect(page.locator(".cfg-warn b")).toHaveText("y @");
    const dupes = page.getByRole("button", { name: "Supprimer le doublon" });
    await expect(dupes).toHaveCount(2);
    // Le bouton du champ obligatoires retire les interdits de ce champ.
    await dupes.first().click();
    expect((await cfg(page)).include).toBe("x");
    await expect(page.locator(".cfg-warn")).toHaveCount(0);
    await expect(page.locator("#must-include-input")).not.toHaveAttribute("data-conflict", "");
  });

  test("conflit : le bouton du champ interdits retire les obligatoires de ce champ", async ({
    page,
  }) => {
    await openAdvanced(page);
    await page.locator("#must-include-input").fill("xy@");
    await page.locator("#forbidden-input").fill("@y!");
    await page.getByRole("button", { name: "Supprimer le doublon" }).last().click();
    expect((await cfg(page)).exclude).toBe("!");
    await expect(page.locator(".cfg-warn")).toHaveCount(0);
  });
});

test.describe("réinitialiser", () => {
  test("remet les valeurs par défaut et le jeu ascii (comme Extended)", async ({ page }) => {
    await set(page, "emojis").click();
    await openAdvanced(page);
    await page.locator("#opt-post-quantum").click();
    await page.locator("#current-length-val").click();
    await page.locator("#length-editor").fill("99");
    await page.locator("#length-editor").press("Enter");
    await page.getByRole("button", { name: "Réinitialiser" }).click();
    const p = await params(page);
    expect(p.activeSet).toBe("ascii");
    expect(p.config.length).toBe(50);
    expect(p.config.maxPossible).toBe(128);
    expect(p.config.targetByteSize).toBe(72);
    expect(p.config.isPostQuantum).toBe(false);
    await expect(page.locator("#current-length-val")).toHaveText("72");
  });
});

test.describe("popover d'aide", () => {
  const help = (page: Page) => page.locator("label:has(#opt-random-length) .help-trigger-btn");
  const pop = (page: Page) => page.locator(".glass-popover");

  test("clic : s'ouvre avec titre et texte, la carte parente reste en survol forcé", async ({
    page,
  }) => {
    await help(page).click();
    await expect(pop(page)).toBeVisible();
    await expect(pop(page).locator("h4")).toHaveText("Longueur aléatoire");
    await expect(pop(page)).toContainText("patterns d'utilisation");
    expect(await pop(page).evaluate((e) => getComputedStyle(e).width)).toBe("280px");
    await expect(page.locator("[data-force-hover]")).toHaveCount(1);
    // Le clic sur l'aide n'a pas basculé l'interrupteur de la longueur aléatoire.
    expect((await cfg(page).catch(() => null))?.randomLength ?? false).toBe(false);
  });

  test("clic extérieur, bouton Fermer et Échap ferment", async ({ page }) => {
    await help(page).click();
    await page.mouse.click(5, 400);
    await expect(pop(page)).toHaveCount(0);
    await expect(page.locator("[data-force-hover]")).toHaveCount(0);
    await help(page).click();
    await pop(page).locator(".close-btn").click();
    await expect(pop(page)).toHaveCount(0);
    await help(page).click();
    await page.keyboard.press("Escape");
    await expect(pop(page)).toHaveCount(0);
  });

  test("ferme 600 ms après que la souris a quitté le bouton et la bulle, pas avant", async ({
    page,
  }) => {
    await help(page).click();
    await expect(pop(page)).toBeVisible();
    await page.mouse.move(5, 400);
    await page.waitForTimeout(300);
    await expect(pop(page)).toBeVisible();
    await page.waitForTimeout(500);
    await expect(pop(page)).toHaveCount(0);
  });

  test("rentrer dans la bulle annule la fermeture", async ({ page }) => {
    await help(page).click();
    const box = await pop(page).boundingBox();
    if (!box) throw new Error("bulle introuvable");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(900);
    await expect(pop(page)).toBeVisible();
  });

  test("chaque option a son aide (2 hors avancé, 4 de plus dans l'avancé, 1 pour le poids)", async ({
    page,
  }) => {
    await expect(page.locator(".help-trigger-btn")).toHaveCount(2);
    await openAdvanced(page);
    await expect(page.locator(".help-trigger-btn")).toHaveCount(2 + 4);
    await page.locator("#custom-charset-input").fill("x");
    await page.locator("#opt-enable-std").click();
    await expect(page.locator(".help-trigger-btn")).toHaveCount(2 + 4 + 1);
  });
});

test.describe("persistance", () => {
  test("longueur, jeu et options survivent au rechargement", async ({ page }) => {
    await set(page, "emojis").click();
    await openAdvanced(page);
    await page.locator("#opt-post-quantum").click();
    await page.locator("#must-include-input").fill("ñ");
    await page.locator("#current-length-val").click();
    await page.locator("#length-editor").fill("33");
    await page.locator("#length-editor").press("Enter");
    await page.reload();
    await expect(set(page, "emojis")).toHaveAttribute("data-look", "active");
    await expect(page.locator("#current-length-val")).toHaveText("33");
    await adv(page).click();
    await expect(page.locator("#opt-post-quantum")).toBeChecked();
    await expect(page.locator("#must-include-input")).toHaveValue("ñ");
    expect([...(await password(page))].length).toBe(33);
  });
});
