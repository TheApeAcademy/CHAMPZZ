import { expect, test, type Page } from "@playwright/test";
import { addTeacher, admin, createActiveOrg, kidSignIn, registerViaClubhouse, signIn, signOut } from "./helpers";
import { settledTown } from "./town-save";

test.use({ launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] } });

type Town = { here: { spots: { id: string }[] }; near: unknown; stage: unknown; play: { use: (s: unknown) => boolean; yard: { pretend: (q: unknown) => Promise<void> }; school: { lesson: { ask: { a: string[]; right: number }[] } } } };
const use = (page: Page, id: string) => page.evaluate((id) => { const t = (window as unknown as { __town: Town }).__town, s = t.here.spots.find((q) => q.id === id)!; t.near = s; t.play.use(s); }, id);
const enter = async (page: Page, name: RegExp, place: string) => {
  await page.getByRole("button", { name: "Places" }).click();
  await page.getByRole("dialog").getByRole("button", { name }).first().click();
  await expect(page.getByTestId("town3d")).toHaveAttribute("data-place", place, { timeout: 40_000 });
};
const guest = (page: Page) => page.addInitScript((v) => { if (!localStorage.getItem("cz-town-save-guest")) localStorage.setItem("cz-town-save-guest", v); localStorage.setItem("cz-town-helped", "1"); }, JSON.stringify(settledTown()));

test("a teacher opens the classroom, a child puts a hand up, and only their own class can see it", async ({ page, browser }) => {
  test.setTimeout(240_000);
  const org = await createActiveOrg(), teacher = await addTeacher(org.id), names: Record<string, string> = {};
  for (const n of ["Tola", "Kemi", "Zed"]) { await registerViaClubhouse(page, org.slug, org.joinCode, n, [1, 2, 3, 4]); names[n] = await page.getByTestId("new-username").innerText(); await signOut(page); }
  const add = async (name: string) => (await admin.from("classes").insert({ organization_id: org.id, name }).select("id").single()).data!.id;
  const lions = await add("Lions"), doves = await add("Doves");
  for (const [n, c] of [["Tola", lions], ["Kemi", lions], ["Zed", doves]] as const) await admin.from("kids").update({ class_id: c, confirmed_at: new Date().toISOString() }).eq("username", names[n]!);
  const { data: tola } = await admin.from("kids").select("id").eq("username", names.Tola!).single();
  await admin.from("kid_towns").upsert({ kid_id: tola!.id, organization_id: org.id, state: settledTown() });

  await signIn(page, teacher.email);
  await page.goto(`/o/${org.slug}/classroom?class=${lions}`);
  await expect(page.getByTestId("class-state")).toHaveText("Closed");
  await page.getByRole("button", { name: "Open the classroom" }).click();
  await expect(page.getByTestId("class-state")).toHaveText("Open");
  await page.getByLabel("Write on the board").fill("Turn to Luke 15");
  await page.getByRole("button", { name: "Put it up" }).click();
  await expect(page.getByRole("status")).toContainText("on the board");

  const other = await browser.newContext({ baseURL: "http://localhost:3000" }), tablet = await other.newPage();
  await kidSignIn(tablet, org.slug, names.Tola!, [1, 2, 3, 4]);
  await tablet.goto(`/k/${org.slug}/town`);
  await expect(tablet.getByTestId("town3d")).toHaveAttribute("data-phase", "ready", { timeout: 90_000 });
  const letIn = tablet.getByRole("button", { name: "Let me in" }); if (await letIn.isVisible()) await letIn.click();
  await enter(tablet, /My Class/, "class");
  const bar = tablet.getByTestId("class-bar");
  await expect(bar).toContainText("Class is open", { timeout: 30_000 });
  // the classmate's name tag is in the room, and nobody from the other class is
  await expect(tablet.getByText("Kemi", { exact: true })).toBeAttached();
  await expect(tablet.getByText("Zed", { exact: true })).toHaveCount(0);
  await bar.getByRole("button", { name: "Hand up" }).click();
  await expect(page.getByTestId("class-count")).toContainText("1 of 2 here, 1 with a hand up", { timeout: 30_000 });
  await page.getByRole("button", { name: "Hands down" }).click();
  await expect(page.getByTestId("class-count")).toHaveText("1 of 2 here", { timeout: 20_000 });
  await page.getByRole("button", { name: "Close the classroom" }).click();
  await expect(page.getByTestId("class-state")).toHaveText("Closed");
  await expect(bar).toHaveCount(0, { timeout: 30_000 });
  await other.close();
});

test("a child with no club has a weekly class, a letter and a plank to put up", async ({ page }) => {
  test.setTimeout(200_000);
  await guest(page);
  await page.goto("/tour");
  await expect(page.getByTestId("town3d")).toHaveAttribute("data-place", "home", { timeout: 90_000 });
  await enter(page, /My Class/, "class");
  await use(page, "lesson");
  const talk = page.getByTestId("town-talk"), prize = page.getByTestId("town-prize"), right = await page.evaluate(() => (window as unknown as { __town: Town }).__town.play.school.lesson.ask.map((q) => q.a[q.right]!));
  await expect(talk).toBeVisible({ timeout: 20_000 });
  await expect(async () => {
    if (await talk.isVisible()) {
      const answer = talk.getByRole("button").filter({ hasText: new RegExp(`^(${right.map((r) => r.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})$`) });
      await ((await answer.count()) ? answer.first() : talk.getByRole("button").first()).click({ timeout: 800 });
    }
    await expect(prize).toContainText("Class is over", { timeout: 400, ignoreCase: true });
  }).toPass({ timeout: 90_000, intervals: [200] });
  await prize.getByRole("button").click();

  await page.getByRole("button", { name: "My day" }).click();
  await expect(page.getByTestId("town-week")).toContainText("Build the treehouse");
  await expect(page.getByTestId("town-week")).toContainText("A letter");
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).first().click();
  await enter(page, /My House/, "home");
  await use(page, "letter");
  await page.getByTestId("town-letter").getByRole("button", { name: "Keep it for later" }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("cz-town-save-guest")!).letters.length), { timeout: 15_000 }).toBe(1);
});

test("walking into a Bible story, and leaving half way, goes back to town", async ({ page }) => {
  test.setTimeout(150_000);
  await guest(page);
  await page.goto("/tour");
  await expect(page.getByTestId("town3d")).toHaveAttribute("data-place", "home", { timeout: 90_000 });
  await page.getByRole("button", { name: "Places" }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Noah/ }).click();
  await expect(page.getByTestId("town-talk")).toContainText("Long, long ago", { timeout: 60_000 });
  await page.getByRole("button", { name: /Stop|Leave/ }).first().click();
  await expect(page.getByRole("button", { name: "Places" })).toBeVisible({ timeout: 40_000 });
  await expect(page.getByTestId("town3d")).toHaveAttribute("data-place", "home");
});
