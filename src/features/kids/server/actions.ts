"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getViewer } from "@/lib/auth/viewer";
import { toDbAvatar } from "@/features/kids/avatar";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { attachKidUser, kidEmail, kidPassword } from "@/lib/auth/kid-credentials";
import { friendlyError } from "@/lib/errors";
import { requestIp } from "@/lib/request-ip";
import { pinSchema, recoveryCodeSchema, slugSchema, usernameSchema } from "@/lib/validation";
import type { ActionState } from "@/components/ui/action-form";

/** Kid sign-in from the one sign-in page: username + picture PIN, no club needed. */
export async function kidSignInAnywhere(_prev: ActionState, data: FormData): Promise<ActionState> {
  const u = usernameSchema.safeParse(data.get("username"));
  if (!u.success) return { error: "Type your username and tap your 4 pictures." };
  const { data: slug } = await supabaseAdmin().rpc("svc_kid_club_for_username", { p_username: u.data });
  // An unknown username still goes through the same slow PIN check, so it takes the same time.
  return kidSignIn(typeof slug === "string" && slug ? slug : "champzz-home", _prev, data);
}

const startSchema = z.object({
  age: z.coerce.number({ error: "Pick your age." }).int().min(3, "Pick your age.").max(18, "Pick your age."),
  pin: pinSchema,
  joinCode: z.string().trim().toUpperCase().regex(/^([A-Z2-9]{4}-[A-Z2-9]{4})?$/, "Club codes look like ABCD-2345."),
  agree: z.literal("on", { error: "Tick the box to say you agree to our rules." }),
});

/** Remembers for an hour that this device said "under 13", so going back and picking another age changes nothing. */
const YOUNG = "cz_young";

/** 13 and over make their own account. Under 13s need a club code, or a grown-up; until then they are guests. We keep only an age band, never the age, and ask for no name. */
export async function startKidAccount(_prev: ActionState, data: FormData): Promise<ActionState> {
  const parsed = startSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const { age, pin, joinCode } = parsed.data;
  if (age >= 18) redirect("/signup");
  const jar = await cookies(), young = age < 13 || jar.has(YOUNG);
  if (young) jar.set(YOUNG, "1", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 3600, path: "/" });
  if (young && !joinCode) {
    return { ok: "Come in and play as a guest right now! What you do stays on this device only. To keep it safe and use every part of Champzz, ask a grown-up to make your account with you.", next: "/tour", nextLabel: "Play now", alt: "/signup?for=child", altLabel: "I am the grown-up" };
  }
  const admin = supabaseAdmin();
  const { data: rows, error } = await admin.rpc("svc_open_kid_account", { p_band: young ? "under_13" : "13_17", p_pin: pin, p_join_code: joinCode, p_ip: await requestIp() });
  const kid = rows?.[0];
  if (error || !kid) return { error: friendlyError(error) };
  if (!(await attachKidUser(kid))) {
    await admin.rpc("svc_discard_kid", { p_kid: kid.kid_id });
    return { error: "Something went wrong. Please try again." };
  }
  const user = (await admin.from("kids").select("user_id").eq("id", kid.kid_id).single()).data?.user_id;
  const { data: code } = user ? await admin.rpc("svc_issue_recovery_code", { p_user: user }) : { data: null };
  const keep = { username: kid.username, value: code ?? undefined, valueLabel: "Your get-back-in code" };
  if (kid.status === "pending") {
    return { ...keep, ok: `${kid.club} needs to let you in first. Tell your leader your username, then sign in here with your 4 pictures.`, next: "/login?kid=1", nextLabel: "Go to sign in" };
  }
  const supabase = await supabaseServer();
  const { error: signInErr } = await supabase.auth.signInWithPassword({ email: kidEmail(kid.kid_id), password: kidPassword(kid.kid_id) });
  const next = signInErr ? "/login?kid=1" : "/k/champzz-home/home";
  return { ...keep, ok: "You're in! Copy these down. You need your username and 4 pictures to sign in, and the code if you forget your pictures.", next, nextLabel: signInErr ? "Go to sign in" : "Into Champ Town" };
}

const newPicturesSchema = z.object({ username: usernameSchema, code: recoveryCodeSchema, pin: pinSchema });

/** Forgot your pictures: username and get-back-in code, then pick 4 new ones. */
export async function setNewPictures(_prev: ActionState, data: FormData): Promise<ActionState> {
  const parsed = newPicturesSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: "Type your username and your 12-letter code, then tap 4 pictures." };
  const d = parsed.data;
  const admin = supabaseAdmin();
  const { data: user, error: findErr } = await admin.rpc("svc_kid_user_by_username", { p_username: d.username });
  const { data: result, error } = await admin.rpc("svc_use_recovery_code", { p_user: user as string, p_code: d.code, p_ip: await requestIp() });
  if (findErr || error) return { error: "Something went wrong. Please try again." };
  if (result === "limited") return { error: "Too many tries. Please wait 10 minutes." };
  if (result !== "ok" || !user) return { error: "That username and code do not match." };
  const { error: pinErr } = await admin.rpc("svc_kid_new_pin", { p_user: user, p_pin: d.pin });
  if (pinErr) return { error: friendlyError(pinErr) };
  const { data: fresh } = await admin.rpc("svc_issue_recovery_code", { p_user: user });
  return { ok: "Your new pictures are saved. Your old code is used up, so copy down this new one.", username: d.username, value: fresh ?? undefined, valueLabel: "Your new get-back-in code", next: "/login?kid=1", nextLabel: "Sign in" };
}

/** Kid sign-in: org + username + picture PIN, throttled and locked out in the database. */
export async function kidSignIn(slug: string, _prev: ActionState, data: FormData): Promise<ActionState> {
  const s = slugSchema.safeParse(slug);
  const u = usernameSchema.safeParse(data.get("username"));
  const p = pinSchema.safeParse(data.get("pin"));
  if (!s.success || !u.success || !p.success) return { error: "Type your username and tap your 4 pictures." };

  const { data: rows, error } = await supabaseAdmin().rpc("svc_kid_verify_pin", { p_slug: s.data, p_username: u.data, p_pin: p.data, p_ip: await requestIp() });
  const r = rows?.[0];
  if (error || !r) return { error: "Something went wrong. Please try again." };
  if (r.result === "locked") return { error: "Too many tries. Wait a little while, or use your get-back-in code to pick new pictures." };
  if (r.result === "rate_limited") return { error: "Too many tries from this device. Please wait a few minutes." };
  if (r.result !== "ok" || !r.user_id) return { error: "That username and those pictures do not match. If you used a club code, your leader has to let you in first." };

  const admin = supabaseAdmin();
  const { data: user } = await admin.auth.admin.getUserById(r.user_id);
  const kidId = user.user?.app_metadata?.kid_id as string | undefined;
  const email = user.user?.email;
  if (!kidId || !email) return { error: "Something went wrong. Please try again." };

  const supabase = await supabaseServer();
  let { error: signInErr } = await supabase.auth.signInWithPassword({ email, password: kidPassword(kidId) });
  if (signInErr) {
    // KID_AUTH_SECRET was rotated: the PIN was already proven, so re-derive.
    await admin.auth.admin.updateUserById(r.user_id, { password: kidPassword(kidId) });
    ({ error: signInErr } = await supabase.auth.signInWithPassword({ email, password: kidPassword(kidId) }));
  }
  if (signInErr) return { error: "Something went wrong. Please try again." };
  redirect(`/k/${s.data}/home`);
}

const avatarSchema = z.object({
  skin: z.coerce.number().int().min(0).max(5),
  hair: z.coerce.number().int().min(0).max(5),
  hairColor: z.coerce.number().int().min(0).max(5),
  outfit: z.coerce.number().int().min(0).max(7),
  extra: z.enum(["none", "headband", "cape", "medal", "crown"]),
});

export async function saveMyChamp(slug: string, _prev: ActionState, data: FormData): Promise<ActionState> {
  const viewer = await getViewer();
  if (viewer.kind !== "kid" || viewer.org.slug !== slug) return { error: "Please sign in again." };
  const parsed = avatarSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: "Something looks wrong. Try again." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("update_my_champ", { p_avatar: toDbAvatar(parsed.data) });
  if (error) return { error: error.message === "locked_item" ? "Keep playing to unlock that one!" : "Could not save. Try again." };
  revalidatePath(`/k/${slug}`, "layout");
  return { ok: "Saved! Looking great, Champ." };
}
