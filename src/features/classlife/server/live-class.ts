"use server";
import { z } from "zod";
import { parseAvatar } from "@/features/kids/avatar";
import type { Mate } from "@/features/kids/town3d/link";
import { requireOrgRole } from "@/lib/auth/viewer";
import { friendlyError } from "@/lib/errors";
import { supabaseServer } from "@/lib/supabase/server";

export type StaffRoom = { open: boolean; closesAt: string | null; board: string; kids: Mate[] };
const uuid = z.uuid();

export async function staffRoom(classId: string): Promise<StaffRoom | null> {
  if (!uuid.safeParse(classId).success) return null;
  const { data, error } = await (await supabaseServer()).rpc("class_room_for_staff", { p_class: classId });
  if (error || !data) return null; const r = data as unknown as StaffRoom;
  return { ...r, kids: r.kids.map((k) => ({ ...k, avatar: parseAvatar(k.avatar) })) };
}

const doing = z.discriminatedUnion("do", [
  z.object({ do: z.literal("open") }), z.object({ do: z.literal("close") }),
  z.object({ do: z.literal("board"), text: z.string().trim().max(120, "Keep it under 120 characters so it fits on the board.") }),
  z.object({ do: z.literal("signal"), what: z.enum(["cheer", "calm", "hands"]) }),
]);

/** Everything a teacher can do to a live class. Returns what went wrong, or null. */
export async function runClass(slug: string, classId: string, what: z.infer<typeof doing>): Promise<string | null> {
  await requireOrgRole(slug, ["org_admin", "teacher"]);
  const id = uuid.safeParse(classId), d = doing.safeParse(what);
  if (!id.success) return "Choose a class first."; if (!d.success) return d.error.issues[0]?.message ?? "That did not work.";
  const db = await supabaseServer(), v = d.data;
  const { error } = v.do === "open" ? await db.rpc("open_class_room", { p_class: id.data }) : v.do === "close" ? await db.rpc("close_class_room", { p_class: id.data })
    : await db.rpc("class_room_say", { p_class: id.data, p_board: v.do === "board" ? v.text : undefined, p_signal: v.do === "signal" ? v.what : undefined });
  return error ? friendlyError(error) : null;
}
