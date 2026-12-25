"use server";
import { z } from "zod";
import { parseAvatar } from "@/features/kids/avatar";
import { getHouse } from "@/features/kids/server/house";
import type { Act, Build, ClassRoom, Post } from "@/features/kids/town3d/link";
import { supabaseServer } from "@/lib/supabase/server";

// The database works out who is asking and which class is theirs, so there is
// nothing here for a caller to choose.

const act = z.enum(["wave", "clap", "hand", "down"]).optional();

/** The signed-in kid's own class. here: they are standing in the room, so classmates may see them. */
export async function getClassRoom(here: boolean, did?: Act): Promise<ClassRoom | null> {
  const a = act.safeParse(did); if (!a.success) return null;
  const { data, error } = await (await supabaseServer()).rpc("my_class_room", { p_here: here === true, p_act: a.data });
  if (error || !data) return null; const r = data as unknown as ClassRoom;
  return { ...r, kids: r.kids.map((k) => ({ ...k, avatar: parseAvatar(k.avatar) })) };
}

/** How far the shared building has got, after putting up one more plank if help is true. */
export async function getTownBuild(help: boolean): Promise<Build | null> {
  const { data, error } = await (await supabaseServer()).rpc("town_build", { p_help: help === true });
  return error || !data ? null : (data as unknown as Build);
}

/** Homework to put in the letterbox, and the teacher's latest news for the board in the square. */
export async function getPost(slug: string): Promise<Post | null> {
  const h = await getHouse(slug); if (!h) return null;
  return {
    letters: h.notices.filter((n) => n.kind === "work").map((n) => ({ id: n.id, title: n.title, body: n.body ?? "", path: n.path })),
    news: h.notices.filter((n) => n.kind === "class").slice(0, 2).map((n) => ({ title: n.title, body: n.body ?? "" })),
  };
}
