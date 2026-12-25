import { AdultShell } from "@/components/shell";
import { StaffNav } from "@/components/staff-nav";
import { ActionForm } from "@/components/ui/action-form";
import { Card, Field, Select } from "@/components/ui/primitives";
import { PasswordField } from "@/components/ui/password-field";
import { deleteClub } from "@/features/account/server/actions";
import { Submit } from "@/components/ui/submit";
import { requireOrgRole } from "@/lib/auth/viewer";
import { supabaseServer } from "@/lib/supabase/server";
import { logoUrl } from "@/lib/branding";
import { setTalkLead } from "@/features/safeguarding/server/actions";
import { updateClubSettings, uploadLogo } from "@/features/admin/server/actions";

export const metadata = { title: "Club settings" };

const ZONES = Intl.supportedValuesOf("timeZone");

export default async function SettingsPage({ params }: PageProps<"/o/[org]/settings">) {
  const { org: slug } = await params;
  const { viewer, org } = await requireOrgRole(slug, ["org_admin"]);
  const supabase = await supabaseServer();
  const [{ data: o }, { data: b }] = await Promise.all([
    supabase.from("organizations").select("name, timezone, faith_mode").eq("id", org.id).single(),
    supabase.from("org_branding").select("tagline, motto, primary_color, logo_path, city, listed").eq("organization_id", org.id).maybeSingle(),
  ]);
  const [{ data: team }, { data: lead }] = await Promise.all([
    supabase.from("memberships").select("user_id, role").eq("organization_id", org.id).eq("status", "active").in("role", ["org_admin", "teacher"]),
    supabase.rpc("my_talk_lead", { p_org: org.id }),
  ]);
  const { data: people } = await supabase.from("profiles").select("id, full_name").in("id", [...new Set((team ?? []).map((m) => m.user_id))]).order("full_name");
  const logo = logoUrl(b?.logo_path);
  return (
    <AdultShell who={viewer.fullName || viewer.email || undefined}>
      <StaffNav slug={slug} active="settings" />
      <h1 className="font-display text-3xl font-extrabold">Club settings</h1>
      <Card>
        <ActionForm action={updateClubSettings.bind(null, slug)} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Club name" name="name" required minLength={2} maxLength={80} defaultValue={o?.name} />
          <Select label="Time zone" name="timezone" defaultValue={o?.timezone ?? "Africa/Lagos"}>
            {ZONES.map((z) => <option key={z} value={z}>{z.replace(/_/g, " ")}</option>)}
          </Select>
          <Field label="Tagline (shown on your Clubhouse page)" name="tagline" maxLength={140} defaultValue={b?.tagline ?? ""} />
          <label className="flex flex-col gap-1.5 text-sm font-bold sm:col-span-2">Club motto or song (shown on your Clubhouse and to kids)
            <textarea name="motto" maxLength={400} rows={3} defaultValue={b?.motto ?? ""} className="rounded-[16px] border-2 border-ink bg-surface p-3 text-base font-normal" />
          </label>
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" name="useColor" defaultChecked={Boolean(b?.primary_color)} className="h-5 w-5" /> Use a club colour</label>
            <label className="flex flex-col gap-1.5 text-sm font-bold">Colour
              <input type="color" name="color" defaultValue={b?.primary_color ?? "#2F5BFF"} className="h-11 w-20 rounded-[16px] border-2 border-ink bg-surface" />
            </label>
          </div>
          <label className="flex items-start gap-2 text-sm font-bold">
            <input type="checkbox" name="faith" defaultChecked={o?.faith_mode} className="mt-0.5 h-5 w-5" />
            <span>Faith mode<span className="block font-normal text-muted">On for churches and ministries: memory verses, Faith Quest and Bible games. Off for clubs and schools.</span></span>
          </label>
          <Field label="City (shown in the club directory)" name="city" maxLength={60} defaultValue={b?.city ?? ""} />
          <label className="flex items-start gap-2 text-sm font-bold">
            <input type="checkbox" name="listed" defaultChecked={b?.listed} className="mt-0.5 h-5 w-5" data-testid="listed" />
            <span>Public club<span className="block font-normal text-muted">On: your club is in the directory, anyone can read your news and follow you, and teachers can ask to join. Off (private): hidden from the directory and your news stays inside the club. Either way, kids&apos; names and pictures are never public, and children join only with your join code.</span></span>
          </label>
          <div className="sm:col-span-2"><Submit>Save settings</Submit></div>
        </ActionForm>
      </Card>
      <Card>
        <h2 id="talk-lead" className="mb-1 text-lg font-extrabold">Who reads Talk to Someone</h2>
        <p className="mb-3 max-w-2xl text-sm text-muted">Pick one adult who will read every message from a child who is worried, and check for new ones every day. Children see this person&apos;s name before they write. Org Admins and the child&apos;s own teacher can read them too.</p>
        <ActionForm action={setTalkLead.bind(null, slug)} className="flex max-w-md flex-col gap-3">
          <Select label="Named adult" name="user" required defaultValue={lead?.[0]?.user_id ?? ""}>
            <option value="" disabled>Pick someone</option>
            {(people ?? []).map((p) => <option key={p.id} value={p.id}>{p.full_name || "No name yet"}</option>)}
          </Select>
          <div><Submit>Save</Submit></div>
        </ActionForm>
      </Card>
      <Card>
        <h2 className="mb-3 text-lg font-extrabold">Logo</h2>
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="Your club logo" data-testid="club-logo" className="mb-3 h-20 w-auto max-w-56 rounded-[12px] border border-line bg-cream object-contain p-2" />
        ) : <p className="mb-3 text-sm text-muted">No logo yet.</p>}
        <ActionForm action={uploadLogo.bind(null, slug)} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5 text-sm font-bold">PNG, JPG or WebP, up to 512 KB
            <input type="file" name="logo" accept="image/png,image/jpeg,image/webp" required className="text-base font-normal" />
          </label>
          <div><Submit variant="outline">Upload logo</Submit></div>
        </ActionForm>
      </Card>
      <Card>
        <h2 className="mb-1 text-lg font-extrabold">Close this club</h2>
        <p className="mb-3 max-w-2xl text-sm text-muted">This deletes the club and every child&apos;s account in it: points, work, pictures, messages and attendance, straight away and for good. <a className="font-bold underline" href={`/o/${slug}/insights`}>Download what you need</a> first. Grown-ups keep their own accounts.</p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-extrabold text-danger underline">I want to close this club</summary>
          <ActionForm action={deleteClub.bind(null, slug)} className="flex max-w-md flex-col gap-3 pt-2">
            <Field label={`Type "${org.name}" to confirm`} name="name" autoComplete="off" required />
            <PasswordField label="Your password" name="password" autoComplete="current-password" required />
            <div><Submit variant="danger">Delete the club for good</Submit></div>
          </ActionForm>
        </details>
      </Card>
    </AdultShell>
  );
}
