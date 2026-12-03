import { KidShell } from "@/features/kids/components/kid-shell";
import { getKidSnapshot } from "@/features/kids/server/data";
import { supabaseServer } from "@/lib/supabase/server";
import { PictureIcon } from "@/features/kids/components/picture-pin";

export const metadata = { title: "Champ collection" };

const RARITY: Record<string, string> = { common: "Common", rare: "Rare", epic: "Epic", legend: "Legend" };
const SETS: { code: string | null; name: string }[] = [
  { code: "first_steps", name: "First Steps" },
  { code: "showing_up", name: "Showing Up" },
  { code: "big_brain", name: "Big Brain" },
  { code: "good_heart", name: "Good Heart" },
  { code: null, name: "Legend" },
];

/**
 * Each item is earned by doing something specific, or given by a leader.
 * Locked items say exactly how to earn them. Finishing a set wins a trophy.
 */
export default async function CollectionPage({ params }: PageProps<"/k/[org]/collection">) {
  const { org } = await params;
  const k = await getKidSnapshot(org);
  const supabase = await supabaseServer();
  const [{ data: items }, { data: mine }] = await Promise.all([
    supabase.from("collectibles").select("code, name, blurb, rarity, icon, color, how_to, set_code, faith, awardable").order("sort"),
    supabase.from("kid_collectibles").select("code, how, note, earned_at").eq("kid_id", k.kidId),
  ]);
  const owned = new Map((mine ?? []).map((m) => [m.code, m]));
  const catalogue = (items ?? []).filter((c) => !c.faith || k.org.faithMode || owned.has(c.code));
  const got = catalogue.filter((c) => owned.has(c.code)).length;

  return (
    <KidShell slug={org} clubName={k.org.name} active="other" little={k.little}>
      <h1 className="font-display text-3xl font-black italic uppercase">Champ collection</h1>
      <p className="-mt-2 font-bold text-muted" data-testid="collection-count">{got} of {catalogue.length} collected</p>
      <p className="-mt-2 text-sm font-semibold text-muted">Every item is earned by doing something. Finish a set to win a trophy!</p>
      <div className="flex flex-col gap-5" data-testid="collection">
        {SETS.map((set) => {
          const group = catalogue.filter((c) => c.set_code === set.code);
          if (group.length === 0) return null;
          const done = group.every((c) => owned.has(c.code));
          return (
            <section key={set.name} className="flex flex-col gap-2" data-set={set.code ?? "legend"}>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-black italic uppercase">{set.name}</h2>
                {set.code && done ? <span className="rounded-full bg-gold px-2 py-0.5 text-[11px] font-extrabold text-ink" data-testid={`set-done-${set.code}`}>Set complete!</span> : null}
              </div>
              <ul className="grid grid-cols-3 gap-2">
                {group.map((c) => {
                  const mineItem = owned.get(c.code);
                  const open = Boolean(mineItem);
                  return (
                    <li key={c.code} data-code={c.code} data-unlocked={open ? "yes" : "no"}
                      className={`flex flex-col items-center gap-1 rounded-[16px] p-3 text-center ${open ? "bg-surface" : "border-2 border-dashed border-line"}`}>
                      <span className="flex h-14 w-14 items-center justify-center rounded-full" style={{ background: open ? `${c.color}22` : "#EEE8DA" }}>
                        {open ? <PictureIcon index={c.icon} size={34} /> : <span className="font-display text-2xl font-black text-muted">?</span>}
                      </span>
                      <span className={`text-sm font-extrabold ${open ? "" : "text-muted"}`}>{open ? c.name : "Locked"}</span>
                      {open ? (
                        <>
                          <span className="text-[11px] font-bold text-muted">{RARITY[c.rarity]}</span>
                          {mineItem?.how === "award" ? (
                            <span className="text-[11px] font-bold text-brand">{mineItem.note ? `From a leader: ${mineItem.note}` : "From a leader"}</span>
                          ) : null}
                        </>
                      ) : (
                        <span className="text-[11px] font-bold leading-snug text-muted">{c.how_to}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </KidShell>
  );
}
