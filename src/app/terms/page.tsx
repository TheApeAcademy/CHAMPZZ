import Link from "next/link";
import { MarketingPage } from "@/components/marketing";
import { Contact, LEGAL, LegalDoc } from "@/features/legal/legal";

export const metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <MarketingPage>
      <LegalDoc
        title="Terms of Service"
        intro={<>These terms are the agreement between you and {LEGAL.operator} for using Champzz. By creating an account or using Champzz you accept them. If you set Champzz up for a club, you accept them on the club&apos;s behalf.</>}
      >
        <h2>1. The service</h2>
        <p>Champzz is an online platform that helps kids&apos; clubs, schools, churches and children&apos;s ministries, and families, run activities, keep in touch and keep children safe. We may improve, add or change features over time.</p>

        <h2>2. Who can use Champzz</h2>
        <ul>
          <li>Adult accounts are for people aged 18 or over.</li>
          <li>Young people aged 13 to 17 can make their own account after telling us how old they are. You must give your real age.</li>
          <li>Children under 13 can look round Champ Town as a guest. They can only have an account if a parent or guardian makes it for them, or a club lets them in and confirms that a parent or guardian has agreed.</li>
          <li>If you are under 18, please show these terms to a parent or guardian. If the law where you live says you need their permission, you must have it before you use Champzz.</li>
          <li>To use Champzz with a club, the club has to let you in.</li>
          <li>You must give accurate information and keep your password or PIN private. You are responsible for what happens under your account. Tell us straight away if you think someone else is using it.</li>
        </ul>

        <h2>3. Clubs and their leaders</h2>
        <p>The person who creates a club becomes its Org Admin. The club, through its leaders, is responsible for:</p>
        <ul>
          <li>who it invites as leaders and teachers, and making appropriate safeguarding checks on adults who work with children;</li>
          <li>getting consent from parents or guardians where the law requires it before adding a child or letting one in;</li>
          <li>naming an adult who reads Talk to Someone messages, and acting on those reports and safeguarding concerns in line with its own policies and the law;</li>
          <li>the content its members add, and using Champzz in line with our <Link href="/privacy" className="font-bold underline">Privacy Policy</Link>.</li>
        </ul>

        <h2>4. Price</h2>
        <ul>
          <li>Champzz is completely free. No cards, no catch. Every club gets every feature, with no kid limits and no trial period.</li>
          <li>If we ever introduce paid options, we will tell clubs at least 30 days before and nothing a club already uses will be taken away without notice.</li>
        </ul>

        <h2>5. Closing your account</h2>
        <p>You can delete your own account at any time: adults in Account, children in My account. Parents can delete their child&apos;s account from My kids. An Org Admin can close a club, with every child&apos;s account in it, in Club settings. Deleting cannot be undone. Our <Link href="/privacy" className="font-bold underline">Privacy Policy</Link> explains the few records that are kept.</p>

        <h2>6. Acceptable use</h2>
        <p>You must not:</p>
        <ul>
          <li>post anything harmful, abusive, hateful, sexual, violent or otherwise unsuitable for children, or anything unlawful;</li>
          <li>contact a child for any reason unrelated to the club&apos;s activities, or ask a child for personal details;</li>
          <li>try to access another club&apos;s data or another person&apos;s account, or get around Champzz&apos;s security or limits;</li>
          <li>create accounts or clubs in bulk or by automated means, or use Champzz to send spam;</li>
          <li>copy, resell or reverse-engineer Champzz.</li>
        </ul>
        <p>We may remove content, and suspend or close accounts or clubs, that break these rules or put children at risk. Where we believe a child is in danger we may contact the relevant authorities.</p>

        <h2>7. Your content</h2>
        <p>Clubs and their members own the content they add. You give us permission to store, process and show it to the people it is meant for, only so Champzz can work. You must have the right to share anything you upload.</p>

        <h2>8. Availability</h2>
        <p>We work hard to keep Champzz running and secure, but we cannot promise it will always be available or free of errors. We may need to pause it briefly for maintenance or updates.</p>

        <h2>9. Liability</h2>
        <p>Nothing in these terms limits liability that cannot be limited by law, including for death or personal injury caused by negligence, or for fraud. Otherwise, we are not responsible for indirect or unforeseeable loss, and our total liability to a club in any 12 months is limited to the amount the club paid us in that period, if any. If you are a consumer in the EU, you keep all the rights your local consumer law gives you.</p>

        <h2>10. Ending these terms</h2>
        <p>You can stop using Champzz at any time. We may suspend or end access for serious or repeated breaches of these terms, and we will give notice where it is reasonable to do so. Sections that by their nature should continue, such as liability, still apply afterwards.</p>

        <h2>11. Changes and governing law</h2>
        <p>We may update these terms. If a change is important we will tell club leaders before it takes effect. If you keep using Champzz after that, you accept the new terms. These terms are governed by the laws of the Federal Republic of Nigeria, and the courts of Lagos State have jurisdiction. If you are a consumer living in the EU, you may also bring a claim in the courts where you live, and your local mandatory consumer protections still apply.</p>

        <h2>12. Contact us</h2>
        <p>Questions about these terms? Contact <Contact />.</p>
      </LegalDoc>
    </MarketingPage>
  );
}
