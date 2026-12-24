"use server";
import { z } from "zod";
import { getViewer } from "@/lib/auth/viewer";
import { supabaseServer } from "@/lib/supabase/server";
import { MARK_COLOURS, type Mark } from "@/features/bible/marks";
import { BOOKS } from "@/features/bible/books";

const spot = { book: z.number().int().min(1).max(66), chapter: z.number().int().min(1).max(150) };
const markSchema = z.object({ ...spot, verse: z.number().int().min(0).max(176), color: z.enum(MARK_COLOURS).nullable(), saved: z.boolean(), note: z.string().trim().max(1000).nullable() });

async function kidOf(slug: string) {
  const viewer = await getViewer();
  return viewer.kind === "kid" && viewer.org.slug === slug ? viewer : null;
}

/** Saves a highlight, saved verse or note. Nothing left on the verse removes the mark. */
export async function saveMark(slug: string, input: Mark): Promise<{ ok: boolean }> {
  const viewer = await kidOf(slug), p = markSchema.safeParse(input);
  if (!viewer || !p.success || p.data.chapter > BOOKS[p.data.book - 1]!.chapters) return { ok: false };
  const m = { ...p.data, note: p.data.note || null }, supabase = await supabaseServer();
  const { error } = m.color || m.saved || m.note
    ? await supabase.from("bible_marks").upsert({ ...m, kid_id: viewer.kid.id, organization_id: viewer.org.id, updated_at: new Date().toISOString() })
    : await supabase.from("bible_marks").delete().match({ kid_id: viewer.kid.id, book: m.book, chapter: m.chapter, verse: m.verse });
  return { ok: !error };
}

/** Remembers where the child stopped reading. */
export async function savePlace(slug: string, book: number, chapter: number): Promise<void> {
  const viewer = await kidOf(slug), p = z.object(spot).safeParse({ book, chapter });
  if (!viewer || !p.success) return;
  const supabase = await supabaseServer();
  await supabase.from("bible_places").upsert({ kid_id: viewer.kid.id, organization_id: viewer.org.id, ...p.data, updated_at: new Date().toISOString() });
}
