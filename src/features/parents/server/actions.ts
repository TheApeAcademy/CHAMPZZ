"use server";
import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/auth/viewer";
import { friendlyError } from "@/lib/errors";
import { supabaseServer } from "@/lib/supabase/server";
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
