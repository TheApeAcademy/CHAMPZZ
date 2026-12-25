"use client";
import { useEffect, useRef, useState } from "react";
import { PAGES } from "@/features/kids/studio/pages";
import { LESSONS, type Lesson } from "@/features/kids/town3d/lessons";
import { NEIGHBOURS } from "@/features/kids/town3d/story";
import { hush, speak } from "@/features/kids/town3d/voice";
import { BOOKS, HUNTS, speakerName, wordGrid, type Book } from "./books";

// The Library: picture books made from the town, short reads and sheets to print.

const btn = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-[2.5px] border-ink px-5 text-[16px] font-black text-ink shadow-[0_4px_0_var(--ink)] active:translate-y-[3px] active:shadow-[0_1px_0_var(--ink)] disabled:opacity-40";
const pic = (b: Book, i: number) => `/books/${b.id}-${i + 1}.webp`;

/** Prints one sheet without leaving the page. */
function printSheet(title: string, fill: (d: Document, body: HTMLElement) => Promise<void> | void) {
  const f = document.createElement("iframe"); f.title = "Print"; f.style.cssText = "position:fixed;width:0;height:0;border:0"; document.body.appendChild(f);
  const d = f.contentDocument!; const css = d.createElement("style"); css.textContent = "@page{margin:12mm}body{margin:0;font-family:system-ui,sans-serif;text-align:center;color:#000}h1{font-size:26pt;margin:0 0 4mm}p{font-size:14pt;margin:3mm 0}img{width:100%}table{margin:4mm auto;border-collapse:collapse}td{width:13mm;height:13mm;font-size:20pt;font-weight:700;border:1px solid #bbb}"; d.head.appendChild(css);
  const h = d.createElement("h1"); h.textContent = title; d.body.appendChild(h); const p = d.createElement("p"); p.textContent = "My first name: ____________________"; d.body.appendChild(p);
  void Promise.resolve(fill(d, d.body)).then(() => { f.contentWindow!.print(); setTimeout(() => f.remove(), 60_000); });
}
const printPage = (id: string, title: string) => printSheet(title, (d, b) => new Promise<void>((ok) => { const i = d.createElement("img"); i.onload = () => ok(); i.onerror = () => ok(); i.src = `/studio/page-${id}.webp`; b.appendChild(i); }));
const printHunt = (title: string, words: string[]) => printSheet(title, (d, b) => { const t = d.createElement("table"); for (const r of wordGrid(words)) { const tr = t.insertRow(); for (const c of r) tr.insertCell().textContent = c; } b.appendChild(t); const p = d.createElement("p"); p.textContent = `Can you find: ${words.join(", ")}`; b.appendChild(p); });

export function Library({ faith, preview, muted = false }: { faith: boolean; /** Not the live site, so lessons nobody has checked yet may show. */ preview: boolean; muted?: boolean }) {
  const [book, setBook] = useState<Book | null>(null), [read, setRead] = useState<Lesson | null>(null), head = "text-xl font-black";
  if (book) return <Reader key={book.id} book={book} muted={muted} back={() => setBook(null)} />;
  if (read) return <ShortRead l={read} back={() => setRead(null)} />;
  const lessons = faith ? LESSONS.filter((l) => l.checked || preview) : [], small = "flex min-h-12 w-full items-center gap-3 rounded-[16px] border-[2.5px] border-ink bg-white px-3 py-2 text-left text-[15px] font-extrabold active:bg-gold";
  return (
    <div className="flex flex-col gap-4" data-testid="library">
      <h3 className={head}>Picture books</h3>
      <ul className="grid grid-cols-2 gap-3">{BOOKS.filter((b) => faith || !b.faith).map((b) => (
        // eslint-disable-next-line @next/next/no-img-element
        <li key={b.id}><button type="button" onClick={() => setBook(b)} className="h-full w-full overflow-hidden rounded-[8px_18px_18px_8px] border-[2.5px] border-l-[9px] border-ink bg-[#FFF3D6] text-left shadow-[0_5px_0_var(--ink)] active:translate-y-[3px] active:shadow-[0_2px_0_var(--ink)]"><img src={pic(b, b.id === "noah" ? 11 : b.id === "moses" ? 4 : b.id === "daniel" ? 3 : 0)} alt="" width={500} height={375} loading="lazy" className="aspect-[4/3] w-full object-cover" /><span className="block px-3 pb-3 pt-2"><span className="block text-[17px] font-black leading-tight">{b.title}</span><span className="text-[13px] font-bold text-muted">{b.where}</span></span></button></li>))}</ul>
      {lessons.length ? <><h3 className={head}>Short reads</h3><ul className="flex flex-col gap-2">{lessons.map((l) => <li key={l.id}><button type="button" className={small} onClick={() => setRead(l)}><span className="min-w-0 flex-1"><span className="block text-[16px] font-black">{l.title}</span><span className="text-[13px] font-bold text-muted">{l.ref}</span></span></button></li>)}</ul></> : null}
      <h3 className={head}>Print and do</h3>
      <p className="-mt-2 text-[15px] font-bold text-muted">You need a printer. Ask a grown-up to help.</p>
      <ul className="grid gap-2 sm:grid-cols-2">{HUNTS.filter((h) => faith || !h.faith).map((h) => <li key={h.id}><button type="button" className={small} onClick={() => printHunt(h.title, h.words)}>{h.title}</button></li>)}</ul>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">{PAGES.map(([id, l]) => (
        // eslint-disable-next-line @next/next/no-img-element
        <li key={id}><button type="button" aria-label={`Print ${l}`} className="w-full rounded-[14px] border-2 border-ink bg-white p-1.5 active:bg-gold" onClick={() => printPage(id, l)}><img src={`/studio/page-${id}.webp`} alt="" loading="lazy" width={160} height={120} className="aspect-[4/3] w-full object-contain" /><span className="block text-[12px] font-extrabold leading-tight">{l}</span></button></li>))}</ul>
    </div>
  );
}

function Reader({ book, muted, back }: { book: Book; muted: boolean; back: () => void }) {
  const [n, setN] = useState(0), [aloud, setAloud] = useState(false), end = n === book.pages.length, page = book.pages[n], x = useRef<number | null>(null), top = useRef<HTMLDivElement>(null);
  useEffect(() => { if (aloud && page) speak(`book_${book.id}_${n + 1}`, page.who ?? "teller", page.say, muted); else hush(); return hush; }, [aloud, page, n, book.id, muted]);
  useEffect(() => { top.current?.scrollIntoView({ block: "nearest" }); const next = book.pages[n + 1]; if (next) new Image().src = pic(book, n + 1); }, [n, book]);
  const turn = (d: number) => setN((q) => Math.max(0, Math.min(book.pages.length, q + d)));
  return (
    <div ref={top} className="flex flex-col gap-3" data-testid="reader" role="group" aria-label={book.title} onKeyDown={(e) => { if (e.key === "ArrowRight") turn(1); if (e.key === "ArrowLeft") turn(-1); }} onPointerDown={(e) => { x.current = e.clientX; }} onPointerUp={(e) => { const d = x.current === null ? 0 : e.clientX - x.current; x.current = null; if (Math.abs(d) > 60) turn(d < 0 ? 1 : -1); }}>
      <div className="flex items-center gap-2"><button type="button" className={`${btn} bg-white`} onClick={back}>All books</button><button type="button" aria-pressed={aloud} className={`${btn} ml-auto ${aloud ? "bg-[#7EDDB4]" : "bg-[#C3DAFF]"}`} onClick={() => setAloud(!aloud)}>{aloud ? "Stop reading" : "Read to me"}</button></div>
      {end || !page ? <div className="flex flex-col gap-3 rounded-[20px] border-[2.5px] border-ink bg-[#FFF3D6] p-5"><p className="font-display text-3xl font-black italic uppercase">The end</p><p className="text-lg font-extrabold">{book.think}</p><p className="text-[15px] font-bold text-muted">{book.faith ? `Read the whole story in the Bible: ${book.where}.` : "You can meet them all in Champ Town."}</p></div>
        // eslint-disable-next-line @next/next/no-img-element
        : <><img src={pic(book, n)} alt="" draggable={false} width={1000} height={750} className="aspect-[4/3] w-full touch-pan-y select-none rounded-[18px] border-[2.5px] border-ink object-cover" /><div aria-live="polite" className="min-h-28">{speakerName(page.who) ? <p className="text-[15px] font-black text-muted">{speakerName(page.who)}</p> : null}<p className="text-[20px] font-extrabold leading-snug">{page.say}</p></div></>}
      <div className="flex items-center justify-between gap-2"><button type="button" className={`${btn} bg-white`} disabled={n === 0} onClick={() => turn(-1)}>Back</button><p className="text-sm font-extrabold text-muted">{end ? "" : `${n + 1} of ${book.pages.length}`}</p>{end ? <button type="button" className={`${btn} bg-gold`} onClick={() => setN(0)}>Read it again</button> : <button type="button" className={`${btn} bg-gold`} onClick={() => turn(1)}>Next</button>}</div>
    </div>
  );
}

function ShortRead({ l, back }: { l: Lesson; back: () => void }) {
  return (
    <article className="flex flex-col gap-3"><button type="button" className={`${btn} self-start bg-white`} onClick={back}>All books</button>
      <h3 className="text-2xl font-black">{l.title}</h3><p className="-mt-2 text-sm font-bold text-muted">{l.ref} · told by {NEIGHBOURS[l.who].name}</p>
      {l.story.map((p) => <p key={p} className="text-[18px] font-bold leading-relaxed">{p}</p>)}
      <blockquote className="rounded-[18px] border-[2.5px] border-ink bg-[#FFF3D6] p-4 text-[18px] font-extrabold">{l.verse}<footer className="text-sm font-bold text-muted">{l.verseRef}</footer></blockquote><p className="text-[17px] font-extrabold">{l.go}</p>
    </article>
  );
}
