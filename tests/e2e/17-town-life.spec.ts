import { expect, test, type Page } from "@playwright/test";
import { admin, createActiveOrg, kidSignIn, registerViaClubhouse, signOut } from "./helpers";
import { settledTown } from "./town-save";

test.use({ launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] } });

type Live = { __town: { tick: (dt: number) => void; pos: { set: (x: number, y: number, z: number) => void }; here: { spots: { id: string; x: number; z: number }[] }; near: unknown; play: { use: (s: unknown) => boolean } } };
/** Stand next to something and use it, without the walk. */
const use = (page: Page, id: string) => page.evaluate((id) => { const t = (window as unknown as Live).__town, s = t.here.spots.find((q) => q.id === id)!; t.near = s; t.play.use(s); }, id);
const enter = async (page: Page, name: RegExp, place: string) => {
  await page.getByRole("button", { name: "Places" }).click();
  await page.getByRole("dialog").getByRole("button", { name }).first().click();
  await expect(page.getByTestId("town3d")).toHaveAttribute("data-place", place, { timeout: 40_000 });
};

test("a new kid is welcomed, names a puppy, puts out a beanbag, and finds it all again next time", async ({ page, browser }) => {
  test.setTimeout(240_000);
  const org = await createActiveOrg();
  await registerViaClubhouse(page, org.slug, org.joinCode, "Tola", [1, 2, 3, 4]);
  const username = await page.getByTestId("new-username").innerText();
  await signOut(page);
  await kidSignIn(page, org.slug, username, [1, 2, 3, 4]);
  const kid = (await admin.from("kids").select("id").eq("username", username).single()).data!;
  await page.goto(`/k/${org.slug}/town`);
  await expect(page.getByTestId("town3d")).toHaveAttribute("data-phase", "ready", { timeout: 90_000 });
  await page.getByRole("button", { name: "Let me in" }).click();

  // Mama Bisi talks, hands over the keys, and the house has a surprise in it
  const talk = page.getByTestId("town-talk"), prize = page.getByTestId("town-prize"), names = page.getByTestId("town-name");
  await expect(talk).toContainText("Mama Bisi", { timeout: 60_000 });
  await expect(async () => {
    for (const box of [talk, prize]) if (await box.isVisible()) await box.getByRole("button").first().click({ timeout: 1000 });
    const home = page.getByTestId("town-guide");
    if (await home.isVisible()) await enter(page, /My House/, "home");
    await expect(names).toBeVisible({ timeout: 800 });
  }).toPass({ timeout: 120_000 });
  await names.getByRole("button", { name: "Mango" }).click();
  await expect(async () => {
    if (await prize.isVisible()) await prize.getByRole("button").first().click({ timeout: 1000 });
    await expect(page.getByRole("button", { name: "Put it here" })).toBeVisible({ timeout: 800 });
  }).toPass({ timeout: 60_000 });
  await page.getByRole("button", { name: "Put it here" }).click();
  await page.getByRole("button", { name: "Finished" }).click();

  const saved = async () => (await admin.from("kid_towns").select("state").eq("kid_id", kid.id).maybeSingle()).data?.state as ReturnType<typeof settledTown> | undefined;
  await expect.poll(async () => (await saved())?.placed.length, { timeout: 20_000 }).toBe(1);
  expect((await saved())!.pup.name).toBe("Mango");

  // another device: the same house and the same puppy
  const other = await browser.newContext({ baseURL: "http://localhost:3000" }), tablet = await other.newPage();
  await kidSignIn(tablet, org.slug, username, [1, 2, 3, 4]);
  await tablet.goto(`/k/${org.slug}/town`);
  await expect(tablet.getByTestId("town3d")).toHaveAttribute("data-place", "home", { timeout: 90_000 });
  await expect(tablet.getByRole("button", { name: "Play with Mango" })).toBeAttached();
  await other.close();
});

test("a guest bakes, gets paid, and buys something for the house", async ({ page }) => {
  test.setTimeout(180_000);
  await page.addInitScript((v) => { if (!localStorage.getItem("cz-town-save-guest")) localStorage.setItem("cz-town-save-guest", v); localStorage.setItem("cz-town-helped", "1"); }, JSON.stringify(settledTown()));
  await page.goto("/tour");
  await expect(page.getByTestId("town3d")).toHaveAttribute("data-place", "home", { timeout: 90_000 });
  await use(page, "act:cook");
  const game = page.getByTestId("town-game");
  await game.getByRole("button", { name: "Pancakes" }).click();
  for (const item of ["Flour", "Egg", "Milk", "Butter"]) { await game.getByRole("button", { name: item, exact: true }).click({ timeout: 15_000 }); await expect(game.getByRole("button", { name: item, exact: true })).toBeDisabled({ timeout: 10_000 }).catch(() => undefined); }
  // held down from the keyboard, as someone without a mouse or touch would
  const stir = game.getByRole("button", { name: "Stir" });
  await stir.waitFor({ timeout: 20_000 });
  await stir.focus();
  await page.keyboard.down("Space");
  await game.getByRole("button", { name: "Take them off" }).click({ timeout: 40_000 });
  await page.keyboard.up("Space");
  await game.getByRole("button", { name: "Berries" }).click({ timeout: 20_000 });
  await page.getByTestId("town-prize").getByRole("button").click({ timeout: 20_000 });
  await expect.poll(async () => Number((await page.getByTestId("town-coins").innerText()).replace(/\D/g, "")), { timeout: 15_000 }).toBeGreaterThan(50);
  await page.evaluate(() => (window as unknown as { __town: { play: { use: (s: unknown) => void } } }).__town.play.use({ id: "market:toys", x: 0, z: 0 }));
  const shop = page.getByTestId("town-shop");
  await shop.getByRole("listitem").filter({ hasText: "Fern" }).getByRole("button").click();
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem("cz-town-save-guest")!).have.fern)).toBe(1);
});
