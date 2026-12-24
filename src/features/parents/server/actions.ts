"use server";
import { revalidatePath } from "next/cache";
import { getViewer, requireAdult } from "@/lib/auth/viewer";
import { friendlyError } from "@/lib/errors";
import { supabaseServer } from "@/lib/supabase/server";
import { pinSchema } from "@/lib/validation";
import type { ActionState } from "@/components/ui/action-form";

/** Which updates this parent wants. Check-in, pickup and safeguarding are never optional. */
export async function saveFamilyUpdates(_prev: ActionState, data: FormData): Promise<ActionState> {
  const viewer = await getViewer();
  if (viewer.kind !== "adult") return { error: "Please sign in again." };
  const on = (k: string) => data.get(k) === "on", supabase = await supabaseServer();
  const { error } = await supabase.from("family_updates").upsert({ user_id: viewer.userId, reading: on("reading"), work: on("work"), news: on("news"), updated_at: new Date().toISOString() });
  if (error) return { error: friendlyError(error) };
  revalidatePath("/p");
  return { ok: "Saved." };
}

/** A parent picks 4 new pictures for their child. The database checks they are this child's grown-up. */
export async function setKidPictures(kidId: string, _prev: ActionState, data: FormData): Promise<ActionState> {
  await requireAdult(`/p/kids/${kidId}`);
  const pin = pinSchema.safeParse(data.get("pin"));
  if (!pin.success) return { error: "Pick 4 pictures." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("reset_kid_pin", { p_kid: kidId, p_pin: pin.data });
  if (error) return { error: friendlyError(error) };
  return { ok: "New pictures saved. They can sign in with them now." };
}
