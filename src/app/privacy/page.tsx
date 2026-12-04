import { MarketingPage } from "@/components/marketing";
import { Contact, LEGAL, LegalDoc } from "@/features/legal/legal";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <MarketingPage>
      <LegalDoc
        title="Privacy Policy"
        intro={<>The short version: we collect as little as we can about children, we never sell anyone&apos;s data, we show no adverts, and a child&apos;s information is only ever seen by their own club and their own parents.</>}
      >
        <h2>1. Who we are</h2>
        <p>Champzz is run by {LEGAL.operator} (&quot;we&quot;, &quot;us&quot;). This policy explains what we collect, why, who it is shared with and the rights you have. It applies to everyone who uses Champzz: club leaders, teachers, parents and guardians, and children.</p>
        <p>It is written to meet the Nigeria Data Protection Act 2023 (NDPA) and, for people in the European Union and European Economic Area, the General Data Protection Regulation (GDPR).</p>

        <h2>2. Our role and the club&apos;s role</h2>
        <p>Each club, school, church or family group on Champzz (a &quot;club&quot;) decides who joins and how it uses Champzz with its members. For information about a club&apos;s members, the club is the <strong>data controller</strong> and we are its <strong>data processor</strong>: we handle that information only to run Champzz for the club. For adult accounts, payments, security and our own service, we are the data controller.</p>

        <h2>3. What we collect</h2>
        <h3>Adults (leaders, teachers, parents and guardians)</h3>
        <ul>
          <li>Name, username, email address (optional for username accounts) and password. Passwords are stored only in scrambled (hashed) form.</li>
          <li>The clubs you belong to and your role in them.</li>
          <li>Messages, posts, lessons, events and other content you add.</li>
          <li>For club leaders: club name, settings, plan and payment records. Card payments are handled by Flutterwave; we never see or store full card details.</li>
        </ul>
        <h3>Children</h3>
        <ul>
          <li>First name and surname initial, a made-up username and a picture PIN (stored hashed).</li>
          <li>Their club and class, attendance and check-in records, points, trophies, streaks and game scores.</li>
          <li>What they create: journal entries, uploads (checked by a teacher before anyone else sees them), verse recordings, quiz answers and messages with their teacher.</li>
          <li>&quot;Talk to Someone&quot; reports, where a child tells a trusted adult they are worried. These are safeguarding records and are treated with extra care.</li>
          <li>Champ Buddy chats, only where the child&apos;s parent or guardian has turned Champ Buddy on.</li>
          <li>The consent their parent or guardian has given.</li>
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
          <li><strong>To take payment</strong> and keep financial records (contract and legal obligation).</li>
          <li><strong>For optional features</strong> such as Champ Buddy (consent from the child&apos;s parent or guardian, which can be withdrawn at any time).</li>
        </ul>
        <p>We do not use anyone&apos;s data for advertising, we do not sell or rent it, and we do not build marketing profiles of children.</p>

        <h2>5. Children&apos;s data and parental consent</h2>
        <p>Children are added by their club or by a parent or guardian. A child who starts an account on their own stays locked until a parent, guardian or their club approves it. Clubs must get a parent&apos;s or guardian&apos;s consent where the law requires it, and parents can see their own child&apos;s information and activity.</p>

        <h2>6. Champ Buddy (AI helper)</h2>
        <p>Champ Buddy is optional and only works when both the club and the child&apos;s parent or guardian have turned it on. Replies come from Google&apos;s Gemini AI service. Before anything is sent:</p>
        <ul>
          <li>the child&apos;s name, username and club are never included. Champ Buddy calls everyone &quot;Champ&quot;;</li>
          <li>messages that sound like a child is upset, unsafe or being hurt are <strong>not sent to the AI at all</strong>. The child is told to speak to a trusted adult and shown Talk to Someone;</li>
          <li>messages that contain contact details such as phone numbers or emails are not sent either.</li>
        </ul>
        <p>Chats are kept with the child&apos;s account so the child&apos;s club leaders, teachers and parents can see them. Champ Buddy is a computer, not a person, and it can make mistakes.</p>

        <h2>7. Who can see what</h2>
        <p>A child&apos;s information is seen only by that child, their club&apos;s leaders and teachers, and the parents or guardians linked to them. Nothing about a child is public. Clubs are kept strictly separate: one club can never see another club&apos;s members.</p>

        <h2>8. Companies that help us run Champzz</h2>
        <p>We use a small number of trusted service providers, under contracts that require them to protect the data and use it only to provide their service to us:</p>
        <ul>
          <li><strong>Supabase</strong>: database, sign-in and file storage, hosted in the European Union (Ireland).</li>
          <li><strong>Vercel</strong>: runs and delivers the website.</li>
          <li><strong>Flutterwave</strong>: card and online payments for clubs.</li>
          <li><strong>Resend</strong>: sends account emails such as confirmations and password resets.</li>
          <li><strong>Google (Gemini)</strong>: Champ Buddy replies, only for children whose parent turned it on, and without names.</li>
        </ul>
        <p>We may also share information where the law requires it, or with the authorities where we believe a child is at risk of serious harm.</p>

        <h2>9. International transfers</h2>
        <p>Some providers may process data outside Nigeria or the EU, for example in the United States. Where that happens we rely on the safeguards the NDPA and GDPR allow, such as the European Commission&apos;s Standard Contractual Clauses and our providers&apos; data protection agreements.</p>

        <h2>10. How long we keep it</h2>
        <ul>
          <li><strong>While a club is active</strong>, we keep its data so the club can use Champzz.</li>
          <li><strong>If a club stops paying</strong>, it gets a 7-day grace period and then becomes read-only. We do not delete data because a payment is late.</li>
          <li><strong>If a club asks us to close its account</strong>, we delete its members&apos; personal data within 30 days, after giving the club the chance to export it.</li>
          <li><strong>Clubs that stay read-only for 12 months</strong> may be deleted, after we give notice.</li>
          <li><strong>Sign-up and sign-in security records</strong> are kept for a short time, usually days.</li>
          <li><strong>Payment and audit records</strong> are kept for as long as tax, accounting and safeguarding laws require.</li>
        </ul>

        <h2>11. Keeping it secure</h2>
        <p>Data is encrypted in transit, passwords and PINs are hashed, every club&apos;s data is separated at the database level, repeated wrong sign-ins are locked out, and sensitive actions are logged. No system is perfectly secure; if a breach affects your data, we will tell you and the regulator as the law requires.</p>

        <h2>12. Your rights</h2>
        <p>You can ask to access, correct or delete your data, ask us to restrict or stop using it, get a copy to take elsewhere, and withdraw any consent you have given. Parents and guardians can do this for their child. Because clubs control their members&apos; data, we may pass your request to your club, or ask you to contact them first. We reply within one month.</p>
        <p>If you are unhappy, you can complain to the <strong>Nigeria Data Protection Commission</strong> or, in the EU, to your local data protection authority. We would like the chance to put things right first.</p>

        <h2>13. Cookies</h2>
        <p>We only use the cookies needed to keep you signed in and keep Champzz secure. We use no advertising or tracking cookies, so there is nothing to opt out of.</p>

        <h2>14. Changes</h2>
        <p>If we make an important change to this policy we will tell club leaders by email or in Champzz before it takes effect. The date at the top shows when it last changed.</p>

        <h2>15. Contact us</h2>
        <p>For any privacy question or request, contact <Contact />.</p>
      </LegalDoc>
    </MarketingPage>
  );
}
