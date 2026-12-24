import Image from "next/image";
import Link from "next/link";
import { ActionForm } from "@/components/ui/action-form";
import { Field } from "@/components/ui/primitives";
import { Submit } from "@/components/ui/submit";
import { AuthFrame, AuthTitle } from "@/components/auth-frame";
import { PasswordField } from "@/components/ui/password-field";
import { recoverWithCode, requestPasswordReset } from "@/features/auth/server/actions";

export const metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <AuthFrame art="forgot">
      <AuthTitle title="Reset your password" lead="Type the email you signed up with. We'll send a link to choose a new one." />
      <ActionForm
        action={requestPasswordReset}
        className="flex flex-col gap-[18px]"
        okPanel={{
          title: "Check your inbox.",
          art: <Image src="/art/rocket.webp" alt="" width={96} height={96} className="h-24 w-24 object-contain" />,
          footer: <>Nothing there? Check spam, or <Link href="/forgot-password" className="font-black text-brand underline">try again</Link>.</>,
        }}
      >
        <Field big label="Email" name="email" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} placeholder="you@yourclub.org" required />
        <Submit variant="gold" size="lg">Send reset link</Submit>
      </ActionForm>
      <details className="rounded-[24px] border-[2.5px] border-ink bg-[#FFFDF7] p-4">
        <summary className="min-h-11 cursor-pointer py-2 text-lg font-extrabold">No email on your account? Use your recovery code</summary>
        <ActionForm action={recoverWithCode} className="mt-3 flex flex-col gap-[18px]" okPanel={{ title: "You're back in" }}>
          <Field big label="Username or email" name="login" autoComplete="username" autoCapitalize="none" spellCheck={false} required />
          <Field big label="Recovery code" name="code" autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCD-2345-EFGH" required />
          <PasswordField label="New password" name="password" autoComplete="new-password" minLength={8} required meter />
          <Submit variant="outline" size="lg">Save new password</Submit>
        </ActionForm>
      </details>
      <p className="text-base"><Link className="font-black text-brand underline" href="/login">Back to Sign in</Link></p>
      <p className="text-[15px] text-muted">Are you a kid? <Link className="font-extrabold text-brand underline" href="/forgot-pictures">Pick new pictures</Link></p>
    </AuthFrame>
  );
}
