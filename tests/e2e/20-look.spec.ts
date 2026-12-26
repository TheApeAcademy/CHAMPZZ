import { expect, test } from "@playwright/test";

test("the town model opens at night, turns to day and only shows inside our own sites", async ({ page, request }) => {
  const look = await request.get("/look"), home = await request.get("/");
  expect(look.headers()["content-security-policy"]).toContain("https://zebraish.com");
  expect(look.headers()["x-frame-options"]).toBeUndefined();
  expect(home.headers()["x-frame-options"]).toBe("DENY");
  await page.goto("/look");
  const model = page.getByTestId("town-model");
  await expect(model).toHaveAttribute("data-phase", "ready", { timeout: 60_000 });
  await page.getByRole("button", { name: "Come closer" }).click();
  await page.getByRole("button", { name: "Day" }).click();
  await expect(page.getByRole("button", { name: "Night" })).toBeVisible();
});
