"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Sound } from "./sound";
import type { OverlayKind } from "./life";

// Things a kid does up close: draw, breathe, brush teeth, play an instrument.

export function Sheet({ title, onClose, children, wide = false, dark = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; dark?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); return () => d?.close(); }, []);
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }} aria-label={title}
      className={`m-auto max-h-[calc(100dvh-24px)] w-[calc(100vw-24px)] ${wide ? "max-w-3xl" : "max-w-md"} overflow-y-auto rounded-[28px] border-[3px] border-ink p-0 shadow-[0_8px_0_var(--ink)] backdrop:bg-[rgba(11,16,38,.55)] ${dark ? "bg-ink text-cream" : "bg-[#FFFDF7] text-ink"}`}>
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center gap-3">
          <h2 className="mr-auto font-display text-[30px] font-black uppercase italic leading-none [font-stretch:72%]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className={`grid h-11 w-11 flex-none place-items-center rounded-full border-[2.5px] ${dark ? "border-white/40" : "border-ink"}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

const big = "min-h-12 rounded-full border-[2.5px] border-ink bg-gold px-5 text-[16px] font-black text-ink shadow-[0_4px_0_var(--ink)] active:translate-y-[3px] active:shadow-[0_1px_0_var(--ink)]";
const COLOURS = ["#0B1026", "#FF5A3C", "#F2B33D", "#1E8F5A", "#2F5BFF", "#8A4FFF", "#FF7AB6", "#8D5524", "#FFFFFF"];
const NAMES = ["Ink", "Coral", "Gold", "Green", "Blue", "Purple", "Pink", "Brown", "White"];

function Draw() {
  const ref = useRef<HTMLCanvasElement>(null), last = useRef<{ x: number; y: number } | null>(null);
  const [c, setC] = useState(1);
  useEffect(() => {
    const cv = ref.current!, g = cv.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height);
    try { const s = localStorage.getItem("cz-town-drawing"); if (s) { const i = new Image(); i.onload = () => g.drawImage(i, 0, 0); i.src = s; } } catch { /* private mode */ }
  }, []);
  const save = () => { last.current = null; try { localStorage.setItem("cz-town-drawing", ref.current!.toDataURL("image/webp", 0.8)); } catch { /* full or private */ } };
  const at = (e: React.PointerEvent<HTMLCanvasElement>) => { const r = e.currentTarget.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 900, y: ((e.clientY - r.top) / r.height) * 600 }; };
  const line = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!last.current) return; const p = at(e), g = ref.current!.getContext("2d")!; g.strokeStyle = COLOURS[c]!; g.lineWidth = c === 8 ? 44 : 15; g.lineCap = "round"; g.beginPath(); g.moveTo(last.current.x, last.current.y); g.lineTo(p.x + 0.1, p.y); g.stroke(); last.current = p;
  };
  return (
    <>
      <canvas ref={ref} width={900} height={600} aria-label="Drawing paper" className="w-full touch-none rounded-[18px] border-[2.5px] border-ink bg-white"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = at(e); line(e); }} onPointerMove={line} onPointerUp={save} onPointerCancel={save} />
      <div className="flex flex-wrap items-center gap-2">
        {COLOURS.map((k, i) => <button key={k} type="button" aria-label={i === 8 ? "Eraser" : NAMES[i]} aria-pressed={c === i} onClick={() => setC(i)} className={`h-11 w-11 rounded-full border-[2.5px] border-ink ${c === i ? "outline-3 outline-offset-2 outline-[#2F5BFF]" : ""}`} style={{ background: k }} />)}
        <button type="button" className={`${big} ml-auto`} onClick={() => { const g = ref.current!.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, 900, 600); save(); }}>New paper</button>
      </div>
      <p className="text-sm font-bold text-muted">Your picture stays on this device. Nobody else can see it.</p>
    </>
  );
}

function Breathe({ talk }: { talk: () => void }) {
  const [n, setN] = useState(0); const steps = [["Breathe in", 4], ["Hold", 2], ["Breathe out", 6]] as const, s = steps[n % 3]!;
  useEffect(() => { const t = setTimeout(() => setN((k) => k + 1), s[1] * 1000); return () => clearTimeout(t); }, [n, s]);
  return (
    <div className="flex flex-col items-center gap-5 py-2 text-center">
      <div className="grid h-60 w-60 place-items-center"><div className="grid h-52 w-52 place-items-center rounded-full bg-[#CFE3FF] text-xl font-extrabold ease-in-out" style={{ transform: `scale(${n % 3 === 2 ? 0.5 : 1})`, transitionProperty: "transform", transitionDuration: `${n % 3 === 1 ? 0 : s[1]}s` }} /></div>
      <p className="text-2xl font-extrabold" aria-live="polite">{s[0]}</p>
      <p className="font-bold text-muted">Go as slowly as you like. You can stop at any time.</p>
      <button type="button" onClick={talk} className="min-h-12 rounded-full border-2 border-ink px-5 font-extrabold">I want to talk to someone</button>
    </div>
  );
}

const PARTS = ["Top, outside", "Bottom, outside", "Top, inside", "Bottom, inside", "Chewing sides", "Tongue, then rinse"];
function Brush({ sound, done }: { sound: Sound; done: () => void }) {
  const [left, setLeft] = useState(120), [on, setOn] = useState(false), part = Math.min(5, Math.floor((120 - left) / 20));
  useEffect(() => { if (!on || left <= 0) return; const t = setTimeout(() => { if (left === 1) { sound.play("cheer"); done(); } else if ((left - 1) % 20 === 0) sound.play("ding"); setLeft(left - 1); }, 1000); return () => clearTimeout(t); }, [on, left, sound, done]);
  return (
    <div className="flex flex-col gap-4">
      <p className="font-bold text-muted">Get your real toothbrush. Two minutes, all the way round.</p>
      <p className="font-display text-[72px] font-black italic leading-none tabular-nums" role="timer">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</p>
      <div className="h-4 overflow-hidden rounded-full border-2 border-ink bg-white"><div className="h-full bg-[#7EDDB4] transition-[width] duration-1000 ease-linear" style={{ width: `${((120 - left) / 120) * 100}%` }} /></div>
      <p className="text-xl font-extrabold" aria-live="polite">{left === 0 ? "All done. Shiny!" : on ? PARTS[part] : "Ready?"}</p>
      {left > 0 ? <button type="button" className={big} onClick={() => setOn(!on)}>{on ? "Pause" : left < 120 ? "Carry on" : "Start brushing"}</button> : null}
    </div>
  );
}

const KEYS = ["C", "D", "E", "F", "G", "A", "B", "C"], TUNE = [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0], BARS = ["#FF5A3C", "#FF9A3C", "#F2B33D", "#8CCB55", "#4FBF8B", "#5BB8F0", "#2F5BFF", "#8A4FFF"];
function Music({ kind, sound }: { kind: "piano" | "xylo" | "guitar" | "drums"; sound: Sound }) {
  const [step, setStep] = useState(0), drums = kind === "drums", n = drums ? 3 : 8;
  const hit = (i: number) => { sound.unlock(); if (drums) sound.play(i === 2 ? "kick" : "drum"); else { sound.note(i, kind); if (i === TUNE[step % TUNE.length]) setStep(step + 1); } };
  return (
    <>
      <div className="flex h-56 touch-none gap-1.5">
        {Array.from({ length: n }, (_, i) => (
          <button key={i} type="button" aria-label={drums ? `Drum ${i + 1}` : `Note ${KEYS[i]}${i === 7 ? " high" : ""}`} onPointerDown={(e) => { e.preventDefault(); hit(i); }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!e.repeat) hit(i); } }}
            className="flex min-w-0 flex-1 items-end justify-center rounded-[14px] border-[2.5px] border-ink pb-3 text-lg font-black text-ink shadow-[0_5px_0_var(--ink)] active:translate-y-1 active:shadow-none"
            style={{ background: kind === "piano" ? "#fff" : BARS[drums ? i * 3 : i], height: kind === "xylo" ? `${100 - i * 6}%` : "100%", outline: !drums && i === TUNE[step % TUNE.length] ? "5px solid #F2B33D" : undefined, outlineOffset: -9 }}>
            {drums ? "" : KEYS[i]}
          </button>
        ))}
      </div>
      <p className="font-bold text-muted">{drums ? "Make up a beat." : "Play anything you like, or follow the gold keys for a tune you know."}</p>
    </>
  );
}

const KIND = ["Say thank you to someone who helped you today.", "Tell a friend one thing you like about them.", "Ask someone new to play with you.", "Help tidy up without being asked.", "Draw a picture for somebody at home.", "Give someone the biggest smile you have.", "Let someone else go first."];

export function Overlay({ kind, sound, faith, home, go, close, done }: { kind: OverlayKind; sound: Sound; faith: boolean; home: boolean; go: (path: string) => void; close: () => void; done: (k: "brush" | "kind") => void }) {
  if (kind === "draw") return <Sheet title="My drawing" onClose={close} wide><Draw /></Sheet>;
  if (kind === "breathe") return <Sheet title="Slow breathing" onClose={close}><Breathe talk={() => go("talk")} /></Sheet>;
  if (kind === "brush") return <Sheet title="Brush time" onClose={close}><Brush sound={sound} done={() => done("brush")} /></Sheet>;
  if (kind === "kind") return (
    <Sheet title="A kind idea" onClose={close}>
      <p className="text-xl font-extrabold">{KIND[new Date().getDate() % KIND.length]}</p>
      <button type="button" className={big} onClick={() => { done("kind"); close(); }}>I will do it</button>
    </Sheet>
  );
  if (kind === "tablet") {
    const apps = [["Messages", "messages", "#2F5BFF"], ["My journal", "journal", "#8A4FFF"], ["Games", "games", "#FF5A3C"], ["Trophies", "trophies", "#F2B33D"], ["My cards", "collection", "#1E8F5A"], ["Events", "events", "#00A3C4"], ["My Champ", "my-champ", "#FF7AB6"], [faith ? "Verse" : "Quest", faith ? "verse" : "quest", "#5B3B8C"]].filter(([, p]) => !home || !["messages", "events"].includes(p!));
    return (
      <Sheet title="My tablet" onClose={close} dark>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {apps.map(([label, path, c]) => <li key={path}><button type="button" onClick={() => go(path!)} className="flex min-h-24 w-full flex-col items-start justify-end rounded-[20px] p-3 text-left text-[15px] font-black leading-tight text-white shadow-[inset_0_2px_0_rgba(255,255,255,.35)]" style={{ background: c, color: c === "#F2B33D" || c === "#FF7AB6" ? "#0B1026" : "#fff" }}>{label}</button></li>)}
        </ul>
      </Sheet>
    );
  }
  return <Sheet title={{ piano: "Piano", xylo: "Xylophone", guitar: "Guitar", drums: "Drums" }[kind]} onClose={close} wide><Music kind={kind} sound={sound} /></Sheet>;
}
