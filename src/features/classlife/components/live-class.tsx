"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Card, Pill, buttonClass } from "@/components/ui/primitives";
import { ChampAvatar } from "@/features/kids/components/champ-avatar";
import { runClass, staffRoom, type StaffRoom } from "@/features/classlife/server/live-class";

/** The teacher's side of a live class. It asks who is there every few seconds while the room is open and the page is showing. */
export function LiveClass({ slug, classId, name, first }: { slug: string; classId: string; name: string; first: StaffRoom }) {
  const [room, setRoom] = useState(first), [board, setBoard] = useState(first.board), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null), [said, setSaid] = useState(""), live = useRef(true);
  const load = useCallback(async () => { const r = await staffRoom(classId).catch(() => null); if (live.current && r) setRoom(r); return r; }, [classId]);
  useEffect(() => { live.current = true; if (!room.open) return () => { live.current = false; }; const t = setInterval(() => { if (!document.hidden) void load(); }, 4000); return () => { live.current = false; clearInterval(t); }; }, [room.open, load]);
  const run = async (what: Parameters<typeof runClass>[2], done: string) => { setBusy(true); setProblem(null); const e = await runClass(slug, classId, what).catch(() => "That did not go through. Check your internet and try again."); if (!e) await load(); setBusy(false); if (e) setProblem(e); setSaid(e ? "" : done); };
  const here = room.kids.filter((k) => k.here), hands = here.filter((k) => k.act === "hand"), order = [...hands, ...here.filter((k) => k.act !== "hand"), ...room.kids.filter((k) => !k.here)];
  return (
    <>
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="mr-auto text-xl font-extrabold">{name}</h2>
          <span data-testid="class-state">{room.open ? <Pill tone="ok">Open</Pill> : <Pill tone="neutral">Closed</Pill>}</span>
          {room.open ? <button type="button" disabled={busy} className={buttonClass("outline")} onClick={() => void run({ do: "close" }, "The classroom is closed.")}>Close the classroom</button>
            : <button type="button" disabled={busy || !room.kids.length} className={buttonClass("primary")} onClick={() => { setBoard(""); void run({ do: "open" }, "The classroom is open. Children in the class have been told."); }}>Open the classroom</button>}
        </div>
        {!room.kids.length ? <p className="font-bold">Nobody is in this class yet. Put children in it from the Overview page.</p> : null}
        {room.open ? (
          <>
            <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); void run({ do: "board", text: board }, "It is on the board."); }}>
              <label className="flex min-w-0 flex-1 basis-64 flex-col gap-2 text-[15px] font-extrabold">Write on the board<input value={board} maxLength={120} onChange={(e) => setBoard(e.target.value)} placeholder="Turn to Luke 15 together" className="cz-input min-h-12 w-full min-w-0 rounded-[16px] border-2 border-ink px-4 text-base font-normal" /></label>
              <button type="submit" disabled={busy} className={buttonClass("gold")}>Put it up</button>
            </form>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} className={buttonClass("outline")} onClick={() => void run({ do: "signal", what: "cheer" }, "Everyone got a cheer.")}>Well done, everyone</button>
              <button type="button" disabled={busy} className={buttonClass("outline")} onClick={() => void run({ do: "signal", what: "calm" }, "Everyone was asked to listen.")}>Quiet, please</button>
              <button type="button" disabled={busy || !hands.length} className={buttonClass("outline")} onClick={() => void run({ do: "signal", what: "hands" }, "All hands are down.")}>Hands down</button>
            </div>
          </>
        ) : null}
        <p role="status" className={`min-h-6 text-sm font-bold ${problem ? "text-danger" : "text-muted"}`}>{problem ?? said}</p>
      </Card>
      {room.kids.length ? (
        <Card>
          <h2 className="text-lg font-extrabold" data-testid="class-count">{room.open ? `${here.length} of ${room.kids.length} here${hands.length ? `, ${hands.length} with a hand up` : ""}` : `${room.kids.length} in this class`}</h2>
          <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-3">
            {order.map((k) => (
              <li key={k.n} className={`flex flex-col items-center gap-1 rounded-[18px] border-2 p-2 text-center ${k.act === "hand" ? "border-ink bg-gold" : k.here ? "border-ink bg-[#D9F5E6]" : "border-line bg-surface opacity-70"}`}>
                <ChampAvatar a={k.avatar} size={64} /><span className="max-w-full truncate text-[15px] font-extrabold">{k.name}</span>
                <span className="text-xs font-bold text-muted">{k.act === "hand" ? "Hand up" : k.act === "wave" ? "Waving" : k.act === "clap" ? "Clapping" : k.here ? "Here" : "Not here"}</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </>
  );
}
