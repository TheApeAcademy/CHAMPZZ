"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isOutage, OUTAGE_MESSAGE, supabaseServer } from "@/lib/supabase/server";
import { getViewer, homeFor } from "@/lib/auth/viewer";
import { env } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isLeaked, LEAKED_MESSAGE } from "@/lib/auth/leaked-password";
import { requestIp } from "@/lib/request-ip";
import { recoveryCodeSchema } from "@/lib/validation";
import type { ActionState } from "@/components/ui/action-form";

const USERNAME = /^[a-z0-9._]{3,24}$/;

const signUpSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your name.").max(120),
  username: z.string().trim().toLowerCase().regex(USERNAME, "Usernames are 3 to 24 letters, numbers, dots or underscores."),
  email: z.union([z.literal(""), z.email("Please enter a valid email.")]).optional(),
  password: z.string().min(8, "Use at least 8 characters.").max(128),
  next: z.string().optional(),
});

const signInSchema = z.object({
  login: z.string().trim().min(1, "Enter your username or email.").max(254),
  password: z.string().min(1, "Please enter your password.").max(128),
  next: z.string().optional(),
});

/** Username-only accounts get a private, never-mailed address so Supabase can key them. */
function usernameEmail(username: string): string {
  return `u-${username}@${env().KID_EMAIL_DOMAIN}`;
}

/** Only same-site paths, never an open redirect. */
function safeNext(next: string | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  return next;
}

export async function signUp(_prev: ActionState, data: FormData): Promise<ActionState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const d = parsed.data;
  const dest = safeNext(d.next) ?? "/onboarding";
  if (await isLeaked(d.password)) return { error: LEAKED_MESSAGE };
  const { data: allowed, error: throttleErr } = await supabaseAdmin().rpc("svc_signup_allowed", { p_ip: await requestIp() });
  if (throttleErr) return { error: OUTAGE_MESSAGE };
  if (!allowed) return { error: "Lots of accounts were made from this network just now. Please try again later." };
  const supabase = await supabaseServer();

  // No email: create a ready-to-use account straight away, no confirmation step.
  if (!d.email) {
    const { data: made, error } = await supabaseAdmin().auth.admin.createUser({
      email: usernameEmail(d.username),
      password: d.password,
      email_confirm: true,
      user_metadata: { full_name: d.fullName, username: d.username },
    });
    if (error) return { error: /already|exists|registered/i.test(error.message) ? "That username is taken. Try another." : "We could not create your account. Please try again." };
    const { error: signInErr } = await supabase.auth.signInWithPassword({ email: usernameEmail(d.username), password: d.password });
    if (signInErr) return { error: "Account made. Please sign in." };
    const { data: code } = await supabaseAdmin().rpc("svc_issue_recovery_code", { p_user: made.user!.id });
    if (!code) redirect(dest);
    return { ok: "Write down this recovery code. It is the only way back in if you forget your password, because you did not add an email.", value: code, valueLabel: "Your recovery code", next: dest };
  }

  const { data: res, error } = await supabase.auth.signUp({
    email: d.email,
    password: d.password,
    options: {
      data: { full_name: d.fullName, username: d.username },
      emailRedirectTo: `${env().APP_URL}/auth/callback?next=${encodeURIComponent(dest)}`,
    },
  });
  // Same answer whether or not the email is already registered (no account enumeration).
  const sent = { ok: `We sent a confirmation link to ${d.email}. Check spam too. Already have an account? Sign in or reset your password.` };
  if (error) {
    if (error.code === "user_already_exists") return sent;
    if (error.code === "over_email_send_rate_limit") return { error: "Too many emails just now. Wait a minute, then try again." };
    return { error: "We could not create your account. Please try again." };
  }
  if (!res.session) return sent;
  redirect(dest);
}

const resendSchema = z.object({ email: z.email("Please enter a valid email.") });

export async function resendConfirmation(_prev: ActionState, data: FormData): Promise<ActionState> {
  const parsed = resendSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the email." };
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo: `${env().APP_URL}/auth/callback?next=%2Fonboarding` },
  });
  if (error) return { error: error.code === "over_email_send_rate_limit" ? "Please wait a minute before asking again." : "We could not resend right now. Please try again shortly." };
  return { ok: `If ${parsed.data.email} still needs confirming, a fresh link is on its way.` };
}

export async function signIn(_prev: ActionState, data: FormData): Promise<ActionState> {
  const parsed = signInSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const login = parsed.data.login;
  const email = login.includes("@") ? login : usernameEmail(login.toLowerCase());
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithPassword({ email, password: parsed.data.password });
  if (error) {
    if (error.code === "email_not_confirmed") return { error: "Please confirm your email first. Check your inbox, or resend the link from the sign-up page." };
    if (isOutage(error)) return { error: OUTAGE_MESSAGE };
    return { error: "That username/email and password do not match." };
  }
  const next = safeNext(parsed.data.next);
  const viewer = await getViewer();
  if (viewer.kind === "adult" && viewer.twoStep === "needed") redirect(`/two-step${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  if (next) redirect(next);
  redirect(viewer.kind === "adult" ? homeFor(viewer) : "/");
}

export async function signOut(): Promise<void> {
  const supabase = await supabaseServer();
  const viewer = await getViewer();
  await supabase.auth.signOut();
  redirect(viewer.kind === "kid" ? `/k/${viewer.org.slug}` : "/login");
}

const forgotSchema = z.object({ email: z.email("Please enter a valid email.") });

/** Sends a reset link. The reply is the same whether or not the account exists, so emails can't be probed. */
export async function requestPasswordReset(_prev: ActionState, data: FormData): Promise<ActionState> {
  const parsed = forgotSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const done = { ok: "If that email has a Champzz account, a reset link is on its way. Check your inbox and spam folder." };
  // Kid accounts use synthetic addresses and never reset by email.
  if (parsed.data.email.toLowerCase().endsWith(`@${env().KID_EMAIL_DOMAIN}`)) return done;
  const supabase = await supabaseServer();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${env().APP_URL}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
  });
  return done;
}

const resetSchema = z.object({
  password: z.string().min(8, "Use at least 8 characters.").max(128),
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { message: "The two passwords do not match.", path: ["confirm"] });

export async function setNewPassword(_prev: ActionState, data: FormData): Promise<ActionState> {
  const viewer = await getViewer();
  if (viewer.kind === "adult" && viewer.twoStep === "needed") redirect("/two-step?next=/reset-password");
  if (viewer.kind !== "adult") return { error: "Your reset link has expired. Ask for a new one." };
  const parsed = resetSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const supabase = await supabaseServer();
  if (await isLeaked(parsed.data.password)) return { error: LEAKED_MESSAGE };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: error.code === "same_password" ? "Choose a password you have not used here before." : "We could not change your password. Please try again." };
  redirect(homeFor(viewer));
}

const recoverSchema = z.object({
  login: z.string().trim().min(1, "Enter your username or email.").max(254),
  code: recoveryCodeSchema,
  password: z.string().min(8, "Use at least 8 characters.").max(128),
});

/** A recovery code instead of an email link: sets a new password, signs in and hands out a fresh code. */
export async function recoverWithCode(_prev: ActionState, data: FormData): Promise<ActionState> {
  const parsed = recoverSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const { login, code, password } = parsed.data;
  if (await isLeaked(password)) return { error: LEAKED_MESSAGE };
  const email = login.includes("@") ? login.toLowerCase() : usernameEmail(login.toLowerCase());
  const admin = supabaseAdmin();
  const { data: found, error: findErr } = await admin.rpc("svc_user_by_email", { p_email: email });
  if (findErr) return { error: OUTAGE_MESSAGE };
  // Kids set new pictures instead; to this form they look like an unknown name.
  const isKid = found ? (await admin.auth.admin.getUserById(found)).data.user?.app_metadata?.kind === "kid" : false;
  const user = isKid ? null : found;
  const { data: result, error } = await admin.rpc("svc_use_recovery_code", { p_user: user as string, p_code: code, p_ip: await requestIp() });
  if (error) return { error: OUTAGE_MESSAGE };
  if (result === "limited") return { error: "Too many tries. Please wait 10 minutes." };
  if (result !== "ok" || !user) return { error: "That name and recovery code do not match." };
  const { error: updErr } = await admin.auth.admin.updateUserById(user, { password });
  if (updErr) return { error: "We could not change your password. Please try again." };
  const supabase = await supabaseServer();
  await supabase.auth.signInWithPassword({ email, password });
  // Anyone else still signed in with the old password is signed out.
  await supabase.auth.signOut({ scope: "others" });
  const { data: fresh } = await admin.rpc("svc_issue_recovery_code", { p_user: user });
  return { ok: "Your new password is saved and you are signed in. Your old code is used up, so write down this new one.", value: fresh ?? undefined, valueLabel: "Your new recovery code", next: "/account" };
}
