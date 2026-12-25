import { KidShell } from "@/features/kids/components/kid-shell";
import { getKidSnapshot } from "@/features/kids/server/data";
import { Studio } from "@/features/kids/studio/studio";

export const metadata = { title: "Creative Studio" };

export default async function StudioPage({ params }: PageProps<"/k/[org]/studio">) {
  const { org } = await params;
  const k = await getKidSnapshot(org);
  return (
    <KidShell slug={org} clubName={k.org.name} active="other" little={k.little}>
      <h1 className="font-display text-3xl font-black italic uppercase">Creative Studio</h1>
      <p className="-mt-2 text-sm font-bold text-muted">Draw, colour in, make a card or a poster.</p>
      <Studio full owner={k.kidId} slug={org} club={!k.home} faith={k.org.faithMode} />
    </KidShell>
  );
}
