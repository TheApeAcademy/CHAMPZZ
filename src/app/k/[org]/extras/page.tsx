import Image from "next/image";
import Link from "next/link";
import { signOut } from "@/features/auth/server/actions";
import { KidShell } from "@/features/kids/components/kid-shell";
import { getKidSnapshot } from "@/features/kids/server/data";

export const metadata = { title: "Extras" };

const ART = "/placeholders/landing";

// Rooms that are not buildings on the map. They used to sit under the town,
// where kids never looked; now they live behind Extras in the town's bottom bar.
// `club` rooms come with a church or club: kids at home see them locked.
const ROOMS = [
  { title: "Road to Champ", path: "road", bg: "linear-gradient(155deg,#2A2F4A,#0B1026)", ink: "#F2B33D", img: "feature-quiz" },
  { title: "Reading plans", path: "reading", bg: "linear-gradient(155deg,#FFD978,#F2B33D)", ink: "#0B1026", img: "icons-bible-journey-book", faithOnly: true, club: true },
  { title: "Record-a-verse", path: "verse", bg: "linear-gradient(155deg,#FF8FB3,#B3263E)", ink: "#fff", img: "village-bible-book", faithOnly: true, club: true },
  { title: "Champ Buddy", path: "buddy", bg: "linear-gradient(155deg,#7EE0B5,#1E8F5A)", ink: "#0B1026", img: "village-game-rocket", club: true },
  { title: "My Journal", path: "journal", bg: "linear-gradient(155deg,#FFB4A3,#FF5A3C)", ink: "#0B1026", img: "village-ears-hearttree" },
  { title: "My Stuff", path: "stuff", bg: "linear-gradient(155deg,#6E8BFF,#2F5BFF)", ink: "#fff", img: "feature-class", club: true },
  { title: "Collection", path: "collection", bg: "linear-gradient(155deg,#FFD978,#F2B33D)", ink: "#0B1026", img: "feature-achievements" },
  { title: "Events", path: "events", bg: "linear-gradient(155deg,#C9CBE0,#4D5172)", ink: "#fff", img: "icons-sunday-school-church", club: true },
  { title: "Trophies", path: "trophies", bg: "linear-gradient(155deg,#FFD978,#F2B33D)", ink: "#0B1026", img: "feature-achievements" },
  { title: "My Champ", path: "my-champ", bg: "linear-gradient(155deg,#8FB0FF,#1D3BB8)", ink: "#fff", img: "village-home-brickbuilding" },
] as const;

export default async function KidExtrasPage({ params }: PageProps<"/k/[org]/extras">) {
  const { org } = await params;
  const k = await getKidSnapshot(org);
  const rooms = ROOMS.filter((t) => !("faithOnly" in t) || k.org.faithMode);
  return (
    <KidShell slug={org} clubName={k.org.name} active="other" little={k.little}>
      <h1 className="font-display text-3xl font-black italic uppercase">Extras</h1>

      <section aria-label="Today" className="flex flex-col gap-3 rounded-[24px] bg-surface p-4">
        <p className="text-lg font-extrabold"><span>{k.points} Champ Points</span></p>
        <p className="-mt-2 text-sm font-bold text-muted">{k.next ? `${k.next.min_points - k.points} more to ${k.next.name}` : "Top level! You're a Champ."}</p>
        <div className="grid grid-cols-2 gap-2">
          <span className="flex items-center gap-2 rounded-[16px] bg-cream p-3 font-extrabold">
            <Image src={`${ART}/icons-streak-flame.webp`} alt="" width={36} height={36} className="h-9 w-9 object-contain" />
            <span><span className="block text-2xl leading-none">{k.streak}</span><span className="text-xs text-muted">day Fire Streak</span></span>
          </span>
          <Link href={`/k/${org}/trophies`} className="flex items-center gap-2 rounded-[16px] bg-cream p-3 font-extrabold">
            <Image src={`${ART}/feature-achievements.webp`} alt="" width={36} height={36} className="h-9 w-9 object-contain" />
            <span><span className="block text-2xl leading-none">{k.trophies}</span><span className="text-xs text-muted">Trophies</span></span>
          </Link>
        </div>
        {!k.home && !k.confirmed ? <p className="rounded-[14px] bg-[#FCEBC4] px-3 py-2 text-sm font-bold text-[#5A3F00]">Welcome! Your teacher will say hi at your first visit.</p> : null}
      </section>

      <section aria-label="More rooms" className="grid grid-cols-2 gap-3 min-[420px]:grid-cols-3">
        {rooms.map((t) => {
          const locked = k.home && "club" in t;
          return (
            <Link key={t.title} href={`/k/${org}/${t.path}`} aria-label={locked ? `${t.title} (locked)` : t.title}
              className={`relative flex flex-col justify-between overflow-hidden rounded-[24px] border-[2.5px] border-ink p-3 shadow-[0_5px_0_var(--ink)] active:translate-y-[3px] active:shadow-[0_2px_0_var(--ink)] ${k.little ? "min-h-32" : "min-h-28"}`} style={{ background: t.bg, color: t.ink }}>
              {locked ? (
                <span className="absolute left-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full border-2 border-ink bg-gold text-ink">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
                </span>
              ) : null}
              <Image src={`${ART}/${t.img}.webp`} alt="" width={56} height={56} className="h-14 w-14 self-end object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,.35)]" />
              <span className="font-display text-[19px] font-black uppercase italic leading-[1.05] [font-stretch:80%]">{t.title}</span>
            </Link>
          );
        })}
      </section>

      <form action={signOut}><button type="submit" className="min-h-11 px-1 text-sm font-black text-muted underline">Sign out</button></form>
    </KidShell>
  );
}
