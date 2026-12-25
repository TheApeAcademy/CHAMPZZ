import Image from "next/image";
import Link from "next/link";
import { ActionForm } from "@/components/ui/action-form";
import { Field } from "@/components/ui/primitives";
import { PasswordField } from "@/components/ui/password-field";
import { Submit } from "@/components/ui/submit";
import { AuthFrame, AuthTitle } from "@/components/auth-frame";
import { resendConfirmation, signUp } from "@/features/auth/server/actions";

export const metadata = { title: "Create an account" };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { next, for: who } = await searchParams, child = who === "child";
  const nextPath = typeof next === "string" ? next : child ? "/p" : "";
  return (
    <AuthFrame art="signup">
      <AuthTitle title="Create account" lead={child ? "First make your own account. Then you can add your child on the next page." : "For leaders, teachers and parents aged 18 or over. Pick a username and password and you are in."} />
      <ActionForm
        action={signUp}
        className="flex flex-col gap-[18px]"
        okPanel={{
          title: "Nearly done.",
          art: <Image src="/art/rocket.webp" alt="" width={96} height={96} className="h-24 w-24 object-contain" />,
        }}
      >
        <input type="hidden" name="next" value={nextPath} />
        <Field big label="Your name" name="fullName" autoComplete="name" placeholder="Ada Okafor" required maxLength={80} />
        <Field big label="Username" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="ada_okafor" required hint="3 to 24 letters, numbers, dots or underscores." />
        <Field big label="Email (optional)" name="email" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} placeholder="you@yourclub.org" hint="With an email we can send you a reset link. Without one, we give you a recovery code to keep." />
        <PasswordField label="Password" name="password" autoComplete="new-password" minLength={8} required meter hint="At least 8 characters." />
        <Submit variant="gold" size="lg">Create account</Submit>
        <p className="text-sm text-muted">By creating an account you confirm you are 18 or over and agree to the <Link href="/terms" className="font-extrabold underline">Terms</Link> and <Link href="/privacy" className="font-extrabold underline">Privacy notice</Link>.</p>
      </ActionForm>
      <details className="text-[15px]">
        <summary className="cursor-pointer font-extrabold text-brand">Didn&apos;t get the confirmation email? Resend</summary>
        <ActionForm action={resendConfirmation} className="mt-3 flex flex-col gap-3">
          <Field big label="Email" name="email" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} required />
          <Submit variant="outline" size="lg">Resend link</Submit>
        </ActionForm>
      </details>
      <p className="text-base">Under 18? <Link className="font-black text-brand underline" href="/start">Make a kid&apos;s account</Link></p>
      <p className="text-base">Already have one? <Link className="font-black text-brand underline" href={`/login${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ""}`}>Sign in</Link></p>
    </AuthFrame>
  );
}
