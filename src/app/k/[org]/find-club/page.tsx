import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { KidShell } from "@/features/kids/components/kid-shell";
import { getKidSnapshot } from "@/features/kids/server/data";

export const metadata = { title: "Unlock this room" };

const ART = "/placeholders/landing";

// Every kid can open every room. These come with a church or club, so kids at
// home land here and see how to unlock them.
const ROOMS = {
  class: { title: "My Class", img: "village-class-house1", line: "Your class is where your Sunday school lessons and memory verses live. It opens when you join a class at your church or club." },
  messages: { title: "My Teacher", img: "village-messages-teacherhome", line: "Here you can send your teacher messages. It opens when you join a class and have a teacher." },
  talk: { title: "Ears for You", img: "village-ears-hearttree", line: "Worried, scared or sad? Tell your mum, dad or a grown-up you trust right now. When you join a church or club, its grown-ups can listen here too." },
  buddy: { title: "Champ Buddy", img: "village-game-rocket", line: "Champ Buddy is your helper for questions about the Bible and your lessons. It opens when you join a church or club." },
  events: { title: "Events", img: "icons-sunday-school-church", line: "See what's coming up at your church or club. It opens when you join one." },
  reading: { title: "Reading plans", img: "icons-bible-journey-book", line: "Reading plans come from your teacher. They open when you join a class." },
  stuff: { title: "My Stuff", img: "feature-class", line: "Homework and things your teacher shares with you. It opens when you join a class." },
  verse: { title: "Record-a-verse", img: "village-bible-book", line: "Record your memory verse for your teacher to hear. It opens when you join a class." },
} as const;

export default async function FindClubPage({ params, searchParams }: PageProps<"/k/[org]/find-club">) {
  const { org } = await params;
  const k = await getKidSnapshot(org);
  const raw = (await searchParams).room;
  const key = (typeof raw === "string" && raw in ROOMS ? raw : "class") as keyof typeof ROOMS;
  // A kid in a club already has the room.
  if (!k.home) redirect(`/k/${encodeURIComponent(org)}/${key}`);
  const room = ROOMS[key];
  return (
    <KidShell slug={org} clubName={k.org.name} active="other" little={k.little}>
      <section className="flex flex-col items-center gap-4 rounded-[24px] bg-surface p-6 text-center" data-testid="find-club">
        <span className="relative">
          <Image src={`${ART}/${room.img}.webp`} alt="" width={160} height={160} className="h-40 w-40 object-contain opacity-80 drop-shadow-[0_8px_10px_rgba(0,0,0,.3)]" />
          <span className="absolute -right-1 -top-1 grid h-12 w-12 place-items-center rounded-full border-[2.5px] border-ink bg-gold shadow-[0_3px_0_var(--ink)]">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
          </span>
        </span>
        <h1 className="font-display text-3xl font-black italic uppercase">{room.title}</h1>
        <p className="max-w-[440px] text-[17px]">{room.line}</p>
        <div className="flex max-w-[440px] flex-col gap-1 rounded-[18px] border-2 border-dashed border-ink/30 p-4 text-left">
          <p className="font-black">How to unlock it</p>
          <p className="text-[15px]">Ask your mum, dad or carer to sign you up to your church or club on Champzz. Your teacher can give them the club&apos;s join code.</p>
          <p className="text-sm text-muted">Your Champ name is <b className="text-ink">{k.username}</b>. Tell your grown-up so they know it&apos;s you.</p>
        </div>
        <Link href={`/k/${org}/home`} className="inline-flex min-h-11 items-center rounded-full border-[2.5px] border-ink bg-gold px-5 font-black text-ink shadow-[0_4px_0_var(--ink)]">Back to Champ Town</Link>
      </section>
    </KidShell>
  );
}
