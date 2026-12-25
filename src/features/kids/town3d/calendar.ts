import { weekOf } from "./lessons";

// What the town is like today: the season, the weather and this week's event.
// Everything is worked out from the date, so every child in town sees the same.

export type Season = "christmas" | "easter" | "harvest" | "plain";
export type Weather = "sun" | "breeze" | "rain" | "snow";
const DAY = 86_400_000, at = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d);
/** Easter Sunday, by the usual rule. */
export function easter(y: number): number { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return at(y, Math.floor(n / 31), (n % 31) + 1); }
export function seasonOf(d = new Date()): Season {
  const y = d.getFullYear(), now = at(y, d.getMonth() + 1, d.getDate()), e = easter(y);
  if (now >= at(y, 12, 1) || now <= at(y, 1, 6)) return "christmas"; if (now >= e - 14 * DAY && now <= e + 7 * DAY) return "easter";
  return now >= at(y, 9, 15) && now <= at(y, 11, 10) ? "harvest" : "plain";
}
const mixed = (n: number) => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** The weather changes every three hours. Most of the time the sun is out. */
export function weatherOf(d = new Date()): Weather {
  const slot = Math.floor((at(d.getFullYear(), d.getMonth() + 1, d.getDate()) / DAY) * 8 + d.getHours() / 3), r = mixed(slot); return r < 0.55 ? "sun" : r < 0.78 ? "breeze" : seasonOf(d) === "christmas" ? "snow" : "rain";
}

export type EventId = "lanterns" | "lambs" | "harvest" | "kites" | "stars";
export type TownEvent = { id: EventId; title: string; about: string; n: number; use: string; count: string; done: string; /** Said instead where Bible content is on. */ faith?: string };
export const EVENTS: Record<EventId, TownEvent> = {
  lanterns: { id: "lanterns", title: "Lantern week", about: "Seven lanterns have gone out. Light them all again.", n: 7, use: "Light the lantern", count: "lanterns lit", done: "The whole path is glowing. Now everybody can find their way home.", faith: "The whole path is glowing! Jesus said, \"I am the light of the world.\"" },
  lambs: { id: "lambs", title: "The lost lambs", about: "Mr Okoro's lambs have wandered off. Find all five.", n: 5, use: "Come on, little lamb", count: "lambs found", done: "Every lamb is back. Mr Okoro counted them twice!", faith: "Every lamb is back! Jesus told a story about a shepherd who looked for one lost sheep until he found it." },
  harvest: { id: "harvest", title: "The harvest basket", about: "Pick six bundles of fruit for neighbours who need them.", n: 6, use: "Pick the fruit", count: "bundles picked", done: "The basket is full, and there is plenty to share." , faith: "The basket is full, and there is plenty to share. Thank you, God, for good food." },
  kites: { id: "kites", title: "Runaway kites", about: "The wind took five kites. Bring them all back.", n: 5, use: "Catch the kite", count: "kites caught", done: "All five are flying over the football pitch. Go and look up!" },
  stars: { id: "stars", title: "Star week", about: "Six stars have dropped into town. Send them back up.", n: 6, use: "Throw the star up", count: "stars back in the sky", done: "All six are twinkling again.", faith: "All six are twinkling again! Wise men once followed a star, and it led them to Jesus." },
};
const TURN: EventId[] = ["lanterns", "lambs", "kites", "harvest"];
export function eventOf(d = new Date()): { week: string; event: TownEvent } {
  const w = weekOf(d), s = seasonOf(d); return { week: w.key, event: EVENTS[s === "christmas" ? "stars" : s === "harvest" ? "harvest" : TURN[w.n % 4]!] };
}
/** Open ground for this week's things, well spread out and always the same for one week. */
const OPEN = [[-20, 40], [20, 46], [-23, 24], [-13, 12], [-20, 8], [-14, -25], [-1, 37], [-13, 18], [21, -2], [9, -31], [7, 19], [11, 27], [4, -29], [-5.5, 46], [17, 29], [-3.5, -8.5]] as const;
export function placesFor(week: string, n: number): [number, number][] {
  let seed = 7; for (const c of week) seed = Math.imul(seed, 31) + c.charCodeAt(0); const left = [...OPEN], out: [number, number][] = [];
  for (let i = 0; i < n; i++) { const [p] = left.splice(Math.floor(mixed(seed + i * 101) * left.length), 1); out.push([p![0], p![1]]); } return out;
}
