import Link from "next/link";
import { notFound } from "next/navigation";
import { AdultShell } from "@/components/shell";
import { ActionForm } from "@/components/ui/action-form";
import { Card, Field } from "@/components/ui/primitives";
import { Submit } from "@/components/ui/submit";
import { deleteKid } from "@/features/account/server/actions";
import { setKidPictures } from "@/features/parents/server/actions";
import { PicturePin } from "@/features/kids/components/picture-pin";
import { requireAdult } from "@/lib/auth/viewer";
import { supabaseServer } from "@/lib/supabase/server";
import { ChampAvatar } from "@/features/kids/components/champ-avatar";
import { parseAvatar } from "@/features/kids/avatar";
import { longDate } from "@/lib/time";
import { getWeekReport } from "@/features/parents/server/data";
import { signedUploadUrls } from "@/lib/uploads";
import { STATUS_STYLE, workStatus } from "@/features/classlife/status";

export const metadata = { title: "Progress" };

export default async function KidProgressPage({ params }: PageProps<"/p/kids/[id]">) {
  const { id } = await params;
  const viewer = await requireAdult(`/p/kids/${id}`);
  const r = await getWeekReport(id);
  const supabase = await supabaseServer();
  // the parent must be this child's guardian (staff use the club workspace instead)
  const { data: link } = await supabase.from("guardians").select("kid_id").eq("kid_id", id).eq("user_id", viewer.userId).maybeSingle();
  if (!link) notFound();
  const [{ data: kid }, { data: badges }, { data: certs }, { data: work }, { data: visits }] = await Promise.all([
    supabase.from("kids").select("avatar, username").eq("id", id).single(),
    supabase.from("kid_badges").select("earned_at, badges!inner(name)").eq("kid_id", id).order("earned_at", { ascending: false }),
    supabase.from("certificates").select("id, title, issued_at").eq("kid_id", id).order("issued_at", { ascending: false }),
    supabase.from("submissions").select("assignment_id, grade, feedback, graded_at, completed_at").eq("kid_id", id).order("submitted_at", { ascending: false }).limit(100),
    supabase.from("attendance").select("day, checked_in_at, checked_out_at").eq("kid_id", id).order("day", { ascending: false }).limit(10),
  ]);
  const { data: stuff } = await supabase.from("kid_uploads").select("id, path, caption").eq("kid_id", id).eq("status", "approved").order("created_at", { ascending: false }).limit(12);
  const [{ data: set }, { data: read }] = await Promise.all([
    supabase.from("kids").select("class_id, organization_id").eq("id", id).single().then(async ({ data: k }) => k ? supabase.from("assignments").select("id, title, due_date, status").eq("organization_id", k.organization_id).or(k.class_id ? `class_id.is.null,class_id.eq.${k.class_id}` : "class_id.is.null").in("status", ["published", "closed"]).order("created_at", { ascending: false }).limit(12) : { data: null }),
    supabase.from("reading_progress").select("read_at, reading_plan_days!inner(id, reference, day, reading_plans!inner(title))").eq("kid_id", id).order("read_at", { ascending: false }).limit(8),
  ]);
  const handed = new Map((work ?? []).map((w) => [w.assignment_id, w]));
  const stuffUrls = await signedUploadUrls((stuff ?? []).map((s) => s.path));
  const name = `${r.kid.first_name}${r.kid.last_initial ? ` ${r.kid.last_initial}.` : ""}`;
  return (
    <AdultShell who={viewer.fullName || viewer.email || undefined}>
      <Link href="/p" className="min-h-11 py-2.5 text-sm font-extrabold underline">Back to my kids</Link>
      <section className="flex flex-wrap items-center gap-4">
        <ChampAvatar a={parseAvatar(kid?.avatar)} size={84} />
        <div>
          <h1 className="font-display text-3xl font-extrabold" data-testid="progress-name">{name}</h1>
          <p className="text-muted">{r.club.name}{r.kid.class ? ` · ${r.kid.class}` : ""} · {kid?.username}</p>
        </div>
        <Link href={`/p/kids/${id}/report`} className="ml-auto min-h-11 rounded-full bg-brand px-5 py-2.5 font-extrabold text-white">This week&apos;s report</Link>
      </section>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Level", r.level, "progress-level"], ["Champ Points", r.points_total.toLocaleString("en-GB"), "progress-points"],
          ["Fire Streak", `${r.streak_current ?? 0} (best ${r.streak_best ?? 0})`, "progress-streak"], ["Trophies", String(badges?.length ?? 0), "progress-trophies"]].map(([l, v, t]) => (
          <div key={t} className="rounded-[16px] border border-line bg-surface p-4">
            <p className="text-sm font-bold text-muted">{l}</p>
            <p className="font-display text-2xl font-extrabold" data-testid={t}>{v}</p>
          </div>
        ))}
      </div>
      {r.next_level && r.points_to_next !== null ? (
        <div>
          <p className="mb-1 text-sm font-bold">{r.points_to_next} Champ Points to {r.next_level}</p>
          <div className="h-3 overflow-hidden rounded-full bg-line" role="progressbar" aria-label={`Progress to ${r.next_level}`}
            aria-valuemin={0} aria-valuemax={r.points_total + r.points_to_next} aria-valuenow={r.points_total}>
            <div className="h-full rounded-full bg-gold" style={{ width: `${Math.round((r.points_total / (r.points_total + r.points_to_next)) * 100)}%` }} />
          </div>
        </div>
      ) : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <h2 className="mb-2 text-lg font-extrabold">Trophies</h2>
          <ul className="flex flex-wrap gap-2">
            {(badges ?? []).map((b) => <li key={b.badges.name} className="rounded-full bg-gold px-3 py-1 text-sm font-extrabold text-ink">{b.badges.name}</li>)}
            {(badges ?? []).length === 0 ? <li className="text-sm text-muted">None yet.</li> : null}
          </ul>
          {(certs ?? []).length > 0 ? (
            <>
              <h3 className="mt-4 mb-2 font-extrabold">Certificates</h3>
              <ul className="flex flex-col gap-1">
                {(certs ?? []).map((c) => <li key={c.id}><Link className="font-bold underline" href={`/p/certificates/${c.id}`}>{c.title}</Link></li>)}
              </ul>
            </>
          ) : null}
        </Card>
        <Card>
          <h2 className="mb-2 text-lg font-extrabold">Class work</h2>
          <ul className="flex flex-col gap-2" data-testid="progress-work">
            {(set ?? []).map((a) => {
              const w = handed.get(a.id), step = workStatus(a, w);
              return (
                <li key={a.id} className="flex items-start justify-between gap-2 text-sm">
                  <span><strong>{a.title}</strong>{w && w.grade !== null ? `: ${w.grade}/100` : a.due_date ? `, due ${longDate(a.due_date)}` : ""}{w?.feedback ? `. "${w.feedback}"` : ""}</span>
                  <span className={`flex-none rounded-full px-2.5 py-0.5 text-xs font-extrabold text-ink ${STATUS_STYLE[step]}`}>{step === "New" ? "To do" : step}</span>
                </li>
              );
            })}
            {(set ?? []).length === 0 ? <li className="text-sm text-muted">No class work yet.</li> : null}
          </ul>
        </Card>
        {(read ?? []).length ? (
          <Card>
            <h2 className="mb-1 text-lg font-extrabold">Bible reading</h2>
            <p className="mb-2 text-sm text-muted">Their notes and highlights stay private to them.</p>
            <ul className="flex flex-col gap-1 text-sm" data-testid="progress-reading">
              {(read ?? []).map((x) => <li key={x.reading_plan_days.id}><strong>{x.reading_plan_days.reference}</strong> · {x.reading_plan_days.reading_plans.title}, day {x.reading_plan_days.day}</li>)}
            </ul>
          </Card>
        ) : null}
        <Card>
          <h2 className="mb-2 text-lg font-extrabold">Recent visits</h2>
          <ul className="flex flex-col gap-1 text-sm" data-testid="progress-visits">
            {(visits ?? []).map((v) => (
              <li key={v.day}>{v.day}: in {new Date(v.checked_in_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}{v.checked_out_at ? `, collected ${new Date(v.checked_out_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : ""}</li>
            ))}
            {(visits ?? []).length === 0 ? <li className="text-muted">No check-ins yet.</li> : null}
          </ul>
        </Card>
      </div>
      {(stuff ?? []).length > 0 ? (
        <Card>
          <h2 className="mb-2 text-lg font-extrabold">My Stuff</h2>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6" data-testid="parent-stuff">
            {(stuff ?? []).map((s) => stuffUrls.get(s.path) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <li key={s.id}><img src={stuffUrls.get(s.path)} alt={s.caption ?? "A picture"} className="aspect-square w-full rounded-[10px] object-cover" /></li>
            ) : null)}
          </ul>
        </Card>
      ) : null}
      <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
        <Card>
          <h2 className="mb-1 text-lg font-extrabold">New pictures</h2>
          <p className="mb-3 text-sm text-muted">Forgotten the 4 secret pictures? Choose new ones together.</p>
          <details>
            <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-extrabold underline">Set new pictures</summary>
            <ActionForm action={setKidPictures.bind(null, id)} className="flex flex-col gap-3 pt-2"><PicturePin /><div><Submit variant="outline">Save new pictures</Submit></div></ActionForm>
          </details>
        </Card>
        <Card>
          <h2 className="mb-1 text-lg font-extrabold">Delete this account</h2>
          <p className="mb-3 text-sm text-muted">Removes {r.kid.first_name}&apos;s sign-in, points, work, notes and pictures for good. If a club looks after a safeguarding record, the club keeps that record.</p>
          <details>
            <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-extrabold text-danger underline">Delete {r.kid.first_name}&apos;s account</summary>
            <ActionForm action={deleteKid.bind(null, id, kid?.username ?? "", "/p")} className="flex flex-col gap-3 pt-2">
              <Field label={`Type ${kid?.username} to confirm`} name="username" autoComplete="off" autoCapitalize="none" required />
              <div><Submit variant="danger">Delete for good</Submit></div>
            </ActionForm>
          </details>
        </Card>
      </div>
    </AdultShell>
  );
}
