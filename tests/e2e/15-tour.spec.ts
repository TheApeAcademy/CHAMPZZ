import { expect, test } from "@playwright/test";

test("Anyone can walk around Champ Town without an account", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/tour");
  await expect(page.getByTestId("town3d")).toHaveAttribute("data-phase", "ready", { timeout: 90_000 });
  await page.getByRole("button", { name: "Let me in" }).click();
  await page.getByRole("button", { name: "Places" }).click();
  await page.getByRole("button", { name: /My House/ }).first().click();
  await expect(page.getByTestId("town3d")).toHaveAttribute("data-place", "home", { timeout: 30_000 });
  await page.evaluate(() => (window as unknown as { __town: { o: { onOverlay: (k: string) => void } } }).__town.o.onOverlay("notices"));
  await page.getByRole("button", { name: "Make it mine" }).click();
  await expect(page.getByRole("link", { name: "Create my account" })).toHaveAttribute("href", "/start");
});
