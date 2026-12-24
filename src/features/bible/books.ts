// The 66 books: code, name, chapters, and a short line about each for kids.
const RAW = [
  ["GEN", "Genesis", 50, "How everything began"], ["EXO", "Exodus", 40, "Moses leads the people out of Egypt"], ["LEV", "Leviticus", 27, "Rules for living close to God"], ["NUM", "Numbers", 36, "Forty years in the desert"], ["DEU", "Deuteronomy", 34, "Moses says goodbye"],
  ["JOS", "Joshua", 24, "Into the promised land"], ["JDG", "Judges", 21, "Gideon, Deborah and Samson"], ["RUT", "Ruth", 4, "A loyal friend"], ["1SA", "1 Samuel", 31, "Samuel, Saul and young David"], ["2SA", "2 Samuel", 24, "David the king"],
  ["1KI", "1 Kings", 22, "Solomon, and Elijah's fire"], ["2KI", "2 Kings", 25, "Elisha and the kings"], ["1CH", "1 Chronicles", 29, "David's story again"], ["2CH", "2 Chronicles", 36, "The kings of Judah"], ["EZR", "Ezra", 10, "Going home to build"],
  ["NEH", "Nehemiah", 13, "Building the wall"], ["EST", "Esther", 10, "A brave queen"], ["JOB", "Job", 42, "Hard questions"], ["PSA", "Psalms", 150, "Songs and prayers"], ["PRO", "Proverbs", 31, "Wise sayings"],
  ["ECC", "Ecclesiastes", 12, "What really matters"], ["SNG", "Song of Solomon", 8, "A song about love"], ["ISA", "Isaiah", 66, "A rescuer is promised"], ["JER", "Jeremiah", 52, "A young prophet"], ["LAM", "Lamentations", 5, "Sad songs"],
  ["EZK", "Ezekiel", 48, "Strange visions and new hearts"], ["DAN", "Daniel", 12, "Lions and a fiery furnace"], ["HOS", "Hosea", 14, "God keeps loving"], ["JOL", "Joel", 3, "Locusts, and a promise"], ["AMO", "Amos", 9, "Be fair to everyone"],
  ["OBA", "Obadiah", 1, "The shortest Old Testament book"], ["JON", "Jonah", 4, "A big fish"], ["MIC", "Micah", 7, "Be fair, be kind, be humble"], ["NAM", "Nahum", 3, "News about Nineveh"], ["HAB", "Habakkuk", 3, "Asking God why"],
  ["ZEP", "Zephaniah", 3, "God sings over you"], ["HAG", "Haggai", 2, "Finish the building"], ["ZEC", "Zechariah", 14, "Visions of hope"], ["MAL", "Malachi", 4, "The last Old Testament book"], ["MAT", "Matthew", 28, "The life of Jesus"],
  ["MRK", "Mark", 16, "The shortest life of Jesus"], ["LUK", "Luke", 24, "The life of Jesus, told by a doctor"], ["JHN", "John", 21, "Jesus, the light of the world"], ["ACT", "Acts", 28, "The first Christians"], ["ROM", "Romans", 16, "The good news explained"],
  ["1CO", "1 Corinthians", 16, "What love is like"], ["2CO", "2 Corinthians", 13, "Strong when we are weak"], ["GAL", "Galatians", 6, "Free to do good"], ["EPH", "Ephesians", 6, "The armour of God"], ["PHP", "Philippians", 4, "Joy, even in hard times"],
  ["COL", "Colossians", 4, "Jesus comes first"], ["1TH", "1 Thessalonians", 5, "Keep going"], ["2TH", "2 Thessalonians", 3, "Stand firm"], ["1TI", "1 Timothy", 6, "Letters to a young leader"], ["2TI", "2 Timothy", 4, "Paul's last letter"],
  ["TIT", "Titus", 3, "Doing good"], ["PHM", "Philemon", 1, "Please forgive him"], ["HEB", "Hebrews", 13, "Heroes of faith"], ["JAS", "James", 5, "Faith that does things"], ["1PE", "1 Peter", 5, "Hope when life is hard"],
  ["2PE", "2 Peter", 3, "Keep growing"], ["1JN", "1 John", 5, "God is love"], ["2JN", "2 John", 1, "A tiny letter about love"], ["3JN", "3 John", 1, "The tiniest letter"], ["JUD", "Jude", 1, "Hold on to your faith"],
  ["REV", "Revelation", 22, "Everything made new"],
] as const;

export type Book = { code: string; name: string; chapters: number; about: string };
export const BOOKS: readonly Book[] = RAW.map(([code, name, chapters, about]) => ({ code, name, chapters, about }));
export const NEW_TESTAMENT_FROM = 39;
/** [verse number, text, 1 when it opens a paragraph] */
export type Verse = [number, string, 1?];

export type Ref = { book: number; chapter: number; from?: number; to?: number };

/** "Luke 2:1-20", "Psalm 23", "john 3:16" or null. Book is an index into BOOKS. */
export function parseRef(text: string): Ref | null {
  const m = /^\s*([1-3]?\s*[A-Za-z][A-Za-z ]*?)\.?\s+(\d+)(?:\s*[:.]\s*(\d+)(?:\s*[-\u2013]\s*(\d+))?)?\s*$/.exec(text);
  if (!m) return null;
  const want = m[1]!.toLowerCase().replace(/\s+/g, "");
  const names = BOOKS.map((b) => b.name.toLowerCase().replace(/ /g, ""));
  let book = names.findIndex((n) => n === want || n === `${want}s`);
  if (book < 0 && want.length >= 3) book = names.findIndex((n) => n.startsWith(want));
  if (book < 0) book = BOOKS.findIndex((b) => b.code.toLowerCase() === want);
  const b = BOOKS[book], chapter = Number(m[2]);
  if (!b || chapter < 1 || chapter > b.chapters) return null;
  const from = m[3] ? Number(m[3]) : undefined, to = m[4] ? Math.max(Number(m[4]), from!) : from;
  return { book, chapter, from, to };
}

/** "Psalm 23:1-3": how people say it. */
export function refLabel(r: Ref): string {
  const n = BOOKS[r.book]!.name;
  return `${n === "Psalms" ? "Psalm" : n} ${r.chapter}${r.from ? `:${r.from}${r.to && r.to !== r.from ? `-${r.to}` : ""}` : ""}`;
}
