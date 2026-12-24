"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AvatarConfig } from "@/features/kids/avatar";
import type { Town, TownState } from "./world";
import { DOORS, MY_DAY, placeLabel, type DayKey, type OverlayKind, type PlaceId } from "./life";
import { Sheet } from "@/components/ui/sheet";
import { Overlay } from "./overlays";
import type { Sound } from "./sound";
import { getChoice, pickQuality, setChoice, type Choice } from "./quality";

const OUTDOORS = [["gate", "The town gate"], ["square", "The fountain"], ["playground", "The playground"], ["pond", "The duck pond"], ["garden", "The garden"], ["pitch", "The football pitch"], ["campfire", "The campfire"]] as const;
const today = () => new Intl.DateTimeFormat("en-CA").format(new Date());
const chip = "pointer-events-auto inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border-[2.5px] border-ink bg-[#FFFDF7] px-3.5 text-sm font-black text-ink shadow-[0_4px_0_var(--ink)] active:translate-y-[3px] active:shadow-[0_1px_0_var(--ink)]";
const Icon = ({ d, size = 20 }: { d: string; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

/** Champ Town in 3D: walk about as your own Champ. three.js and the town load only when this page opens. */
export function Town3D({ slug, firstName, avatar, faith, home, points, level, tour = false }: { slug: string; firstName: string; avatar: AvatarConfig; faith: boolean; home: boolean; points: number; level: string; /** Public look-around with no account: rooms that need one offer to make it. */ tour?: boolean }) {
  const host = useRef<HTMLDivElement>(null), town = useRef<Town | null>(null), router = useRouter();
  const [s, setS] = useState<TownState>({ phase: "loading", progress: 0, place: null, action: null, busy: false, seated: false });
  const [sheet, setSheet] = useState<"places" | "day" | "help" | null>(null), [overlay, setOverlay] = useState<{ kind: OverlayKind; sound: Sound } | null>(null), [toast, setToast] = useState<{ n: number; text: string } | null>(null);
  const [quality, setQuality] = useState<Choice | null>(null), [run, setRun] = useState(0);
  const [muted, setMuted] = useState(false), [done, setDone] = useState<DayKey[]>([]);
  const base = `/k/${encodeURIComponent(slug)}`, [joining, setJoining] = useState(false);
  const say = useCallback((text: string) => setToast((t) => ({ n: (t?.n ?? 0) + 1, text })), []);
  const tickOff = useCallback((k: DayKey) => setDone((d) => {
    if (d.includes(k) || !MY_DAY.some((m) => m.key === k)) return d;
    const n = [...d, k]; try { localStorage.setItem("cz-town-day", JSON.stringify({ date: today(), done: n })); } catch { /* private mode */ } return n;
  }), []);
  const go = useCallback((path: string) => { if (tour) { setOverlay(null); setJoining(true); } else router.push(`${base}/${path}`); }, [router, base, tour]);

  useEffect(() => {
    let dead = false, quiet = false;
    try { quiet = localStorage.getItem("cz-town-muted") === "1"; const d = JSON.parse(localStorage.getItem("cz-town-day") ?? "null"); queueMicrotask(() => { if (dead) return; setMuted(quiet); if (d?.date === today()) setDone(d.done); if (!localStorage.getItem("cz-town-helped")) setSheet("help"); }); } catch { /* private mode */ }
    import("./world").then(({ Town }) => {
      if (dead || !host.current) return; setQuality(getChoice());
      town.current = new Town(host.current, { name: firstName, avatar, faith, points, level, muted: quiet, quality: pickQuality(), calm: matchMedia("(prefers-reduced-motion: reduce)").matches, onState: setS, onToast: say, onRoute: go, onOverlay: (kind) => setOverlay({ kind, sound: town.current!.sound }), onDid: tickOff });
      if (process.env.NODE_ENV !== "production" || location.hostname === "localhost") (window as unknown as { __town?: Town }).__town = town.current;
    }).catch(() => { if (!dead) setS((q) => ({ ...q, phase: "failed" })); });
    return () => { dead = true; town.current?.dispose(); town.current = null; };
    // The town is built once per visit, and again when the pictures setting changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3600); return () => clearTimeout(t); }, [toast]);
  const closeHelp = () => { setSheet(null); try { localStorage.setItem("cz-town-helped", "1"); } catch { /* private mode */ } };
  const visit = (p: Parameters<Town["visit"]>[0]) => { setSheet(null); void town.current?.visit(p); };

  return (
    <div className="fixed inset-0 select-none overflow-hidden bg-[#BFE3F7] text-ink" data-testid="town3d" data-phase={s.phase} data-place={s.place ?? "outside"}>
      <h1 className="sr-only">Champ Town in 3D</h1>
      <div ref={host} className="absolute inset-0" />
      <div aria-hidden="true" className={`pointer-events-none absolute inset-0 bg-ink transition-opacity duration-200 motion-reduce:transition-none ${s.busy ? "opacity-100" : "opacity-0"}`} />

      {s.phase !== "ready" ? (
        <div className="absolute inset-0 z-20 grid place-items-center bg-[#BFE3F7] p-6 text-center">
          <div className="flex w-full max-w-sm flex-col items-center gap-4">
            <p className="font-display text-[clamp(48px,14vw,92px)] font-black uppercase italic leading-[.85] [font-stretch:70%]">Champ Town</p>
            {s.phase === "loading" ? (
              <>
                <div className="h-4 w-full overflow-hidden rounded-full border-[2.5px] border-ink bg-white" role="progressbar" aria-label="Opening the town" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(s.progress * 100)}><div className="h-full bg-gold transition-[width] duration-500" style={{ width: `${8 + s.progress * 92}%` }} /></div>
                <p className="font-extrabold">Opening the gates</p>
              </>
            ) : (
              <>
                <p className="text-lg font-extrabold">The 3D town could not open on this device. {tour ? "Try a newer phone, tablet or laptop." : "Everything in it is on the map too."}</p>
                <Link href={tour ? "/" : `${base}/home`} className={chip}>{tour ? "Back to Champzz" : "Go to the map"}</Link>
              </>
            )}
          </div>
        </div>
      ) : null}

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start gap-2 px-3 pt-[max(12px,env(safe-area-inset-top))]">
        <Link href={tour ? "/" : `${base}/home`} className={chip} aria-label={tour ? "Back to Champzz" : "Back to the map"}><Icon d="M15 18l-6-6 6-6" /><span>{tour ? "Exit" : "Map"}</span></Link>
        <span className="flex-1" />
        <button type="button" className={chip} onClick={() => setSheet("places")} disabled={s.phase !== "ready"}><Icon d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z" /><span className="max-[359px]:sr-only">Places</span></button>
        <button type="button" className={chip} onClick={() => setSheet("day")}><Icon d="M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9" /><span className="max-[359px]:sr-only">My day</span></button>
        <button type="button" className={`${chip} !px-0 w-11 justify-center`} aria-label="Sound" aria-pressed={!muted} onClick={() => { const m = !muted; setMuted(m); town.current?.sound.unlock(); town.current?.sound.setMuted(m); try { localStorage.setItem("cz-town-muted", m ? "1" : "0"); } catch { /* private mode */ } }}>
          <Icon d={muted ? "M4 9v6h4l5 5V4L8 9zM22 9l-6 6M16 9l6 6" : "M4 9v6h4l5 5V4L8 9zM17 8a5 5 0 0 1 0 8"} />
        </button>
      </div>

      {s.phase === "ready" ? (
        <>
          <Stick onMove={(x, y) => town.current?.setStick(x, y)} />
          <button type="button" aria-label="Jump" onPointerDown={() => town.current?.jump()} onKeyDown={(e) => { if (e.key === "Enter" && !e.repeat) town.current?.jump(); }} className="absolute bottom-[max(34px,calc(env(safe-area-inset-bottom)+18px))] right-5 z-10 grid h-[72px] w-[72px] touch-none place-items-center rounded-full border-[3px] border-ink bg-[#FFFDF7] shadow-[0_5px_0_var(--ink)] active:translate-y-1 active:shadow-[0_1px_0_var(--ink)]"><Icon d="M6 13l6-7 6 7M6 20l6-7 6 7" size={30} /></button>
          {s.action && !s.busy ? <button type="button" data-testid="town-action" onClick={() => town.current?.use()} className="absolute bottom-[max(128px,calc(env(safe-area-inset-bottom)+112px))] left-1/2 z-10 inline-flex min-h-14 max-w-[calc(100vw-32px)] -translate-x-1/2 items-center rounded-full border-[3px] border-ink bg-gold px-6 text-[17px] font-black shadow-[0_5px_0_var(--ink)] active:translate-y-1 active:shadow-[0_1px_0_var(--ink)] sm:bottom-10">{s.action}</button> : null}
        </>
      ) : null}
      <p role="status" className={`pointer-events-none absolute left-1/2 top-[calc(max(12px,env(safe-area-inset-top))+64px)] z-10 w-max max-w-[calc(100vw-32px)] -translate-x-1/2 rounded-[18px] bg-ink px-5 py-2.5 text-center text-[15px] font-extrabold text-cream transition-opacity duration-200 ${toast ? "opacity-100" : "opacity-0"}`}>{toast?.text}</p>

      {sheet === "places" ? (
        <Sheet title="Go to" onClose={() => setSheet(null)} wide>
          <ul className="grid gap-2 sm:grid-cols-2">
            {(Object.keys(DOORS) as PlaceId[]).map((id) => <li key={id}><button type="button" onClick={() => visit(id)} className="flex min-h-16 w-full flex-col justify-center rounded-[18px] border-[2.5px] border-ink bg-[#FFF3D6] px-4 py-2 text-left active:bg-gold"><span className="text-[17px] font-black">{placeLabel(id, faith)}</span><span className="text-sm font-bold text-muted">{DOORS[id].about}</span></button></li>)}
          </ul>
          <h3 className="text-lg font-black">Outside</h3>
          <ul className="flex flex-wrap gap-2">{OUTDOORS.map(([id, l]) => <li key={id}><button type="button" onClick={() => visit(id)} className="min-h-11 rounded-full border-2 border-ink bg-white px-4 text-[15px] font-extrabold active:bg-gold">{l}</button></li>)}</ul>
          <h3 className="text-lg font-black">Pictures</h3>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Pictures">
            {([["auto", "Choose for me"], ["low", "Smoothest"], ["medium", "Balanced"], ["high", "Prettiest"]] as const).map(([id, l]) => <button key={id} type="button" aria-pressed={quality === id} onClick={() => { setChoice(id); setSheet(null); setS((q) => ({ ...q, phase: "loading", progress: 0 })); setRun((n) => n + 1); }} className={`min-h-11 rounded-full border-2 border-ink px-4 text-[15px] font-extrabold active:bg-gold ${quality === id ? "bg-gold" : "bg-white"}`}>{l}</button>)}
          </div>
          <p className="text-sm font-bold text-muted">Is the town slow? Try Smoothest{tour ? "" : ", or use the map"}.</p>
        </Sheet>
      ) : null}
      {sheet === "day" ? (
        <Sheet title="My day" onClose={() => setSheet(null)}>
          <ul className="flex flex-col gap-2">
            {MY_DAY.map((m) => { const on = done.includes(m.key); return (
              <li key={m.key} className={`flex items-center gap-3 rounded-[18px] border-2 border-ink px-3 py-2.5 ${on ? "bg-[#D9F5E6]" : "bg-white"}`}>
                <span className={`grid h-8 w-8 flex-none place-items-center rounded-full border-[2.5px] border-ink ${on ? "bg-[#1E8F5A] text-white" : ""}`}>{on ? <Icon d="M5 12l5 5 9-10" size={17} /> : null}</span>
                <span><span className="block text-[16px] font-black">{m.label}{on ? <span className="sr-only"> (done)</span> : null}</span><span className="block text-sm font-bold text-muted">{m.hint}</span></span>
              </li>); })}
          </ul>
          <p className="text-sm font-bold text-muted">Do as many as you like. A new list starts every morning.</p>
        </Sheet>
      ) : null}
      {sheet === "help" && s.phase === "ready" ? (
        <Sheet title={tour ? "Welcome to Champ Town" : `Welcome, ${firstName}`} onClose={closeHelp}>
          <ul className="flex flex-col gap-3 text-[17px] font-bold">
            <li>Tap anywhere to walk there. Tap a door to go in.</li>
            <li>Drag to look around.<span className="hidden [@media(pointer:fine)]:inline"> Arrow keys walk, space jumps, E uses things.</span></li>
            <li>When a gold button shows up, press it to see what happens.</li>
          </ul>
          <button type="button" onClick={closeHelp} className="min-h-12 rounded-full border-[2.5px] border-ink bg-gold px-5 text-[17px] font-black shadow-[0_4px_0_var(--ink)]">Let me in</button>
        </Sheet>
      ) : null}
      {joining ? (
        <Sheet title="Make it yours" onClose={() => setJoining(false)}>
          <p className="text-[17px] font-bold">You are looking around. This part opens when you have your own Champzz account, with your own Champ, house and trophies.</p>
          <Link href="/start" className="inline-flex min-h-12 items-center justify-center rounded-full border-[2.5px] border-ink bg-gold px-5 text-[17px] font-black shadow-[0_4px_0_var(--ink)]">Create my account</Link>
        </Sheet>
      ) : null}
      {overlay ? <Overlay {...overlay} tour={tour} slug={slug} faith={faith} home={home} go={go} close={() => setOverlay(null)} done={tickOff} /> : null}
    </div>
  );
}

/** Thumb stick for touch screens. */
function Stick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const [k, setK] = useState<[number, number] | null>(null), id = useRef<number | null>(null);
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (id.current !== e.pointerId) return; const r = e.currentTarget.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } setK([x, y]); onMove(x, -y);
  };
  const end = (e: React.PointerEvent) => { if (id.current === e.pointerId) { id.current = null; setK(null); onMove(0, 0); } };
  return (
    <div aria-hidden="true" onPointerDown={(e) => { id.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
      className="absolute bottom-[max(18px,calc(env(safe-area-inset-bottom)+6px))] left-3 z-10 hidden h-[132px] w-[132px] touch-none place-items-center rounded-full border-[3px] border-white/80 bg-[rgba(11,16,38,.3)] [@media(pointer:coarse)]:grid">
      <span className="h-[60px] w-[60px] rounded-full border-[2.5px] border-ink bg-[#FFFDF7]" style={{ transform: k ? `translate(${k[0] * 38}px,${k[1] * 38}px)` : undefined }} />
    </div>
  );
}
