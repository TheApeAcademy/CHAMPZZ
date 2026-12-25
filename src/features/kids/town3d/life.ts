import type { AvatarConfig } from "@/features/kids/avatar";

// Words and small facts about Champ Town. No kid data lives here, and the
// friends are made up: a kid never meets another real child in the town.

export type PlaceId = "home" | "class" | "messages" | "ears" | "game" | "profile" | "bible" | "leaderboard";
/** The sets of the Bible stories. Nobody lives there; you only visit inside a story. */
export type StageId = "noah" | "arkin" | "den" | "sea";
export const STAGES: readonly string[] = ["noah", "arkin", "den", "sea"];
export type OverlayKind = "tablet" | "draw" | "breathe" | "brush" | "piano" | "xylo" | "guitar" | "drums" | "kind" | "desk" | "notices" | "calendar" | "books" | "library";
export type DayKey = "sleep" | "brush" | "eat" | "class" | "read" | "play" | "garden" | "friend" | "kind" | "explore";

export const DOORS: Record<PlaceId, { label: string; about: string }> = {
  home: { label: "My House", about: "Your desk, noticeboard and bed" },
  class: { label: "My Class", about: "Lessons and the reading corner" },
  messages: { label: "My Teacher", about: "Letters, a fire and a jigsaw" },
  ears: { label: "Ears for You", about: "A quiet place to talk to someone" },
  game: { label: "The Arena", about: "Six arcade games and the quiz stage" },
  profile: { label: "Champ Card", about: "Your giant card and your extras" },
  bible: { label: "Story Hall", about: "Stories, music and a big window" },
  leaderboard: { label: "Hall of Champs", about: "Trophies and the podium" },
};

/** The chapel is Sunday School in faith-mode clubs and a story hall everywhere else. */
export const placeLabel = (id: PlaceId, faith: boolean) => (id === "bible" && faith ? "Sunday School" : DOORS[id].label);

export const ACTIONS: Record<string, string> = {
  "house:desk": "Sit at my desk", "house:notices": "Read my noticeboard", "house:calendar": "Look at my calendar", "house:books": "My bookshelf",
  exit: "Go outside", sit: "Sit down", "act:sit": "Sit down", "act:desk": "Sit at a desk", "act:sleep": "Go to sleep", "act:lamp": "Touch the lamp", "act:fire": "Warm up", "act:tablet": "Use my tablet",
  "act:draw": "Draw a picture", "act:breathe": "Slow breathing", "act:brush": "Brush my teeth", "act:piano": "Play the piano", "act:xylo": "Play the xylophone", "act:guitar": "Play the guitar", "act:drums": "Play the drums",
  "act:cook": "Cook something", "act:table": "Cook something", "act:train": "Drive the train", fish: "Go fishing", "act:snack": "Get a snack", "act:popcorn": "Get popcorn", "act:cocoa": "Make cocoa", "act:tv": "Watch TV", "act:toys": "Open the toy box", "act:paint": "Paint the walls", "act:globe": "Spin the globe", "act:fish": "Feed the fish", "act:post": "Post a kind note",
  "act:hockey": "Play air hockey", "act:hoop": "Shoot a hoop", "act:podium": "Stand on the podium", "act:gong": "Hit the gong", "market:fruit": "Pick some fruit", "market:toys": "Look in the shop", "market:books": "Look at the books",
  fountain: "Make a wish", ducks: "Feed the ducks", slide: "Go down the slide", swing: "Swing", trampoline: "Bounce", sandpit: "Build a sandcastle",
};

/** Multiplied over white, so the baked light still shows. */
export const WALLS = ["#BFE0F5", "#FFE3B0", "#FFCFD6", "#CDEBC4", "#DCCBF5", "#FFF6E3"];

export const FRIENDS: { name: string; avatar: AvatarConfig }[] = [
  { name: "Tobi", avatar: { skin: 4, hair: 4, hairColor: 0, outfit: 1, extra: "none" } },
  { name: "Maya", avatar: { skin: 2, hair: 1, hairColor: 1, outfit: 6, extra: "headband" } },
  { name: "Finn", avatar: { skin: 0, hair: 0, hairColor: 4, outfit: 4, extra: "none" } },
  { name: "Zuri", avatar: { skin: 5, hair: 2, hairColor: 0, outfit: 5, extra: "none" } },
  { name: "Leo", avatar: { skin: 1, hair: 5, hairColor: 2, outfit: 7, extra: "cape" } },
];

const LINES = [
  "Hi {n}! Have you fed the ducks?", "I scored a goal today. Your turn!", "The slide is really fast.", "I like your outfit.", "Want to know a secret? Rex loves the pond.", "I drew a picture in class.",
  "My sunflower is taller than me.", "If you feel sad, Ears for You is a good place.", "Try the drums in the hall!", "Race you to the fountain!", "Did you drink some water today?", "I am looking for a good book.",
];
export function friendLine(i: number, hour: number, name: string): string {
  if (i % 4 === 0) { if (hour < 10) return `Good morning, ${name}!`; if (hour >= 17) return "It is getting late. Nearly bedtime!"; }
  return LINES[(i * 5) % LINES.length]!.replace("{n}", name);
}

export const MY_DAY: { key: DayKey; label: string; hint: string }[] = [
  { key: "brush", label: "Brush my teeth", hint: "The basin in My House" },
  { key: "eat", label: "Eat something good", hint: "The kitchen, or the market" },
  { key: "class", label: "Go to class", hint: "My Class, by the clock tower" },
  { key: "read", label: "Read", hint: "The reading corner" },
  { key: "play", label: "Play outside", hint: "Swings, slide or football" },
  { key: "garden", label: "Look after the garden", hint: "The beds behind My House" },
  { key: "friend", label: "Say hello to a friend", hint: "Look along the path" },
  { key: "sleep", label: "Go to sleep", hint: "Your bed in My House" },
];
