import Link from "next/link";
import { signOut } from "@/features/auth/server/actions";
import { Bell } from "@/features/notifications/components/bell";
import { ChampAvatar } from "@/features/kids/components/champ-avatar";
import { VillageMap, villageSpots } from "@/features/kids/components/village-map";
import { getKidSnapshot } from "@/features/kids/server/data";
import { getViewer } from "@/lib/auth/viewer";

export const metadata = { title: "Champ Town" };

const ART = "/art";

const glass = "bg-[rgba(11,16,38,.74)] border-[1.5px] border-[rgba(255,248,236,.18)] backdrop-blur-[14px] text-cream";

export default async function KidHomePage({ params }: PageProps<"/k/[org]/home">) {
  const { org } = await params;
  const k = await getKidSnapshot(org, { recordVisit: true });
  const viewer = await getViewer();
  const span = k.next ? k.next.min_points - k.level.min_points : 1;
  const pct = k.next ? Math.max(2, Math.round(((k.points - k.level.min_points) / span) * 100)) : 100;
  const spots = villageSpots(k.org.faithMode, k.home);
  const dock = [
    ...spots.map((s) => ({ key: s.key, label: s.key === "games" ? "Games: The Arena" : s.label, path: s.path, img: s.image })),
    ...(spots.some((s) => s.key === "trophies") ? [] : [{ key: "trophies", label: "Trophies", path: "trophies", img: `${ART}/trophy.webp` }]),
  ];

  return (
    <div data-mode={k.little ? "little" : "champ"} className="relative min-h-[100svh] overflow-x-clip bg-ink text-ink">
      <header className="fixed inset-x-0 top-0 z-50 flex items-start justify-between gap-2 px-[clamp(10px,2.5vw,28px)] pt-[max(12px,env(safe-area-inset-top))]">
        <Link href={`/k/${org}/my-champ`} className={`flex min-w-0 flex-1 items-center gap-2 rounded-[22px] py-1.5 pl-1.5 pr-3 ${glass} max-w-[260px]`}>
          <span className="flex-none overflow-hidden rounded-[14px] border-[2.5px] border-cream bg-gold"><ChampAvatar a={k.avatar} level={k.level.sort} size={40} /></span>
          <span className="min-w-0">
            <span className="block truncate font-display text-[16px] font-black uppercase italic leading-tight [font-stretch:72%]" data-testid="kid-greeting">Hi, {k.firstName}!</span>
            <span className="block truncate text-xs font-bold text-[#C9CBE0]"><span data-testid="kid-level">{k.level.name}</span>{k.className ? ` · ${k.className}` : ""}</span>
            <span className="mt-1.5 block h-1.5 w-full max-w-[140px] overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to next level">
              <span className="block h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
            </span>
          </span>
        </Link>
        <div className="flex flex-none flex-wrap items-center justify-end gap-1.5">
          <span className={`inline-flex min-h-10 items-center gap-1 rounded-full px-2.5 text-[15px] font-black !text-gold ${glass} !border-[rgba(242,179,61,.45)]`}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" aria-hidden="true"><path d="M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" /></svg><span data-testid="kid-points">{k.points}<span className="sr-only"> Champ Points</span></span>
          </span>
          <span className={`hidden min-h-10 items-center gap-1.5 rounded-full px-3 text-[15px] font-black !text-[#FF8A6E] min-[400px]:inline-flex ${glass} !border-[rgba(255,90,60,.5)]`} aria-label={`${k.streak} day Fire Streak`}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-3-1-5 0-8z" /></svg><span data-testid="kid-streak">{k.streak}</span>
          </span>
          {viewer.kind === "kid" ? <Bell userId={viewer.userId} href={`/k/${org}/alerts`} className={`!min-h-10 !min-w-10 rounded-full ${glass}`} /> : null}
          <form action={signOut}>
            <button type="submit" aria-label="Sign out" title="Sign out" className={`grid h-10 w-10 place-items-center rounded-full text-[#C9CBE0] ${glass}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
            </button>
          </form>
        </div>
      </header>

      {/* A full page load on purpose: the town is heavy and frees its memory when it is left. */}
      <a href={`/k/${org}/town`} data-testid="open-town" className="fixed right-3 top-[84px] z-[70] inline-flex min-h-12 items-center gap-2 whitespace-nowrap rounded-full border-[2.5px] border-ink bg-gold pl-3 pr-4 text-[15px] font-black text-ink shadow-[0_4px_0_var(--ink)] active:translate-y-[3px] active:shadow-[0_1px_0_var(--ink)]">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 2l9 5v10l-9 5-9-5V7z" /><path d="M12 22V12M21 7l-9 5-9-5" /></svg>Walk in 3D
      </a>

      <main className="relative z-10 pb-[calc(110px+env(safe-area-inset-bottom))]">
        <h1 className="sr-only">Champ Town</h1>
        <VillageMap faith={k.org.faithMode} slug={org} spots={spots} avatar={<ChampAvatar a={k.avatar} level={k.level.sort} size={48} />} />

      </main>

      <nav aria-label="Champ Town" className="cz-scroll-x fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-1/2 z-50 flex max-w-[calc(100vw-20px)] -translate-x-1/2 gap-1 rounded-[28px] border-[1.5px] border-[rgba(255,248,236,.16)] bg-[rgba(11,16,38,.82)] p-[7px] shadow-[0_20px_50px_-14px_rgba(0,0,0,.7)] backdrop-blur-[18px]">
        <Link href={`/k/${org}/home`} aria-label="Home" aria-current="page" className="grid h-[60px] w-[60px] flex-none place-items-center rounded-[20px] border-[1.5px] border-gold bg-gold/20 text-gold">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" aria-hidden="true"><path d="M3 11 12 4l9 7v9H3z" /></svg>
        </Link>
        {dock.map((d) => (
          <Link key={d.key} href={`/k/${org}/${d.path}`} aria-label={d.key === "trophies" ? `Trophies (${k.trophies})` : d.label} title={d.label}
            className="relative h-[60px] w-[60px] flex-none rounded-[20px] border-[1.5px] border-white/10 bg-white/[.06] p-1.5 transition-transform duration-300 hover:-translate-y-1.5 hover:scale-105">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={d.img} alt="" className="h-full w-full object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,.4)]" loading="lazy" />
            {d.key === "trophies" ? <span className="absolute right-0.5 top-0.5 min-w-5 rounded-full border-2 border-ink bg-gold px-1 text-center text-xs font-black leading-5 text-ink" data-testid="kid-trophies">{k.trophies}</span> : null}
          </Link>
        ))}
        <Link href={`/k/${org}/extras`} aria-label="Extras: more rooms" title="Extras"
          className="flex h-[60px] w-[60px] flex-none flex-col items-center justify-center gap-0.5 rounded-[20px] border-[1.5px] border-gold/60 bg-gold/15 text-gold transition-transform duration-300 hover:-translate-y-1.5 hover:scale-105" data-testid="dock-extras">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></svg>
          <span className="text-[10px] font-black uppercase">Extras</span>
        </Link>
      </nav>
    </div>
  );
}
