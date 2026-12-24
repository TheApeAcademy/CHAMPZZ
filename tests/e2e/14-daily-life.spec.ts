import { expect, test, type Page } from "@playwright/test";
import { addTeacher, admin, createActiveOrg, kidSignIn, registerViaClubhouse, signIn, signOut } from "./helpers";

const PIN = [1, 2, 3, 4];
async function family(page: Page, name = "Tola") {
  const org = await createActiveOrg();
  await admin.from("organizations").update({ faith_mode: true }).eq("id", org.id);
  const parent = await registerViaClubhouse(page, org.slug, org.joinCode, name, PIN);
  const username = await page.getByTestId("new-username").innerText();
  await signOut(page);
  const { data: kid } = await admin.from("kids").select("id").eq("username", username).single();
  return { org, parent: parent.email, username, kidId: kid!.id as string, base: `/k/${org.slug}` };
}
const verse = (page: Page, n: number) => page.getByRole("button", { name: new RegExp(`^Verse ${n}(,|$)`) });
const saved = (page: Page) => page.waitForResponse((r) => r.request().method() === "POST" && r.ok());

test("Bible: find a verse, colour it, save it, write a private note, and come back to the same page", async ({ page }) => {
  const f = await family(page);
  await kidSignIn(page, f.org.slug, f.username, PIN);
  await page.goto(`${f.base}/bible`);
  await expect(page.getByTestId("bible-title")).toHaveText("Mark 1");
  await page.getByTestId("bible-pick").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /^John/ }).click();
  await dialog.getByRole("button", { name: "Chapter 3", exact: true }).click();
  await expect(page.getByTestId("bible-title")).toHaveText("John 3");
  await expect(page.getByTestId("bible-page")).toContainText("For God so loved the world");

  await verse(page, 16).click();
  await Promise.all([saved(page), dialog.getByRole("button", { name: "Colour it gold" }).click()]);
  await Promise.all([saved(page), dialog.getByRole("button", { name: "Save verse" }).click()]);
  await dialog.getByLabel("My note").fill("He loves me too");
  await dialog.getByRole("button", { name: "Save my note" }).click();
  await expect(dialog).toHaveCount(0);

  // hard words explain themselves
  await page.getByTestId("bible-page").getByRole("button", { name: "perish" }).click();
  await expect(page.getByTestId("word-meaning")).toContainText("To die or be lost");
  await page.keyboard.press("Escape");

  // a new visit opens where they stopped, with everything kept
  await page.goto(`${f.base}/bible`);
  await expect(page.getByTestId("bible-title")).toHaveText("John 3");
  await expect(verse(page, 16)).toHaveAccessibleName("Verse 16, has a note");
  await page.getByRole("button", { name: "My verses" }).click();
  await expect(page.getByTestId("my-verses")).toContainText("He loves me too");
  await expect(page.getByTestId("my-verses")).toContainText("For God so loved the world");
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Search" }).click();
  await dialog.getByRole("searchbox").fill("still waters");
  await dialog.getByRole("button", { name: "Find" }).click();
  await dialog.getByRole("button", { name: /Psalm 23:2/ }).click();
  await expect(page.getByTestId("bible-title")).toHaveText("Psalm 23");
  await signOut(page);

  // private means private: the parent sees progress, never the note
  await signIn(page, f.parent, `/p/kids/${f.kidId}`);
  await expect(page.locator("main")).not.toContainText("He loves me too");
});

test("Reading plan: opening it does not count, finishing it does, and the parent hears once", async ({ page }) => {
  const f = await family(page);
  await kidSignIn(page, f.org.slug, f.username, PIN);
  await page.goto(`${f.base}/reading`);
  const plan = page.getByTestId("plan-The Christmas story");
  await plan.locator("summary").click();
  await plan.getByRole("link", { name: "Read Luke 1:26-38" }).click();
  await expect(page.getByTestId("bible-title")).toHaveText("Luke 1");
  await expect(page.getByTestId("bible-page")).toContainText("the angel Gabriel was sent");
  await page.goto(`${f.base}/reading`);
  await expect(plan).toContainText("(0 of 6)");
  await plan.locator("summary").click();
  await plan.getByRole("link", { name: "Read Luke 1:26-38" }).click();
  await page.getByRole("button", { name: "I finished reading" }).click();
  await expect(page.getByTestId("reading-done")).toBeVisible();
  await page.goto(`${f.base}/reading`);
  await expect(plan).toContainText("(1 of 6)");
  await signOut(page);

  await signIn(page, f.parent, `/p/kids/${f.kidId}`);
  await expect(page.getByTestId("progress-reading")).toContainText("Luke 1:26-38");
  await page.goto("/notifications");
  await expect(page.getByText("Tola finished a Bible reading")).toHaveCount(1);
});

test("Class: announcement, draft, hand in, marked, read; My House and the parent follow along", async ({ page }) => {
  test.setTimeout(120_000);
  const f = await family(page, "Ayo"), teacher = await addTeacher(f.org.id);
  await signIn(page, teacher.email, `/o/${f.org.slug}/messages`);
  await page.getByLabel("Title").fill("Bring a hat on Sunday");
  await page.getByRole("textbox", { name: "Message" }).fill("We are playing outside.");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByTestId("announcement-list")).toContainText("Bring a hat on Sunday");
  await page.goto(`/o/${f.org.slug}/assignments`);
  await page.getByLabel("Title").fill("My favourite story");
  await page.getByLabel(/Publish now/).check();
  await page.getByRole("button", { name: /Save/ }).first().click();
  await expect(page.getByText("Published. The class has been told.")).toBeVisible();
  await signOut(page);

  await kidSignIn(page, f.org.slug, f.username, PIN);
  await page.getByTestId("village-map").getByRole("link", { name: "My House" }).click();
  await expect(page.getByTestId("noticeboard")).toContainText("Bring a hat on Sunday");
  await expect(page.getByTestId("desk")).toContainText("My favourite story");
  await page.goto(`${f.base}/class`);
  await expect(page.getByTestId("kid-announcements")).toContainText("We are playing outside.");
  const status = page.getByTestId("work-status");
  await expect(status).toHaveText("New");
  await page.getByLabel("Your answer").fill("Jonah and the");
  await page.getByRole("button", { name: "Save for later" }).click();
  await expect(status).toHaveText("In progress");
  await page.reload();
  await expect(page.getByLabel("Your answer")).toHaveValue("Jonah and the");
  await page.getByLabel("Your answer").fill("Jonah and the big fish");
  await page.getByRole("button", { name: "Hand it in" }).click();
  await expect(status).toHaveText("Handed in");
  await signOut(page);

  await signIn(page, teacher.email, `/o/${f.org.slug}/assignments`);
  await page.getByRole("link", { name: "My favourite story" }).click();
  await page.getByLabel(/Mark/).fill("95");
  await page.getByLabel(/Feedback/).fill("I love this one too");
  await page.getByRole("button", { name: /mark/i }).click();
  await expect(page.getByText("Marked. The kid has been told.")).toBeVisible();
  await signOut(page);

  await kidSignIn(page, f.org.slug, f.username, PIN);
  await page.goto(`${f.base}/class`);
  await expect(status).toHaveText("Reviewed");
  await page.getByRole("button", { name: "I have read it" }).click();
  await expect(status).toHaveText("Completed");
  await signOut(page);

  await signIn(page, f.parent, "/p");
  await expect(page.getByTestId("parent-news")).toContainText("Bring a hat on Sunday");
  await page.getByLabel("Class work given, handed in and marked").uncheck();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Class work given, handed in and marked")).not.toBeChecked();
  await expect(page.getByLabel("Bible readings they finish")).toBeChecked();
  await page.goto(`/p/kids/${f.kidId}`);
  await expect(page.getByTestId("progress-work")).toContainText("Completed");
  await expect(page.getByTestId("progress-work")).toContainText("I love this one too");
});

test("Bible stays closed when a club has Bible content off", async ({ page }) => {
  const f = await family(page);
  await admin.from("organizations").update({ faith_mode: false }).eq("id", f.org.id);
  await kidSignIn(page, f.org.slug, f.username, PIN);
  await page.goto(`${f.base}/bible`);
  await expect(page.getByText("The Bible is not switched on at your club.")).toBeVisible();
  await page.goto(`${f.base}/house`);
  await expect(page.getByTestId("desk")).not.toContainText("Bible");
});
