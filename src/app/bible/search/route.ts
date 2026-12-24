import { readFile } from "node:fs/promises";
import path from "node:path";
import { BOOKS, type Verse } from "@/features/bible/books";

// Public text, no sign-in and nothing about the reader: safe to cache.
let bible: Promise<Verse[][][]> | null = null;
const load = () => (bible ??= Promise.all(BOOKS.map(async (b) => JSON.parse(await readFile(path.join(process.cwd(), "public/bible", `${b.code}.json`), "utf8")) as Verse[][])).catch((e) => { bible = null; throw e; }));
const plain = (s: string) => s.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();

export async function GET(req: Request) {
  const words = plain((new URL(req.url).searchParams.get("q") ?? "").slice(0, 80)).split(" ").filter(Boolean);
  if (words.join("").length < 3) return Response.json({ total: 0, hits: [] });
  const phrase = ` ${words.join(" ")} `, exact: [number, number, number, string][] = [], loose: typeof exact = [];
  (await load()).forEach((chapters, b) => chapters.forEach((verses, c) => verses.forEach(([v, text]) => {
    const t = ` ${plain(text)} `;
    if (t.includes(phrase)) exact.push([b + 1, c + 1, v, text]); else if (words.every((w) => t.includes(` ${w}`))) loose.push([b + 1, c + 1, v, text]);
  })));
  const all = [...exact, ...loose];
  return Response.json({ total: all.length, hits: all.slice(0, 40) }, { headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" } });
}
