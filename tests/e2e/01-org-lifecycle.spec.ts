import { expect, test } from "@playwright/test";
import { PASSWORD, WEBHOOK_HASH, admin, createAdult, createPlatformAdmin, signIn, signOut, uniq, withPaidPlans } from "./helpers";

async function billing(slug: string) {
  const { data: org } = await admin.from("organizations").select("id, status").eq("slug", slug).single();
  const { data: sub } = await admin.from("subscriptions").select("provider").eq("organization_id", org!.id).single();
  const { count } = await admin.from("payments").select("id", { count: "exact", head: true }).eq("organization_id", org!.id);
  return { id: org!.id, status: org!.status, provider: sub?.provider ?? null, payments: count ?? 0 };
}

async function signUpAndCreateOrg(page: import("@playwright/test").Page, paid = true) {
  const email = `${uniq("founder")}@test.champzz.local`;
  const slug = uniq("club");
  await page.goto("/signup");
  await page.getByLabel("Your name").fill("Funmi Founder");
  await page.getByLabel("Username").fill(uniq("funmi").replace(/[^a-z0-9_]/g, "_").slice(0, 24));
  await page.getByLabel("Email (optional)").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.getByLabel("Club or ministry name").fill("Sunrise Kids Club");
  await page.getByLabel("Web address").fill(slug);
  await page.getByRole("button", { name: "Create my club" }).click();
  await expect(page).toHaveURL(new RegExp(`/o/${slug}$`));
  // Since the 14-day trial: a new club is active at once, has a join code, and can choose a plan any time
  await expect(page.getByTestId("org-status")).toHaveText("active");
  await expect(page.getByTestId("join-code")).toBeVisible();
  if (paid) {
    await expect(page.getByTestId("trial-banner")).toBeVisible();
    await expect(page.getByTestId("bank-details")).toContainText(slug);
  }
  return { email, slug };
}

test("sign up -> a free club, ready at once, with nothing to pay", async ({ page, request }) => {
  const { slug } = await signUpAndCreateOrg(page, false);
  await expect(page.getByTestId("trial-banner")).toHaveCount(0);
  await expect(page.getByTestId("bank-details")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Pay online" })).toHaveCount(0);
  expect(await billing(slug)).toMatchObject({ status: "active", provider: "free", payments: 0 });
  const hook = await request.post("/api/webhooks/flutterwave", { data: {}, headers: { "verif-hash": WEBHOOK_HASH } });
  expect(hook.status()).toBe(404);
});

test.describe("with paid plans on", () => {
  withPaidPlans();

  test("sign up -> trial -> paid by online payment (hosted checkout and redirect)", async ({ page }) => {
    const { slug } = await signUpAndCreateOrg(page);
    await page.getByRole("radio", { name: /^Starter/ }).check();
    await page.getByRole("button", { name: "Pay online" }).click();
    await expect(page.getByRole("heading", { name: "Fake Flutterwave checkout" })).toBeVisible();
    await page.getByRole("button", { name: "Pay now" }).click();
    await expect(page).toHaveURL(new RegExp(`/o/${slug}\\?paid=1$`));
    await expect(page.getByTestId("org-status")).toHaveText("active");
    await expect(page.getByTestId("trial-banner")).toHaveCount(0);
    await expect(page.getByTestId("join-code")).toHaveText(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(await billing(slug)).toMatchObject({ status: "active", provider: "flutterwave", payments: 1 });
  });

  test("online payment by webhook alone: verified, idempotent, forged hash refused", async ({ page, request }) => {
    const { slug } = await signUpAndCreateOrg(page);
    await page.getByRole("button", { name: "Pay online" }).click();
    await expect(page.getByRole("heading", { name: "Fake Flutterwave checkout" })).toBeVisible();
    const txRef = decodeURIComponent(new URL(page.url()).pathname.split("/").pop()!);
    // The customer pays but never comes back (closed the tab). Only the webhook arrives.
    const settled = await (await request.post(`http://localhost:3999/__settle/${encodeURIComponent(txRef)}`)).json();
    const body = { event: "charge.completed", data: { id: settled.id, tx_ref: txRef, amount: settled.amount, currency: settled.currency, status: "successful" } };

    const forged = await request.post("/api/webhooks/flutterwave", { data: body, headers: { "verif-hash": "wrong" } });
    expect(forged.status()).toBe(401);
    expect(await billing(slug)).toMatchObject({ provider: "trial", payments: 0 });

    const ok = await request.post("/api/webhooks/flutterwave", { data: body, headers: { "verif-hash": WEBHOOK_HASH } });
    expect(ok.status()).toBe(200);
    expect((await ok.json()).result).toBe("applied");
    const again = await request.post("/api/webhooks/flutterwave", { data: body, headers: { "verif-hash": WEBHOOK_HASH } });
    expect((await again.json()).duplicate).toBe(true);

    expect(await billing(slug)).toMatchObject({ status: "active", provider: "flutterwave", payments: 1 });

    await page.goto(`/o/${slug}`);
    await expect(page.getByTestId("org-status")).toHaveText("active");
  });

  test("webhook with a mismatched amount does not activate", async ({ page, request }) => {
    const { slug } = await signUpAndCreateOrg(page);
    await page.getByRole("button", { name: "Pay online" }).click();
    await expect(page.getByRole("heading", { name: "Fake Flutterwave checkout" })).toBeVisible();
    const txRef = decodeURIComponent(new URL(page.url()).pathname.split("/").pop()!);
    const { data: org } = await admin.from("organizations").select("id").eq("slug", slug).single();
    // Tamper: our own record now expects more than the customer paid.
    await admin.from("checkout_sessions").update({ amount_minor: 999_999_999 }).eq("tx_ref", txRef);
    const settled = await (await request.post(`http://localhost:3999/__settle/${encodeURIComponent(txRef)}`)).json();
    const res = await request.post("/api/webhooks/flutterwave", {
      data: { event: "charge.completed", data: { id: settled.id, tx_ref: txRef } },
      headers: { "verif-hash": WEBHOOK_HASH },
    });
    expect(res.status()).toBe(200);
    expect((await res.json()).result).toBe("ignored");
    expect(await billing(slug)).toMatchObject({ id: org!.id, provider: "trial", payments: 0 });
  });

  test("sign up -> trial -> paid by Super Admin Mark as paid (offline payment)", async ({ page }) => {
    const { email, slug } = await signUpAndCreateOrg(page);
    await signOut(page);
    const banks = await createPlatformAdmin();
    await signIn(page, banks.email);
    await expect(page).toHaveURL(/\/console$/);
    await expect(page.getByTestId("console-orgs")).toContainText(slug);
    const { data: org } = await admin.from("organizations").select("id").eq("slug", slug).single();
    await page.goto(`/console/orgs/${org!.id}`);
    await expect(page.getByTestId("console-org-status")).toHaveText("active");
    await page.getByLabel("Plan").selectOption({ label: "Basic (150 kids)" });
    await page.getByLabel("Amount received").fill("45000");
    await page.getByLabel("Note (optional)").fill("Bank transfer seen");
    await page.getByRole("button", { name: "Mark as paid" }).click();
    await expect(page.getByText("Marked as paid. The org is active.")).toBeVisible();
    await expect(page.getByTestId("console-org-status")).toHaveText("active");

    const { data: pay } = await admin.from("payments").select("provider, method, approved_by, approved_at").eq("organization_id", org!.id).single();
    expect(pay).toMatchObject({ provider: "manual", method: "bank_transfer", approved_by: banks.id });
    expect(pay!.approved_at).not.toBeNull();

    await signOut(page);
    await signIn(page, email);
    await expect(page.getByTestId("org-status")).toHaveText("active");
    await expect(page.getByTestId("join-code")).toBeVisible();
  });
});

test("only a Super Admin can open the console", async ({ page }) => {
  const someone = await createAdult("Nosy");
  await signIn(page, someone.email);
  const res = await page.goto("/console");
  expect(res?.status()).toBe(404);
});
