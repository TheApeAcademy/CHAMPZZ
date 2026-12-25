"use server";
import { getViewer } from "@/lib/auth/viewer";
import { supabaseServer } from "@/lib/supabase/server";
import { readSave, type TownSave } from "@/features/kids/town3d/save";

/** The signed-in kid's own town. Null means nothing is saved yet. */
export async function getMyTown(slug: string): Promise<TownSave | null> {
  const viewer = await getViewer();
  if (viewer.kind !== "kid" || viewer.org.slug !== slug) return null;
  const { data } = await (await supabaseServer()).from("kid_towns").select("state").eq("kid_id", viewer.kid.id).maybeSingle();
  return data ? readSave(data.state) : null;
}

/** "later" means a grown-up has not said yes yet, so nothing was stored. */
export async function saveMyTown(slug: string, state: unknown): Promise<"saved" | "later" | "failed"> {
  const viewer = await getViewer(), save = readSave(state);
  if (viewer.kind !== "kid" || viewer.org.slug !== slug || !save) return "failed";
  const { data, error } = await (await supabaseServer()).rpc("save_my_town", { p_state: save });
  return error ? "failed" : data ? "saved" : "later";
}
