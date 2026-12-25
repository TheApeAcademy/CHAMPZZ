import { expect, test, type Page } from "@playwright/test";
import { admin, createActiveOrg, kidSignIn, registerViaClubhouse, signOut } from "./helpers";
import { settledTown } from "./town-save";

test.use({ launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] } });

const pixel = (page: Page, x: number, y: number) => page.getByLabel("Your picture", { exact: true }).evaluate((c, [x, y]) => [...(c as HTMLCanvasElement).getContext("2d")!.getImageData(x! * 1200, y! * 900, 1, 1).data].slice(0, 3), [x, y]);
const tap = async (page: Page, x: number, y: number) => { const c = page.getByLabel("Your picture", { exact: true }); await c.scrollIntoViewIfNeeded(); const b = (await c.boundingBox())!; await page.mouse.click(b.x + x * b.width, b.y + y * b.height); };

test("a child colours a page in, keeps it, and sends it to the teacher to check", async ({ page }) => {
  test.setTimeout(120_000);
  const org = await createActiveOrg(); await registerViaClubhouse(page, org.slug, org.joinCode, "Tobi", [1, 2, 3, 4]);
  const username = await page.getByTestId("new-username").innerText(); await signOut(page); await kidSignIn(page, org.slug, username, [1, 2, 3, 4]);
  await page.goto(`/k/${org.slug}/studio`);
  await page.getByRole("button", { name: "Lion and lioness" }).click();
  await page.getByRole("button", { name: "Sky", exact: true }).click();
  await expect.poll(async () => { await tap(page, 0.05, 0.05); return pixel(page, 0.05, 0.05); }).toEqual([124, 203, 255]);
  expect(await pixel(page, 0.95, 0.95)).toEqual([124, 203, 255]); // it runs round the animals
  expect(await pixel(page, 0.73, 0.45)).toEqual([255, 255, 255]); // and stops at the lines
  await page.getByRole("button", { name: "Undo" }).click();
  expect(await pixel(page, 0.05, 0.05)).toEqual([255, 255, 255]);
  await tap(page, 0.05, 0.05);
  await page.getByRole("button", { name: "Stickers", exact: true }).click();
  await page.getByRole("button", { name: "Dove", exact: true }).click();
  await page.getByRole("button", { name: "Hang it in my house" }).click();
  await expect(page.getByText("It is on the wall in My House.")).toBeVisible();

  // nothing leaves the device until the child says so, twice
  const count = async () => (await admin.from("kid_uploads").select("status").eq("organization_id", org.id)).data ?? [];
  expect(await count()).toHaveLength(0);
  await page.getByRole("button", { name: "Send to my teacher" }).click();
  await page.getByRole("button", { name: "Send it", exact: true }).click();
  await expect(page.getByText("Sent! Your teacher will look at it.")).toBeVisible({ timeout: 20_000 });
  expect(await count()).toEqual([{ status: "pending" }]);

  await page.reload();
  const shelf = page.getByTestId("studio-shelf");
  await expect(shelf.getByRole("button", { name: "In my house" })).toBeVisible();
  await shelf.getByRole("button", { name: /^Throw away/ }).click();
  await shelf.getByRole("button", { name: "Yes" }).click();
  await expect(shelf).toHaveCount(0);
});

test("a child reads a picture book to the end", async ({ page }) => {
  const org = await createActiveOrg(); await registerViaClubhouse(page, org.slug, org.joinCode, "Ife", [1, 2, 3, 4]);
  const username = await page.getByTestId("new-username").innerText(); await signOut(page); await kidSignIn(page, org.slug, username, [1, 2, 3, 4]);
  await page.goto(`/k/${org.slug}/extras`);
  await page.getByRole("link", { name: "Library", exact: true }).click();
  await page.getByTestId("library").getByRole("button", { name: /Daniel and the lions/ }).click();
  const book = page.getByTestId("reader");
  for (let i = 1; i <= 10; i++) { await expect(book.getByText(`${i} of 10`)).toBeVisible(); await expect.poll(() => book.locator("img").evaluate((q) => (q as HTMLImageElement).naturalWidth)).toBeGreaterThan(0); await book.getByRole("button", { name: "Next", exact: true }).click(); }
  await expect(book.getByText("The end")).toBeVisible();
  await expect(book.getByText("Read the whole story in the Bible: Daniel 6.")).toBeVisible();
});

test("a guest finds the studio and the library in the town, with no way to send a picture", async ({ page }) => {
  test.setTimeout(150_000);
  await page.addInitScript((v) => { localStorage.setItem("cz-town-save-guest", v); localStorage.setItem("cz-town-helped", "1"); }, JSON.stringify(settledTown()));
  await page.goto("/tour");
  await expect(page.getByTestId("town3d")).toHaveAttribute("data-place", "home", { timeout: 90_000 });
  await page.getByRole("button", { name: "Places" }).click();
  await page.getByRole("button", { name: "The Library" }).click();
  await expect(page.getByTestId("library")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Places" }).click();
  await page.getByRole("button", { name: "Creative Studio" }).click();
  await page.getByRole("button", { name: "White paper" }).click();
  await expect(page.getByRole("button", { name: "Hang it in my house" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Send to my teacher" })).toHaveCount(0);
});
