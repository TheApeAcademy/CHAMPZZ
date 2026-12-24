"use client";
import { useEffect, useRef, type ReactNode } from "react";

/** A dialog card: Escape, the cross or a tap outside closes it. */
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
