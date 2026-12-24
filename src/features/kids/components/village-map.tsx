import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Champ Town from above: one picture of the same town kids walk around in 3D
 * (tools/town/art.py renders it and prints these boxes). Each building is a
 * real link. x/y/w/h is the building's box on the picture, in percent.
 */
export type VillageSpot = { key: string; label: string; path: string; image: string; x: number; y: number; w: number; h: number; locked?: boolean };

const ART = "/art";

export function villageSpots(faith: boolean, home: boolean): VillageSpot[] {
  const all: VillageSpot[] = [
    { key: "class", label: "My Class", path: "class", image: `${ART}/school.webp`, x: 25.4, y: 20.4, w: 17.9, h: 9.3 },
    { key: "messages", label: "My Teacher", path: "messages", image: `${ART}/cabin.webp`, x: 66.2, y: 19.3, w: 16.6, h: 9.2 },
    { key: "talk", label: "Ears for You", path: "talk", image: `${ART}/heart-tree.webp`, x: 7.3, y: 21.5, w: 16.3, h: 12.1 },
    { key: "games", label: "The Arena", path: "games", image: `${ART}/arena.webp`, x: 63.1, y: 30, w: 18.5, h: 12.1 },
    { key: "card", label: "Champ Card", path: "card", image: `${ART}/card.webp`, x: 26.8, y: 42.1, w: 17.6, h: 8.9 },
    { key: "quest", label: faith ? "Sunday School" : "Quest", path: faith ? "sunday" : "quest", image: faith ? `${ART}/chapel.webp` : `${ART}/book.webp`, x: 72.3, y: 47.5, w: 14, h: 12.7 },
    { key: "home", label: "My House", path: "my-champ", image: `${ART}/house.webp`, x: 24, y: 63.6, w: 19.2, h: 10.2 },
    { key: "hall", label: "Hall of Champs", path: "hall", image: `${ART}/hall.webp`, x: 67.2, y: 68.7, w: 19.9, h: 10.9 },
  ];
  // Kids at home see the whole village too. Rooms that come with a church or
  // club are marked locked; opening one explains how to unlock it.
  const club = ["class", "messages", "talk"];
  return all.map((s) => ({ ...s, locked: home && club.includes(s.key) }));
}

export function VillageMap({ slug, spots, avatar, faith }: { slug: string; spots: VillageSpot[]; avatar: ReactNode; faith: boolean }) {
  const art = `${ART}/${faith ? "town" : "town-plain"}`;
  const house = spots.find((s) => s.key === "home");
  return (
    <section aria-label="Champ Town map" data-testid="village-map" className="relative w-full overflow-hidden bg-[#74C454]" style={{ aspectRatio: "24 / 43" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${art}.webp`} srcSet={`${art}-small.webp 768w, ${art}.webp 1344w`} sizes="100vw" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" draggable={false} fetchPriority="high" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[60] overflow-hidden">
        <div className="village-cloud absolute left-0 top-[8%] h-20 w-[260px] rounded-[50%] bg-white/45 blur-[18px]" />
        <div className="village-cloud absolute left-0 top-[84%] h-[70px] w-[220px] rounded-[50%] bg-white/40 blur-[18px] [animation-delay:-20s] [animation-duration:70s]" />
      </div>
      {spots.map((s) => (
        <Link key={s.key} href={`/k/${slug}/${s.path}`} aria-label={s.locked ? `${s.label} (locked)` : s.label}
          className="group absolute rounded-[24%] transition-[background-color,scale] duration-200 hover:bg-white/15 active:scale-95 active:bg-white/25"
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, height: `${s.h}%`, zIndex: Math.round(s.y) }}>
          <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-full -mt-1 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-ink bg-[#FFF8EC] px-2.5 py-1 text-[clamp(11px,1.5vw,20px)] font-black text-ink shadow-[0_3px_0_var(--ink)] group-hover:bg-gold">
            {s.locked ? <svg className="mr-1 inline-block align-[-2px]" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg> : null}
            {s.label}
          </span>
        </Link>
      ))}
      {house ? (
        <div className="pointer-events-none absolute z-[80] -translate-x-1/2" style={{ left: `${house.x + house.w + 3}%`, top: `${house.y - 1}%` }}>
          <div className="village-avatar overflow-hidden rounded-full border-4 border-cream shadow-[0_0_0_2.5px_var(--ink),0_10px_24px_rgba(0,0,0,.5)]">{avatar}</div>
        </div>
      ) : null}
    </section>
  );
}
