import Link from "next/link";
import type { House } from "@/features/kids/house";

// The noticeboard, calendar and desk of My House. The same panels hang in the 3D room and on the My House page.
const row = "flex min-h-14 items-center gap-3 rounded-[18px] border-2 border-ink bg-white px-4 py-2.5 active:bg-gold";
const KIND = { class: ["From your teacher", "#C3DAFF"], work: ["Class work", "#FFE08A"], news: ["News", "#B9F0D2"] } as const;

export function Noticeboard({ house, base }: { house: House; base: string }) {
  if (!house.notices.length) return <p className="text-lg font-bold">{house.home ? "Nothing pinned up. When you join a club, your teacher's news goes here." : "Nothing new. Come back soon."}</p>;
  return (
    <ul className="grid gap-3 sm:grid-cols-2" data-testid="noticeboard">
      {house.notices.map((n) => <li key={n.id}><Link href={`${base}/${n.path}`} className="flex h-full flex-col gap-1 rounded-[14px] border-2 border-ink p-3" style={{ background: KIND[n.kind][1] }}><span className="text-xs font-black">{KIND[n.kind][0]}</span><span className="text-lg font-black leading-tight">{n.title}</span>{n.body ? <span className="line-clamp-4 text-sm font-semibold">{n.body}</span> : null}</Link></li>)}
    </ul>
  );
}

export function Calendar({ house, base }: { house: House; base: string }) {
  if (!house.days.length) return <p className="text-lg font-bold">Nothing planned yet.</p>;
  return (
    <ol className="flex flex-col gap-2" data-testid="calendar">
      {house.days.map((d) => <li key={d.id}><Link href={`${base}/${d.path}`} className={row}><span className="flex-1"><span className="block text-sm font-black text-brand">{d.label}</span><span className="block text-lg font-black leading-tight">{d.title}</span>{d.detail ? <span className="block text-sm font-semibold text-muted">{d.detail}</span> : null}</span></Link></li>)}
    </ol>
  );
}

export function Desk({ house, base }: { house: House; base: string }) {
  const { place, reading, work } = house.desk;
  return (
    <ul className="flex flex-col gap-2" data-testid="desk">
      {house.faith ? <li><Link href={`${base}/bible`} className={`${row} !bg-gold`}><span className="flex-1"><span className="block text-lg font-black">{place ? "Carry on in my Bible" : "Open my Bible"}</span><span className="block text-sm font-bold">{place ?? "Start with the story of Jesus"}</span></span></Link></li> : null}
      {reading ? <li><Link href={`${base}/bible?day=${reading.dayId}`} className={row}><span className="flex-1"><span className="block text-lg font-black">Today&apos;s reading: {reading.reference}</span><span className="block text-sm font-bold text-muted">{reading.title}</span></span></Link></li> : null}
      {work.map((w) => <li key={w.title}><Link href={`${base}/class`} className={row}><span className="flex-1 text-lg font-black">{w.title}</span><span className="rounded-full bg-cream px-3 py-1 text-sm font-black">{w.status}</span></Link></li>)}
      <li><Link href={`${base}/journal`} className={row}><span className="flex-1"><span className="block text-lg font-black">Write in my journal</span><span className="block text-sm font-bold text-muted">Only you can read it</span></span></Link></li>
    </ul>
  );
}
