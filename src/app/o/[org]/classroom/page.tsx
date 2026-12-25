import Link from "next/link";
import { AdultShell } from "@/components/shell";
import { StaffNav } from "@/components/staff-nav";
import { Card } from "@/components/ui/primitives";
import { LiveClass } from "@/features/classlife/components/live-class";
import { staffRoom } from "@/features/classlife/server/live-class";
import { requireOrgRole } from "@/lib/auth/viewer";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata = { title: "Live class" };

/** Where a teacher opens My Class in Champ Town and runs it while the children are there. */
export default async function ClassroomPage({ params, searchParams }: PageProps<"/o/[org]/classroom">) {
  const { org: slug } = await params, { class: wanted } = await searchParams, { viewer, org } = await requireOrgRole(slug, ["org_admin", "teacher"]);
  const { data: classes } = await (await supabaseServer()).from("classes").select("id, name").eq("organization_id", org.id).eq("archived", false).order("name");
  const cls = classes?.find((c) => c.id === wanted) ?? classes?.[0], room = cls ? await staffRoom(cls.id) : null;
  return (
    <AdultShell who={viewer.fullName || viewer.email || undefined}>
      <StaffNav slug={slug} active="classroom" />
      <h1 className="font-display text-3xl font-extrabold">Live class</h1>
      <p className="max-w-2xl text-sm text-muted">Open the classroom and your children can sit together in My Class in Champ Town. They can wave, clap and put a hand up. They cannot type or talk to each other, and only children in this class can come in. It closes by itself after two hours.</p>
      {(classes ?? []).length > 1 ? (
        <nav aria-label="Class" className="flex flex-wrap gap-2">
          {classes!.map((c) => <Link key={c.id} href={`/o/${slug}/classroom?class=${c.id}`} aria-current={c.id === cls?.id ? "page" : undefined} className={`min-h-11 rounded-full px-4 py-2.5 text-sm font-extrabold ${c.id === cls?.id ? "bg-brand text-white" : "bg-surface"}`}>{c.name}</Link>)}
        </nav>
      ) : null}
      {!cls ? <Card><p className="font-bold">You need a class first.</p><p className="mt-1 text-sm text-muted">A club admin can add one in Settings, then put children in it.</p></Card>
        : !room ? <Card><p className="font-bold">The classroom did not load. Refresh the page to try again.</p></Card>
        : <LiveClass key={cls.id} slug={slug} classId={cls.id} name={cls.name} first={room} />}
    </AdultShell>
  );
}
