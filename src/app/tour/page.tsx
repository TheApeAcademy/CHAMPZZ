import { parseAvatar } from "@/features/kids/avatar";
import { Town3D } from "@/features/kids/town3d/town3d";
import { SHOW_UNCHECKED } from "@/features/kids/town3d/lessons";

export const metadata = { title: "Walk around Champ Town", description: "Explore Champ Town in 3D. No account needed." };

/** The whole town with no account and no database, so anyone can see it before joining. */
export default function TourPage() {
  return <Town3D tour slug="tour" firstName="Champ" avatar={parseAvatar(null)} faith home points={0} level="Champ" preview={SHOW_UNCHECKED || process.env.VERCEL_ENV !== "production"} />;
}
