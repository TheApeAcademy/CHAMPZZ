import Link from "next/link";
import { redirect } from "next/navigation";
import { KidShell } from "@/features/kids/components/kid-shell";
import { ChampAvatar } from "@/features/kids/components/champ-avatar";
import { Calendar, Desk, Noticeboard } from "@/features/kids/components/house-panels";
import { getKidSnapshot } from "@/features/kids/server/data";
import { getHouse } from "@/features/kids/server/house";

export const metadata = { title: "My House" };

/** My House without the 3D: the same desk, noticeboard, calendar and shelves, light enough for any phone. */
export default async function HousePage({ params }: PageProps<"/k/[org]/house">) {
  const { org } = await params;
  const [k, house] = await Promise.all([getKidSnapshot(org), getHouse(org)]);
  if (!house) redirect("/login?kid=1");
  const base = `/k/${encodeURIComponent(org)}`;
  const shelves = [
    ...(house.faith ? [["My verses", "bible?open=mine", "#C3DAFF"], ["Reading plans", "reading", "#FFE08A"]] : []),
    ["My trophies", "trophies", "#FFE08A"], ["My cards", "collection", "#B9F0D2"], ["My wardrobe", "my-champ", "#FFCFE0"],
  ] as const;
  const card = "flex flex-col gap-3 rounded-[24px] bg-surface p-4";
  return (
    <KidShell slug={org} clubName={k.org.name} active="other" little={k.little}>
      <div className="flex items-center gap-3">
        <span className="overflow-hidden rounded-[18px] border-[2.5px] border-ink bg-gold"><ChampAvatar a={k.avatar} level={k.level.sort} size={64} /></span>
        <h1 className="font-display text-3xl font-black italic uppercase">{k.firstName}&apos;s house</h1>
      </div>
      <section className={card}><h2 className="text-xl font-black">My desk</h2><Desk house={house} base={base} /></section>
      <section className={card}><h2 className="text-xl font-black">Noticeboard</h2><Noticeboard house={house} base={base} /></section>
      <section className={card}><h2 className="text-xl font-black">Calendar</h2><Calendar house={house} base={base} /></section>
      <section className={card}>
        <h2 className="text-xl font-black">Shelves</h2>
        <ul className="grid grid-cols-2 gap-2">{shelves.map(([l, p, c]) => <li key={p}><Link href={`${base}/${p}`} className="flex min-h-20 items-end rounded-[18px] border-2 border-ink p-3 text-lg font-black leading-tight" style={{ background: c }}>{l}</Link></li>)}</ul>
      </section>
      <a href={`${base}/town`} className="inline-flex min-h-14 items-center justify-center rounded-full border-[2.5px] border-ink bg-gold px-6 text-lg font-black shadow-[0_5px_0_var(--ink)]">Walk around in 3D</a>
    </KidShell>
  );
}
