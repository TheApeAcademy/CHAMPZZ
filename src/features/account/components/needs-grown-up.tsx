import Link from "next/link";

/** Shown to an under-13 on their own where they would otherwise write or record. */
export function NeedsGrownUp({ slug, what }: { slug: string; what: string }) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-[20px] border-[2.5px] border-ink bg-[#FCEBC4] p-4 text-[#5A3F00]" data-testid="needs-grown-up">
      <p className="text-lg font-extrabold">{what} when a grown-up joins you.</p>
      <Link href={`/k/${slug}/account`} className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 font-extrabold text-cream">Add my grown-up</Link>
    </div>
  );
}
