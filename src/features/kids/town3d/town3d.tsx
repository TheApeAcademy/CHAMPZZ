"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Play } from "./play";
import type { AvatarConfig } from "@/features/kids/avatar";
import type { Town, TownState } from "./world";
import { DOORS, MY_DAY, placeLabel, type DayKey, type OverlayKind, type PlaceId } from "./life";
import { Sheet } from "@/components/ui/sheet";
import { Overlay } from "./overlays";
import type { Sound } from "./sound";
import { Coin, HudLayer, TaleList } from "./hud";
import type { Guide, Hud } from "./play";
import { fresh, further, readSave, type TownSave } from "./save";
import { NEIGHBOURS } from "./story";
import { getMyTown, saveMyTown } from "@/features/kids/server/town";
import { getClassRoom, getPost, getTownBuild } from "@/features/kids/server/classroom";
import { tourLink, type Act, type ClassRoom, type TownLink } from "./link";
import { getChoice, pickQuality, setChoice, type Choice } from "./quality";

const OUTDOORS = [["gate", "The town gate"], ["square", "The fountain"], ["playground", "The playground"], ["pond", "The duck pond"], ["garden", "The garden"], ["pitch", "The football pitch"], ["campfire", "The campfire"]] as const;
const today = () => new Intl.DateTimeFormat("en-CA").format(new Date());
const chip = "pointer-events-auto inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap max-[429px]:gap-1 max-[429px]:px-2.5 max-[429px]:text-[13px] [&>svg]:shrink-0 rounded-full border-[2.5px] border-ink bg-[#FFFDF7] px-3.5 text-sm font-black text-ink shadow-[0_4px_0_var(--ink)] active:translate-y-[3px] active:shadow-[0_1px_0_var(--ink)]";
const Icon = ({ d, size = 20 }: { d: string; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

const readLocal = (k: string): TownSave | null => { try { return readSave(JSON.parse(localStorage.getItem(k) ?? "null")); } catch { return null; } };
const writeLocal = (k: string, v: TownSave | null) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch { /* private mode */ } };

/** Champ Town in 3D: walk about as your own Champ. three.js and the town load only when this page opens. */
export function Town3D({ slug, firstName, avatar, faith, home, points, level, kidId, tour = false, preview = false }: { slug: string; firstName: string; avatar: AvatarConfig; faith: boolean; home: boolean; points: number; level: string; kidId?: string; /** Not the live site. */ preview?: boolean; /** Public look-around with no account: rooms that need one offer to make it. */ tour?: boolean }) {
  const host = useRef<HTMLDivElement>(null), town = useRef<Town | null>(null), router = useRouter();
  const [s, setS] = useState<TownState>({ phase: "loading", progress: 0, place: null, action: null, busy: false, seated: false, playing: false, roaming: false });
  const [sheet, setSheet] = useState<"places" | "day" | "help" | null>(null), [overlay, setOverlay] = useState<{ kind: OverlayKind; sound: Sound } | null>(null), [toast, setToast] = useState<{ n: number; text: string } | null>(null);
  const [quality, setQuality] = useState<Choice | null>(null), [run, setRun] = useState(0);
  const [muted, setMuted] = useState(false), [done, setDone] = useState<DayKey[]>([]);
  const [hud, setHud] = useState<Hud | null>(null), [guide, setGuide] = useState<Guide>(null), [coins, setCoins] = useState(0), pending = useRef<{ t: ReturnType<typeof setTimeout> | null; s: TownSave | null }>({ t: null, s: null }), mine = `cz-town-save-${kidId ?? "guest"}`;
  const [play, setPlay] = useState<Play | null>(null), [pet, setPet] = useState(""), [settled, setSettled] = useState(false), [room, setRoom] = useState<ClassRoom | null>(null), [news, setNews] = useState<ReturnType<Play["yard"]["today"]>>([]), [jobs, setJobs] = useState<ReturnType<Play["jobs"]>>([]);
  const see = useCallback((v: TownSave) => { setPet(v.pup.name ?? ""); setSettled(v.intro >= 4); }, []);
  const owner = kidId ?? "guest", base = `/k/${encodeURIComponent(slug)}`, [joining, setJoining] = useState(false);
  const say = useCallback((text: string) => setToast((t) => ({ n: (t?.n ?? 0) + 1, text })), []);
  const tickOff = useCallback((k: DayKey) => setDone((d) => {
    if (d.includes(k) || !MY_DAY.some((m) => m.key === k)) return d;
    const n = [...d, k]; try { localStorage.setItem("cz-town-day", JSON.stringify({ date: today(), done: n })); } catch { /* private mode */ } return n;
  }), []);
  const go = useCallback((path: string) => { if (tour) { setOverlay(null); setJoining(true); } else router.push(`${base}/${path}`); }, [router, base, tour]);

  /** Kept on this device at once, and sent to the kid's account a moment later. */
  const flush = useCallback(() => { const p = pending.current; if (p.t) clearTimeout(p.t); p.t = null; const v = p.s; p.s = null; if (v && !tour) void saveMyTown(slug, v).catch(() => undefined); }, [slug, tour]);
  const keep = useCallback((v: TownSave) => { see(v); writeLocal(mine, v); const p = pending.current; p.s = v; if (p.t) clearTimeout(p.t); p.t = setTimeout(flush, 2500); }, [flush, mine, see]);
  useEffect(() => { const f = () => { if (document.hidden) flush(); }; document.addEventListener("visibilitychange", f); return () => { document.removeEventListener("visibilitychange", f); flush(); }; }, [flush]);

  useEffect(() => {
    let dead = false, quiet = false;
    try { quiet = localStorage.getItem("cz-town-muted") === "1"; const d = JSON.parse(localStorage.getItem("cz-town-day") ?? "null"); queueMicrotask(() => { if (dead) return; setMuted(quiet); if (d?.date === today()) setDone(d.done); if (!localStorage.getItem("cz-town-helped")) setSheet("help"); }); } catch { /* private mode */ }
    Promise.all([import("./world"), tour ? null : getMyTown(slug).catch(() => null)]).then(([{ Town }, saved]) => {
      if (dead || !host.current) return; const guest = tour ? null : readLocal("cz-town-save-guest"), own = further(saved, readLocal(mine)), save = own ?? guest ?? fresh(); if (!own && guest) { writeLocal("cz-town-save-guest", null); keep(guest); } setCoins(save.coins); see(save); setQuality(getChoice());
      town.current = new Town(host.current, { owner, name: firstName, avatar, faith, home, preview, tour, link: tour ? tourLink() : ({ room: getClassRoom, build: getTownBuild, post: () => getPost(slug) } satisfies TownLink), onRoom: setRoom, points, level, muted: quiet, quality: pickQuality(), calm: matchMedia("(prefers-reduced-motion: reduce)").matches, onState: (q) => { setS(q); if (q.phase === "ready") setPlay(town.current?.play ?? null); }, onToast: say, onRoute: go, onOverlay: (kind) => setOverlay({ kind, sound: town.current!.sound }), onDid: tickOff, save, onSave: keep, onHud: setHud, onGuide: setGuide, onCoins: setCoins });
      if (process.env.NODE_ENV !== "production" || location.hostname === "localhost") (window as unknown as { __town?: Town }).__town = town.current;
    }).catch(() => { if (!dead) setS((q) => ({ ...q, phase: "failed" })); });
    return () => { dead = true; town.current?.dispose(); town.current = null; };
    // The town is built once per visit, and again when the pictures setting changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3600); return () => clearTimeout(t); }, [toast]);
  const closeHelp = () => { setSheet(null); try { localStorage.setItem("cz-town-helped", "1"); } catch { /* private mode */ } town.current?.play.hello(); };
  // a kid who has seen the welcome card before still gets met at the gate
  useEffect(() => { if (s.phase === "ready" && sheet === null && !s.busy) town.current?.play.hello(); }, [s.phase, s.busy, sheet]);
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

      <div hidden={s.playing || s.roaming} className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start gap-2 max-[429px]:gap-1 [&[hidden]]:hidden px-3 max-[429px]:px-2 pt-[max(12px,env(safe-area-inset-top))]">
        <Link href={tour ? "/" : `${base}/home`} className={chip} aria-label={tour ? "Back to Champzz" : "Back to the map"}><Icon d="M15 18l-6-6 6-6" /><span className="max-[429px]:sr-only">{tour ? "Exit" : "Map"}</span></Link>
        <span className="flex-1" />
        {s.phase === "ready" ? <span className={`${chip} !px-2.5`} data-testid="town-coins"><Coin /><span className="tabular-nums">{coins}</span><span className="sr-only"> coins</span></span> : null}
        <button type="button" className={chip} onClick={() => setSheet("places")} disabled={s.phase !== "ready"}><Icon d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z" /><span className="max-[379px]:sr-only">Places</span></button>
        <button type="button" className={chip} onClick={() => { setJobs(town.current?.play?.jobs() ?? []); setNews(town.current?.play?.yard.today() ?? []); setSheet("day"); }}><Icon d="M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9" /><span className="max-[379px]:sr-only">My day</span></button>
        <button type="button" className={`${chip} !px-0 w-11 justify-center`} aria-label="Sound" aria-pressed={!muted} onClick={() => { const m = !muted; setMuted(m); town.current?.sound.unlock(); town.current?.sound.setMuted(m); try { localStorage.setItem("cz-town-muted", m ? "1" : "0"); } catch { /* private mode */ } }}>
          <Icon d={muted ? "M4 9v6h4l5 5V4L8 9zM22 9l-6 6M16 9l6 6" : "M4 9v6h4l5 5V4L8 9zM17 8a5 5 0 0 1 0 8"} />
        </button>
      </div>

      {s.phase === "ready" && !s.playing ? (
        <>
          <Stick onMove={(x, y) => town.current?.setStick(x, y)} />
          <button type="button" aria-label="Jump" onPointerDown={() => town.current?.jump()} onKeyDown={(e) => { if (e.key === "Enter" && !e.repeat) town.current?.jump(); }} className="absolute bottom-[max(34px,calc(env(safe-area-inset-bottom)+18px))] right-5 z-10 grid h-[72px] w-[72px] touch-none place-items-center rounded-full border-[3px] border-ink bg-[#FFFDF7] shadow-[0_5px_0_var(--ink)] active:translate-y-1 active:shadow-[0_1px_0_var(--ink)]"><Icon d="M6 13l6-7 6 7M6 20l6-7 6 7" size={30} /></button>
          {s.action && !s.busy ? <button type="button" data-testid="town-action" onClick={() => town.current?.use()} className="absolute bottom-[max(128px,calc(env(safe-area-inset-bottom)+112px))] left-1/2 z-10 inline-flex min-h-14 max-w-[calc(100vw-32px)] -translate-x-1/2 items-center rounded-full border-[3px] border-ink bg-gold px-6 text-[17px] font-black shadow-[0_5px_0_var(--ink)] active:translate-y-1 active:shadow-[0_1px_0_var(--ink)] sm:bottom-10">{s.action}</button> : null}
          {guide && !s.busy && !s.roaming ? <button type="button" data-testid="town-guide" onClick={() => town.current?.play.lead()} className={`${chip} absolute left-3 top-[calc(max(12px,env(safe-area-inset-top))+56px)] z-10 !h-auto max-w-[min(320px,calc(100vw-24px))] !whitespace-normal py-2 text-left leading-tight`}><Icon d="M12 3l7 17-7-4-7 4z" size={18} /><span>{guide.text}{guide.count ? <span className="block text-[13px] text-muted">{guide.count}</span> : null}</span></button> : null}
          <div className="absolute bottom-[max(118px,calc(env(safe-area-inset-bottom)+102px))] right-5 z-10 flex flex-col items-center gap-3">
            {s.place === "home" ? <button type="button" aria-label="Decorate my house" onClick={() => town.current?.play.furnish()} className="grid h-14 w-14 place-items-center rounded-full border-[3px] border-ink bg-[#C3DAFF] shadow-[0_4px_0_var(--ink)] active:translate-y-1"><Icon d="M5 11V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4M3 12a2 2 0 0 1 4 0v3h10v-3a2 2 0 0 1 4 0v6H3zM5 18v2M19 18v2" size={26} /></button> : null}
            {pet && !s.roaming ? <button type="button" aria-label={`Play with ${pet}`} onClick={() => town.current?.play.paw()} className="grid h-14 w-14 place-items-center rounded-full border-[3px] border-ink bg-[#FFD9A8] shadow-[0_4px_0_var(--ink)] active:translate-y-1"><svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><ellipse cx="12" cy="16" rx="5" ry="4.200" /><circle cx="5.500" cy="10.500" r="2.200" /><circle cx="9.500" cy="6.500" r="2.300" /><circle cx="14.500" cy="6.500" r="2.300" /><circle cx="18.500" cy="10.500" r="2.200" /></svg></button> : null}
          </div>
        </>
      ) : null}
      {room?.open && s.place === "class" && !s.busy && !s.playing ? <ClassBar room={room} act={(a) => void town.current?.play.school.act(a)} /> : null}
      {hud && (s.playing || s.roaming) && play ? <HudLayer hud={hud} play={play} /> : null}
      <p role="status" className={`pointer-events-none absolute left-1/2 top-[calc(max(12px,env(safe-area-inset-top))+112px)] z-40 w-max max-w-[calc(100vw-32px)] -translate-x-1/2 rounded-[18px] bg-ink px-5 py-2.5 text-center text-[15px] font-extrabold text-cream transition-opacity duration-200 ${toast ? "opacity-100" : "opacity-0"}`}>{toast?.text}</p>

      {sheet === "places" ? (
        <Sheet title="Go to" onClose={() => setSheet(null)} wide>
          <ul className="grid gap-2 sm:grid-cols-2">
            {(Object.keys(DOORS) as PlaceId[]).map((id) => <li key={id}><button type="button" onClick={() => visit(id)} className="flex min-h-16 w-full flex-col justify-center rounded-[18px] border-[2.5px] border-ink bg-[#FFF3D6] px-4 py-2 text-left active:bg-gold"><span className="text-[17px] font-black">{placeLabel(id, faith)}</span><span className="text-sm font-bold text-muted">{DOORS[id].about}</span></button></li>)}
          </ul>
          {faith && settled ? <><h3 className="text-lg font-black">Step into a Bible story</h3><div className="-mt-3"><TaleList done={play?.save.tales ?? {}} pick={(id) => { setSheet(null); town.current?.play.tale(id); }} /></div></> : null}
          <h3 className="text-lg font-black">Make and read</h3>
          <div className="flex flex-wrap gap-2">{([["draw", "Creative Studio"], ["library", "The Library"]] as const).map(([k, l]) => <button key={k} type="button" onClick={() => { setSheet(null); if (town.current) setOverlay({ kind: k, sound: town.current.sound }); }} className="min-h-12 rounded-full border-[2.5px] border-ink bg-[#C3DAFF] px-5 text-[16px] font-black active:bg-gold">{l}</button>)}</div>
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
          {settled ? <><h3 className="text-lg font-black">Neighbours who need me</h3>
          <ul className="flex flex-col gap-2" data-testid="town-jobs">
            {jobs.map((j) => (
              <li key={j.id} className={`flex items-center gap-3 rounded-[18px] border-2 border-ink px-3 py-2.5 ${j.at === "done" ? "bg-[#D9F5E6]" : "bg-[#FFF3D6]"}`}>
                <span className="min-w-0 flex-1"><span className="block text-[16px] font-black">{j.d.title}</span><span className="flex items-center gap-1 text-sm font-bold text-muted">{NEIGHBOURS[j.d.who].name} · <Coin size={16} />{j.d.coins}</span></span>
                {j.at === "done" ? <span className="font-black text-[#1E8F5A]">Done</span> : <button type="button" onClick={() => { town.current?.play.chase(j.id); setSheet(null); }} className="min-h-11 rounded-full border-2 border-ink bg-gold px-4 text-[15px] font-black">Show me</button>}
              </li>))}
          </ul><h3 className="text-lg font-black">In town this week</h3>
          <ul className="flex flex-col gap-2" data-testid="town-week">
            {news.map((n) => (
              <li key={n.id} className={`flex items-center gap-3 rounded-[18px] border-2 border-ink px-3 py-2.5 ${n.done ? "bg-[#D9F5E6]" : "bg-[#E3ECFF]"}`}>
                <span className="min-w-0 flex-1"><span className="block text-[16px] font-black">{n.title}</span><span className="block text-sm font-bold text-muted">{n.about}</span></span>
                {n.done && n.id !== "build" ? null : <button type="button" onClick={() => { town.current?.play.chase(n.id); setSheet(null); }} className="min-h-11 rounded-full border-2 border-ink bg-gold px-4 text-[15px] font-black">Show me</button>}
              </li>))}
          </ul><h3 className="text-lg font-black">Looking after me</h3></> : null}
          <ul className="flex flex-col gap-2">
            {MY_DAY.map((m) => { const on = done.includes(m.key); return (
              <li key={m.key} className={`flex items-center gap-3 rounded-[18px] border-2 border-ink px-3 py-2.5 ${on ? "bg-[#D9F5E6]" : "bg-white"}`}>
                <span className={`grid h-8 w-8 flex-none place-items-center rounded-full border-[2.5px] border-ink ${on ? "bg-[#1E8F5A] text-white" : ""}`}>{on ? <Icon d="M5 12l5 5 9-10" size={17} /> : null}</span>
                <span><span className="block text-[16px] font-black">{m.label}{on ? <span className="sr-only"> (done)</span> : null}</span><span className="block text-sm font-bold text-muted">{m.hint}</span></span>
              </li>); })}
          </ul>
          <p className="text-sm font-bold text-muted">Do as many as you like. New jobs come every morning, and nothing is lost if you miss a day.</p>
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
      {overlay ? <Overlay {...overlay} owner={owner} preview={preview} muted={muted} tour={tour} slug={slug} faith={faith} home={home} go={go} close={() => setOverlay(null)} done={tickOff} /> : null}
    </div>
  );
}

/** While the teacher has the class open: three things a kid can do. No typing and no talking. */
function ClassBar({ room, act }: { room: ClassRoom; act: (a: Act) => void }) {
  const me = room.kids.find((k) => k.me), here = room.kids.filter((k) => k.here || k.me).length, [up, setUp] = useState(me?.act === "hand"), [seen, setSeen] = useState(me?.act);
  if (seen !== me?.act) { setSeen(me?.act); setUp(me?.act === "hand"); }
  const b = "min-h-12 rounded-full border-[2.5px] border-ink px-4 text-[15px] font-black shadow-[0_4px_0_var(--ink)] active:translate-y-[3px] active:shadow-[0_1px_0_var(--ink)]";
  return (
    <div className="absolute inset-x-0 top-[calc(max(12px,env(safe-area-inset-top))+56px)] z-10 flex flex-wrap items-center justify-center gap-2 px-3" data-testid="class-bar">
      <span className="rounded-full border-2 border-ink bg-[#7EDDB4] px-3 py-1.5 text-[13px] font-black">Class is open · {here} here</span>
      <button type="button" className={`${b} bg-[#FFFDF7]`} onClick={() => act("wave")}>Wave</button><button type="button" className={`${b} bg-[#FFFDF7]`} onClick={() => act("clap")}>Clap</button>
      <button type="button" aria-pressed={up} className={`${b} ${up ? "bg-[#7EDDB4]" : "bg-gold"}`} onClick={() => { act(up ? "down" : "hand"); setUp(!up); }}>{up ? "Hand down" : "Hand up"}</button>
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
