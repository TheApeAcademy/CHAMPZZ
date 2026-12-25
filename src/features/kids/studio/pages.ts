import { LESSONS } from "@/features/kids/town3d/lessons";

/** Made from the town's own models by tools/town/art3d.mjs. */
export const PAGES = [["elephants", "Elephants"], ["lion", "Lion and lioness"], ["giraffe", "Giraffes"], ["zebra", "Zebras"], ["camel", "Camel"], ["lamb", "Sheep and lamb"], ["tortoises", "Tortoises"], ["puppy", "Puppy"], ["ark", "A little ark"], ["treehouse", "The treehouse"], ["carousel", "The carousel"], ["christmas", "Christmas tree"]] as const;
export const STICKERS = [["lion", "Lion"], ["lioness", "Lioness"], ["elephant", "Elephant"], ["giraffe", "Giraffe"], ["zebra", "Zebra"], ["camel", "Camel"], ["donkey", "Donkey"], ["sheep", "Sheep"], ["rabbit", "Rabbit"], ["tortoise", "Tortoise"], ["dove", "Dove"], ["puppy", "Puppy"], ["champ", "Cheering friend"], ["friend", "Waving friend"], ["ark", "Ark"], ["star", "Star"], ["kite", "Kite"], ["lantern", "Lantern"], ["tree", "Christmas tree"], ["gift", "Present"], ["lilies", "Flowers"], ["harvest", "Fruit basket"]] as const;
/** Plain paper, and a few skies and places to build a scene on. */
export const PAPERS = [["white", "White paper", ["#ffffff", "#ffffff"]], ["cream", "Cream paper", ["#FFF6E3", "#FFF6E3"]], ["day", "A sunny hill", ["#8FD0FF", "#E8F6FF"]], ["sea", "The sea", ["#BFE6FF", "#FFF3D6"]], ["desert", "The desert", ["#FFD9A0", "#FFF1D6"]], ["night", "A starry night", ["#0F1B4D", "#3A4C9A"]]] as const;
export type Paper = (typeof PAPERS)[number][0];
/** Short enough for a poster. All of these are checked against our Bible text by tools/town/check-lessons.mjs. */
export const VERSES = LESSONS.filter((l) => l.verse.length < 90).map((l) => ({ text: l.verse, ref: l.verseRef }));
export const GREETINGS = ["Thank you", "Happy birthday", "Get well soon", "Well done", "I love you", "Happy Christmas", "You are my friend"];

export function drawPaper(g: CanvasRenderingContext2D, paper: string, w: number, h: number) {
  const p = PAPERS.find((q) => q[0] === paper) ?? PAPERS[0], s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, p[2][0]); s.addColorStop(0.75, p[2][1]); g.fillStyle = s; g.fillRect(0, 0, w, h);
  const hill = (y: number, a: number, len: number, off: number, c: string) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 20) g.lineTo(x, h * y + Math.sin(x / len + off) * a); g.lineTo(w, h); g.fill(); };
  if (p[0] === "day") { g.fillStyle = "#FFE07A"; g.beginPath(); g.arc(w * 0.84, h * 0.17, h * 0.085, 0, 7); g.fill(); hill(0.62, 34, 230, 1, "#A5D88A"); hill(0.76, 26, 170, 4, "#7CC266"); }
  else if (p[0] === "sea") { hill(0.55, 5, 60, 0, "#5BB8E8"); hill(0.68, 7, 80, 2, "#3C9BD6"); hill(0.86, 12, 260, 1, "#F1D9A4"); }
  else if (p[0] === "desert") { g.fillStyle = "#FFF6DC"; g.beginPath(); g.arc(w * 0.18, h * 0.2, h * 0.075, 0, 7); g.fill(); hill(0.6, 40, 210, 0, "#EDBE7C"); hill(0.76, 30, 260, 3, "#DFA45E"); }
  else if (p[0] === "night") { g.fillStyle = "#FFF3C4"; for (let i = 0; i < 70; i++) { const x = (i * 397) % w, y = (i * 211) % (h * 0.62); g.beginPath(); g.arc(x, y, 1.5 + (i % 4), 0, 7); g.fill(); } hill(0.72, 34, 220, 2, "#24407A"); hill(0.85, 22, 180, 5, "#1A2F5F"); }
}
