"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getViewer, homeFor, requireAdult, requireOrgRole } from "@/lib/auth/viewer";
import { isLeaked, LEAKED_MESSAGE } from "@/lib/auth/leaked-password";
import { env } from "@/lib/env";
import { friendlyError } from "@/lib/errors";
import { requestIp } from "@/lib/request-ip";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";
import { pinSchema, recoveryCodeSchema } from "@/lib/validation";
import type { ActionState } from "@/components/ui/action-form";

const TRY_AGAIN = "Something went wrong. Please try again.";

/** Checks a password without touching the current session. */
async function passwordIsRight(email: string | null, password: string): Promise<boolean> {
  if (!email || !password) return false;
  const e = env();
  const probe = createClient(e.NEXT_PUBLIC_SUPABASE_URL, e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await probe.auth.signInWithPassword({ email, password });
  if (error) return false;
  await probe.auth.signOut({ scope: "local" });
  return true;
}

/** Files live outside the database, so they are removed after the rows are gone. */
async function removeFiles(files: unknown) {
  const list = z.array(z.object({ bucket: z.string(), path: z.string() })).catch([]).parse(files);
  const admin = supabaseAdmin();
  for (const bucket of new Set(list.map((f) => f.bucket))) {
    const paths = list.filter((f) => f.bucket === bucket).map((f) => f.path);
    for (let i = 0; i < paths.length; i += 100) {
      const { error } = await admin.storage.from(bucket).remove(paths.slice(i, i + 100));
      if (error) console.error(`[delete] could not remove files from ${bucket}`);
    }
  }
}

// ---------- recovery code ----------

/** Works for adults and kids. A new code replaces the old one. */
export async function newRecoveryCode(_prev: ActionState, form: FormData): Promise<ActionState> {
  const viewer = await getViewer();
  if (viewer.kind === "anonymous" || (viewer.kind === "adult" && viewer.twoStep === "needed")) return { error: "Please sign in again." };
  // A code can reset the password, so someone at an open laptop must not be able to make one.
  if (viewer.kind === "adult" && !(await passwordIsRight(viewer.email, String(form.get("password") ?? "")))) return { error: "That password is not right." };
  const { data, error } = await supabaseAdmin().rpc("svc_issue_recovery_code", { p_user: viewer.userId });
  if (error || !data) return { error: TRY_AGAIN };
  return { ok: "Write it down and keep it somewhere safe. We only show it once, and any older code has stopped working.", value: data, valueLabel: "Your recovery code" };
}

// ---------- password ----------

const passwordSchema = z.object({ current: z.string().min(1, "Enter your current password.").max(128), password: z.string().min(8, "Use at least 8 characters.").max(128) });

export async function changePassword(_prev: ActionState, data: FormData): Promise<ActionState> {
  const viewer = await requireAdult("/account");
  const parsed = passwordSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  if (!(await passwordIsRight(viewer.email, parsed.data.current))) return { error: "Your current password is not right." };
  if (await isLeaked(parsed.data.password)) return { error: LEAKED_MESSAGE };
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: error.code === "same_password" ? "Choose a password you have not used here before." : TRY_AGAIN };
  await supabase.auth.signOut({ scope: "others" });
  return { ok: "Password changed. Any other devices have been signed out." };
}

// ---------- two-step sign-in ----------

export type TwoStepStart = { error: string } | { factorId: string; qr: string; secret: string };

export async function startTwoStep(): Promise<TwoStepStart> {
  const viewer = await requireAdult("/account");
  if (viewer.twoStep === "done") return { error: "Two-step sign-in is already on." };
  const supabase = await supabaseServer();
  const { data: list } = await supabase.auth.mfa.listFactors();
  // left over from a set-up that was never finished
  for (const f of (list?.all ?? []).filter((x) => x.status === "unverified")) await supabase.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", issuer: "Champzz", friendlyName: "Authenticator app" });
  if (error || !data) return { error: TRY_AGAIN };
  return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

const sixDigits = z.string().transform((s) => s.replace(/\s/g, "")).pipe(z.string().regex(/^[0-9]{6}$/, "Type the 6 numbers from your app."));

export async function finishTwoStep(factorId: string, _prev: ActionState, data: FormData): Promise<ActionState> {
  const viewer = await requireAdult("/account");
  const code = sixDigits.safeParse(data.get("code"));
  if (!code.success || !z.uuid().safeParse(factorId).success) return { error: "Type the 6 numbers from your app." };
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.data });
  if (error) return { error: "Those numbers did not match. Wait for new ones and try again." };
  const { data: fresh } = await supabaseAdmin().rpc("svc_issue_recovery_code", { p_user: viewer.userId });
  return { ok: "Two-step sign-in is on. If you ever lose your phone, this code gets you back in. Write it down now.", value: fresh ?? undefined, valueLabel: "Your recovery code", next: viewer.isPlatformAdmin ? "/console" : homeFor(viewer), nextLabel: "I've written it down" };
}

/** The second step after a password. */
export async function passTwoStep(next: string, _prev: ActionState, data: FormData): Promise<ActionState> {
  const viewer = await getViewer();
  if (viewer.kind !== "adult") redirect("/login");
  const code = sixDigits.safeParse(data.get("code"));
  if (!code.success) return { error: "Type the 6 numbers from your app." };
  const supabase = await supabaseServer();
  const { data: list } = await supabase.auth.mfa.listFactors();
  const factor = list?.totp[0];
  if (!factor) redirect(homeFor(viewer));
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.data });
  if (error) return { error: "Those numbers did not match. Wait for new ones and try again." };
  redirect(/^\/(?![/\\])/.test(next) ? next : homeFor(viewer));
}

async function dropFactors(userId: string): Promise<boolean> {
  const admin = supabaseAdmin();
  const { data } = await admin.auth.admin.mfa.listFactors({ userId });
  for (const f of data?.factors ?? []) {
    const { error } = await admin.auth.admin.mfa.deleteFactor({ userId, id: f.id });
    if (error) return false;
  }
  return Boolean(data);
}

/** Lost phone: password plus recovery code turns two-step off so it can be set up again. */
export async function lostPhone(_prev: ActionState, data: FormData): Promise<ActionState> {
  const viewer = await getViewer();
  if (viewer.kind !== "adult") redirect("/login");
  const code = recoveryCodeSchema.safeParse(data.get("recovery"));
  if (!code.success) return { error: "Recovery codes have 12 letters and numbers." };
  const { data: result, error } = await supabaseAdmin().rpc("svc_use_recovery_code", { p_user: viewer.userId, p_code: code.data, p_ip: await requestIp() });
  if (error) return { error: TRY_AGAIN };
  if (result === "limited") return { error: "Too many tries. Please wait 10 minutes." };
  if (result !== "ok") return { error: "That recovery code is not right." };
  if (!(await dropFactors(viewer.userId))) return { error: TRY_AGAIN };
  // Removing a factor can end the session, so start clean.
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect("/login?twostep=off");
}

export async function turnOffTwoStep(_prev: ActionState, data: FormData): Promise<ActionState> {
  const viewer = await requireAdult("/account");
  if (!(await passwordIsRight(viewer.email, String(data.get("password") ?? "")))) return { error: "That password is not right." };
  if (!(await dropFactors(viewer.userId))) return { error: TRY_AGAIN };
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect("/login?twostep=off");
}

// ---------- deleting ----------

export async function deleteMyAccount(_prev: ActionState, data: FormData): Promise<ActionState> {
  const viewer = await requireAdult("/account");
  if (!(await passwordIsRight(viewer.email, String(data.get("password") ?? "")))) return { error: "That password is not right." };
  const { error } = await supabaseAdmin().rpc("svc_delete_adult", { p_user: viewer.userId });
  if (error) return { error: friendlyError(error) };
  await (await supabaseServer()).auth.signOut({ scope: "local" });
  redirect("/login?deleted=1");
}

/** The child, with their own pictures. */
export async function deleteMyKidAccount(_prev: ActionState, data: FormData): Promise<ActionState> {
  const viewer = await getViewer();
  if (viewer.kind !== "kid") return { error: "Please sign in again." };
  const pin = pinSchema.safeParse(data.get("pin"));
  if (!pin.success) return { error: "Tap your 4 pictures." };
  const admin = supabaseAdmin();
  const { data: rows } = await admin.rpc("svc_kid_verify_pin", { p_slug: viewer.org.slug, p_username: viewer.kid.username, p_pin: pin.data, p_ip: await requestIp() });
  if (rows?.[0]?.result !== "ok") return { error: "Those are not your pictures. Nothing was deleted." };
  const { data: files, error } = await admin.rpc("svc_delete_kid", { p_kid: viewer.kid.id, p_actor: viewer.userId });
  if (error) return { error: friendlyError(error) };
  await removeFiles(files);
  await (await supabaseServer()).auth.signOut({ scope: "local" });
  redirect("/login?kid=1&deleted=1");
}

/** A parent, or the child's Org Admin. The database checks which. Typing the username confirms it. */
export async function deleteKid(kidId: string, username: string, back: string, _prev: ActionState, data: FormData): Promise<ActionState> {
  const viewer = await requireAdult(back);
  if (!z.uuid().safeParse(kidId).success) return { error: TRY_AGAIN };
  if (String(data.get("username") ?? "").trim().toLowerCase() !== username) return { error: `Type ${username} to confirm.` };
  const { data: files, error } = await supabaseAdmin().rpc("svc_delete_kid", { p_kid: kidId, p_actor: viewer.userId });
  if (error) return { error: friendlyError(error) };
  await removeFiles(files);
  revalidatePath(back);
  redirect(`${back}?deleted=1`);
}

export async function deleteClub(slug: string, _prev: ActionState, data: FormData): Promise<ActionState> {
  const { viewer, org } = await requireOrgRole(slug, ["org_admin"]);
  if (String(data.get("name") ?? "").trim() !== org.name) return { error: "Type the club's name exactly as it is shown." };
  if (!(await passwordIsRight(viewer.email, String(data.get("password") ?? "")))) return { error: "That password is not right." };
  const { data: files, error } = await supabaseAdmin().rpc("svc_delete_club", { p_org: org.id, p_actor: viewer.userId });
  if (error) return { error: friendlyError(error) };
  await removeFiles(files);
  redirect("/account?club=deleted");
}

/** The child makes a code a grown-up can use to add themselves. */
export async function newGrownUpCode(): Promise<ActionState> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase.rpc("my_grown_up_code");
  if (error || !data) return { error: "You already have a grown-up." };
  return { ok: `Ask them to open ${new URL(env().APP_URL).host}/approve and type this code. It works until this time tomorrow.`, value: data, valueLabel: "Your grown-up's code" };
}
