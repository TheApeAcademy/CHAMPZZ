// Names and rules shared by the Road to Champ screens and the Arena.

export const TIERS = [
  { tier: 1, name: "Rookie", points: 100 },
  { tier: 2, name: "Rising Star", points: 200 },
  { tier: 3, name: "All-Star", points: 300 },
  { tier: 4, name: "Legend", points: 500 },
  { tier: 5, name: "Champ", points: 1000 },
] as const;

export type ArenaGame = "scramble" | "memory" | "whoami" | "wordsearch" | "jigsaw" | "catch";

export const ARENA: { key: ArenaGame; faithName: string; name: string; blurb: string; color: string }[] = [
  { key: "scramble", faithName: "Verse Scramble", name: "Word Scramble", blurb: "Put the words back in order.", color: "bg-brand text-white" },
  { key: "memory", faithName: "Memory Match", name: "Memory Match", blurb: "Find the matching pairs.", color: "bg-gold text-ink" },
  { key: "whoami", faithName: "Who Am I?", name: "Who Am I?", blurb: "Guess from the clues. Fewer clues, more points.", color: "bg-coral text-ink" },
  { key: "wordsearch", faithName: "Word Search", name: "Word Search", blurb: "Tap the first and last letter of each word.", color: "bg-surface text-ink border-2 border-line" },
  { key: "jigsaw", faithName: "Jigsaw", name: "Jigsaw", blurb: "Swap tiles to fix the picture.", color: "bg-[#E8F5EE] text-ink" },
  { key: "catch", faithName: "Ark Catch", name: "Star Catch", blurb: "Catch the good things, dodge the storms.", color: "bg-ink text-white" },
];

export function arenaName(key: ArenaGame, faith: boolean) {
  const g = ARENA.find((a) => a.key === key)!;
  return faith ? g.faithName : g.name;
}

export const JIGSAW_IMAGES = {
  faith: [
    { src: "/art/story-noah.webp", w: 600, h: 800, alt: "Noah's ark" },
    { src: "/art/story-david.webp", w: 600, h: 800, alt: "David the shepherd" },
    { src: "/art/story-moses.webp", w: 600, h: 800, alt: "Moses crossing the sea" },
    { src: "/art/story-daniel.webp", w: 600, h: 800, alt: "Daniel and the lions" },
    { src: "/art/story-jonah.webp", w: 600, h: 800, alt: "Jonah and the big fish" },
    { src: "/art/story-esther.webp", w: 600, h: 800, alt: "Queen Esther" },
    { src: "/art/story-jacob.webp", w: 600, h: 800, alt: "Jacob's dream" },
  ],
  general: [
    { src: "/art/jigsaw-gate.webp", w: 640, h: 640, alt: "The gate of Champ Town" },
    { src: "/art/jigsaw-arena.webp", w: 640, h: 640, alt: "Inside the Arena" },
    { src: "/art/jigsaw-class.webp", w: 640, h: 640, alt: "The classroom" },
    { src: "/art/jigsaw-pond.webp", w: 640, h: 640, alt: "The duck pond" },
  ],
};
