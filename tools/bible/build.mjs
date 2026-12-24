// World English Bible (public domain) -> public/bible/<CODE>.json, one file a book.
//   npm pack world-english-bible && tar xzf world-english-bible-*.tgz
//   node tools/bible/build.mjs <unpacked package folder>
// Each file is a list of chapters; a chapter is a list of [verse number, text, 1 if it opens a paragraph].
// The wording is never changed: only a faithful copy may be called the World English Bible.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const src = path.join(process.argv[2], "json"), out = path.join(root, "public/bible");
const books = [...fs.readFileSync(path.join(root, "src/features/bible/books.ts"), "utf8").matchAll(/\["([A-Z0-9]{3})", "([^"]+)", (\d+)/g)].map((m) => ({ code: m[1], name: m[2], chapters: Number(m[3]) }));
if (books.length !== 66) throw new Error(`expected 66 books, found ${books.length}`);
fs.mkdirSync(out, { recursive: true });
let verses = 0;
for (const b of books) {
  const rows = JSON.parse(fs.readFileSync(path.join(src, `${b.name.toLowerCase().replace(/ /g, "")}.json`)));
  const chapters = [];
  let open = true, brk = false;
  for (const r of rows) {
    if (r.type === "paragraph start" || r.type === "stanza start") { open = true; brk = false; continue; }
    if (r.type === "line break") { brk = true; continue; }
    if (r.type !== "paragraph text" && r.type !== "line text") continue;
    const list = (chapters[r.chapterNumber - 1] ??= []), last = list.at(-1);
    if (last?.[0] === r.verseNumber) last[1] = brk || open ? `${last[1].trimEnd()}\n${r.value}` : last[1] + r.value;
    else list.push(open ? [r.verseNumber, r.value, 1] : [r.verseNumber, r.value]);
    open = false; brk = false;
  }
  if (chapters.length !== b.chapters) throw new Error(`${b.name}: ${chapters.length} chapters, expected ${b.chapters}`);
  for (const [i, c] of chapters.entries()) {
    if (!c?.length) throw new Error(`${b.name} ${i + 1} is empty`);
    c.forEach((v, n) => { v[1] = v[1].replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").trim(); if (n && v[0] <= c[n - 1][0]) throw new Error(`${b.name} ${i + 1}:${v[0]} out of order`); });
    verses += c.length;
  }
  fs.writeFileSync(path.join(out, `${b.code}.json`), JSON.stringify(chapters));
}
console.log(`66 books, ${verses} verses`);
