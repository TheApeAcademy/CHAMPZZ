import Link from "next/link";
import { KidShell } from "@/features/kids/components/kid-shell";
import { getKidSnapshot } from "@/features/kids/server/data";
import { supabaseServer } from "@/lib/supabase/server";
import { markReadingDay } from "@/features/delight/server/parity-actions";

export const metadata = { title: "Reading plans" };

export default async function ReadingPage({ params }: PageProps<"/k/[org]/reading">) {
  const { org } = await params;
  const k = await getKidSnapshot(org);
  const supabase = await supabaseServer();
  const [{ data: plans }, { data: days }, { data: done }] = await Promise.all([
    supabase.from("reading_plans").select("id, title, summary").order("created_at"),
    supabase.from("reading_plan_days").select("id, plan_id, day, reference, summary").order("day"),
    supabase.from("reading_progress").select("day_id").eq("kid_id", k.kidId).order("read_at", { ascending: false }),
  ]);
  const doneSet = new Set((done ?? []).map((d) => d.day_id));
  // the plan they are in the middle of opens by itself, or the first one
  const last = (days ?? []).find((d) => d.id === done?.[0]?.day_id)?.plan_id, current = last ?? plans?.[0]?.id;
  return (
    <KidShell slug={org} clubName={k.org.name} active="other" little={k.little}>
      <h1 className="font-display text-3xl font-black italic uppercase">Reading plans</h1>
      {!k.org.faithMode ? <p className="rounded-[20px] bg-surface p-4 font-bold">Reading plans are not switched on at your club.</p> : (
        <>
          <p className="-mt-2 text-sm text-muted">Tap Read to open today&apos;s passage. 5 Champ Points for each one, and a certificate when you finish a plan. Miss a day? Just carry on.</p>
          {(plans ?? []).map((p) => {
            const mine = (days ?? []).filter((d) => d.plan_id === p.id);
            const n = mine.filter((d) => doneSet.has(d.id)).length;
            return (
              <details key={p.id} open={p.id === current} name="plan" className="group rounded-[20px] bg-surface p-4" data-testid={`plan-${p.title}`}>
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
                  <span className="flex-1"><span className="block text-lg font-extrabold">{p.title} <span className="text-sm font-bold text-muted">({n} of {mine.length})</span></span><span className="block text-sm">{p.summary}</span></span>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none group-open:rotate-180"><path d="M6 9l6 6 6-6" /></svg>
                </summary>
                <ol className="mt-3 flex flex-col gap-2">
                  {mine.map((d) => (
                    <li key={d.id} className={`flex items-center gap-3 rounded-[14px] p-3 ${doneSet.has(d.id) ? "bg-[#E8F5EE]" : "bg-cream"}`}>
                      <span className="flex-1"><strong>Day {d.day}: {d.reference}</strong><span className="block text-sm">{d.summary}</span></span>
                      {doneSet.has(d.id) ? <Link href={`/k/${org}/bible?day=${d.id}`} className="inline-flex min-h-11 items-center text-sm font-extrabold underline">Read again</Link> : (
                        <span className="flex flex-none flex-col items-center">
                          <Link href={`/k/${org}/bible?day=${d.id}`} aria-label={`Read ${d.reference}`} className="grid min-h-11 place-items-center rounded-full bg-brand px-5 text-sm font-extrabold text-white">Read</Link>
                          <form action={markReadingDay.bind(null, org, d.id)}><button type="submit" className="min-h-11 text-sm font-extrabold underline">I read it</button></form>
                        </span>
                      )}
                    </li>
                  ))}
                </ol>
              </details>
            );
          })}
        </>
      )}
    </KidShell>
  );
}
