import { KidShell } from "@/features/kids/components/kid-shell";
import { getKidSnapshot } from "@/features/kids/server/data";
import { Library } from "@/features/kids/library/library";
import { SHOW_UNCHECKED } from "@/features/kids/town3d/lessons";

export const metadata = { title: "Library" };

export default async function LibraryPage({ params }: PageProps<"/k/[org]/library">) {
  const { org } = await params;
  const k = await getKidSnapshot(org);
  return (
    <KidShell slug={org} clubName={k.org.name} active="other" little={k.little}>
      <h1 className="font-display text-3xl font-black italic uppercase">Library</h1>
      <p className="-mt-2 text-sm font-bold text-muted">Picture books, short reads and things to print.</p>
      <Library faith={k.org.faithMode} preview={SHOW_UNCHECKED || process.env.VERCEL_ENV !== "production"} />
    </KidShell>
  );
}
