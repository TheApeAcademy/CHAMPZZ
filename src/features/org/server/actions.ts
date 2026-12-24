"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { requireAdult, requireOrgRole } from "@/lib/auth/viewer";
import { friendlyError } from "@/lib/errors";
import { pinSchema, POLICY_VERSION, slugSchema } from "@/lib/validation";
import type { ActionState } from "@/components/ui/action-form";

const createOrgSchema = z.object({
  name: z.string().trim().min(2, "Please enter a name.").max(80),
  slug: slugSchema,
  kind: z.enum(["church", "club", "school", "other"]),
  country: z.string().regex(/^[A-Z]{2}$/),
  timezone: z.string().min(3).max(64),
  currency: z.enum(["NGN", "GBP", "USD", "EUR", "CAD"]),
});

export async function createOrganization(_prev: ActionState, data: FormData): Promise<ActionState> {
  await requireAdult("/onboarding");
  const parsed = createOrgSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const d = parsed.data;
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("create_organization", {
    p_name: d.name,
    p_slug: d.slug,
    p_kind: d.kind,
    p_country: d.country,
    p_timezone: d.timezone,
    p_currency: d.currency,
    p_faith_mode: d.kind === "church",
  });
  if (error) return { error: error.code === "23505" ? "That web address is taken. Try another." : friendlyError(error) };
  redirect(`/o/${d.slug}`);
}

const uuid = z.uuid();

export async function addClass(slug: string, _prev: ActionState, data: FormData): Promise<ActionState> {
  const { org } = await requireOrgRole(slug, ["org_admin"]);
  const parsed = z
    .object({ name: z.string().trim().min(1, "Give the class a name.").max(60), ageBand: z.enum(["little", "champ"]) })
    .safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const supabase = await supabaseServer();
  const { error } = await supabase.from("classes").insert({ organization_id: org.id, name: parsed.data.name, age_band: parsed.data.ageBand });
  if (error) return { error: friendlyError(error) };
  revalidatePath(`/o/${slug}`);
  return { ok: `Class "${parsed.data.name}" added.` };
}

export async function regenerateJoinCode(slug: string): Promise<void> {
  const { org } = await requireOrgRole(slug, ["org_admin"]);
  const supabase = await supabaseServer();
  await supabase.rpc("regenerate_join_code", { p_org: org.id });
  revalidatePath(`/o/${slug}`);
}

export async function updateRegistration(slug: string, _prev: ActionState, data: FormData): Promise<ActionState> {
  const { org } = await requireOrgRole(slug, ["org_admin"]);
  const mode = z.enum(["open", "approval"]).safeParse(data.get("mode"));
  if (!mode.success) return { error: "Pick a joining mode." };
  const paused = data.get("paused") === "on";
  const supabase = await supabaseServer();
  const { error } = await supabase
    .from("organizations")
    .update({ registration_mode: mode.data, joining_paused: paused, joining_paused_reason: paused ? "admin" : null })
    .eq("id", org.id);
  if (error) return { error: friendlyError(error) };
  revalidatePath(`/o/${slug}`);
  return { ok: "Joining settings saved." };
}

async function kidRpc(slug: string, fn: "confirm_kid" | "approve_kid", kidId: string): Promise<ActionState> {
  await requireOrgRole(slug, ["org_admin", "teacher"]);
  const id = uuid.safeParse(kidId);
  if (!id.success) return { error: "Unknown kid." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc(fn, { p_kid: id.data });
  if (error) return { error: friendlyError(error) };
  revalidatePath(`/o/${slug}`);
  return { ok: fn === "confirm_kid" ? "Confirmed." : "Approved." };
}

export async function confirmKid(slug: string, kidId: string): Promise<ActionState> {
  return kidRpc(slug, "confirm_kid", kidId);
}

export async function approveKid(slug: string, kidId: string): Promise<ActionState> {
  return kidRpc(slug, "approve_kid", kidId);
}

const admitSchema = z.object({
  firstName: z.string().trim().min(1, "Enter their first name.").max(40).regex(/^[\p{L}' -]+$/u, "Use letters only."),
  lastInitial: z.string().trim().max(1).regex(/^[A-Za-z]?$/, "Just the first letter of the surname.").default(""),
  consent: z.literal("on", { error: "Tick the box once their parent or guardian has said yes." }),
});

/** Lets in a child who used the club's code to make their own account. */
export async function admitKid(slug: string, kidId: string, _prev: ActionState, data: FormData): Promise<ActionState> {
  await requireOrgRole(slug, ["org_admin", "teacher"]);
  const p = admitSchema.safeParse(Object.fromEntries(data));
  if (!uuid.safeParse(kidId).success || !p.success) return { error: p.error?.issues[0]?.message ?? "Please try again." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("admit_kid", { p_kid: kidId, p_first_name: p.data.firstName, p_last_initial: p.data.lastInitial, p_policy_version: POLICY_VERSION });
  if (error) return { error: friendlyError(error) };
  revalidatePath(`/o/${slug}`);
  return { ok: "They're in." };
}

export async function resetKidPin(slug: string, kidId: string, _prev: ActionState, data: FormData): Promise<ActionState> {
  await requireOrgRole(slug, ["org_admin", "teacher"]);
  const id = uuid.safeParse(kidId);
  const pin = pinSchema.safeParse(data.get("pin"));
  if (!id.success || !pin.success) return { error: "Pick 4 pictures for the new PIN." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("reset_kid_pin", { p_kid: id.data, p_pin: pin.data });
  if (error) return { error: friendlyError(error) };
  return { ok: "New PIN set. Any lockout is cleared." };
}

const AWARD_ERRORS: Record<string, string> = {
  already_owned: "They already have that one. Try the other item.",
  not_awardable: "That item can only be earned, not given.",
  award_limit_reached: "That is 10 awards from you today. Try again tomorrow.",
};

/** A leader gives a kid a leader-only collectible (Bloom, Big Heart) for something only a person can see. */
export async function awardCollectible(slug: string, kidId: string, _prev: ActionState, data: FormData): Promise<ActionState> {
  await requireOrgRole(slug, ["org_admin", "teacher"]);
  const id = uuid.safeParse(kidId);
  const code = z.enum(["bloom", "heart"]).safeParse(data.get("code"));
  const note = z.string().trim().max(140, "Keep the note under 140 characters.").safeParse(data.get("note") ?? "");
  if (!id.success) return { error: "Unknown kid." };
  if (!code.success) return { error: "Pick an item to award." };
  if (!note.success) return { error: note.error.issues[0]?.message };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("award_collectible", { p_kid: id.data, p_code: code.data, p_note: note.data || undefined });
  if (error) return { error: AWARD_ERRORS[error.message] ?? friendlyError(error) };
  revalidatePath(`/o/${slug}`);
  return { ok: code.data === "bloom" ? "Bloom awarded!" : "Big Heart awarded!" };
}

export async function giveStar(slug: string, kidId: string, _prev: ActionState, data: FormData): Promise<ActionState> {
  await requireOrgRole(slug, ["org_admin", "teacher"]);
  const id = uuid.safeParse(kidId);
  const note = z.string().trim().max(140).safeParse(data.get("note") ?? "");
  if (!id.success || !note.success) return { error: "Unknown kid." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("give_star", { p_kid: id.data, p_note: note.data || undefined });
  if (error) return { error: error.message === "star_limit_reached" ? "That is 5 stars from you today. Try again tomorrow." : friendlyError(error) };
  revalidatePath(`/o/${slug}`);
  return { ok: "Star given! +10 Champ Points." };
}
