import { AdultShell } from "@/components/shell";
import { StaffNav } from "@/components/staff-nav";
import { Card } from "@/components/ui/primitives";
import { requireOrgRole } from "@/lib/auth/viewer";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata = { title: "Audit log" };

const LABELS: Record<string, string> = {
  "organization.created": "Club created", "organization.suspended": "Club paused by Champzz", "organization.unsuspended": "Club opened again by Champzz",
  "organization.grace_started": "Plan ended, extra days started", "organization.read_only": "Club became view only", "payment.applied": "Payment recorded",
  "join_code.created": "New join code made", "joining.auto_paused": "Joining paused after too many wrong codes",
  "kid.registered": "Child added by a parent", "kid.registered_home": "Child added at home", "kid.signed_up": "Child made their own account", "kid.signup_approved": "Child let in",
  "kid.approved": "Child approved", "kid.confirmed": "Child confirmed", "kid.archived": "Child archived", "kid.deleted": "Child's account deleted", "kid.grown_up_added": "Grown-up joined a child's account",
  "kid.pin_reset": "Child's pictures reset", "kid.locked_out": "Child locked out after wrong pictures", "kid.star_given": "Star given", "kid.collectible_awarded": "Collectible given",
  "team.invite": "Team invite made", "team.invite_revoked": "Team invite cancelled", "team.join": "Someone joined the team", "team.role_changed": "Team role changed", "team.removed": "Someone removed from the team",
  "upload.approved": "Picture approved", "upload.rejected": "Picture rejected", "attendance.override_checkout": "Child released without a pickup code", "account.deleted": "Adult deleted their account",
};
const plain = (a: string) => { const t = a.replace(/[._]/g, " "); return t[0]!.toUpperCase() + t.slice(1); };

export default async function AuditPage({ params }: PageProps<"/o/[org]/audit">) {
  const { org: slug } = await params;
  const { viewer, org } = await requireOrgRole(slug, ["org_admin"]);
  const supabase = await supabaseServer();
  const { data: club } = await supabase.from("organizations").select("timezone").eq("id", org.id).single();
  const when = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: club?.timezone ?? "Africa/Lagos" });
  const { data: rows } = await supabase.from("audit_log").select("id, action, at").eq("organization_id", org.id).order("at", { ascending: false }).limit(200);
  return (
    <AdultShell who={viewer.fullName || viewer.email || undefined}>
      <StaffNav slug={slug} active="audit" />
      <h1 className="font-display text-3xl font-extrabold">Audit log</h1>
      <p className="max-w-2xl text-sm text-muted">A record of sensitive actions in your club: picture resets, team changes, releases without a pickup code, photo checks, account deletions and more. It cannot be edited.</p>
      <Card>
        <ul className="flex flex-col" data-testid="audit-table">
          {(rows ?? []).map((r) => (
            <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-x-4 border-t border-line py-2.5 first:border-t-0">
              <span className="font-bold">{LABELS[r.action] ?? plain(r.action)}</span>
              <span className="text-sm text-muted">{when.format(new Date(r.at))}</span>
            </li>
          ))}
          {(rows ?? []).length === 0 ? <li className="py-2 text-muted">Nothing yet.</li> : null}
        </ul>
      </Card>
    </AdultShell>
  );
}
