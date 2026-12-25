import { expect, test, type Page } from "@playwright/test";
import { PASSWORD, addTeacher, admin, alert, createActiveOrg, createAdult, kidSignIn, registerViaClubhouse, signIn, signOut, sixNumbers, tapPin, uniq } from "./helpers";

const PICTURES = [2, 5, 8, 11];

/** A child makes their own account at /start. Leaves the page on the result panel. */
async function makeAccount(page: Page, age: string, clubCode?: string) {
  await page.goto("/start");
  await page.getByLabel("How old are you?").selectOption(age);
  await tapPin(page, PICTURES);
  if (clubCode) {
    await page.getByText("Got a code from your church or club?").click();
    await page.getByLabel("Club code").fill(clubCode);
  }
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Let me in" }).click();
  const username = await page.getByTestId("new-username").innerText();
  const code = await page.getByTestId("code-to-keep").innerText();
  return { username, code };
}
const kidRow = async (username: string) => (await admin.from("kids").select("id, first_name, signup_band, status, user_id, deleted_at").eq("username", username).maybeSingle()).data;
const slugOf = (page: Page) => new URL(page.url()).pathname.split("/")[2]!;

test("an 8-year-old alone plays as a guest, and their own account starts with a grown-up", async ({ page }) => {
  await page.goto("/start");
  await page.getByLabel("How old are you?").selectOption("8");
  await tapPin(page, PICTURES);
  await page.getByRole("checkbox").check();
  const count = async () => (await admin.from("kids").select("id", { count: "exact", head: true })).count;
  const before = await count();
  await page.getByRole("button", { name: "Let me in" }).click();
  await expect(page.getByRole("link", { name: "Play now" })).toHaveAttribute("href", "/tour");
  expect(await count()).toBe(before);
  // trying again as an older child on the same device does not get round it
  await page.goto("/start");
  await page.getByLabel("How old are you?").selectOption("14");
  await tapPin(page, PICTURES);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Let me in" }).click();
  await page.getByRole("link", { name: "I am the grown-up" }).click();
  expect(await count()).toBe(before);

  const name = uniq("mum").replace("-", "");
  await page.locator('input[name="fullName"]').fill("Grown Up");
  await page.locator('input[name="username"]').fill(name);
  await page.locator('input[name="password"]').fill(PASSWORD);
  for (const box of await page.getByRole("checkbox").all()) await box.check();
  await page.locator("main form button[type=submit]").first().click();
  await page.getByTestId("code-to-keep").waitFor();
  await page.goto("/p");
  await expect(page.getByRole("button", { name: "Add my child" })).toBeVisible();
});

test("a 14-year-old can let a grown-up join their account", async ({ page }) => {
  const { username } = await makeAccount(page, "14");
  await page.getByRole("link", { name: "Into Champ Town" }).click();
  await page.waitForURL("**/k/**");
  await page.goto(`/k/${slugOf(page)}/account`);
  await page.getByRole("button", { name: "Get a code for my grown-up" }).click();
  const code = await page.getByTestId("code-to-keep").innerText();
  await signOut(page);
  const parent = await createAdult("Parent");
  await signIn(page, parent.email, `/approve?code=${code}`);
  await expect(page.getByText(username)).toBeVisible();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Join them" }).click();
  await expect(page).toHaveURL(/\/p\?linked=/);
  await expect(page.getByTestId(`progress-link-${username}`)).toBeVisible();
});

test("a 14-year-old writes straight away, and gets back in after forgetting their pictures", async ({ page }) => {
  const { username, code } = await makeAccount(page, "14");
  await page.getByRole("link", { name: "Into Champ Town" }).click();
  await page.waitForURL("**/k/**");
  const slug = slugOf(page);
  await page.goto(`/k/${slug}/journal`);
  await expect(page.locator("main textarea").first()).toBeVisible();
  await page.goto(`/k/${slug}/home`);
  await signOut(page);

  await page.goto("/forgot-pictures");
  await page.getByLabel("Your username").fill(username);
  await page.getByLabel("Your get-back-in code").fill("AAAA-BBBB-CCCC");
  await tapPin(page, [0, 1, 2, 3]);
  await page.getByRole("button", { name: "Save my pictures" }).click();
  await expect(alert(page)).toHaveText("That username and code do not match.");
  await page.goto("/forgot-pictures");
  await page.getByLabel("Your username").fill(username);
  await page.getByLabel("Your get-back-in code").fill(code);
  await tapPin(page, [0, 1, 2, 3]);
  await page.getByRole("button", { name: "Save my pictures" }).click();
  await expect(page.getByTestId("code-to-keep")).not.toHaveText(code);
  await kidSignIn(page, slug, username, [0, 1, 2, 3]);
  await expect(page.getByTestId("kid-greeting")).toBeVisible();
});

test("an adult who picks 18 or older is sent to the adult sign-up", async ({ page }) => {
  await page.goto("/start");
  await page.getByLabel("How old are you?").selectOption("18");
  await tapPin(page, PICTURES);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Let me in" }).click();
  await expect(page).toHaveURL(/\/signup/);
});

test("with a club code a child waits until the leader who knows them lets them in", async ({ page }) => {
  const org = await createActiveOrg();
  const { username } = await makeAccount(page, "10", org.joinCode);
  await expect(page.getByText("needs to let you in first")).toBeVisible();
  await kidSignIn(page, org.slug, username, PICTURES);
  await expect(alert(page)).toContainText("your leader has to let you in first");
  await signIn(page, org.owner.email);
  const row = page.getByTestId(`kid-${username}`);
  await row.locator("summary").filter({ hasText: /let/i }).first().click();
  await row.getByLabel("Their first name").fill("Zuri");
  await row.getByRole("checkbox").check();
  await row.getByRole("button", { name: "Let them in" }).click();
  await expect(row).toContainText("Zuri");
  await signOut(page);
  await kidSignIn(page, org.slug, username, PICTURES);
  await expect(page.getByTestId("kid-greeting")).toContainText(/Zuri/i);
});

test("a child deletes their own account, and wrong pictures do nothing", async ({ page }) => {
  const { username } = await makeAccount(page, "15");
  const before = await kidRow(username);
  await page.getByRole("link", { name: "Into Champ Town" }).click();
  await page.waitForURL("**/k/**");
  const slug = slugOf(page);
  await page.goto(`/k/${slug}/account`);
  await page.getByText("Delete my account", { exact: true }).click();
  await tapPin(page, [0, 0, 0, 0]);
  await page.getByRole("button", { name: "Delete it for good" }).click();
  await expect(alert(page)).toBeVisible();
  expect(await kidRow(username)).toEqual(before);
  await page.reload();
  await page.getByText("Delete my account", { exact: true }).click();
  await tapPin(page, PICTURES);
  await page.getByRole("button", { name: "Delete it for good" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/k/"));
  expect(await kidRow(username)).toBeNull();
  expect((await admin.auth.admin.getUserById(before!.user_id!)).data.user).toBeNull();
});

test("a parent deletes their child's account", async ({ page }) => {
  const org = await createActiveOrg();
  await registerViaClubhouse(page, org.slug, org.joinCode, "Tola");
  const username = await page.getByTestId("new-username").innerText();
  await page.getByTestId(`progress-link-${username}`).click();
  await page.locator("summary").filter({ hasText: /delete/i }).click();
  await page.getByLabel(`Type ${username} to confirm`).fill(username);
  await page.getByRole("button", { name: "Delete for good" }).click();
  await expect(page).toHaveURL(/\/p(\?|$)/);
  expect(await kidRow(username)).toBeNull();
});

test("an adult without an email gets a recovery code at sign-up, and it works once", async ({ page }) => {
  const name = uniq("nomail").replace("-", "");
  await page.goto("/signup");
  await page.locator('input[name="fullName"]').fill("No Email");
  await page.locator('input[name="username"]').fill(name);
  await page.locator('input[name="password"]').fill(PASSWORD);
  for (const box of await page.getByRole("checkbox").all()) await box.check();
  await page.locator("main form button[type=submit]").first().click();
  const code = await page.getByTestId("code-to-keep").innerText();
  const recover = async (password: string) => {
    await page.context().clearCookies();
    await page.goto("/forgot-password");
    await page.getByText("No email on your account?").click();
    await page.getByLabel("Username or email").fill(name);
    await page.getByLabel("Recovery code").fill(code);
    await page.locator('input[name="password"]').fill(password);
    await page.getByRole("button", { name: "Save new password" }).click();
  };
  await recover("password1234");
  await expect(alert(page)).toContainText(/leak|stolen/i);
  await recover("my-brand-new-phrase");
  await expect(page.getByText("You're back in")).toBeVisible();
  await recover("another-long-phrase");
  await expect(alert(page)).toBeVisible();
  await page.goto("/login");
  await page.getByLabel("Email").fill(name);
  await page.getByLabel("Password").fill("my-brand-new-phrase");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => u.pathname !== "/login");
});

test("two-step sign-in: a new Champzz admin must set it up, and a lost phone has a way back", async ({ page }) => {
  const u = await createAdult("Newadmin");
  await admin.from("platform_admins").insert({ user_id: u.id });
  await signIn(page, u.email, "/console");
  await expect(page).toHaveURL(/\/account\?setup=two-step/);
  await page.getByRole("button", { name: "Set up two-step sign-in" }).click();
  await page.getByText("On this phone?").click();
  const secret = await page.getByTestId("totp-secret").innerText();
  await page.getByLabel("6 numbers").fill(sixNumbers(secret));
  await page.getByRole("button", { name: "Switch it on" }).click();
  const code = await page.getByTestId("code-to-keep").innerText();
  await page.goto("/console");
  await expect(page).toHaveURL(/\/console$/);
  await signOut(page);

  await signIn(page, u.email);
  await expect(page).toHaveURL(/\/two-step/);
  await page.goto("/console");
  await expect(page).toHaveURL(/\/two-step/);
  await page.getByLabel("6 numbers").fill("000000");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(alert(page)).toBeVisible();
  await page.getByText("Lost your phone?").click();
  await page.getByLabel("Your recovery code").fill(code);
  await page.getByRole("button", { name: "Use my recovery code" }).click();
  await expect(page).toHaveURL(/\/login/);
  await signIn(page, u.email, "/console");
  await expect(page).toHaveURL(/\/account\?setup=two-step/);
});

test("closing a club removes it, and an adult can then delete themselves", async ({ page }) => {
  const org = await createActiveOrg();
  await addTeacher(org.id);
  await registerViaClubhouse(page, org.slug, org.joinCode, "Ola");
  const username = await page.getByTestId("new-username").innerText();
  await signOut(page);
  await signIn(page, org.owner.email);
  await page.goto(`/o/${org.slug}/settings`);
  await page.locator("summary").filter({ hasText: /clos|delete/i }).click();
  await page.getByLabel(/^Type ".*" to confirm/).fill(`Club ${org.slug}`);
  await page.getByLabel("Your password").fill(PASSWORD);
  await page.getByRole("button", { name: "Delete the club for good" }).click();
  await expect(page.getByText("The club and everything in it has been deleted.")).toBeVisible();
  expect(await kidRow(username)).toBeNull();
  await page.getByText("I want to delete my account").click();
  const card = page.locator("form").filter({ has: page.getByRole("button", { name: "Delete my account for good" }) });
  await card.locator('input[name="password"]').fill(PASSWORD);
  await card.getByRole("button", { name: "Delete my account for good" }).click();
  await expect(page).toHaveURL(/\/login/);
  expect((await admin.auth.admin.getUserById(org.owner.id)).data.user).toBeNull();
});

test("health check, and the landing leads to the town tour and to making an account", async ({ page, request }) => {
  const res = await request.get("/api/health");
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual({ ok: true });
  await page.goto("/");
  await expect(page.locator('a[href="/tour"]').first()).toBeAttached();
  await expect(page.locator('a[href="/start"]').first()).toBeAttached();
});
