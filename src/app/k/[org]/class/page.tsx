import { KidShell } from "@/features/kids/components/kid-shell";
import { ActionForm } from "@/components/ui/action-form";
import { Submit } from "@/components/ui/submit";
import { longDate } from "@/lib/time";
import { getKidSnapshot } from "@/features/kids/server/data";
import { supabaseServer } from "@/lib/supabase/server";
import { STATUS_STYLE, workStatus } from "@/features/classlife/status";
import { finishWork, submitWork } from "@/features/classlife/server/actions";
import { Empty } from "@/features/kids/components/empty";

export const metadata = { title: "My Class" };

export default async function KidClassPage({ params }: PageProps<"/k/[org]/class">) {
  const { org } = await params;
  const k = await getKidSnapshot(org, { clubOnly: "class" });
  const supabase = await supabaseServer();
  const [{ data: lessons }, { data: work }, { data: subs }, { data: drafts }, { data: news }] = await Promise.all([
    supabase.from("lessons").select("id, title, body, memory_verse, lesson_date, take_home_talk, take_home_do").order("created_at", { ascending: false }).limit(20),
    supabase.from("assignments").select("id, title, instructions, due_date, status").order("created_at", { ascending: false }).limit(20),
    supabase.from("submissions").select("assignment_id, body, grade, feedback, graded_at, completed_at").eq("kid_id", k.kidId),
    supabase.from("work_drafts").select("assignment_id, body"),
    supabase.from("announcements").select("id, title, body, created_at").order("created_at", { ascending: false }).limit(5),
  ]);
  const mine = new Map((subs ?? []).map((s) => [s.assignment_id, s]));
  const draft = new Map((drafts ?? []).map((d) => [d.assignment_id, d.body]));
  return (
    <KidShell slug={org} clubName={k.org.name} active="other" little={k.little}>
      <h1 className="font-display text-3xl font-black italic uppercase">My Class</h1>
      <p className="text-sm font-bold text-muted">{k.className ?? "Your club"}</p>
      {(news ?? []).length ? (
        <>
          <h2 className="text-xl font-extrabold">From your teacher</h2>
          <ul className="flex flex-col gap-2" data-testid="kid-announcements">
            {(news ?? []).map((n) => <li key={n.id} className="rounded-[20px] bg-[#C3DAFF] p-4 text-ink"><p className="text-lg font-extrabold">{n.title}</p><p className="whitespace-pre-wrap">{n.body}</p></li>)}
          </ul>
        </>
      ) : null}
      <h2 className="text-xl font-extrabold">Class work</h2>
      <ul className="flex flex-col gap-3" data-testid="kid-assignments">
        {(work ?? []).map((a) => {
          const s = mine.get(a.id), d = draft.get(a.id), step = workStatus(a, s, d !== undefined);
          return (
            <li key={a.id} className="flex flex-col gap-2 rounded-[20px] bg-surface p-4">
              <p className="flex items-start justify-between gap-2 text-lg font-extrabold">{a.title}<span className={`flex-none rounded-full px-3 py-1 text-sm font-black text-ink ${STATUS_STYLE[step]}`} data-testid="work-status">{step}</span></p>
              {a.instructions ? <p className="whitespace-pre-wrap text-sm">{a.instructions}</p> : null}
              {a.due_date ? <p className="text-xs font-bold text-muted">Due {longDate(a.due_date)}</p> : null}
              {s?.grade !== undefined && s?.grade !== null ? (
                <>
                  <p className="rounded-[12px] bg-gold p-3 font-extrabold text-ink" data-testid="kid-grade">Marked: {s.grade}/100{s.feedback ? ` · ${s.feedback}` : ""}</p>
                  {step === "Reviewed" ? <form action={finishWork.bind(null, org, a.id)}><Submit variant="outline">I have read it</Submit></form> : null}
                </>
              ) : a.status === "published" ? (
                <ActionForm action={submitWork.bind(null, org, a.id)} className="flex flex-col gap-2">
                  <label className="flex flex-col gap-1 text-sm font-bold">{s ? "Change your answer" : "Your answer"}
                    <textarea name="body" required maxLength={4000} rows={3} defaultValue={s?.body ?? d} className="rounded-[16px] border-2 border-ink bg-cream p-2 text-base font-normal" />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <Submit>{s ? "Update" : "Hand it in"}</Submit>
                    {s ? null : <button type="submit" name="save" value="draft" className="min-h-12 rounded-full bg-[#F3EADA] px-5 font-extrabold text-ink">Save for later</button>}
                  </div>
                </ActionForm>
              ) : <p className="text-sm text-muted">Closed.</p>}
            </li>
          );
        })}
        {(work ?? []).length === 0 ? <Empty as="li" art="school" title="No class work right now">You&apos;re all caught up.</Empty> : null}
      </ul>
      <h2 className="text-xl font-extrabold">Lessons</h2>
      <ul className="flex flex-col gap-3" data-testid="kid-lessons">
        {(lessons ?? []).map((l) => (
          <li key={l.id} className="flex flex-col gap-2 rounded-[20px] bg-surface p-4">
            <p className="font-extrabold">{l.title}</p>
            {l.lesson_date ? <p className="text-xs font-bold text-muted">{longDate(l.lesson_date)}</p> : null}
            {l.body ? <p className="whitespace-pre-wrap text-sm">{l.body}</p> : null}
            {l.memory_verse ? <p className="rounded-[12px] bg-cream p-3 text-sm font-bold">Memory verse: {l.memory_verse}</p> : null}
            {l.take_home_talk || l.take_home_do ? (
              <div className="rounded-[12px] border-2 border-dashed border-gold p-3 text-sm">
                <p className="font-extrabold">Take it home</p>
                {l.take_home_talk ? <p>Ask your family: {l.take_home_talk}</p> : null}
                {l.take_home_do ? <p>Do together: {l.take_home_do}</p> : null}
              </div>
            ) : null}
          </li>
        ))}
        {(lessons ?? []).length === 0 ? <Empty as="li" art="storytime" title="No lessons yet">Your teacher&apos;s stories will be kept here.</Empty> : null}
      </ul>
    </KidShell>
  );
}
