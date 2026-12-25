import { Model } from "@/features/kids/town3d/model";

export const metadata = { title: "Champ Town to turn in your hand", description: "Spin Champ Town round in 3D.", robots: { index: false } };

/** The town as a model to spin, for showing inside other sites. next.config.ts says which ones may. */
export default function LookPage() {
  return <Model />;
}
