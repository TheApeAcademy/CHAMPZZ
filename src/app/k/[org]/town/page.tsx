import { getKidSnapshot } from "@/features/kids/server/data";
import { Town3D } from "@/features/kids/town3d/town3d";
import { SHOW_UNCHECKED } from "@/features/kids/town3d/lessons";

export const metadata = { title: "3D Champ Town" };

/** The walkable 3D Champ Town, for every kid. Bible content only appears in faith-mode clubs. */
export default async function Town3DPage({ params }: PageProps<"/k/[org]/town">) {
  const { org } = await params;
  const k = await getKidSnapshot(org);
  return <Town3D slug={org} firstName={k.firstName} avatar={k.avatar} faith={k.org.faithMode} home={k.home} points={k.points} level={k.level.name} kidId={k.kidId} preview={SHOW_UNCHECKED || process.env.VERCEL_ENV !== "production"} />;
}
