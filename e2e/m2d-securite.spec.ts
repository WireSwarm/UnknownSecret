// Rôle : e2e du lot M2d : statistiques, Bcrypt, Compatibilité, analyse zxcvbn (calcul réel et raccourci), post-quantique, vérification Unicode en trois étapes et copie.
// Contrainte : la configuration se pose par le stockage local avant chargement ; le mot de passe se lit dans la carte de sortie après avoir cliqué sur l'œil (masqué, il n'est pas dans le DOM).
import { expect, type Page, test } from "@playwright/test";

import { DEFAULT_CONFIG } from "../src/core/config";

type Seed = { config?: Record<string, unknown>; activeSet?: string | null };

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

// Le magasin de l'application, lu et piloté depuis la page (le serveur de dev sert les mêmes modules).
const storeModule = "/src/ui/store.ts";
const password = async (page: Page) => {
  if (!(await page.getByTestId("password-text").count())) {
    await page.getByTestId("toggle-visibility").click();
  }
  return page.getByTestId("password-text").innerText();
};
const openStats = (page: Page) => page.getByTestId("toggle-stats").click();
const times = (page: Page) =>
  page.locator('[data-testid^="crack-"][data-testid$="-value"]').allInnerTexts();

test("statistiques : fermées par défaut, ouvertes par le bouton, comptes cohérents", async ({
  page,
}) => {
  await open(page);
  await expect(page.getByTestId("stat-lowercase")).not.toBeVisible();
  await openStats(page);
  const pwd = await password(page);
  const count = (re: RegExp) => (pwd.match(re) ?? []).length;
  await expect(page.getByTestId("stat-lowercase")).toBeVisible();
  const card = async (id: string) =>
    Number((await page.getByTestId(`stat-${id}`).innerText()).match(/\d+$/)?.[0]);
  expect(await card("lowercase")).toBe(count(/[a-z]/g));
  expect(await card("uppercase")).toBe(count(/[A-Z]/g));
  expect(await card("numbers")).toBe(count(/[0-9]/g));
  expect(await card("emojis")).toBe(0);
  expect(await card("symbols")).toBe([...pwd].length - count(/[a-zA-Z0-9]/g));
  await expect(page.getByTestId("stat-emojis")).toHaveAttribute("data-status", "neutral");
  await expect(page.getByTestId("stat-lowercase")).toHaveAttribute("data-status", "active");
  await openStats(page);
  await expect(page.getByTestId("stat-lowercase")).not.toBeVisible();
});

test("Bcrypt vert, puis jaune avec « Limiter à 72 octets »", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("stat-bcrypt")).toHaveAttribute("data-status", "active");
  await page.getByTestId("stat-bcrypt").click();
  await expect(
    page.getByRole("region", { name: "Compatibilité Bcrypt", exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("bcrypt-fix")).toHaveCount(0);
  await page.getByTestId("stat-bcrypt").click();
  await expect(page.getByRole("region", { name: "Compatibilité Bcrypt", exact: true })).toHaveCount(
    0,
  );
});

test("Bcrypt jaune au-delà de 72 octets, le bouton remet 72 octets", async ({ page }) => {
  await open(page, {
    config: { targetByteSize: null, length: 100, maxPossible: 128 },
    activeSet: "emojis",
  });
  await expect(page.getByTestId("stat-bcrypt")).toHaveAttribute("data-status", "caution");
  await page.getByTestId("stat-bcrypt").click();
  await expect(
    page.getByRole("region", { name: "Limite d'octets dépassée", exact: true }),
  ).toBeVisible();
  await page.getByTestId("bcrypt-fix").click();
  await expect(
    page.getByRole("region", { name: "Limite d'octets dépassée", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByTestId("stat-bcrypt")).toHaveAttribute("data-status", "active");
  const bytes = await page.evaluate(async (module) => {
    const { useApp } = await import(/* @vite-ignore */ module as string);
    return [
      useApp.getState().config.targetByteSize,
      new TextEncoder().encode(useApp.getState().result.password).length,
    ];
  }, storeModule);
  expect(bytes).toEqual([72, 72]);
});

test("Compatibilité verte en ASCII, jaune avec un jeu étendu, « Aller à la vérification »", async ({
  page,
}) => {
  await open(page);
  await expect(page.getByTestId("stat-compatibility")).toHaveAttribute("data-status", "active");
  await page.getByTestId("stat-compatibility").click();
  await expect(
    page.getByRole("region", { name: "Compatibilité Unicode", exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("compat-goto")).toHaveCount(0);
});

test("Compatibilité jaune : le bouton ouvre la vérification Unicode et y défile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 700 });
  await open(page, { config: { targetByteSize: null, length: 30 }, activeSet: "all_unicode" });
  await expect(page.getByTestId("stat-compatibility")).toHaveAttribute("data-status", "caution");
  await page.getByTestId("stat-compatibility").click();
  await expect(
    page.getByRole("region", { name: "Risque de compatibilité détecté", exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("unicode-body")).toHaveCount(0);
  await page.getByTestId("compat-goto").click();
  await expect(page.getByTestId("unicode-body")).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Risque de compatibilité détecté", exact: true }),
  ).toHaveCount(0);
  await expect
    .poll(async () => {
      const box = await page.locator("#unicode-compatibility-section").boundingBox();
      return box ? box.y < 700 && box.y + box.height > 0 : false;
    })
    .toBe(true);
});

test("zxcvbn : résultat réel sur un mot de passe court, raccourci sur un long", async ({
  page,
}) => {
  await open(page, { config: { targetByteSize: null, length: 8, ensureCommon: false } });
  await openStats(page);
  await expect(page.getByTestId("scramble").first()).toBeVisible();
  await expect(page.getByTestId("scramble")).toHaveCount(0, { timeout: 10_000 });
  const short = await times(page);
  expect(short).toHaveLength(4);
  expect(short).not.toContain("Âge de l'univers");
  await expect(page.getByTestId("crack-offline-fast")).toContainText("(10B/sec)");
  await expect(page.getByTestId("crack-offline-slow")).toContainText("(10k/sec)");
  await expect(page.getByTestId("crack-unthrottled")).toContainText("(10/sec)");
  await expect(page.getByTestId("crack-throttled")).toContainText("(100/hour)");
  await expect(page.getByText("Algorithme : zxcvbn")).toBeVisible();
  await expect(page.getByText("(PQ: √Time)")).toHaveCount(0);

  // Mot de passe long (72 caractères) : résultat fixe, sans calcul.
  await page.evaluate(async (module) => {
    const { useApp } = await import(/* @vite-ignore */ module as string);
    useApp.getState().patchConfig({ targetByteSize: 72 });
  }, storeModule);
  await expect(page.getByTestId("scramble").first()).toBeVisible();
  await expect(page.getByTestId("scramble")).toHaveCount(0, { timeout: 10_000 });
  expect(await times(page)).toEqual(Array(4).fill("Âge de l'univers"));
});

test("post-quantique : durées en racine et mention bleue", async ({ page }) => {
  await open(page, { config: { targetByteSize: null, length: 12, isPostQuantum: true } });
  await openStats(page);
  await expect(page.getByTestId("scramble")).toHaveCount(0, { timeout: 10_000 });
  await expect(page.getByText("(PQ: √Time)")).toHaveCount(4);
  expect(await times(page)).not.toContain("Âge de l'univers");
});

test("chaque scénario a son aide", async ({ page }) => {
  await open(page, { config: { targetByteSize: null, length: 8 } });
  await openStats(page);
  await expect(page.getByTestId("scramble")).toHaveCount(0, { timeout: 10_000 });
  // Cause de l'instabilité : l'entrée échelonnée de la section (retard de 450 ms, 0,8 s) déplace le bouton d'aide après que
  // Playwright l'a jugé stable ; le pointeur le quitte, et l'aide, qui se ferme 600 ms hors survol, disparaît avant l'assertion
  // quand la machine est chargée. On attend donc la fin des animations finies avant de cliquer.
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (a) =>
          a.playState !== "running" ||
          a.effect?.getComputedTiming().iterations === Number.POSITIVE_INFINITY,
      ),
  );
  await page
    .getByTestId("crack-offline-fast")
    .getByRole("button", { name: "Aide", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Fuite de données (Sécurité faible)", exact: true }),
  ).toBeVisible();
});

test("vérification Unicode : repliée, trois étapes, statuts, copie", async ({ page, context }) => {
  await open(page);
  const toggle = page.getByTestId("unicode-toggle");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByTestId("unicode-body")).toHaveCount(0);
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByTestId("unicode-warning")).toContainText("Risque de blocage de compte");

  const v1 = await page.getByTestId("unicode-field-1-input").inputValue();
  const v2 = await page.getByTestId("unicode-field-2-input").inputValue();
  const v3 = await page.getByTestId("unicode-field-3-input").inputValue();
  expect([...v1]).toHaveLength(11);
  expect(v1.startsWith(v3)).toBe(true);
  expect(v2).toBe(`${v3}�`);
  expect(v3).toHaveLength(10);
  await expect(page.getByTestId("unicode-step-1")).toBeVisible();
  await expect(page.getByTestId("unicode-step-2")).toContainText(v1);
  await expect(page.getByTestId("unicode-field-1-status")).toHaveText("✅ UTF-8 valide");
  await expect(page.getByTestId("unicode-field-1-status")).toHaveAttribute("data-status", "valid");
  await expect(page.getByTestId("unicode-field-2-status")).toContainText("U+FFFD");
  await expect(page.getByTestId("unicode-field-3-status")).toContainText(
    "Caractère requis manquant",
  );
  const color = (id: string) => page.getByTestId(id).evaluate((el) => getComputedStyle(el).color);
  expect(await color("unicode-field-1-status")).not.toBe(await color("unicode-field-2-status"));
  await expect(page.getByTestId("unicode-conclusion")).toContainText("Si les 3 étapes réussissent");

  // Le dé tire un nouvel échantillon.
  await page.getByTestId("unicode-regen").click();
  await expect(page.getByTestId("unicode-field-1-input")).not.toHaveValue(v1);

  // Copie : coche verte pendant 2 s.
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const copy = page.getByTestId("unicode-field-3-copy");
  await copy.click();
  await expect(copy).toHaveAttribute("data-copied", "true");
  const v3b = await page.getByTestId("unicode-field-3-input").inputValue();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(v3b);
  await expect(copy).not.toHaveAttribute("data-copied", "true", { timeout: 4000 });
  await page.getByTestId("unicode-step2-copy").click();
  await expect(page.getByTestId("unicode-step2-copy")).toHaveAttribute("data-copied", "true");
});
