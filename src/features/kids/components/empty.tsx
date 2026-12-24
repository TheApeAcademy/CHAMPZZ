import Image from "next/image";
import type { ReactNode } from "react";

/** A friendly blank page for a kid: something to look at, and what to do meanwhile. */
export function Empty({ art, title, children, as: Tag = "div" }: { art: string; title: string; children?: ReactNode; as?: "div" | "li" }) {
  return (
    <Tag className="flex items-center gap-4 rounded-[24px] border-[2.5px] border-dashed border-ink/25 bg-surface p-4">
      <Image src={`/art/${art}.webp`} alt="" width={88} height={88} className="h-[88px] w-[88px] flex-none object-contain" />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-lg font-extrabold">{title}</p>
        {children ? <div className="text-[15px] text-muted">{children}</div> : null}
      </div>
    </Tag>
  );
}
