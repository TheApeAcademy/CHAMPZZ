import Link from "next/link";
import { AdultShell } from "@/components/shell";
import { StaffNav } from "@/components/staff-nav";
import { ActionForm } from "@/components/ui/action-form";
import { ClassSelect } from "@/components/class-select";
import { Card, Field, TextArea } from "@/components/ui/primitives";
import { Submit } from "@/components/ui/submit";
import { announce, removeAnnouncement } from "@/features/classlife/server/actions";
import { requireOrgRole } from "@/lib/auth/viewer";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata = { title: "Messages" };

export default async function StaffMessagesPage({ params }: PageProps<"/o/[org]/messages">) {
  const { org: slug } = await params;
  const { viewer, org } = await requireOrgRole(slug, ["org_admin", "teacher"]);
  const supabase = await supabaseServer();
  const [{ data: kids }, { data: msgs }, { data: classes }, { data: news }] = await Promise.all([
    supabase.from("kids").select("id, first_name, last_initial, confirmed_at").eq("organization_id", org.id).eq("status", "active").order("first_name"),
    supabase.from("messages").select("kid_id, body, from_staff, created_at").eq("organization_id", org.id).order("created_at", { ascending: false }).limit(500),
    supabase.from("classes").select("id, name").eq("organization_id", org.id).eq("archived", false).order("name"),
    supabase.from("announcements").select("id, title, body, created_at, classes(name)").eq("organization_id", org.id).order("created_at", { ascending: false }).limit(10),
  ]);
  const latest = new Map<string, { body: string; from_staff: boolean; created_at: string }>();
  for (const m of msgs ?? []) if (!latest.has(m.kid_id)) latest.set(m.kid_id, m);
  const sorted = [...(kids ?? [])].sort((a, b) => (latest.get(b.id)?.created_at ?? "").localeCompare(latest.get(a.id)?.created_at ?? ""));
  return (
    <AdultShell who={viewer.fullName || viewer.email || undefined}>
      <StaffNav slug={slug} active="messages" />
      <h1 className="font-display text-3xl font-extrabold">Messages</h1>
      <Card>
        <h2 className="mb-1 text-lg font-extrabold">Tell a class</h2>
        <p className="mb-3 text-sm text-muted">One way: children read it on their noticeboard and parents are told. Nobody can reply.</p>
        <ActionForm action={announce.bind(null, slug)} className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Title" name="title" required maxLength={100} />
            <ClassSelect classes={classes ?? []} />
          </div>
          <TextArea label="Message" name="body" required maxLength={1000} />
          <div><Submit>Send</Submit></div>
        </ActionForm>
        {(news ?? []).length ? (
          <ul className="mt-4 flex flex-col divide-y divide-line" data-testid="announcement-list">
            {(news ?? []).map((n) => (
              <li key={n.id} className="flex items-start justify-between gap-3 py-3">
                <span><span className="block font-extrabold">{n.title}</span><span className="block text-sm text-muted">{n.classes?.name ?? "Whole club"} · {n.body.slice(0, 90)}</span></span>
                <form action={removeAnnouncement.bind(null, slug, n.id)}><button type="submit" className="min-h-11 text-sm font-extrabold underline">Take down</button></form>
              </li>
            ))}
          </ul>
        ) : null}
      </Card>
      <h2 className="text-lg font-extrabold">Children</h2>
      <p className="text-sm text-muted">One thread per kid, visible to every teacher and admin in your club. No hidden one-to-one chats.</p>
      <Card>
        <ul className="flex flex-col divide-y divide-line" data-testid="thread-list">
          {sorted.map((k) => {
            const m = latest.get(k.id);
            return (
              <li key={k.id} className="flex flex-col gap-0.5 py-3">
                <Link href={`/o/${slug}/messages/${k.id}`} className="font-extrabold underline">{k.first_name}{k.last_initial ? ` ${k.last_initial}.` : ""}</Link>
                <span className="text-sm text-muted">{m ? `${m.from_staff ? "Staff: " : ""}${m.body.slice(0, 80)}` : "No messages yet"}</span>
              </li>
            );
          })}
        </ul>
      </Card>
    </AdultShell>
  );
}
