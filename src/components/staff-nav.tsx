import Link from "next/link";
import { getViewer } from "@/lib/auth/viewer";

// Five groups instead of one long list. On a computer the group's pages sit under the dark bar.
const GROUPS = [
  { name: "Today", admin: false, pages: [["", "Overview"], ["checkin", "Check-in"], ["classroom", "Live class"], ["talk", "Talk to Someone"], ["messages", "Messages"]] },
  { name: "Teaching", admin: false, pages: [["lessons", "Lessons"], ["assignments", "Assignments"], ["quests", "Quests"], ["verses", "Verse recordings"], ["moderation", "Photo checks"], ["certificates", "Certificates"]] },
  { name: "Games", admin: false, pages: [["quiz", "Road to Champ"], ["arena", "Arena"], ["hall", "Hall of Champs"]] },
  { name: "Club", admin: false, pages: [["posts", "Clubhouse posts"], ["events", "Events"], ["media", "Digital Bank"], ["insights", "Insights"], ["search", "Search"], ["tags", "Name tags"]] },
  { name: "Admin", admin: true, pages: [["team", "Team"], ["seasons", "Seasons"], ["settings", "Settings"], ["audit", "Audit log"]] },
] as const;

type Path = (typeof GROUPS)[number]["pages"][number][0];

// Phone tab bar from the Staff HQ design: the four things done on a Sunday, then More.
const TABS: { path: Path; label: string; icon: string }[] = [
  { path: "", label: "Home", icon: "M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z" },
  { path: "checkin", label: "Check-in", icon: "M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9" },
  { path: "talk", label: "Talk", icon: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12zM9 11h.01M12 11h.01M15 11h.01" },
  { path: "messages", label: "Messages", icon: "M4 5h16v11H8l-4 4z" },
];

export async function StaffNav({ slug, active }: { slug: string; active: Path }) {
  const viewer = await getViewer();
  const admin = viewer.kind === "adult" && viewer.memberships.some((m) => m.org.slug === slug && m.role === "org_admin");
  const groups = GROUPS.filter((g) => admin || !g.admin);
  const here = groups.find((g) => g.pages.some(([path]) => path === active)) ?? groups[0]!;
  const href = (path: string) => `/o/${slug}${path ? `/${path}` : ""}`;
  const inMore = !TABS.some((t) => t.path === active);
  return (
    <>
      <nav aria-label="Club" className="no-print hidden flex-col gap-2.5 md:flex">
        <ul className="flex gap-1 rounded-[20px] bg-ink p-1.5">
          {groups.map((g) => (
            <li key={g.name} className="flex-1">
              <Link href={href(g.pages[0][0])} aria-current={g === here ? "true" : undefined}
                className={`flex min-h-11 items-center justify-center rounded-[14px] px-4 text-[15px] font-black transition-colors ${g === here ? "bg-gold text-ink" : "text-cream hover:bg-white/10"}`}>{g.name}</Link>
            </li>
          ))}
        </ul>
        <ul className="flex flex-wrap gap-1.5">
          {here.pages.map(([path, label]) => (
            <li key={path}>
              <Link href={href(path)} aria-current={active === path ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-full border-2 px-4 text-sm font-extrabold ${active === path ? "border-ink bg-surface text-ink" : "border-transparent text-muted hover:text-ink"}`}>{label}</Link>
            </li>
          ))}
        </ul>
      </nav>

      <nav aria-label="Club menu" data-staff-tabbar="" className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink pb-safe md:hidden">
        <ul className="mx-auto grid max-w-lg grid-cols-5 gap-1 px-2 py-1.5">
          {TABS.map((t) => {
            const on = active === t.path;
            return (
              <li key={t.path}>
                <Link href={href(t.path)} aria-current={on ? "page" : undefined}
                  className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-[14px] text-[11px] font-extrabold ${on ? "bg-white/12 text-white" : "text-[#C9CBE0]"}`}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={t.icon} /></svg>
                  {t.label}
                </Link>
              </li>
            );
          })}
          <li>
            <details className="group">
              <summary className={`flex min-h-[52px] cursor-pointer list-none flex-col items-center justify-center gap-0.5 rounded-[14px] text-[11px] font-extrabold [&::-webkit-details-marker]:hidden ${inMore ? "bg-white/12 text-white" : "text-[#C9CBE0]"}`}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" /></svg>
                More
              </summary>
              <div className="fixed inset-x-0 bottom-[calc(68px+env(safe-area-inset-bottom))] max-h-[70svh] overflow-y-auto rounded-t-[28px] border-t-4 border-ink bg-cream p-4 shadow-[0_-12px_40px_rgba(11,16,38,.25)]">
                {groups.map((g) => {
                  const pages = g.pages.filter(([path]) => !TABS.some((t) => t.path === path));
                  return pages.length === 0 ? null : (
                    <div key={g.name} className="mb-4 last:mb-0">
                      <p className="mb-2 text-xs font-black uppercase tracking-[.12em] text-muted">{g.name}</p>
                      <ul className="grid grid-cols-2 gap-2">
                        {pages.map(([path, label]) => (
                          <li key={path}>
                            <Link href={href(path)} aria-current={active === path ? "page" : undefined}
                              className={`flex min-h-12 items-center rounded-[16px] px-3 text-[15px] font-extrabold ${active === path ? "bg-ink text-white" : "border border-line bg-surface text-ink"}`}>{label}</Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </details>
          </li>
        </ul>
      </nav>
    </>
  );
}
