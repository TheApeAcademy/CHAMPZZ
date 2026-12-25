import { expect, test } from "@playwright/test";
import { settledTown } from "./town-save";

test("Anyone can walk around Champ Town without an account", async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript((v) => localStorage.setItem("cz-town-save-guest", v), JSON.stringify(settledTown()));
  await page.goto("/tour");
  await expect(page.getByTestId("town3d")).toHaveAttribute("data-phase", "ready", { timeout: 90_000 });
  await page.getByRole("button", { name: "Let me in" }).click();
  // every visit begins at home
  await expect(page.getByTestId("town3d")).toHaveAttribute("data-place", "home", { timeout: 30_000 });
  await page.getByRole("button", { name: "Places" }).click();
  await page.getByRole("button", { name: /Game|Arena/ }).first().click();
  await expect(page.getByTestId("town3d")).toHaveAttribute("data-place", "game", { timeout: 30_000 });
  await page.evaluate(() => (window as unknown as { __town: { o: { onOverlay: (k: string) => void } } }).__town.o.onOverlay("notices"));
  await page.getByRole("button", { name: "Make it mine" }).click();
  await expect(page.getByRole("link", { name: "Create my account" })).toHaveAttribute("href", "/start");
});
