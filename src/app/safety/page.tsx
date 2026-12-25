import { Art, MarketingPage, Section } from "@/components/marketing";

export const metadata = { title: "Safety", description: "How Champzz keeps children and their data safe." };

const LIVE = [
  { t: "Every club is walled off", d: "Each club's data lives behind rules enforced inside the database. Our automated tests try, for every kind of user, to read and change another club's records on every table. Every attempt must fail before we ship." },
  { t: "Nothing about a child is public", d: "No page that a stranger can open shows a child's name, photo, profile or scores. A club's public Clubhouse page shows the club, never its kids." },
  { t: "A forwarded code is not enough", d: "A child who uses a club's code themselves waits until a leader who knows them lets them in. Parents can only add a few children each, and a sudden rush of sign-ups pauses joining by itself." },
  { t: "Picture PINs that lock", d: "Kids sign in with 4 pictures. Five wrong tries locks the account for 15 minutes, longer each time, until it is reset by a teacher, a grown-up on the account or the child's own get-back-in code. Usernames are made up, never the child's real name." },
  { t: "Under 13s need a grown-up's yes", d: "A child under 13 can look round Champ Town as a guest, and what they do stays on their own device. An account opens only when a parent or guardian makes it, or a club confirms it has a parent's permission. We keep a dated record of that yes." },
  { t: "Collect the minimum", d: "Children who sign up themselves give us no name at all, and we keep an age group, not an age. Clubs and parents add a first name and a surname initial. No child email, phone number or birthday." },
  { t: "Everything sensitive is logged", d: "PIN resets, approvals, suspensions and code changes go into an audit log that nobody can edit." },
  { t: "Delete means delete", d: "Children, parents and club leaders can each delete an account themselves, and the data goes straight away. Accounts children made on their own are cleared after a year without a visit. Safeguarding records stay with the club." },
  { t: "Talk to Someone", d: "A child can tell a trusted adult something is wrong. If they choose to stay anonymous, the database hides who they are even from the adults reading it, and each club names the adult who reads them." },
  { t: "No hidden one-to-one channels", d: "Messages between adults and children are visible to the club's leaders, by default." },
  { t: "Pictures are checked", d: "Anything a child uploads waits for a teacher to look at it before their family sees it." },
];

export default function SafetyPage() {
  return (
    <MarketingPage>
      <section className="bg-brand px-4 py-14 text-white sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-4">
          <p className="text-sm font-extrabold uppercase tracking-widest text-gold">Safety</p>
          <h1 className="font-display text-5xl font-black italic uppercase leading-none">Safe by design</h1>
          <p className="max-w-2xl text-lg">Every promise on this page is backed by a rule in the database or an automated test, not just a line in the app.</p>
        </div>
      </section>
      <Section eyebrow="Today" title="How Champzz protects kids" tone="cream">
        <Art name="heart-tree" size={112} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {LIVE.map((x) => <div key={x.t} className="rounded-[20px] border border-line bg-surface p-5"><p className="font-extrabold">{x.t}</p><p className="mt-1 text-muted">{x.d}</p></div>)}
        </div>
      </Section>
      <Section eyebrow="Privacy law" title="Designed for the rules that protect children" tone="cream">
        <p className="max-w-3xl text-muted">Champzz is designed around Nigeria&apos;s Data Protection Act and built to be ready for the UK and EU GDPR and the US COPPA rules: minimum data, consent records, data export and deletion. This describes how the product is designed; it is not a legal certification.</p>
      </Section>
    </MarketingPage>
  );
}
