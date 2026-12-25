import { z } from "zod";
import { LESSONS } from "./lessons";

// What the town remembers about one kid. Every value is a number, a date or a
// word from a fixed list, so a kid can never type anything personal into it.

export const PUP_NAMES = ["Biscuit", "Rex", "Pepper", "Coco", "Sunny", "Bingo", "Honey", "Scout", "Mango", "Toffee", "Lucky", "Daisy"] as const;
export const WHO = ["bisi", "okoro", "femi", "musa", "ada", "teju"] as const;
export type Who = (typeof WHO)[number];
export const SEEDS = ["carrot", "strawberry", "tomato", "sunflower"] as const;
export type Seed = (typeof SEEDS)[number];
export const TRICKS = ["sit", "spin", "beg", "roll", "shake"] as const;
export type Trick = (typeof TRICKS)[number];
export const FISH = ["fish_sun", "fish_blue", "fish_pink", "fish_green", "fish_gold"] as const;
export const FOODS = ["pancakes", "cupcakes", "puffs"] as const;
export type Food = (typeof FOODS)[number];
export const DECOR = ["beanred", "beanblue", "fern", "monstera", "flowers", "lamp", "star", "rug", "rainbow", "shelf", "chair", "bigbear", "globe", "telescope", "tank", "tent", "easel", "drums", "guitar", "castle", "rocket", "robot", "bounce", "goal", "arcade", "cake", "sunpot", "postbox", "bigfish", "football", "keyboard", "toyark", "plushlion", "songstand"] as const;
export type Decor = (typeof DECOR)[number];
/** Bible stories a kid can walk inside. */
export const TALES = ["noah", "daniel", "moses"] as const;
export type TaleId = (typeof TALES)[number];
export const MAX_PLACED = 24;

const count = z.number().int().min(0).max(99_999), date = z.string().regex(/^(\d{4}-\d\d-\d\d)?$/), counts = z.record(z.string().max(20), count);
export const townSchema = z.object({
  v: z.literal(1), coins: count, intro: count, have: counts, hearts: counts, heard: counts, bag: counts, fish: counts, best: counts,
  placed: z.array(z.object({ i: z.enum(DECOR), x: z.number().min(-9).max(9), z: z.number().min(-9).max(9), r: z.number().min(-7).max(7) })).max(MAX_PLACED),
  pup: z.object({ name: z.enum(PUP_NAMES).nullable(), fed: date, washed: date, tricks: counts }),
  garden: z.array(z.object({ s: z.enum(SEEDS), n: count, d: date }).nullable()).length(6),
  day: z.object({ date, jobs: z.array(z.object({ id: z.string().max(20), n: count, at: z.enum(["new", "doing", "back", "done"]) })).max(3), pay: counts }),
  /** How many times each Bible story has been finished. Older saves do not have it. */
  tales: counts.default({}),
  /** Letters already opened, by id. */
  letters: z.array(z.uuid()).max(30).default([]),
  /** What has been found in this week's town event. */
  event: z.object({ week: z.string().regex(/^(\d{4}-W\d\d)?$/), got: z.array(z.number().int().min(0).max(19)).max(20) }).default({ week: "", got: [] }),
  /** Weekly Champzz classes finished. */
  lessons: counts.default({}),
});
export type TownSave = z.infer<typeof townSchema>;

export const fresh = (): TownSave => ({ v: 1, coins: 0, intro: 0, have: {}, hearts: {}, heard: {}, bag: {}, fish: {}, best: {}, placed: [], pup: { name: null, fed: "", washed: "", tricks: {} }, garden: [null, null, null, null, null, null], day: { date: "", jobs: [], pay: {} }, tales: {}, letters: [], event: { week: "", got: [] }, lessons: {} });

const keep = (r: Record<string, number>, ok: readonly string[]) => Object.fromEntries(Object.entries(r).filter(([k]) => ok.includes(k)));
const PAY = ["bake", "fish", "crop", "goals", "hockey", "hoop", "pup", "duck", "tale", "build"], BEST = ["hockey", "hoop", "goals"];
/** Read anything that claims to be a save. Unknown words are dropped; a broken one starts again. */
export function readSave(v: unknown): TownSave | null {
  const p = townSchema.safeParse(v); if (!p.success) return null; const s = p.data;
  return { ...s, have: keep(s.have, DECOR), hearts: keep(s.hearts, WHO), heard: keep(s.heard, WHO), bag: keep(s.bag, [...FOODS, ...SEEDS]), fish: keep(s.fish, [...FISH, "boot"]), best: keep(s.best, BEST), tales: keep(s.tales, TALES), lessons: keep(s.lessons, LESSONS.map((l) => l.id)), pup: { ...s.pup, tricks: keep(s.pup.tricks, TRICKS) }, day: { ...s.day, pay: keep(s.day.pay, PAY) } };
}
/** Which of two saves has been played more. */
export const further = (a: TownSave | null, b: TownSave | null): TownSave | null => { const w = (s: TownSave) => s.intro * 10 + Object.values(s.tales).reduce((n, h) => n + h, 0) * 8 + Object.values(s.hearts).reduce((n, h) => n + h, 0) * 5 + Object.values(s.have).reduce((n, h) => n + h, 0); return !a ? b : !b ? a : w(b) > w(a) ? b : a; };
export const localDay = (d = new Date()) => new Intl.DateTimeFormat("en-CA").format(d);
