import { MarketingPage } from "@/components/marketing";
import { Contact, LEGAL, LegalDoc } from "@/features/legal/legal";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <MarketingPage>
      <LegalDoc
        title="Privacy Policy"
        intro={<>The short version: we collect as little as we can about children, we never sell anyone&apos;s data, we show no adverts, children under 13 need a grown-up&apos;s yes before we keep an account for them, and anyone can delete their account themselves.</>}
      >
        <h2>1. Who we are</h2>
        <p>Champzz is run by {LEGAL.operator} (&quot;we&quot;, &quot;us&quot;). This policy explains what we collect, why, who it is shared with and the rights you have. It applies to everyone who uses Champzz: club leaders, teachers, parents and guardians, and children.</p>
        <p>It is written to meet the Nigeria Data Protection Act 2023 (NDPA) and, for people in the European Union and European Economic Area, the General Data Protection Regulation (GDPR).</p>

        <h2>2. Our role and the club&apos;s role</h2>
        <p>Each club, school, church or family group on Champzz (a &quot;club&quot;) decides who joins and how it uses Champzz with its members. For information about a club&apos;s members, the club is the <strong>data controller</strong> and we are its <strong>data processor</strong>: we handle that information only to run Champzz for the club. For adult accounts, children who use Champzz without a club, security and our own service, we are the data controller.</p>

        <h2>3. What we collect</h2>
        <h3>Adults (leaders, teachers, parents and guardians)</h3>
        <ul>
          <li>Name, username, email address (optional for username accounts) and password. Passwords are stored only in scrambled (hashed) form.</li>
          <li>The clubs you belong to and your role in them.</li>
          <li>Messages, posts, lessons, events and other content you add.</li>
          <li>For club leaders: club name and settings. Champzz is free, so we collect no payment or card details.</li>
        </ul>
        <h3>Children</h3>
        <ul>
          <li><strong>When someone aged 13 to 17 makes their own account, or a child uses a club&apos;s code:</strong> whether they are under 13 or aged 13 to 17 (we ask their age but do not keep it), a username we make up, and a picture PIN and recovery code (stored hashed). We do not ask for their name.</li>
          <li><strong>When a parent or club adds or lets in a child:</strong> also a first name and surname initial.</li>
          <li>What they do in Champ Town: coins, house, puppy, garden and the neighbours they have helped.</li>
          <li>Points, trophies, streaks, game scores and the character they choose and, in a club, their class, attendance and check-in records.</li>
          <li>What they create: journal entries and Bible notes and highlights (only the child can read these in the app), uploads (checked by a teacher before anyone else sees them), verse recordings, quiz answers and messages with their teacher.</li>
          <li>&quot;Talk to Someone&quot; reports, where a child tells a trusted adult they are worried. These are safeguarding records and are treated with extra care.</li>
          <li>The consent their parent or guardian has given, where there is one.</li>
        </ul>
        <p><strong>We never ask children for</strong> an email address, phone number, home address, full surname, full date of birth or photo of themselves.</p>
        <h3>Everyone</h3>
        <ul>
          <li>Security records: sign-in attempts, the internet (IP) address they came from, and an audit log of sensitive actions such as approving a child or changing a role.</li>
        </ul>

        <h2>4. Why we use it, and our legal basis</h2>
        <ul>
          <li><strong>To provide Champzz</strong> to clubs and their members (performing our contract with the club and with you).</li>
          <li><strong>To keep children safe</strong>, including Talk to Someone and content checks (legitimate interests and, where it applies, legal obligations around child protection).</li>
          <li><strong>To keep accounts secure</strong> and stop abuse, for example limiting repeated sign-ups or wrong PINs (legitimate interests).</li>
          <li><strong>To give an under-13 an account</strong> (consent from their parent or guardian, given to us or to their club, which can be withdrawn at any time).</li>
        </ul>
        <p>We do not use anyone&apos;s data for advertising, we do not sell or rent it, and we do not build marketing profiles of children.</p>

        <h2>5. Children and their accounts</h2>
        <p>We ask how old someone is before anything else. Everyone aged 18 or over is sent to adult sign-up.</p>
        <ul>
          <li><strong>Under 13, as a guest:</strong> they can explore Champ Town without an account. What they do is kept on their own device and is not sent to us. We do not ask for a name or any contact details. If they say they are under 13, a cookie remembers that for one hour.</li>
          <li><strong>Under 13, with an account:</strong> a parent or guardian makes the account and agrees, or the child uses a club&apos;s code and the club confirms that a parent or guardian has agreed. Until the club lets them in we hold only a made-up username, the age group, hashed sign-in details and short-lived security records, and the account cannot be used. We keep a dated record of the agreement. It can be withdrawn at any time by deleting the account.</li>
          <li><strong>13 to 17:</strong> they can make their own account. A parent or guardian can be added at any time.</li>
        </ul>
        <p>A child who uses a club&apos;s code waits until a leader lets them in. Parents and guardians can see how their own child is doing, ask us what we hold, and have it deleted, whether or not they have an account. Send us the child&apos;s username, using the contact in section 14.</p>

        <h2>6. Who can see what</h2>
        <p>A child&apos;s information is seen only by that child and, if they have them, their club&apos;s leaders and teachers and the parents or guardians linked to them. Journals and Bible notes are for the child alone. Nothing about a child is public. Clubs are kept strictly separate: one club can never see another club&apos;s members.</p>

        <h2>7. Companies that help us run Champzz</h2>
        <p>We use a small number of trusted service providers, under contracts that require them to protect the data and use it only to provide their service to us:</p>
        <ul>
          <li><strong>Supabase</strong>: database, sign-in and file storage, hosted in the European Union (Ireland).</li>
          <li><strong>Vercel</strong>: runs and delivers the website.</li>
          <li><strong>Resend</strong>: sends account emails such as confirmations and password resets.</li>
          <li><strong>Have I Been Pwned</strong>: tells us if a new adult password has leaked elsewhere. It receives only a fragment of a scrambled version, never the password or who you are.</li>
        </ul>
        <p>We may also share information where the law requires it, or with the authorities where we believe a child is at risk of serious harm.</p>

        <h2>8. International transfers</h2>
        <p>Some providers may process data outside Nigeria or the EU, for example in the United States. Where that happens we rely on the safeguards the NDPA and GDPR allow, such as the European Commission&apos;s Standard Contractual Clauses and our providers&apos; data protection agreements.</p>

        <h2>9. How long we keep it</h2>
        <ul>
          <li><strong>Accounts</strong> last until someone deletes them. Children can delete their own in My account, parents from My kids, club leaders from the club&apos;s list, and adults in Account. A club&apos;s Org Admin can close the whole club in Club settings. The data goes from Champzz straight away, and from our provider&apos;s backups as those expire.</li>
          <li><strong>Accounts children made on their own</strong>, with no grown-up or club, are deleted after 12 months without a visit.</li>
          <li><strong>Children waiting for a club</strong> that never lets them in are deleted after 30 days.</li>
          <li><strong>Sign-in security records</strong>, including IP addresses, are deleted after 30 days, and alerts after 180 days.</li>
          <li><strong>Safeguarding records and audit logs</strong> are kept for as long as child protection and other laws require. If a club holds a Talk to Someone record about a child, that record and the child&apos;s name on it stay with the club when the account is deleted.</li>
        </ul>

        <h2>10. Keeping it secure</h2>
        <p>Data is encrypted in transit, passwords and PINs are hashed, every club&apos;s data is separated at the database level, repeated wrong sign-ins are locked out, and sensitive actions are logged. No system is perfectly secure; if a breach affects your data, we will tell you and the regulator as the law requires.</p>

        <h2>11. Your rights</h2>
        <p>You can delete your account yourself at any time. You can also ask to access or correct your data, ask us to restrict or stop using it, get a copy to take elsewhere, and withdraw any consent you have given. Parents and guardians can do this for their child. Because clubs control their members&apos; data, we may pass your request to your club, or ask you to contact them first. We reply within one month.</p>
        <p>If you are unhappy, you can complain to the <strong>Nigeria Data Protection Commission</strong> or, in the EU, to your local data protection authority. We would like the chance to put things right first.</p>

        <h2>12. Cookies</h2>
        <p>We only use the cookies needed to keep you signed in, keep Champzz secure and apply our age rule. Champ Town also keeps your progress and settings on your device. Pictures made in the Creative Studio stay on your device too, unless you choose to send one to your teacher. We use no advertising or tracking cookies, so there is nothing to opt out of.</p>

        <h2>13. Changes</h2>
        <p>If we make an important change to this policy we will tell club leaders by email or in Champzz before it takes effect. The date at the top shows when it last changed.</p>

        <h2>14. Contact us</h2>
        <p>For any privacy question or request, contact <Contact />.</p>
      </LegalDoc>
    </MarketingPage>
  );
}
