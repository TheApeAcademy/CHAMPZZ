import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { KidShell } from "@/features/kids/components/kid-shell";
import { getKidSnapshot } from "@/features/kids/server/data";

export const metadata = { title: "Find your club" };

const ART = "/placeholders/landing";

// Kids at home tap the school, the teacher's house or the Ears for You tree.
// Those rooms come with a church or club, so explain that kindly.
const ROOMS = {
  class: { title: "My Class", img: "village-class-house1", line: "Your class lives at your church or club. When you join one, your lessons and memory verses show up here." },
  teacher: { title: "My Teacher", img: "village-messages-teacherhome", line: "Your teacher lives at your church or club. When you join one, you can send your teacher messages from here." },
  ears: { title: "Ears for You", img: "village-ears-hearttree", line: "Worried, scared or sad? Tell your mum, dad or a grown-up you trust, right away. When you join a church or club, its grown-ups can listen here too." },
} as const;

export default async function FindClubPage({ params, searchParams }: PageProps<"/k/[org]/find-club">) {
  const { org } = await params;
  const k = await getKidSnapshot(org);
  const raw = (await searchParams).room;
  const key = (typeof raw === "string" && raw in ROOMS ? raw : "class") as keyof typeof ROOMS;
  // A kid in a club has the real room: send them there.
  if (!k.home) redirect(`/k/${encodeURIComponent(org)}/${key === "teacher" ? "messages" : key === "ears" ? "talk" : "class"}`);
  const room = ROOMS[key];
  return (
    <KidShell slug={org} clubName={k.org.name} active="other" little={k.little}>
      <section className="flex flex-col items-center gap-4 rounded-[24px] bg-surface p-6 text-center" data-testid="find-club">
        <Image src={`${ART}/${room.img}.webp`} alt="" width={160} height={160} className="h-40 w-40 object-contain drop-shadow-[0_8px_10px_rgba(0,0,0,.3)]" />
        <h1 className="font-display text-3xl font-black italic uppercase">{room.title}</h1>
        <p className="max-w-[420px] text-[17px]">{room.line}</p>
        <p className="max-w-[420px] text-sm font-bold text-muted">Ask a grown-up to find your church or club on Champzz.</p>
        <Link href={`/k/${org}/home`} className="inline-flex min-h-11 items-center rounded-full border-[2.5px] border-ink bg-gold px-5 font-black text-ink shadow-[0_4px_0_var(--ink)]">Back to Champ Town</Link>
      </section>
    </KidShell>
  );
}
