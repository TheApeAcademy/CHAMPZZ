"use client";
import { useEffect, useRef, useState } from "react";
import { DECOR, PUP_NAMES, TALES, type Decor, type TaleId, type Who } from "./save";
import { NEIGHBOURS, SHOP } from "./story";
import { TALE } from "./tales-text";
import type { Hud, Play } from "./play";

// The buttons and cards that sit over the 3D town while something is going on.

const btn = "pointer-events-auto inline-flex min-h-[52px] touch-none select-none items-center justify-center gap-2 rounded-full border-[3px] border-ink px-5 text-[17px] font-black leading-tight text-ink shadow-[0_5px_0_var(--ink)] active:translate-y-1 active:shadow-[0_1px_0_var(--ink)] disabled:opacity-45";
const card = "pointer-events-auto rounded-[26px] border-[3px] border-ink bg-[#FFFDF7] text-ink shadow-[0_6px_0_var(--ink)]";
const foot = "absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-3 px-3 pb-[max(18px,calc(env(safe-area-inset-bottom)+10px))]";
export const Coin = ({ size = 22 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.500" fill="#F2B33D" stroke="#0B1026" strokeWidth="2.200" /><path d="M12 6l1.800 3.800 4.100.500-3 2.900.800 4.100L12 15.300l-3.700 2 .800-4.100-3-2.900 4.100-.500z" fill="#FFE9A8" stroke="#0B1026" strokeWidth="1.200" strokeLinejoin="round" /></svg>;
const Cross = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.200" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>;

/** The moving marker for cooking, reeling, shooting and scrubbing. It reads the game every frame without re-rendering. */
function Bar({ play, kind }: { play: Play; kind: "needle" | "reel" | "fill" }) {
  const zone = useRef<HTMLDivElement>(null), pin = useRef<HTMLDivElement>(null), fill = useRef<HTMLDivElement>(null);
  useEffect(() => { let id = 0; const go = () => { const m = play.meter; if (zone.current) { zone.current.style.left = `${m.a * 100}%`; zone.current.style.width = `${(m.b - m.a) * 100}%`; } if (pin.current) pin.current.style.left = `${m.v * 100}%`; if (fill.current) fill.current.style.width = `${m.p * 100}%`; id = requestAnimationFrame(go); }; go(); return () => cancelAnimationFrame(id); }, [play]);
  return (
    <div className="flex w-full max-w-md flex-col gap-1.5" aria-hidden="true">
      {kind !== "fill" ? <div className="relative h-9 overflow-hidden rounded-full border-[3px] border-ink bg-[#FFF3D6]"><div ref={zone} className="absolute inset-y-0 bg-gold" /><div ref={pin} className="absolute inset-y-[-3px] w-3 -translate-x-1/2 rounded-full border-[3px] border-ink bg-white" /></div> : null}
      {kind !== "needle" ? <div className="h-5 overflow-hidden rounded-full border-[3px] border-ink bg-white"><div ref={fill} className="h-full bg-[#7EDDB4]" /></div> : null}
    </div>
  );
}

export function HudLayer({ hud, play }: { hud: Hud; play: Play }) {
  const press = (id: string) => play.press(id), first = useRef<HTMLButtonElement>(null), key = hud.kind === "talk" ? hud.text : hud.kind === "prize" ? hud.title : hud.kind;
  useEffect(() => { first.current?.focus({ preventScroll: true }); }, [key]);
  const quit = <button type="button" onClick={() => play.quit()} className={`${btn} absolute right-3 top-[max(12px,env(safe-area-inset-top))] z-30 !min-h-12 bg-[#FFFDF7] !px-4 !text-[15px]`}><Cross />Stop</button>;

  if (hud.kind === "talk") return (
    <>{hud.leave ? quit : null}
    <div className={foot} data-testid="town-talk">
      <div className={`${card} relative w-full max-w-xl px-5 pb-5 pt-7`}>
        <p className="absolute -top-5 left-5 rounded-full border-[3px] border-ink bg-gold px-4 py-1 text-[15px] font-black">{hud.name}{hud.job ? <span className="font-extrabold"> · {hud.job}</span> : null}</p>
        <p className="text-[19px] font-extrabold leading-snug" aria-live="polite">{hud.text}</p>
        <div className="mt-4 flex flex-wrap justify-end gap-2.5">{hud.choices.map((c, i) => <button key={c.id} ref={i === 0 ? first : undefined} type="button" onClick={() => press(c.id)} className={`${btn} ${/^\d$/.test(c.id) ? "bg-[#E3ECFF]" : i === 0 ? "bg-gold" : "bg-white"}`}>{c.label}</button>)}</div>
      </div>
    </div></>
  );
  if (hud.kind === "letter") return (
    <div className="absolute inset-0 z-30 grid place-items-center bg-[rgba(11,16,38,.5)] p-4" data-testid="town-letter">
      <div className={`${card} cz-rise w-full max-w-md !rounded-[14px] p-6`} role="dialog" aria-label="A letter for you">
        <p className="text-[14px] font-extrabold text-muted">A letter from your teacher</p><h2 className="mt-1 text-[26px] font-black leading-tight">{hud.title}</h2><p className="mt-2 whitespace-pre-line text-[17px] font-bold">{hud.body}</p>
        <div className="mt-5 flex flex-wrap gap-2.5"><button ref={first} type="button" onClick={() => press("now")} className={`${btn} bg-gold`}>Do it now</button><button type="button" onClick={() => press("later")} className={`${btn} bg-white`}>Keep it for later</button></div>
      </div>
    </div>
  );
  if (hud.kind === "tales") return (
    <div className="absolute inset-0 z-30 grid place-items-center bg-[rgba(11,16,38,.55)] p-3" data-testid="town-tales">
      <div className={`${card} max-h-[calc(100dvh-24px)] w-full max-w-2xl overflow-y-auto p-4 sm:p-5`} role="dialog" aria-label="Step into a story">
        <div className="flex items-center gap-3"><h2 className="mr-auto font-display text-[clamp(26px,7vw,34px)] font-black uppercase italic leading-none [font-stretch:72%]">Step into a story</h2><button type="button" aria-label="Close the book" onClick={() => press("end")} className={`${btn} !min-h-12 !w-12 !px-0 bg-white`}><Cross /></button></div>
        <TaleList done={play.save.tales} pick={press} art={(id) => <Art play={play} n={TALE[id].gift} className="h-20 w-20 flex-none rounded-[16px] border-[2.5px] border-ink sm:h-24 sm:w-24" />} />
      </div>
    </div>
  );
  if (hud.kind === "opening") return (
    <div className="absolute inset-0 z-30 grid place-items-center bg-[#0B1026] p-6 text-center text-cream" data-testid="town-opening">
      <div className="flex max-w-md flex-col items-center gap-3"><h2 className="font-display text-[clamp(40px,12vw,72px)] font-black uppercase italic leading-[.88] [font-stretch:70%]">{TALE[hud.tale].title}</h2><p className="text-[18px] font-extrabold text-gold">{TALE[hud.tale].where}</p><p className="text-[16px] font-bold" role="status">Opening the story</p></div>
    </div>
  );
  if (hud.kind === "prize") return (
    <div className={foot} data-testid="town-prize">
      <div className={`${card} cz-rise flex w-full max-w-lg items-center gap-4 p-4 sm:p-5`} role="alertdialog" aria-label={hud.title}>
        <Art play={play} n={hud.art} className="h-24 w-24 flex-none rounded-[20px] border-[3px] border-ink sm:h-32 sm:w-32" />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h2 className="font-display text-[clamp(24px,6vw,32px)] font-black uppercase italic leading-none [font-stretch:72%]">{hud.title}</h2><p className="text-[17px] font-bold">{hud.text}</p>
        <button ref={first} type="button" onClick={() => press("ok")} className={`${btn} mt-1 self-start bg-gold px-8`}>Lovely</button></div>
      </div>
    </div>
  );
  if (hud.kind === "name") return (
    <div className={foot} data-testid="town-name">
      <div className={`${card} w-full max-w-xl p-5`}><h2 className="text-[21px] font-black">This puppy is yours! What is its name?</h2>
        <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">{PUP_NAMES.map((n) => <li key={n}><button type="button" onClick={() => press(n)} className="pointer-events-auto min-h-12 w-full rounded-full border-[2.5px] border-ink bg-[#FFF3D6] text-[16px] font-black active:bg-gold">{n}</button></li>)}</ul></div>
    </div>
  );
  if (hud.kind === "game") return (
    <>
      {quit}
      <div className="pointer-events-none absolute left-3 top-[max(12px,env(safe-area-inset-top))] z-20 max-w-[min(440px,calc(100vw-130px))]"><div className={`${card} px-4 py-2.5`}><h2 className="text-[18px] font-black leading-tight">{hud.title}</h2><p className="text-[15px] font-bold leading-snug text-muted" aria-live="polite">{hud.hint}</p>{hud.score ? <p className="mt-1 text-[17px] font-black tabular-nums">{hud.score}</p> : null}</div></div>
      <div className={`${foot} pointer-events-none`} data-testid="town-game">
        {hud.bar ? <Bar play={play} kind={hud.bar} /> : null}
        <div className="flex max-w-2xl flex-wrap justify-center gap-2.5">
          {hud.buttons.map((b) => b.hold ? (
            <button key={b.id} type="button" className={`${btn} min-h-16 bg-gold px-9 text-[20px]`} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); play.hold(true); }} onPointerUp={() => play.hold(false)} onPointerCancel={() => play.hold(false)} onContextMenu={(e) => e.preventDefault()} onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); play.hold(true); } }} onKeyUp={() => play.hold(false)} onBlur={() => play.hold(false)}>{b.label}</button>
          ) : (
            <button key={b.id} type="button" disabled={b.done} onClick={() => press(b.id)} className={`${btn} ${b.main ? "bg-gold" : "bg-[#FFFDF7]"}`}>{b.colour ? <span className="h-6 w-6 rounded-full border-[2.5px] border-ink" style={{ background: b.colour }} /> : null}{b.done ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-label="Done"><path d="M5 12l5 5 9-10" /></svg> : null}{b.label}</button>
          ))}
        </div>
      </div>
    </>
  );
  if (hud.kind === "shop") return <Shop play={play} />;
  if (hud.kind === "decorate") return <Decorate play={play} hud={hud} />;
  return null;
}

/** The Bible stories, in the great book and in the Places list. */
export function TaleList({ done, pick, art }: { done: Record<string, number>; pick: (id: TaleId) => void; art?: (id: TaleId) => React.ReactNode }) {
  return (
    <ul className="mt-4 flex flex-col gap-3">
      {TALES.map((id) => <li key={id}><button type="button" onClick={() => pick(id)} className="pointer-events-auto flex w-full items-center gap-3.5 rounded-[20px] border-[2.5px] border-ink bg-[#FFF3D6] p-3 text-left active:bg-gold">
        {art?.(id)}<span className="min-w-0 flex-1"><span className="block text-[19px] font-black leading-tight">{TALE[id].title}</span><span className="mt-0.5 block text-[15px] font-bold leading-snug text-muted">{TALE[id].about}</span><span className="mt-1 block text-[13px] font-extrabold">{TALE[id].where}{done[id] ? " · You have been in this one" : ""}</span></span>
      </button></li>)}
    </ul>
  );
}

/** Pictures are drawn by the town itself, once, when they are first asked for. */
function Art({ play, n, className }: { play: Play; n: string; className: string }) {
  const [src, setSrc] = useState(""); useEffect(() => { let live = true; queueMicrotask(() => { if (live) setSrc(play.art(n)); }); return () => { live = false; }; }, [play, n]);
  // eslint-disable-next-line @next/next/no-img-element -- a data URL made on this device
  return src ? <img src={src} alt="" className={className} /> : <span className={`${className} block bg-[#FFEBC2]`} />;
}

function Shop({ play }: { play: Play }) {
  const [, again] = useState(0), s = play.save;
  return (
    <div className="absolute inset-0 z-30 grid place-items-center bg-[rgba(11,16,38,.45)] p-3" data-testid="town-shop">
      <div className={`${card} flex max-h-[calc(100dvh-24px)] w-full max-w-3xl flex-col`} role="dialog" aria-label="Auntie Teju's shop">
        <div className="flex items-center gap-3 border-b-[3px] border-ink p-4"><h2 className="mr-auto font-display text-[30px] font-black uppercase italic leading-none [font-stretch:72%]">Teju&apos;s shop</h2><p className="flex items-center gap-1.5 text-[19px] font-black tabular-nums"><Coin size={26} />{s.coins}<span className="sr-only"> coins</span></p><button type="button" aria-label="Close the shop" onClick={() => play.press("end")} className="grid h-12 w-12 flex-none place-items-center rounded-full border-[2.5px] border-ink"><Cross /></button></div>
        <ul className="grid grid-cols-2 gap-3 overflow-y-auto p-4 sm:grid-cols-3 md:grid-cols-4">
          {DECOR.map((d) => { const { name, price, from } = SHOP[d], have = s.have[d] ?? 0, can = price !== null && s.coins >= price; return (
            <li key={d} className="flex flex-col rounded-[20px] border-[2.5px] border-ink bg-white p-2.5">
              <Art play={play} n={d} className={`aspect-square w-full rounded-[14px] ${price === null && !have ? "opacity-45 grayscale" : ""}`} />
              <p className="mt-2 text-[16px] font-black leading-tight">{name}{have ? <span className="font-bold text-muted"> · {have} yours</span> : null}</p>
              {price === null ? <p className="mt-1 text-[13px] font-bold leading-snug text-muted">{from! in TALE ? (have ? "From a Bible story" : `Finish the story: ${TALE[from as TaleId].title}`) : have ? `From ${NEIGHBOURS[from as Who].name}` : `Be a good friend to ${NEIGHBOURS[from as Who].name}`}</p>
                : <button type="button" onClick={() => { play.press(d); again((n) => n + 1); }} disabled={!can} className="mt-auto inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border-[2.5px] border-ink bg-gold text-[16px] font-black disabled:bg-[#EFE8DA] disabled:text-muted"><Coin />{price}<span className="sr-only">{can ? " coins, buy" : " coins, not enough yet"}</span></button>}
            </li>); })}
        </ul>
        <p className="border-t-[3px] border-ink p-3 text-center text-[14px] font-bold text-muted">Help your neighbours to earn coins. Nothing here costs real money.</p>
      </div>
    </div>
  );
}

function Decorate({ play, hud }: { play: Play; hud: Extract<Hud, { kind: "decorate" }> }) {
  const mine = DECOR.filter((d) => play.left(d) > 0);
  return (
    <>
      <div className="pointer-events-none absolute left-3 top-[max(12px,env(safe-area-inset-top))] z-20 max-w-[min(440px,calc(100vw-140px))]"><div className={`${card} px-4 py-2.5`}><h2 className="text-[18px] font-black">Decorate my house</h2><p className="text-[15px] font-bold leading-snug text-muted">{hud.held ? "Tap the floor to move it. Green means it fits." : "Pick something, or tap a thing you already put out."}</p></div></div>
      <button type="button" onClick={() => play.press("end")} className={`${btn} absolute right-3 top-[max(12px,env(safe-area-inset-top))] z-30 bg-gold`}>Finished</button>
      <div className={`${foot} pointer-events-none`} data-testid="town-decorate">
        {hud.held ? (
          <div className="flex flex-wrap justify-center gap-2.5"><button type="button" className={`${btn} bg-gold`} onClick={() => play.press("put")}>Put it here</button><button type="button" className={`${btn} bg-white`} onClick={() => play.press("turn")}>Turn it</button><button type="button" className={`${btn} bg-white`} onClick={() => play.press("away")}>{hud.moving ? "Put it away" : "Not now"}</button></div>
        ) : mine.length ? (
          <ul className="pointer-events-auto flex max-w-full gap-2.5 overflow-x-auto p-1">{mine.map((d: Decor) => <li key={d}><button type="button" onClick={() => play.press(`item:${d}`)} className="w-24 rounded-[18px] border-[2.5px] border-ink bg-[#FFFDF7] p-1.5 text-center active:bg-gold"><Art play={play} n={d} className="aspect-square w-full rounded-[12px]" /><span className="mt-1 block text-[13px] font-black leading-tight">{SHOP[d].name}{play.left(d) > 1 ? ` x${play.left(d)}` : ""}</span></button></li>)}</ul>
        ) : <p className={`${card} px-5 py-3 text-[16px] font-extrabold`}>Everything is out. Auntie Teju has more in her shop.</p>}
      </div>
    </>
  );
}
