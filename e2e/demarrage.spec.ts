// Rôle : e2e de M0 : la page s'affiche (logo, nom, texte provisoire) et la bascule de thème tourne sans flash ni perte.
import { expect, test } from "@playwright/test";

test("la page s'affiche avec le nom et le texte provisoire", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "UnknownSecret" })).toBeVisible();
  await expect(page.getByText("Refonte en cours")).toBeVisible();
  await expect(page.locator("header img")).toBeVisible();
  await expect(page.locator("#splash")).toHaveCount(0);
});

test("aucune requête ne sort vers un tiers (pas de polices Google)", async ({ page }) => {
  const externes: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith("http://localhost")) externes.push(r.url());
  });
  await page.goto("/");
  await expect(page.getByText("Refonte en cours")).toBeVisible();
  expect(externes).toEqual([]);
});

test("la bascule de thème passe système, clair, sombre et se mémorise", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const html = page.locator("html");
  const bascule = page.getByTestId("theme-toggle");
  await expect(html).toHaveAttribute("data-theme", "light");
  await bascule.click(); // système -> clair
  await expect(bascule).toHaveText("Clair");
  await bascule.click(); // clair -> sombre
  await expect(bascule).toHaveText("Sombre");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(page.getByTestId("theme-toggle")).toHaveText("Sombre");
});
