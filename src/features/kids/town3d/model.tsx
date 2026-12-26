"use client";

import { useEffect, useRef, useState } from "react";
import { parseAvatar } from "../avatar";
import { tourLink } from "./link";
import { pickQuality } from "./quality";
import { fresh } from "./save";
import type { Town } from "./world";

const nothing = () => undefined;

/** Champ Town with nobody in charge: drag to spin, pinch or press to come closer, and switch night for day. It opens at night, with the lights on. Keeps nothing on the device. */
export function Model() {
  const host = useRef<HTMLDivElement>(null), town = useRef<Town | null>(null);
  const [phase, setPhase] = useState<"loading" | "ready" | "failed">("loading"), [part, setPart] = useState(0), [night, setNight] = useState(true);
  useEffect(() => {
    let dead = false;
    import("./world").then(({ Town }) => {
      if (dead || !host.current) return;
      town.current = new Town(host.current, {
        model: true, tour: true, owner: "model", name: "Champ", avatar: parseAvatar(null), faith: true, home: true, preview: false, link: tourLink(), points: 0, level: "Champ", muted: true, quality: pickQuality(true),
        calm: matchMedia("(prefers-reduced-motion: reduce)").matches, save: { ...fresh(), intro: 4 }, onSave: nothing, onRoom: nothing, onToast: nothing, onRoute: nothing, onOverlay: nothing, onDid: nothing, onHud: nothing, onGuide: nothing, onCoins: nothing,
        onState: (s) => { setPart(s.progress); if (s.phase !== "loading") setPhase(s.phase); if (s.phase === "ready") town.current?.debug.hour(20); },
      });
    }).catch(() => { if (!dead) setPhase("failed"); });
    return () => { dead = true; town.current?.dispose(); town.current = null; };
  }, []);
  // the page this sits in hides its picture once the town is up
  useEffect(() => { if (phase !== "loading") window.parent.postMessage({ champTown: phase }, "*"); }, [phase]);
  const button = "grid h-12 min-w-12 place-items-center rounded-full bg-white px-4 text-[17px] font-extrabold text-ink shadow-[0_3px_0_rgba(10,10,11,.35)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink active:translate-y-px";
  return (
    <div className="fixed inset-0 select-none overflow-hidden bg-[#14204A] text-white" data-testid="town-model" data-phase={phase}>
      <h1 className="sr-only">Champ Town in 3D</h1>
      <div ref={host} className="absolute inset-0" />
      {phase === "loading" ? <p role="status" className="absolute inset-0 grid place-items-center text-[18px] font-extrabold">Building the town, {Math.round(part * 100)}%</p> : null}
      {phase === "failed" ? <p role="alert" className="absolute inset-0 grid place-items-center px-6 text-center text-[18px] font-extrabold">This device could not draw the town in 3D.</p> : null}
      {phase === "ready" ? (
        <div className="absolute bottom-4 left-4 flex gap-2.5">
          <button type="button" className={button} aria-label="Come closer" onClick={() => town.current?.zoom(-3)}>+</button>
          <button type="button" className={button} aria-label="Go further away" onClick={() => town.current?.zoom(3)}>−</button>
          <button type="button" className={button} onClick={() => { town.current?.debug.hour(night ? 10 : 20); setNight(!night); }}>{night ? "Day" : "Night"}</button>
        </div>
      ) : null}
    </div>
  );
}
