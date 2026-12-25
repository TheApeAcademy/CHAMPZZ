import { expect, test } from "@playwright/test";
import { settledTown } from "./town-save";
import { admin, createActiveOrg, kidSignIn, registerViaClubhouse, signOut } from "./helpers";

test.use({ launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] } });

for (const faith of [true, false]) {
  test(`3D town, faith mode ${faith ? "on" : "off"}: a kid walks in from the map, visits a room and opens their day`, async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const org = await createActiveOrg();
    await admin.from("organizations").update({ faith_mode: faith }).eq("id", org.id);
    await registerViaClubhouse(page, org.slug, org.joinCode, "Tola", [1, 2, 3, 4]);
    const username = await page.getByTestId("new-username").innerText();
    await signOut(page);
    const kid = (await admin.from("kids").select("id").eq("username", username).single()).data!;
    expect((await admin.from("kid_towns").insert({ kid_id: kid.id, organization_id: org.id, state: settledTown() })).error).toBeNull();
    await kidSignIn(page, org.slug, username, [1, 2, 3, 4]);

    await page.getByTestId("open-town").click();
    const town = page.getByTestId("town3d");
    await expect(town).toHaveAttribute("data-phase", "ready", { timeout: 60_000 });
    await page.getByRole("button", { name: "Let me in" }).click();

    await page.getByRole("button", { name: "Places" }).click();
    await expect(page.getByRole("dialog").getByRole("button", { name: /Sunday School/ })).toHaveCount(faith ? 1 : 0);
    await expect(page.getByRole("dialog").getByRole("button", { name: /Story Hall/ })).toHaveCount(faith ? 0 : 1);
    await page.getByRole("dialog").getByRole("button", { name: /My Class/ }).click();
    await expect(town).toHaveAttribute("data-place", "class", { timeout: 30_000 });

    await page.getByRole("button", { name: "My day" }).click();
    await expect(page.getByRole("dialog").getByRole("listitem").filter({ hasText: "Go to class" })).toContainText("(done)");
    await page.keyboard.press("Escape");
    await page.getByRole("link", { name: "Back to the map" }).click();
    await expect(page.getByTestId("village-map")).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("the 3D town needs a signed-in kid", async ({ page }) => {
  const org = await createActiveOrg();
  await page.goto(`/k/${org.slug}/town`);
  await expect(page).toHaveURL(/\/login\?kid=1$/);
});
