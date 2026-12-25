import type { AvatarConfig } from "@/features/kids/avatar";

// What the town asks the rest of Champzz for: who is in class, how far the
// shared building has got, and what has come in the post. The public tour has
// no account behind it, so it gets a stand-in that keeps nothing.

export type Act = "wave" | "clap" | "hand" | "down";
export type Mate = { name: string; avatar: AvatarConfig; me: boolean; here: boolean; act: Exclude<Act, "down"> | null; n: number };
export type ClassRoom = { name: string; waiting: boolean; open: boolean; board: string; signal: "cheer" | "calm" | "hands" | null; signalAt: number | null; kids: Mate[] };
export type Build = { project: number; planks: number; goal: number; done: boolean; mine: number; /** A grown-up has not said yes to this account, so nothing was stored. */ later: boolean };
export type Letter = { id: string; title: string; body: string; path: string };
export type Post = { letters: Letter[]; news: { title: string; body: string }[] };
export type TownLink = { room: (here: boolean, act?: Act) => Promise<ClassRoom | null>; build: (help: boolean) => Promise<Build | null>; post: () => Promise<Post | null> };

export const PLANKS_A_DAY = 3;

export function tourLink(): TownLink {
  const b: Build = { project: 0, planks: 41, goal: 60, done: false, mine: 0, later: false };
  return {
    room: async () => null,
    build: async (help) => { if (help && b.mine < PLANKS_A_DAY) { b.mine++; b.planks++; } return { ...b }; },
    post: async () => ({ letters: [{ id: "00000000-0000-4000-8000-000000000001", title: "Draw a place you love", body: "When your teacher sets homework, it comes to your house as a letter like this one.", path: "class" }], news: [{ title: "Welcome to Champ Town", body: "News from your own teacher goes up here." }] }),
  };
}
