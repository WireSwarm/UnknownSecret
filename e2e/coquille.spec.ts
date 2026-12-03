// Rôle : e2e du lot M2a (coquille) : en-tête, langue, thème, onglets, palette, aide, à propos, migration des anciennes clés, avertissement de fermeture, aucune requête tierce.
// Contrainte : l'état se lit par l'interface ; les clés de stockage et le magasin se lisent par `page.evaluate` (le serveur de dev sert les mêmes modules que la page).
import { expect, type Page, test } from "@playwright/test";

import pkg from "../package.json" with { type: "json" };

const H1 = (page: Page) => page.getByRole("heading", { level: 1, name: "UnknownSecret" });
const store = <T>(page: Page, read: string): Promise<T> =>
  page.evaluate(
    async ([module, code]) => {
      const { useApp } = await import(/* @vite-ignore */ module as string);
      return new Function("s", `return ${code}`)(useApp.getState());
    },
    ["/src/ui/store.ts", read],
  ) as Promise<T>;
const paletteInput = (page: Page) =>
  page.getByRole("dialog", { name: "Palette de commandes" }).getByRole("textbox");

test("la page s'affiche : logo, nom, sous-titre, emplacements nommés, écran de démarrage retiré", async ({
  page,
}) => {
  await page.goto("/");
  await expect(H1(page)).toBeVisible();
  await expect(page.getByText("Générateur de mots de passe premium")).toBeVisible();
  await expect(page.getByTestId("logo-mark")).toBeVisible();
  for (const name of [
    "Carte de sortie",
    "Statistiques et sécurité",
    "Préréglages",
    "Vérification de compatibilité Unicode",
  ]) {
    await expect(page.getByRole("heading", { name })).toBeVisible();
  }
  await expect(page.locator("#splash")).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
});

test("aucune requête ne sort vers un tiers (polices embarquées, rien chez Google)", async ({
  page,
}) => {
  const externes: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith("http://localhost") && !r.url().startsWith("data:")) {
      externes.push(r.url());
    }
  });
  await page.goto("/");
  await expect(H1(page)).toBeVisible();
  await page.getByTestId("menu-toggle").click();
  await page.getByRole("menuitem", { name: "À propos" }).click();
  await page.keyboard.press("Escape");
  await page.evaluate(() => document.fonts.ready);
  expect(externes).toEqual([]);
  expect(await page.evaluate(() => document.fonts.check("16px 'Inter Variable'"))).toBe(true);
});

test("crypto.getRandomValues répond", async ({ page }) => {
  await page.goto("/");
  const distinct = await page.evaluate(() => {
    const a = new Uint32Array(8);
    crypto.getRandomValues(a);
    return new Set(a).size > 1;
  });
  expect(distinct).toBe(true);
});

test("la langue bascule FR et EN, se mémorise sous la nouvelle clé et fait suivre <html lang>", async ({
  page,
}) => {
  await page.goto("/");
  const html = page.locator("html");
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(html).toHaveAttribute("lang", "en");
  await expect(page.getByText("Premium Password Generator")).toBeVisible();
  await expect(page.getByRole("tab", { name: "History" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Output card" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("unknownsecret.lang"))).toBe('"en"');
  await page.reload();
  await expect(html).toHaveAttribute("lang", "en");
  await page.getByRole("button", { name: "FR", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Historique" })).toBeVisible();
});

test("sans choix enregistré, un navigateur anglophone obtient l'anglais", async ({ browser }) => {
  const ctx = await browser.newContext({ locale: "en-GB" });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await ctx.close();
});

test("la bascule de thème passe système, clair, sombre et se mémorise", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const html = page.locator("html");
  const bascule = page.getByTestId("theme-toggle");
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(bascule).toHaveAccessibleName("Thème : Système");
  await bascule.click();
  await expect(bascule).toHaveAccessibleName("Thème : Clair");
  await bascule.click();
  await expect(bascule).toHaveAccessibleName("Thème : Sombre");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
});

test("les onglets : les deux panneaux restent montés, clavier, pastille de l'historique", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    const e = (id: string) => ({
      id,
      password: `p${id}`,
      entropy: 10,
      timestamp: 1,
      favorite: false,
      name: "",
    });
    sessionStorage.setItem("password_history", JSON.stringify([e("1"), e("2")]));
  });
  await page.goto("/");
  const config = page.getByRole("tab", { name: "Configuration" });
  const history = page.getByRole("tab", { name: /Historique/ });
  await expect(config).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("history-badge")).toHaveText("2");
  await expect(page.locator("#panel-config")).toBeVisible();
  await expect(page.locator("#panel-history")).toBeHidden();
  await expect(page.locator("#panel-history")).toHaveCount(1);
  await config.focus();
  await page.keyboard.press("ArrowRight");
  await expect(history).toHaveAttribute("aria-selected", "true");
  await expect(history).toBeFocused();
  await expect(page.locator("#panel-config")).toBeHidden();
  await expect(page.locator("#panel-config")).toHaveCount(1);
  await page.keyboard.press("Home");
  await expect(config).toHaveAttribute("aria-selected", "true");
  await page.locator("body").click({ position: { x: 5, y: 5 } });
  await page.keyboard.press("g");
  await page.keyboard.press("h");
  await expect(history).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("g");
  await page.keyboard.press("c");
  await expect(config).toHaveAttribute("aria-selected", "true");
});

test("mise en page : une colonne sous 1100 px, deux colonnes au-dessus", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.goto("/");
  const left = page.getByRole("heading", { name: "Carte de sortie" });
  const tabs = page.getByRole("tablist");
  const narrowLeft = await left.boundingBox();
  const narrowTabs = await tabs.boundingBox();
  expect(narrowTabs?.y).toBeGreaterThan((narrowLeft?.y ?? 0) + 50);
  await page.setViewportSize({ width: 1440, height: 900 });
  const wideLeft = await left.boundingBox();
  const wideTabs = await tabs.boundingBox();
  expect(wideTabs?.x).toBeGreaterThan((wideLeft?.x ?? 0) + 400);
  expect(Math.abs((wideTabs?.y ?? 0) - (wideLeft?.y ?? 0))).toBeLessThan(60);
});

test("palette Ctrl+K : filtre, exécute, ignore les touches nues dans son champ", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Palette de commandes" });
  await expect(dialog).toBeVisible();
  await paletteInput(page).fill("t");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await paletteInput(page).fill("sombre");
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(dialog).toBeHidden();
  await page.keyboard.press("Control+k");
  await paletteInput(page).fill("historique");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("tab", { name: /Historique/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.keyboard.press("Control+k");
  await paletteInput(page).fill("langue");
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("Régénérer et Copier : par la palette et par la touche, ils incrémentent des demandes du magasin", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await paletteInput(page).fill("régénérer");
  await page.keyboard.press("Enter");
  await expect.poll(() => store<number>(page, "s.regenerateRequests")).toBe(1);
  await page.keyboard.press("r");
  await expect.poll(() => store<number>(page, "s.regenerateRequests")).toBe(2);
  await page.keyboard.press("c");
  await expect.poll(() => store<number>(page, "s.copyRequests")).toBe(1);
});

test("l'aide ? liste les raccourcis ; les touches nues sont ignorées dans un champ", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Shift+?");
  const help = page.getByRole("dialog", { name: "Raccourcis clavier" });
  await expect(help).toBeVisible();
  await expect(help.getByText("Palette de commandes")).toBeVisible();
  await expect(help.getByText("Régénérer le mot de passe")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(help).toBeHidden();
  await page.keyboard.press("Control+k");
  await page.keyboard.press("r");
  expect(await store<number>(page, "s.regenerateRequests")).toBe(0);
});

test("À propos : version du paquet, description d'origine, stack ; lien Code source sûr", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByTestId("menu-toggle").click();
  const source = page.getByRole("menuitem", { name: "Code source" });
  await expect(source).toHaveAttribute("href", "https://github.com/WireSwarm/UnknownSecret");
  await expect(source).toHaveAttribute("target", "_blank");
  await expect(source).toHaveAttribute("rel", "noopener noreferrer");
  await page.getByRole("menuitem", { name: "À propos" }).click();
  const dialog = page.getByRole("dialog", { name: "À propos" });
  await expect(dialog).toBeVisible();
  await expect(page.getByTestId("about-version")).toHaveText(`Version ${pkg.version}`);
  await expect(dialog.getByText(/window\.crypto\.getRandomValues/)).toBeVisible();
  for (const tag of ["React", "Vite", "zxcvbn", "Web Crypto API"]) {
    await expect(dialog.getByText(tag, { exact: true })).toBeVisible();
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("pas de lien de retour ERP quand la variable de build est vide", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("menu-toggle").click();
  await expect(page.getByTestId("erp-back")).toHaveCount(0);
});

test("le flottement d'origine est sur le logo seulement, coupé sous prefers-reduced-motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const anim = (sel: string) =>
    page.locator(sel).evaluate((el) => getComputedStyle(el).animationName);
  expect(await anim("[data-testid=logo-mark]")).toBe("us-float");
  expect(await anim("header h1")).toBe("none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await anim("[data-testid=logo-mark]")).toBe("none");
});

test("migration : les anciennes clés sont lues, jamais supprimées, et les nouvelles écrites au changement", async ({
  browser,
}) => {
  const ctx = await browser.newContext({ locale: "fr-FR" });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    if (localStorage.getItem("seeded")) return;
    localStorage.setItem("seeded", "1");
    const cfg = {
      length: 33,
      tokens: ["lowercase"],
      exclude: "",
      include: "",
      ensureCommon: true,
      maxPossible: 128,
      randomLength: false,
      lengthDeviation: 5,
      ensureMinAscii: false,
      minAsciiPercent: 5,
      customCharset: "",
      standardCharsetDisabled: false,
      customWeight: 0,
      isPostQuantum: false,
      targetByteSize: null,
      lower: true,
      upper: false,
      numbers: false,
      basic: false,
      advanced: false,
    };
    localStorage.setItem("usr_gen_params", JSON.stringify({ config: cfg, activeSet: "emojis" }));
    localStorage.setItem(
      "usr_gen_presets",
      JSON.stringify([{ id: 1, name: "Ancien", activeSet: null, config: cfg }]),
    );
    localStorage.setItem("app_language", JSON.stringify("en"));
    const e = (id: string, favorite: boolean) => ({
      id,
      password: `p${id}`,
      entropy: 10,
      timestamp: 1,
      favorite,
      name: "",
    });
    sessionStorage.setItem("password_history", JSON.stringify([e("1", false), e("2", true)]));
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("tab", { name: /History/ })).toBeVisible();
  await expect(page.getByTestId("history-badge")).toHaveText("2");
  expect(await store<number>(page, "s.config.length")).toBe(33);
  expect(await store<string>(page, "s.activeSet")).toBe("emojis");
  expect(await store<string[]>(page, "s.presets.map((p) => p.name)")).toEqual(["Ancien"]);
  // Au simple chargement : rien d'écrit sous les nouvelles clés, rien de supprimé.
  const keys = () => page.evaluate(() => Object.keys(localStorage).sort());
  expect(await keys()).toEqual(["app_language", "seeded", "usr_gen_params", "usr_gen_presets"]);
  // Un changement écrit sous la nouvelle clé et laisse l'ancienne intacte.
  await page.getByRole("button", { name: "FR", exact: true }).click();
  await store(page, "(s.patchConfig({ length: 40 }), 1)");
  expect(await keys()).toEqual(
    expect.arrayContaining([
      "app_language",
      "usr_gen_params",
      "unknownsecret.lang",
      "unknownsecret.params",
    ]),
  );
  const legacy = await page.evaluate(() => localStorage.getItem("usr_gen_params"));
  expect(JSON.parse(legacy ?? "{}").config.length).toBe(33);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  expect(await store<number>(page, "s.config.length")).toBe(40);
  await ctx.close();
});

test("fermeture : avertissement seulement s'il existe un favori", async ({ browser }) => {
  for (const [favorite, expected] of [
    [true, 1],
    [false, 0],
  ] as const) {
    const ctx = await browser.newContext({ locale: "fr-FR" });
    const page = await ctx.newPage();
    await page.addInitScript((fav) => {
      sessionStorage.setItem(
        "password_history",
        JSON.stringify([
          { id: "1", password: "x", entropy: 1, timestamp: 1, favorite: fav, name: "" },
        ]),
      );
    }, favorite);
    await page.goto("/");
    await expect(H1(page)).toBeVisible();
    await page.locator("body").click({ position: { x: 5, y: 5 } });
    let dialogs = 0;
    page.on("dialog", async (d) => {
      dialogs++;
      await d.dismiss();
    });
    await page.close({ runBeforeUnload: true });
    // La page reste ouverte quand on refuse de partir : on laisse au navigateur le temps de signaler.
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(dialogs).toBe(expected);
    await ctx.close();
  }
});

test("un stockage refusé ne casse pas la page", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("refusé", "SecurityError");
      },
    });
  });
  await page.goto("/");
  await expect(H1(page)).toBeVisible();
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.getByText("Premium Password Generator")).toBeVisible();
});
