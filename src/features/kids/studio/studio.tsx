"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { uploadStuff } from "@/features/delight/server/actions";
import { fill } from "./fill";
import { GREETINGS, PAGES, PAPERS, STICKERS, VERSES, drawPaper } from "./pages";
import { MOST, allPictures, binPicture, hang, hung, keepPicture, type Picture, type Thing } from "./shelf";

// The Creative Studio: paint, colour in, build a scene with stickers, or make a
// poster or a card. Pictures stay on this device unless a child in a club
// chooses to send one to their teacher, who checks it like any other upload.

const W = 1200, H = 900, COLOURS = [["#0B1026", "Ink"], ["#8D5524", "Brown"], ["#D9372A", "Red"], ["#FF7A3C", "Orange"], ["#F2B33D", "Gold"], ["#FFE45C", "Yellow"], ["#1E8F5A", "Green"], ["#8CCB55", "Lime"], ["#2F5BFF", "Blue"], ["#7CCBFF", "Sky"], ["#8A4FFF", "Purple"], ["#FF7AB6", "Pink"], ["#F3C9A5", "Peach"], ["#9AA3B2", "Grey"], ["#FFFFFF", "White"]] as const, SIZES = [8, 20, 46];
type Tool = "brush" | "felt" | "fill" | "rub" | "move";
const btn = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-[2.5px] border-ink px-4 text-[15px] font-black text-ink shadow-[0_4px_0_var(--ink)] active:translate-y-[3px] active:shadow-[0_1px_0_var(--ink)] disabled:opacity-40";
const rgb = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const image = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const blob = (c: HTMLCanvasElement, type = "image/webp", q = 0.9) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), type, q));
const sheetOf = (w = W, h = H) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const Svg = ({ d }: { d: string }) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const TOOLS: [Tool, string, string][] = [["brush", "Paint", "M4 20c3 0 5-1 5-4 0-1.500-1-3-3-3s-3 2-2.500 4M9 14L19 4l2 2L11 16"], ["felt", "Felt pen", "M4 20l2-6L16 4l4 4L10 18zM14 6l4 4"], ["fill", "Fill", "M5 11l8-8 8 8-8 8zM5 11h16M4 16c-1 2-1 4 0 4s1-2 0-4"], ["rub", "Rubber", "M4 15l9-9 7 7-6 6H8zM9 10l7 7"], ["move", "Move", "M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"]];

type Start = { page?: string; paper?: string; things?: Thing[]; title?: string; from?: Picture };

export function Studio({ owner, slug, club, faith, full = false }: { owner: string; slug: string; /** In a club, so there is a teacher to send a picture to. */ club: boolean; faith: boolean; /** Show the picks as a page of their own, not in a dialog. */ full?: boolean }) {
  const [open, setOpen] = useState<Start | null>(null), [shelf, setShelf] = useState<Picture[] | null>(null), [n, setN] = useState(0);
  const load = useCallback(() => { allPictures(owner).then(setShelf).catch(() => setShelf([])); }, [owner]); useEffect(load, [load]);
  const start = (s: Start) => { setN(n + 1); setOpen(s); };
  if (open) return <Easel key={n} start={open} owner={owner} slug={slug} club={club} full={full} fullShelf={(shelf?.length ?? 0) >= MOST} back={() => { setOpen(null); load(); }} />;
  const words = (id: number, text: string, y: number, size: number, colour = "#0B1026"): Thing => ({ id, kind: "words", text, x: W / 2, y, size, turn: 0, colour });
  const head = "text-xl font-black", tile = "overflow-hidden rounded-[18px] border-[2.5px] border-ink bg-white text-left shadow-[0_4px_0_var(--ink)] active:translate-y-[3px] active:shadow-[0_1px_0_var(--ink)]";
  return (
    <div className="flex flex-col gap-4" data-testid="studio">
      {shelf?.length ? <><h3 className={head}>My pictures</h3><Mine shelf={shelf} owner={owner} open={(p) => start({ from: p })} changed={load} /></> : null}
      <h3 className={head}>Start with paper</h3>
      <ul className="grid grid-cols-3 gap-3">{PAPERS.map(([id, label]) => <li key={id}><button type="button" className={`${tile} w-full`} onClick={() => start({ paper: id, title: label })}><PaperThumb paper={id} /><span className="block px-2 py-1.5 text-sm font-extrabold leading-tight">{label}</span></button></li>)}</ul>
      <h3 className={head}>Colour one in</h3>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{PAGES.map(([id, label]) => (
        // eslint-disable-next-line @next/next/no-img-element
        <li key={id}><button type="button" className={`${tile} w-full`} onClick={() => start({ page: id, title: label })}><img src={`/studio/page-${id}.webp`} alt="" loading="lazy" width={300} height={225} className="aspect-[4/3] w-full object-contain p-1" /><span className="block px-3 pb-2 text-[15px] font-extrabold">{label}</span></button></li>))}</ul>
      <h3 className={head}>Make a card</h3>
      <div className="flex flex-wrap gap-2">{GREETINGS.map((g) => <button key={g} type="button" className={`${btn} bg-[#FFE4F0]`} onClick={() => start({ paper: "cream", title: `${g} card`, things: [words(1, g, 170, 110, "#D9372A")] })}>{g}</button>)}</div>
      {faith ? <><h3 className={head}>Make a verse poster</h3>
        <ul className="flex flex-col gap-2">{VERSES.map((v) => <li key={v.ref}><button type="button" className="w-full rounded-[18px] border-[2.5px] border-ink bg-[#FFF3D6] px-4 py-3 text-left active:bg-gold" onClick={() => start({ paper: "day", title: v.ref, things: [words(1, v.text, 330, v.text.length < 50 ? 104 : 78), words(2, v.ref, 660, 54)] })}><span className="block text-[16px] font-extrabold">{v.text}</span><span className="text-sm font-bold text-muted">{v.ref}</span></button></li>)}</ul></> : null}
      <p className="text-sm font-bold text-muted">Your pictures stay on this device. Nobody else can see them{club ? " unless you send one to your teacher" : ""}.</p>
    </div>
  );
}

function PaperThumb({ paper }: { paper: string }) { const ref = useRef<HTMLCanvasElement>(null); useEffect(() => { const g = ref.current!.getContext("2d")!; g.setTransform(0.25, 0, 0, 0.25, 0, 0); drawPaper(g, paper, W, H); }, [paper]); return <canvas ref={ref} width={W / 4} height={H / 4} aria-hidden="true" className="block w-full border-b-2 border-ink" />; }

function Mine({ shelf, owner, open, changed }: { shelf: Picture[]; owner: string; open: (p: Picture) => void; changed: () => void }) {
  const [urls, setUrls] = useState<Record<string, string>>({}), [wall, setWall] = useState(() => hung(owner)), [sure, setSure] = useState<string | null>(null);
  useEffect(() => { const u = Object.fromEntries(shelf.map((p) => [p.id, URL.createObjectURL(p.whole)])); setUrls(u); return () => { for (const v of Object.values(u)) URL.revokeObjectURL(v); }; }, [shelf]); // eslint-disable-line react-hooks/set-state-in-effect
  const small = "min-h-11 rounded-full border-2 border-ink px-3 text-[13px] font-extrabold";
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3" data-testid="studio-shelf">
      {shelf.map((p) => (
        <li key={p.id} className="flex flex-col gap-1.5 rounded-[18px] border-[2.5px] border-ink bg-white p-1.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <button type="button" aria-label={`Open ${p.title}`} onClick={() => open(p)} className="block">{urls[p.id] ? <img src={urls[p.id]} alt="" className="aspect-[4/3] w-full rounded-[12px]" /> : <span className="block aspect-[4/3]" />}</button>
          {sure === p.id ? <div className="flex flex-col gap-1"><p className="px-1 text-sm font-extrabold">Throw it away for good?</p><div className="flex gap-1.5"><button type="button" className={`${small} bg-[#FFD3CB]`} onClick={() => { if (wall === p.id) { hang(owner, null); setWall(null); } void binPicture(p.id).then(changed); }}>Yes</button><button type="button" className={small} onClick={() => setSure(null)}>Keep it</button></div></div>
            : <div className="flex flex-wrap gap-1.5"><button type="button" aria-pressed={wall === p.id} className={`${small} ${wall === p.id ? "bg-[#7EDDB4]" : "bg-gold"}`} onClick={() => { const w = wall === p.id ? null : p.id; hang(owner, w); setWall(w); }}>{wall === p.id ? "In my house" : "Hang it up"}</button><button type="button" className={small} aria-label={`Throw away ${p.title}`} onClick={() => setSure(p.id)}>Bin</button></div>}
        </li>))}
    </ul>
  );
}

function Easel({ start, owner, slug, club, full, fullShelf, back }: { start: Start; owner: string; slug: string; club: boolean; full: boolean; fullShelf: boolean; back: () => void }) {
  const from = start.from, page = from ? from.page : (start.page ?? ""), paper = from ? from.paper : (start.paper ?? "white"), title = from?.title ?? start.title ?? "My picture";
  const view = useRef<HTMLCanvasElement>(null), paint = useRef<HTMLCanvasElement | null>(null), lines = useRef<HTMLImageElement | null>(null), walls = useRef<Uint8ClampedArray | null>(null), art = useRef(new Map<string, HTMLImageElement>()), past = useRef<{ px: ImageData | null; things: Thing[] }[]>([]), last = useRef<{ x: number; y: number } | null>(null), grab = useRef<{ id: number; dx: number; dy: number } | null>(null), id = useRef(from?.id ?? ""), dirty = useRef(false), kept = useRef<Promise<unknown>>(Promise.resolve());
  const [tool, setTool] = useState<Tool>(page ? "fill" : start.things?.length ? "move" : "brush"), [colour, setColour] = useState<string>(page ? "#F2B33D" : "#2F5BFF"), [size, setSize] = useState(1), [things, setThings] = useState<Thing[]>(from?.things ?? start.things ?? []), [on, setOn] = useState<number | null>(null), [drawer, setDrawer] = useState<"stickers" | "words" | null>(null), [text, setText] = useState(""), [undo, setUndo] = useState(0), [note, setNote] = useState(""), [ready, setReady] = useState(false), [sending, setSending] = useState<"no" | "ask" | "busy" | "sent">("no");
  const now = useRef(things); useEffect(() => { now.current = things; }, [things]);

  /** Everything in order: paper and paint, then the outline, then stickers and words. */
  const compose = useCallback((g: CanvasRenderingContext2D, k: number, chosen: number | null) => {
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); if (paint.current) g.drawImage(paint.current, 0, 0); if (lines.current) g.drawImage(lines.current, 0, 0, W, H);
    const font = getComputedStyle(document.documentElement).getPropertyValue("--font-archivo") || "sans-serif";
    for (const t of now.current) {
      g.save(); g.translate(t.x, t.y); g.rotate(t.turn); let w = t.size, h = t.size;
      if (t.kind === "sticker") { const i = art.current.get(t.name); if (i) { const s = t.size / Math.max(i.width, i.height); w = i.width * s; h = i.height * s; g.drawImage(i, -w / 2, -h / 2, w, h); } }
      else { const L = layOut(g, t.text, t.size, font); w = L.w; h = L.h; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; L.lines.forEach((l, i) => { const y = (i - (L.lines.length - 1) / 2) * t.size * 1.1; g.lineWidth = t.size * 0.2; g.strokeStyle = t.colour === "#FFFFFF" ? "#0B1026" : "#FFFFFF"; g.strokeText(l, 0, y); g.fillStyle = t.colour; g.fillText(l, 0, y); }); }
      if (chosen === t.id) { g.setLineDash([16, 12]); g.lineWidth = 5; g.strokeStyle = "#2F5BFF"; g.strokeRect(-w / 2 - 12, -h / 2 - 12, w + 24, h + 24); } g.restore();
    }
  }, []);
  const show = useCallback(() => { const c = view.current; if (c) compose(c.getContext("2d")!, 1, on); }, [compose, on]);
  const need = useCallback(async (list: Thing[]) => { await Promise.all(list.filter((t) => t.kind === "sticker" && !art.current.has(t.name)).map(async (t) => { if (t.kind === "sticker") art.current.set(t.name, await image(`/studio/s-${t.name}.webp`)); })).catch(() => undefined); }, []);

  useEffect(() => {
    let live = true; void (async () => {
      const c = sheetOf(), g = c.getContext("2d", { willReadFrequently: true })!; if (from) { const u = URL.createObjectURL(from.paint); g.drawImage(await image(u), 0, 0); URL.revokeObjectURL(u); } else drawPaper(g, paper, W, H);
      const l = page ? await image(`/studio/page-${page}.webp`) : null; await need(now.current); await document.fonts?.ready; if (!live) return;
      if (l) { const k = sheetOf(), q = k.getContext("2d", { willReadFrequently: true })!; q.drawImage(l, 0, 0, W, H); walls.current = q.getImageData(0, 0, W, H).data; } paint.current = c; lines.current = l; setReady(true);
    })().catch(() => { if (live) setNote("The paper did not load. Go back and try again."); }); return () => { live = false; };
  }, [from, page, paper, need]);
  useEffect(() => { if (ready) show(); }, [ready, show, things]);

  const keep = useCallback(async () => {
    if (!dirty.current || !paint.current) return; dirty.current = false; if (!id.current) { if (fullShelf) { setNote(`Your shelf is full (${MOST} pictures). Throw one away to keep this one.`); return; } id.current = crypto.randomUUID(); }
    const c = sheetOf(); compose(c.getContext("2d")!, 1, null); const p: Picture = { id: id.current, owner, title, page, paper, paint: await blob(paint.current, "image/webp", 1), things: now.current, whole: await blob(c), at: Date.now() };
    await keepPicture(p).then(() => setNote("Kept on this device.")).catch(() => { dirty.current = true; setNote("This device would not keep it. Use Save a copy instead."); });
  }, [compose, fullShelf, owner, title, page, paper]);
  const later = useRef<ReturnType<typeof setTimeout> | null>(null), touched = useCallback(() => { dirty.current = true; setNote(""); if (later.current) clearTimeout(later.current); later.current = setTimeout(() => { kept.current = kept.current.then(keep); }, 900); }, [keep]);
  useEffect(() => () => { if (later.current) clearTimeout(later.current); }, []);
  const flush = () => { if (later.current) clearTimeout(later.current); return (kept.current = kept.current.then(keep)); };
  /** Remember how it was, so one step can be taken back. */
  const mark = (pixels: boolean) => { past.current.push({ px: pixels && paint.current ? paint.current.getContext("2d")!.getImageData(0, 0, W, H) : null, things: now.current }); if (past.current.length > 10) past.current.shift(); setUndo(past.current.length); };
  const change = (next: Thing[]) => { now.current = next; setThings(next); touched(); };
  const takeBack = () => { const q = past.current.pop(); if (!q) return; if (q.px) paint.current!.getContext("2d")!.putImageData(q.px, 0, 0); setUndo(past.current.length); setOn(null); change(q.things); show(); };

  const at = (e: React.PointerEvent<HTMLCanvasElement>) => { const r = e.currentTarget.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
  const line = (a: { x: number; y: number }, b: { x: number; y: number }) => { const g = paint.current!.getContext("2d")!; g.save(); g.lineCap = g.lineJoin = "round"; g.strokeStyle = tool === "rub" ? "#ffffff" : colour; g.globalAlpha = tool === "felt" ? 0.32 : 1; g.lineWidth = SIZES[size]! * (tool === "felt" ? 1.7 : tool === "rub" ? 1.6 : 1); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x + 0.1, b.y); g.stroke(); g.restore(); };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!ready || (e.pointerType === "mouse" && e.button)) return; const p = at(e); e.currentTarget.setPointerCapture(e.pointerId);
    const hit = [...now.current].reverse().find((t) => { const s = t.kind === "sticker" ? t.size / 2 : 0, wide = t.kind === "words" ? Math.min(1080, t.text.length * t.size * 0.55) / 2 : s, high = t.kind === "words" ? Math.max(t.size, (t.text.length * t.size * t.size * 0.62) / 1080) * 0.7 : s; return Math.abs(p.x - t.x) < wide + 14 && Math.abs(p.y - t.y) < high + 14; });
    if (tool === "move") { setOn(hit?.id ?? null); if (hit) { mark(false); grab.current = { id: hit.id, dx: hit.x - p.x, dy: hit.y - p.y }; } return; }
    setOn(null); mark(true); const g = paint.current!.getContext("2d", { willReadFrequently: true })!;
    if (tool === "fill") { const im = g.getImageData(0, 0, W, H); if (fill(im.data, walls.current, W, H, p.x, p.y, rgb(colour))) { g.putImageData(im, 0, 0); touched(); } else { past.current.pop(); setUndo(past.current.length); } show(); return; }
    last.current = p; line(p, p); show(); touched();
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => { const p = at(e), h = grab.current; if (h) { change(now.current.map((t) => (t.id === h.id ? { ...t, x: Math.max(0, Math.min(W, p.x + h.dx)), y: Math.max(0, Math.min(H, p.y + h.dy)) } : t))); return; } if (!last.current) return; line(last.current, p); last.current = p; show(); touched(); };
  const up = () => { last.current = null; grab.current = null; };

  const next = () => Math.max(0, ...now.current.map((t) => t.id)) + 1;
  const stick = async (name: string) => { if (now.current.length >= 40) { setNote("That is a lot of stickers! Take one off first."); return; } const t: Thing = { id: next(), kind: "sticker", name, x: W / 2 + ((now.current.length * 97) % 300) - 150, y: H * 0.58, size: 330, turn: 0 }; await need([t]); mark(false); change([...now.current, t]); setOn(t.id); setTool("move"); setDrawer(null); };
  const write = () => { const w = text.trim(); if (!w) return; const t: Thing = { id: next(), kind: "words", text: w, x: W / 2, y: H * 0.2, size: w.length > 40 ? 62 : 92, turn: 0, colour }; mark(false); change([...now.current, t]); setOn(t.id); setTool("move"); setText(""); setDrawer(null); };
  const tweak = (f: (t: Thing) => Thing | null) => { if (on === null) return; mark(false); const list = now.current.flatMap((t) => (t.id === on ? (f(t) ?? []) : t)); change(list); if (!list.some((t) => t.id === on)) setOn(null); };
  const final = async (type: string, q?: number, k = 1) => { const c = sheetOf(W * k, H * k); compose(c.getContext("2d")!, k, null); return blob(c, type, q); };
  const copy = async () => { const u = URL.createObjectURL(await final("image/png")), a = document.createElement("a"); a.href = u; a.download = "my-champzz-picture.png"; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
  const print = async () => { const u = URL.createObjectURL(await final("image/png")), f = document.createElement("iframe"); f.style.cssText = "position:fixed;width:0;height:0;border:0"; f.title = "Print"; document.body.appendChild(f); const d = f.contentDocument!; d.write('<style>@page{size:landscape;margin:8mm}body{margin:0}img{width:100%;max-height:96vh;object-fit:contain}</style>'); const i = d.createElement("img"); i.onload = () => { f.contentWindow!.print(); setTimeout(() => { f.remove(); URL.revokeObjectURL(u); }, 60_000); }; i.src = u; d.body.appendChild(i); };
  const send = async () => { setSending("busy"); const data = new FormData(); data.set("picture", new File([await final("image/jpeg", 0.85)], "picture.jpg", { type: "image/jpeg" })); data.set("caption", title.slice(0, 100)); const r = await uploadStuff(slug, null as never, data).catch(() => ({ error: "That did not send. Check your internet and try again." })); const bad = r && "error" in r ? r.error : null; setNote(bad ?? "Sent! Your teacher will look at it."); setSending(bad ? "no" : "sent"); };
  const hangIt = async () => { dirty.current = true; await flush(); if (id.current) { hang(owner, id.current); setNote("It is on the wall in My House."); } };
  const chosen = things.find((t) => t.id === on), tab = (a: boolean) => `grid min-h-14 min-w-[58px] place-items-center rounded-[16px] border-[2.5px] border-ink px-2 py-1 text-[12px] font-extrabold ${a ? "bg-gold" : "bg-white"}`;
  return (
    <div className={`flex flex-col gap-3 ${full ? "" : "-mt-1"}`} data-testid="easel">
      <div className="flex items-center gap-2"><button type="button" className={`${btn} shrink-0 bg-white`} onClick={() => void flush().then(back)}>All pictures</button><h3 className="min-w-0 flex-1 truncate text-[16px] font-black">{title}</h3><button type="button" className={`${btn} bg-white`} disabled={!undo} onClick={takeBack}>Undo</button></div>
      <canvas ref={view} width={W} height={H} aria-label="Your picture" className={`w-full touch-none rounded-[18px] border-[3px] border-ink bg-white ${tool === "move" ? "cursor-move" : "cursor-crosshair"}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      {chosen ? <div className="flex flex-wrap gap-2" role="group" aria-label="Change what you picked"><button type="button" className={`${btn} bg-white`} onClick={() => tweak((t) => ({ ...t, size: Math.min(t.kind === "words" ? 220 : 900, t.size * 1.2) }))}>Bigger</button><button type="button" className={`${btn} bg-white`} onClick={() => tweak((t) => ({ ...t, size: Math.max(t.kind === "words" ? 28 : 90, t.size / 1.2) }))}>Smaller</button><button type="button" className={`${btn} bg-white`} onClick={() => tweak((t) => ({ ...t, turn: t.turn + Math.PI / 12 }))}>Turn</button>{chosen.kind === "words" ? <button type="button" className={`${btn} bg-white`} onClick={() => tweak((t) => (t.kind === "words" ? { ...t, colour } : t))}>Use this colour</button> : null}<button type="button" className={`${btn} bg-[#FFD3CB]`} onClick={() => tweak(() => null)}>Take off</button></div> : null}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Tools">
        {TOOLS.map(([t, l, d]) => <button key={t} type="button" aria-pressed={tool === t} className={tab(tool === t)} onClick={() => setTool(t)}><Svg d={d} />{l}</button>)}
        <button type="button" aria-expanded={drawer === "stickers"} className={tab(drawer === "stickers")} onClick={() => setDrawer(drawer === "stickers" ? null : "stickers")}><Svg d="M12 3l2.700 5.800 6.300.7-4.700 4.200 1.300 6.200L12 16.800 6.400 19.900l1.300-6.200L3 9.500l6.300-.7z" />Stickers</button>
        <button type="button" aria-expanded={drawer === "words"} className={tab(drawer === "words")} onClick={() => setDrawer(drawer === "words" ? null : "words")}><Svg d="M5 6V4h14v2M12 4v16M9 20h6" />Words</button>
      </div>
      {drawer === "stickers" ? <ul className="grid max-h-64 grid-cols-4 gap-2 overflow-y-auto rounded-[18px] border-2 border-ink bg-[#EEF4FF] p-2 sm:grid-cols-6">{STICKERS.map(([s, l]) => (
        // eslint-disable-next-line @next/next/no-img-element
        <li key={s}><button type="button" aria-label={l} className="grid aspect-square w-full place-items-center rounded-[14px] bg-white p-1.5 active:bg-gold" onClick={() => void stick(s)}><img src={`/studio/s-${s}.webp`} alt="" loading="lazy" className="max-h-full max-w-full object-contain" /></button></li>))}</ul> : null}
      {drawer === "words" ? <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); write(); }}><label className="flex min-w-0 flex-1 basis-52 flex-col gap-1 text-[15px] font-extrabold">What shall it say?<input value={text} maxLength={90} onChange={(e) => setText(e.target.value)} className="min-h-12 w-full rounded-[16px] border-2 border-ink bg-white px-4 text-base" /></label><button type="submit" className={`${btn} bg-gold`}>Add it</button></form> : null}
      {tool === "move" && drawer !== "words" && chosen?.kind !== "words" ? null : <div className="flex flex-wrap items-center gap-2">{tool === "rub" ? null : COLOURS.map(([c, l]) => <button key={c} type="button" aria-label={l} aria-pressed={colour === c} onClick={() => setColour(c)} className={`h-11 w-11 rounded-full border-[2.5px] border-ink ${colour === c ? "outline-3 outline-offset-2 outline-[#2F5BFF]" : ""}`} style={{ background: c }} />)}
        {tool === "fill" || tool === "move" ? null : <div className="flex gap-2" role="group" aria-label="How thick">{SIZES.map((s, i) => <button key={s} type="button" aria-label={["Thin", "Middle", "Thick"][i]} aria-pressed={size === i} onClick={() => setSize(i)} className={`grid h-11 w-11 place-items-center rounded-[14px] border-[2.5px] border-ink ${size === i ? "bg-gold" : "bg-white"}`}><span className="rounded-full bg-ink" style={{ width: 6 + i * 8, height: 6 + i * 8 }} /></button>)}</div>}</div>}
      <div className="flex flex-wrap gap-2 border-t-2 border-ink/15 pt-3"><button type="button" className={`${btn} bg-gold`} disabled={!ready} onClick={() => void hangIt()}>Hang it in my house</button>
        {club && sending !== "sent" ? <button type="button" className={`${btn} bg-[#C3DAFF]`} disabled={!ready || sending === "busy"} onClick={() => setSending("ask")}>Send to my teacher</button> : null}
        <button type="button" className={`${btn} bg-white`} disabled={!ready} onClick={() => void print()}>Print</button><button type="button" className={`${btn} bg-white`} disabled={!ready} onClick={() => void copy()}>Save a copy</button></div>
      {sending === "ask" ? <div className="flex flex-wrap items-center gap-2 rounded-[18px] border-2 border-ink bg-[#EEF4FF] p-3"><p className="basis-full text-[15px] font-extrabold">Your teacher will see this picture. Is your full name, school or address on it? If it is, rub it out first.</p><button type="button" className={`${btn} bg-gold`} onClick={() => void send()}>Send it</button><button type="button" className={`${btn} bg-white`} onClick={() => setSending("no")}>Not now</button></div> : null}
      <p role="status" className="min-h-6 text-[15px] font-extrabold text-muted">{note}</p>
    </div>
  );
}

function layOut(g: CanvasRenderingContext2D, text: string, size: number, font: string) { g.font = `900 ${size}px ${font}`; const lines: string[] = []; let l = "", w = 0; for (const q of text.split(/\s+/)) { const t = l ? `${l} ${q}` : q; if (g.measureText(t).width > W * 0.88 && l) { lines.push(l); l = q; } else l = t; } if (l) lines.push(l); for (const q of lines) w = Math.max(w, g.measureText(q).width); return { lines, w, h: lines.length * size * 1.1 }; }
