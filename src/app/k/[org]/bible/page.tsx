import Link from "next/link";
import { z } from "zod";
import { KidShell } from "@/features/kids/components/kid-shell";
import { getKidSnapshot } from "@/features/kids/server/data";
import { supabaseServer } from "@/lib/supabase/server";
import { BibleReader } from "@/features/bible/components/reader";
import { BOOKS, parseRef, type Ref } from "@/features/bible/books";
import type { Mark } from "@/features/bible/marks";
import { markReadingDay } from "@/features/delight/server/parity-actions";
import { Submit } from "@/components/ui/submit";

export const metadata = { title: "Bible" };

/** The Bible Centre. ?ref= opens a passage; ?day= is today's step of a reading plan. */
export default async function BiblePage({ params, searchParams }: PageProps<"/k/[org]/bible">) {
  const { org } = await params, q = await searchParams;
  const k = await getKidSnapshot(org);
  if (!k.org.faithMode) return (
    <KidShell slug={org} clubName={k.org.name} active="other" little={k.little}>
      <h1 className="font-display text-3xl font-black italic uppercase">Bible</h1>
      <p className="rounded-[20px] bg-surface p-4 font-bold">The Bible is not switched on at your club.</p>
    </KidShell>
  );
  const supabase = await supabaseServer(), dayId = z.uuid().safeParse(q.day);
  const [{ data: marks }, { data: place }, { data: day }, { data: done }, { data: acct }] = await Promise.all([
    supabase.from("bible_marks").select("book, chapter, verse, color, saved, note").eq("kid_id", k.kidId).limit(1000),
    supabase.from("bible_places").select("book, chapter").eq("kid_id", k.kidId).maybeSingle(),
    dayId.success ? supabase.from("reading_plan_days").select("id, day, reference, summary, reading_plans!inner(title)").eq("id", dayId.data).maybeSingle() : { data: null },
    dayId.success ? supabase.from("reading_progress").select("day_id").eq("kid_id", k.kidId).eq("day_id", dayId.data).maybeSingle() : { data: null },
    supabase.rpc("my_account"),
  ]);
  const asked = typeof q.ref === "string" ? parseRef(q.ref) : null;
  const start: Ref = (day ? parseRef(day.reference) : null) ?? asked ?? (place ? { book: place.book - 1, chapter: place.chapter } : { book: BOOKS.findIndex((b) => b.code === "MRK"), chapter: 1 });
  return (
    <KidShell slug={org} clubName={k.org.name} active="other" little={k.little}>
      <div className="flex items-center gap-3">
        <h1 className="mr-auto font-display text-3xl font-black italic uppercase">Bible</h1>
        <Link href={`/k/${org}/reading`} className="inline-flex min-h-11 items-center font-extrabold underline">Reading plans</Link>
      </div>
      {day ? <p className="-mt-2 font-bold"><span className="text-muted">{day.reading_plans.title}, day {day.day}.</span> {day.summary}</p> : null}
      <BibleReader key={day?.id ?? "free"} slug={org} start={start} marks={(marks ?? []) as Mark[]} mine={q.open === "mine"} canNote={!acct?.[0]?.needs_grown_up}>
        {day ? (done ? <p className="rounded-[20px] bg-[#D9F5E6] p-4 text-lg font-black" data-testid="reading-done">You finished this reading. <Link className="underline" href={`/k/${org}/reading`}>Back to my plan</Link></p> : (
          <form action={markReadingDay.bind(null, org, day.id)} className="flex flex-col gap-2 rounded-[20px] bg-surface p-4">
            <p className="font-extrabold">Read {day.reference}? Well done.</p>
            <Submit variant="gold" size="lg">I finished reading</Submit>
          </form>
        )) : null}
      </BibleReader>
    </KidShell>
  );
}
