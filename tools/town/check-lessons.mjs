// Every verse in the weekly class must be word for word in the Bible files the app ships.  node tools/town/check-lessons.mjs
import { readFileSync } from "node:fs";
import { LESSONS } from "../../src/features/kids/town3d/lessons.ts";
const CODE = { Genesis: "GEN", Luke: "LUK", Matthew: "MAT", "1 Samuel": "1SA", Mark: "MRK", John: "JHN", Ruth: "RUT", Galatians: "GAL" };
const flat = (s) => s.replace(/[“”"]/g, "").replace(/[‘’]/g, "'").replace(/neighbour/g, "neighbor").replace(/\s+/g, " ").toLowerCase();
let bad = 0;
for (const l of LESSONS) {
  const [, book, ch, a, b] = l.verseRef.match(/^(.+) (\d+):(\d+)(?:-(\d+))?$/), verses = JSON.parse(readFileSync(new URL(`../../public/bible/${CODE[book]}.json`, import.meta.url)))[ch - 1];
  const text = verses.filter((v) => v[0] >= +a && v[0] <= +(b ?? a)).map((v) => v[1]).join(" ");
  if (!flat(text).includes(flat(l.verse))) { bad++; console.log(`${l.id}: "${l.verse}"\n   ${l.verseRef} reads: ${text}`); }
}
console.log(bad ? `${bad} to put right` : `${LESSONS.length} lessons, every verse matches`); process.exit(bad ? 1 : 0);
