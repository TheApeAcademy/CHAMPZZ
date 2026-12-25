import { NEIGHBOURS } from "@/features/kids/town3d/story";
import { TALE, type Speaker } from "@/features/kids/town3d/tales-text";
import type { Who } from "@/features/kids/town3d/save";

// The Library's own picture books. The pictures are the town's own scenes
// (public/books), so nothing here is borrowed. The Bible stories keep close to
// the Bible's own words; somebody trusted on Bible teaching should read any
// change before a child does.

type Page = { say: string; who?: Speaker | Who };
export type Book = { id: "noah" | "daniel" | "moses" | "town"; title: string; where: string; faith: boolean; think: string; pages: Page[] };
export const BOOKS: Book[] = [
  { id: "noah", title: TALE.noah.title, where: TALE.noah.where, faith: true, think: TALE.noah.think, pages: [
    { say: "Long, long ago, people had forgotten God. But Noah loved God and walked with him. So God told Noah to build an ark, a boat bigger than anything you have ever seen." },
    { say: "Bang, bang, bang! Noah and his family built it just the way God said. It took a very long time." },
    { say: "Then the animals came. They came to Noah two by two, just as God had said." },
    { say: "Up the ramp they went. Elephants and sheep, giraffes and zebras, and two lions who were on their best behaviour." },
    { say: "Last of all came the tortoises. They had set off before everybody else!" },
    { say: "A raindrop fell. Then another. When everyone was inside, God himself shut the door." },
    { say: "It rained for forty days and forty nights. The water covered everything, and the ark floated on the top." },
    { say: "Inside it was warm and dry. There were a great many tummies to feed." },
    { say: "Even the lions were kept safe. God remembered Noah, and every animal with him." },
    { say: "At last the rain stopped. Noah sent out a dove. The second time, she came back with an olive leaf in her beak. The trees were growing again!" },
    { say: "The ground was dry. Out they came, every one of them, and Noah thanked God." },
    { say: "Then God put a rainbow in the clouds and made a promise. Never again would a flood cover the whole earth. And God keeps his promises." } ] },
  { id: "daniel", title: TALE.daniel.title, where: TALE.daniel.where, faith: true, think: TALE.daniel.think, pages: [
    { say: "Daniel worked for King Darius, and three times every day he prayed to God. Some jealous men tricked the king into a law against it. Daniel kept on praying, so they put him in the lions' den." },
    { say: "It was dark, and it was deep. But Daniel was not alone. God was there too." },
    { say: "It was going to be a long night. The lions looked at Daniel. Daniel looked at the lions." },
    { say: "God sent his angel, and the angel shut the lions' mouths. They were as gentle as lambs." },
    { say: "Daniel thanked God, down there in the den, just as he did every day." },
    { say: "Up in the palace the king could not eat and could not sleep. But Daniel was safe all night." },
    { who: "darius", say: "Daniel! Has your God been able to save you from the lions?" },
    { who: "daniel", say: "Good morning, my king! God sent his angel to shut the lions' mouths. They have not hurt me at all." },
    { who: "darius", say: "Lift him out! Everyone should know about Daniel's God. He is the living God. He rescues, and he saves." },
    { say: "There was not one scratch on him, because Daniel had trusted his God." } ] },
  { id: "moses", title: TALE.moses.title, where: TALE.moses.where, faith: true, think: TALE.moses.think, pages: [
    { say: "God's people had been slaves in Egypt for hundreds of years. Now God had set them free, and Moses was leading them out." },
    { say: "But the king of Egypt changed his mind. His army was coming behind them, and the deep sea was in front." },
    { who: "moses", say: "Do not be afraid. Stand still, and see how God will save us today." },
    { say: "Moses stretched out his hand over the sea. All night long, God pushed the water back with a strong wind." },
    { say: "The water stood up like a wall on both sides, and there was dry ground in the middle." },
    { say: "Everybody walked through. The old people, the babies, the camels and even the smallest lamb." },
    { say: "When the very last person was across, Moses stretched out his hand again, and the sea came back." },
    { say: "They were safe. The army could never hurt them again, and the people trusted God." },
    { say: "Miriam, the sister of Moses, picked up her tambourine." },
    { who: "miriam", say: "Sing to the Lord, because he has won!" } ] },
  { id: "town", title: "The people of Champ Town", where: "Six short stories", faith: false, think: "Which neighbour would you like to visit first?", pages:
    (["bisi", "okoro", "femi", "musa", "ada", "teju"] as const).map((who) => ({ who, say: NEIGHBOURS[who].story[2]![1] })) },
];
export const speakerName = (who: Page["who"]): string => (!who || who === "teller" ? "" : who in NEIGHBOURS ? NEIGHBOURS[who as Who].name : ({ noah: "Noah", nwife: "Noah's wife", daniel: "Daniel", darius: "King Darius", moses: "Moses", miriam: "Miriam" } as Record<string, string>)[who] ?? "");

/** Word hunts to print. The same words always make the same grid. */
export const HUNTS: { id: string; title: string; faith: boolean; words: string[] }[] = [
  { id: "noah", title: "Noah word hunt", faith: true, words: ["NOAH", "ARK", "RAIN", "DOVE", "LEAF", "RAINBOW", "LION", "PROMISE"] },
  { id: "daniel", title: "Daniel word hunt", faith: true, words: ["DANIEL", "KING", "PRAY", "LIONS", "ANGEL", "SAFE", "NIGHT", "TRUST"] },
  { id: "moses", title: "Moses word hunt", faith: true, words: ["MOSES", "SEA", "WIND", "MIRIAM", "SING", "FREE", "WALL", "LAMB"] },
  { id: "town", title: "Champ Town word hunt", faith: false, words: ["FRIEND", "GARDEN", "PUPPY", "BREAD", "FISH", "KITE", "ROCKET", "POND"] },
];
export function wordGrid(words: string[], n = 10): string[][] {
  let seed = [...words.join("")].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); const rnd = (k: number) => { seed = (seed * 1664525 + 1013904223) >>> 0; return Math.floor((seed / 4294967296) * k); };
  for (;;) {
    const g: string[][] = Array.from({ length: n }, () => Array<string>(n).fill("")); let all = true;
    for (const w of [...words].sort((a, b) => b.length - a.length)) {
      let ok = false; for (let t = 0; t < 200 && !ok; t++) { const [dx, dy] = ([[1, 0], [0, 1], [1, 1]] as const)[rnd(3)]!, x = rnd(n - dx * (w.length - 1)), y = rnd(n - dy * (w.length - 1)); if (![...w].every((c, i) => { const q = g[y + dy * i]![x + dx * i]!; return q === "" || q === c; })) continue; [...w].forEach((c, i) => { g[y + dy * i]![x + dx * i] = c; }); ok = true; }
      if (!ok) { all = false; break; }
    }
    if (all) return g.map((r) => r.map((c) => c || "AEIOSTLNRMPDH"[rnd(13)]!));
  }
}
