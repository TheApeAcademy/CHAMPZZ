import type { ReactNode } from "react";

/** Facts the legal pages share. Change them here, not in the pages. */
export const LEGAL = {
  operator: "Champzz Global",
  effective: "24 December 2026",
};

/** Set LEGAL_CONTACT_EMAIL in Vercel. Until then the pages point people to their club. */
export function contactEmail(): string | null {
  const v = process.env.LEGAL_CONTACT_EMAIL?.trim();
  return v && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v : null;
}

export function Contact() {
  const email = contactEmail();
  return email ? (
    <a href={`mailto:${email}`} className="font-bold underline">{email}</a>
  ) : (
    <span>your club leader, who will pass your message to us</span>
  );
}

export function LegalDoc({ title, intro, children }: { title: string; intro: ReactNode; children: ReactNode }) {
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-12 leading-relaxed sm:px-8 [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-extrabold [&_h3]:font-extrabold [&_ul]:list-disc [&_ul]:pl-6 [&_li]:mt-1">
      <h1 className="font-display text-4xl font-black italic uppercase">{title}</h1>
      <p className="text-sm font-bold opacity-70">Effective {LEGAL.effective}</p>
      <div className="rounded-[18px] border-[2.5px] border-ink bg-[#FCEBC4] p-4 font-semibold">{intro}</div>
      {children}
    </article>
  );
}
