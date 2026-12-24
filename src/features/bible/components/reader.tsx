"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Sheet } from "@/components/ui/sheet";
import { BOOKS, NEW_TESTAMENT_FROM, parseRef, refLabel, type Ref, type Verse } from "@/features/bible/books";
import { explain, type Meaning } from "@/features/bible/dictionary";
import { MARK_BG, MARK_COLOURS, type Mark } from "@/features/bible/marks";
import { NeedsGrownUp } from "@/features/account/components/needs-grown-up";
import { saveMark, savePlace } from "@/features/bible/server/actions";

const files = new Map<string, Promise<Verse[][]>>();
/** One book at a time, kept for the visit. */
function loadBook(book: number): Promise<Verse[][]> {
  const code = BOOKS[book]!.code, had = files.get(code); if (had) return had;
  const p = fetch(`/bible/${code}.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Verse[][]>; });
  p.catch(() => files.delete(code)); files.set(code, p); return p;
}

const keyOf = (book: number, chapter: number, verse: number) => `${book}.${chapter}.${verse}`;
const pill = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-[2.5px] border-ink bg-[#FFFDF7] px-4 text-[15px] font-black active:translate-y-px disabled:opacity-40";
const gold = "min-h-12 rounded-full border-[2.5px] border-ink bg-gold px-5 text-[16px] font-black shadow-[0_4px_0_var(--ink)] active:translate-y-[3px] active:shadow-[0_1px_0_var(--ink)]";
const SIZES = [18, 21, 25];
type Panel = "books" | "search" | "mine" | null;

export function BibleReader({ slug, start, marks: given, mine = false, canNote = true, children }: { slug: string; start: Ref; marks: Mark[]; mine?: boolean; canNote?: boolean; children?: React.ReactNode }) {
  const [at, setAt] = useState<Ref>(start), [page, setPage] = useState<{ key: string; verses: Verse[] } | null>(null), [failed, setFailed] = useState(false);
  const [marks, setMarks] = useState(() => new Map(given.map((m) => [keyOf(m.book, m.chapter, m.verse), m])));
  const [open, setOpen] = useState<Verse | null>(null), [word, setWord] = useState<Meaning | null>(null), [panel, setPanel] = useState<Panel>(mine ? "mine" : null), [size, setSize] = useState(0), [oops, setOops] = useState(false), [reading, setReading] = useState(0), [canSpeak, setCanSpeak] = useState(false);
  const top = useRef<HTMLDivElement>(null), first = useRef(true);
  const book = BOOKS[at.book]!, here = `${at.book}.${at.chapter}`, verses = page?.key === here ? page.verses : null;

  useEffect(() => { queueMicrotask(() => { setCanSpeak("speechSynthesis" in window); try { setSize(Number(localStorage.getItem("cz-bible-size") ?? 0) % 3); } catch { /* private mode */ } }); return () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); }; }, []);
  useEffect(() => {
    let live = true;
    loadBook(at.book).then((b) => { if (live) { setPage({ key: `${at.book}.${at.chapter}`, verses: b[at.chapter - 1]! }); setFailed(false); } }).catch(() => { if (live) setFailed(true); });
    void savePlace(slug, at.book + 1, at.chapter);
    return () => { live = false; };
  }, [slug, at.book, at.chapter]);
  useEffect(() => {
    if (!verses) return;
    if (at.from && at.from > 1) document.getElementById(`v${at.from}`)?.scrollIntoView({ block: "center" });
    else if (!first.current) top.current?.scrollIntoView({ block: "start" });
    first.current = false;
  }, [verses, at]);

  const hush = () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); setReading(0); };
  const goTo = useCallback((r: Ref) => { if ("speechSynthesis" in window) speechSynthesis.cancel(); setReading(0); setAt(r); setPanel(null); setOpen(null); history.replaceState(history.state, "", `?ref=${encodeURIComponent(refLabel(r))}`); }, []);
  const step = (d: 1 | -1) => {
    const c = at.chapter + d; if (c >= 1 && c <= book.chapters) return goTo({ book: at.book, chapter: c });
    const b = BOOKS[at.book + d]; if (b) goTo({ book: at.book + d, chapter: d === 1 ? 1 : b.chapters });
  };
  const markOf = (verse: number): Mark => marks.get(keyOf(at.book + 1, at.chapter, verse)) ?? { book: at.book + 1, chapter: at.chapter, verse, color: null, saved: false, note: null };
  const change = async (m: Mark): Promise<boolean> => {
    const k = keyOf(m.book, m.chapter, m.verse), before = marks.get(k), put = (v?: Mark) => setMarks((all) => { const n = new Map(all); if (v && (v.color || v.saved || v.note)) n.set(k, v); else n.delete(k); return n; });
    put(m); setOops(false); const { ok } = await saveMark(slug, m).catch(() => ({ ok: false })); if (!ok) { put(before); setOops(true); } return ok;
  };
  /** The device's own voice, one verse at a time so it can stop anywhere. */
  const listen = () => {
    if (reading) return hush(); if (!verses) return; speechSynthesis.cancel();
    const list = verses.filter(([v]) => !at.from || (v >= at.from && v <= (at.to ?? at.from)));
    list.forEach(([v, text], i) => { const u = new SpeechSynthesisUtterance(text); u.lang = "en-GB"; u.rate = 0.9; u.onstart = () => setReading(v); if (i === list.length - 1) u.onend = () => setReading(0); u.onerror = () => setReading(0); speechSynthesis.speak(u); });
    setReading(list[0]?.[0] ?? 0);
  };
  const chapterMark = markOf(0), told = new Set<string>();
  // each hard word is dotted once a chapter, so the page stays easy to read
  const isNew = (w: string) => !told.has(w) && !!told.add(w);

  return (
    <div ref={top} className="flex scroll-mt-20 flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${pill} !bg-gold`} onClick={() => setPanel("books")} data-testid="bible-pick">Books</button>
        <button type="button" className={pill} onClick={() => setPanel("search")}>Search</button>
        <button type="button" className={pill} onClick={() => setPanel("mine")}>My verses</button>
        {canSpeak ? <button type="button" className={pill} onClick={listen} aria-pressed={reading > 0}>{reading ? "Stop" : "Listen"}</button> : null}
        <button type="button" className={pill} aria-label={`Letter size ${size + 1} of 3`} onClick={() => setSize((s) => { const n = (s + 1) % 3; try { localStorage.setItem("cz-bible-size", String(n)); } catch { /* private mode */ } return n; })}><span className="text-sm">A</span><span className="text-xl leading-none">A</span></button>
      </div>
      {oops ? <p role="alert" className="rounded-[14px] bg-[#FFE1DA] p-3 font-bold text-[#7A1F0C]">That did not save. Check your internet and try again.</p> : null}

      <article className="rounded-[26px] border-[2.5px] border-ink bg-[#FFFDF7] p-5 shadow-[0_5px_0_var(--ink)]" data-testid="bible-page">
        <header className="mb-3 flex items-start gap-3">
          <div className="mr-auto">
            <h2 className="font-display text-[34px] font-black uppercase italic leading-none [font-stretch:72%]" data-testid="bible-title">{refLabel({ book: at.book, chapter: at.chapter })}</h2>
            <p className="mt-1 text-sm font-bold text-muted">{at.from ? `Today: ${refLabel(at).replace(/^.* /, "")}` : book.about}</p>
          </div>
          <button type="button" aria-pressed={chapterMark.saved} aria-label={chapterMark.saved ? "Remove bookmark" : "Bookmark this chapter"} onClick={() => void change({ ...chapterMark, saved: !chapterMark.saved })} className="grid h-11 w-11 flex-none place-items-center rounded-full border-[2.5px] border-ink">
            <svg width="20" height="20" viewBox="0 0 24 24" fill={chapterMark.saved ? "#F2B33D" : "none"} stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-5-6 5z" /></svg>
          </button>
        </header>
        {failed ? <p className="font-bold">This page did not load. <button type="button" className="min-h-11 underline" onClick={() => goTo({ ...at })}>Try again</button></p> : !verses ? <p className="font-bold text-muted">Opening the page</p> : (
          <div className="font-medium leading-[1.75]" style={{ fontSize: SIZES[size] }}>
            {verses.map((v) => { const m = markOf(v[0]), dim = at.from !== undefined && (v[0] < at.from || v[0] > (at.to ?? at.from)); return (
              <span key={v[0]} id={`v${v[0]}`} data-verse={v[0]} className={`${v[2] ? "mt-3 block" : ""} ${dim ? "text-[#6B6F86]" : ""}`} onClick={() => setOpen(v)}>
                <button type="button" aria-label={`Verse ${v[0]}${m.note ? ", has a note" : ""}`} onClick={(e) => { e.stopPropagation(); setOpen(v); }} className="-my-2 mr-1 inline-grid min-h-9 min-w-8 place-items-center align-middle text-[13px] font-black text-brand">{m.saved || m.note ? <span className="rounded-full bg-gold px-1.5 text-ink">{v[0]}</span> : v[0]}</button>
                <span className={`cursor-pointer whitespace-pre-line box-decoration-clone rounded-md px-0.5 ${reading === v[0] ? "outline-3 outline-gold" : ""}`} style={m.color ? { background: MARK_BG[m.color] } : undefined}>
                  {explain(v[1]).map((p, i) => p.meaning && isNew(p.meaning.word) ? <button key={i} type="button" className="underline decoration-dotted decoration-2 underline-offset-4" onClick={(e) => { e.stopPropagation(); setWord(p.meaning!); }}>{p.text}</button> : p.text)}
                </span>{" "}
              </span>
            ); })}
          </div>
        )}
      </article>
      {children}
      <nav aria-label="Chapters" className="flex justify-between gap-2">
        <button type="button" className={pill} disabled={at.book === 0 && at.chapter === 1} onClick={() => step(-1)}>Back a chapter</button>
        <button type="button" className={pill} disabled={at.book === 65 && at.chapter === 22} onClick={() => step(1)}>Next chapter</button>
      </nav>
      <p className="text-xs font-semibold text-muted">World English Bible, in the public domain. Tap a verse to colour it, save it or write a note. Tap a dotted word to see what it means.</p>

      {word ? <Sheet title={word.word} onClose={() => setWord(null)}><p className="text-xl font-bold" data-testid="word-meaning">{word.meaning}</p></Sheet> : null}
      {open ? <VerseSheet key={open[0]} label={refLabel({ book: at.book, chapter: at.chapter, from: open[0] })} text={open[1]} mark={markOf(open[0])} change={change} close={() => setOpen(null)} askFirst={canNote ? null : slug} /> : null}
      {panel === "books" ? <Books at={at} goTo={goTo} close={() => setPanel(null)} /> : null}
      {panel === "search" ? <Search goTo={goTo} close={() => setPanel(null)} /> : null}
      {panel === "mine" ? <Sheet title="My verses" onClose={() => setPanel(null)} wide><MyVerses marks={[...marks.values()]} goTo={goTo} /></Sheet> : null}
    </div>
  );
}

function VerseSheet({ label, text, mark, change, close, askFirst }: { askFirst: string | null; label: string; text: string; mark: Mark; change: (m: Mark) => Promise<boolean>; close: () => void }) {
  const [note, setNote] = useState(mark.note ?? ""), [busy, setBusy] = useState(false);
  return (
    <Sheet title={label} onClose={close}>
      <p className="whitespace-pre-line rounded-[16px] p-3 text-lg font-bold" style={{ background: mark.color ? MARK_BG[mark.color] : "#FFF3D6" }}>{text}</p>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Colour this verse">
        {MARK_COLOURS.map((c) => <button key={c} type="button" aria-label={`Colour it ${c}`} aria-pressed={mark.color === c} onClick={() => void change({ ...mark, color: mark.color === c ? null : c })} className={`h-12 w-12 rounded-full border-[2.5px] border-ink ${mark.color === c ? "outline-3 outline-offset-2 outline-[#2F5BFF]" : ""}`} style={{ background: MARK_BG[c] }} />)}
        <button type="button" aria-pressed={mark.saved} className={`${pill} ml-auto ${mark.saved ? "!bg-gold" : ""}`} onClick={() => void change({ ...mark, saved: !mark.saved })}>{mark.saved ? "Saved" : "Save verse"}</button>
      </div>
      {askFirst ? <NeedsGrownUp slug={askFirst} what="Notes open" /> : <><label className="flex flex-col gap-1 font-extrabold">My note
        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={3} placeholder="What do I want to remember?" className="rounded-[16px] border-2 border-ink bg-white p-3 text-base font-medium" />
      </label>
      <p className="-mt-2 text-sm font-bold text-muted">Only you can read your notes.</p>
      <button type="button" disabled={busy} className={gold} onClick={async () => { setBusy(true); const ok = await change({ ...mark, note: note.trim() || null }); setBusy(false); if (ok) close(); }}>{busy ? "Saving" : "Save my note"}</button></>}
    </Sheet>
  );
}

function Books({ at, goTo, close }: { at: Ref; goTo: (r: Ref) => void; close: () => void }) {
  const [book, setBook] = useState<number | null>(null);
  if (book !== null) return (
    <Sheet title={BOOKS[book]!.name} onClose={close} wide>
      <button type="button" className={`${pill} self-start`} onClick={() => setBook(null)}>All books</button>
      <p className="font-bold text-muted">{BOOKS[book]!.about}</p>
      <ul className="grid grid-cols-5 gap-2 sm:grid-cols-8">{Array.from({ length: BOOKS[book]!.chapters }, (_, i) => <li key={i}><button type="button" aria-label={`Chapter ${i + 1}`} onClick={() => goTo({ book, chapter: i + 1 })} className={`min-h-12 w-full rounded-[14px] border-2 border-ink text-lg font-black active:bg-gold ${at.book === book && at.chapter === i + 1 ? "bg-gold" : "bg-white"}`}>{i + 1}</button></li>)}</ul>
    </Sheet>
  );
  const list = (from: number, to: number) => (
    <ul className="grid gap-2 min-[420px]:grid-cols-2">{BOOKS.slice(from, to).map((b, i) => <li key={b.code}><button type="button" onClick={() => (b.chapters === 1 ? goTo({ book: from + i, chapter: 1 }) : setBook(from + i))} className={`flex min-h-14 w-full flex-col justify-center rounded-[16px] border-2 border-ink px-3 py-1.5 text-left active:bg-gold ${at.book === from + i ? "bg-gold" : "bg-white"}`}><span className="font-black">{b.name}</span><span className="text-xs font-bold text-muted">{b.about}</span></button></li>)}</ul>
  );
  return (
    <Sheet title="Pick a book" onClose={close} wide>
      <h3 className="text-lg font-black">New Testament</h3>{list(NEW_TESTAMENT_FROM, 66)}
      <h3 className="text-lg font-black">Old Testament</h3>{list(0, NEW_TESTAMENT_FROM)}
    </Sheet>
  );
}

function Search({ goTo, close }: { goTo: (r: Ref) => void; close: () => void }) {
  const [out, setOut] = useState<{ total: number; hits: [number, number, number, string][] } | "busy" | "failed" | null>(null);
  const run = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const q = String(new FormData(e.currentTarget).get("q") ?? "").trim(), r = parseRef(q); if (r) return goTo(r); if (q.length < 3) return;
    setOut("busy"); try { const res = await fetch(`/bible/search?q=${encodeURIComponent(q)}`); if (!res.ok) throw new Error(); setOut(await res.json()); } catch { setOut("failed"); }
  };
  return (
    <Sheet title="Search" onClose={close} wide>
      <form onSubmit={run} className="flex gap-2">
        <input name="q" type="search" autoFocus maxLength={80} aria-label="Words or a verse" placeholder="be strong, or John 3:16" className="min-h-12 min-w-0 flex-1 rounded-full border-[2.5px] border-ink bg-white px-4 text-base font-bold" />
        <button type="submit" className={gold}>Find</button>
      </form>
      <div role="status" className="font-bold">{out === "busy" ? "Looking" : out === "failed" ? "Search is not working right now. Try again soon." : out ? (out.total ? `${out.total} ${out.total === 1 ? "verse" : "verses"}${out.total > 40 ? ". Here are the first 40." : ""}` : "Nothing found. Try fewer words.") : null}</div>
      {out && typeof out === "object" ? <ul className="flex flex-col gap-2" data-testid="bible-hits">{out.hits.map(([b, c, v, t]) => <li key={keyOf(b, c, v)}><button type="button" onClick={() => goTo({ book: b - 1, chapter: c, from: v, to: v })} className="w-full rounded-[16px] border-2 border-ink bg-white p-3 text-left active:bg-gold"><span className="block font-black">{refLabel({ book: b - 1, chapter: c, from: v })}</span><span className="text-sm font-semibold">{t}</span></button></li>)}</ul> : null}
    </Sheet>
  );
}

/** Saved verses, colours and notes, in Bible order. Also the bookshelf in My House. */
export function MyVerses({ marks, goTo }: { marks: Mark[]; goTo: (r: Ref) => void }) {
  const [texts, setTexts] = useState<Record<string, string>>({});
  const sorted = [...marks].sort((a, b) => a.book - b.book || a.chapter - b.chapter || a.verse - b.verse), wanted = [...new Set(sorted.filter((m) => m.verse).map((m) => m.book))].join(",");
  useEffect(() => {
    let live = true;
    for (const b of wanted.split(",").filter(Boolean).map(Number)) loadBook(b - 1).then((chapters) => { if (live) setTexts((t) => { const n = { ...t }; chapters.forEach((c, i) => c.forEach(([v, x]) => { n[keyOf(b, i + 1, v)] = x; })); return n; }); }).catch(() => undefined);
    return () => { live = false; };
  }, [wanted]);
  if (!sorted.length) return <p className="text-lg font-bold">Nothing here yet. Open the Bible and tap a verse you like.</p>;
  return (
    <ul className="flex flex-col gap-2" data-testid="my-verses">
      {sorted.map((m) => { const r = { book: m.book - 1, chapter: m.chapter, ...(m.verse ? { from: m.verse, to: m.verse } : {}) }; return (
        <li key={keyOf(m.book, m.chapter, m.verse)}><button type="button" onClick={() => goTo(r)} className="flex w-full flex-col gap-1 rounded-[16px] border-2 border-ink p-3 text-left" style={{ background: m.color ? MARK_BG[m.color] : "#fff" }}>
          <span className="font-black">{refLabel(r)}{m.verse ? "" : " (bookmark)"}</span>
          {m.verse ? <span className="text-sm font-semibold">{texts[keyOf(m.book, m.chapter, m.verse)] ?? ""}</span> : null}
          {m.note ? <span className="whitespace-pre-wrap rounded-[10px] bg-white/80 px-2 py-1 text-sm font-bold">My note: {m.note}</span> : null}
        </button></li>); })}
    </ul>
  );
}
