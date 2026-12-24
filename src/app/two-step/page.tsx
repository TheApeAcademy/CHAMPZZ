import { redirect } from "next/navigation";
import { AuthFrame, AuthTitle } from "@/components/auth-frame";
import { ActionForm } from "@/components/ui/action-form";
import { Field } from "@/components/ui/primitives";
import { Submit } from "@/components/ui/submit";
import { lostPhone, passTwoStep } from "@/features/account/server/actions";
import { signOut } from "@/features/auth/server/actions";
import { getViewer, homeFor } from "@/lib/auth/viewer";

export const metadata = { title: "Two-step sign-in" };

export default async function TwoStepPage({ searchParams }: PageProps<"/two-step">) {
  const { next } = await searchParams;
  const viewer = await getViewer();
  if (viewer.kind !== "adult") redirect("/login");
  if (viewer.twoStep !== "needed") redirect(homeFor(viewer));
  return (
    <AuthFrame art="login" right={<form action={signOut}><button type="submit" className="min-h-11 px-1.5 font-extrabold underline">Sign out</button></form>}>
      <AuthTitle title="One more step" lead="Open the authenticator app on your phone and type the 6 numbers for Champzz." />
      <ActionForm action={passTwoStep.bind(null, typeof next === "string" ? next : "")} className="flex flex-col gap-[18px]">
        <Field big label="6 numbers" name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={7} autoFocus />
        <Submit variant="gold" size="lg">Continue</Submit>
      </ActionForm>
      <details>
        <summary className="min-h-11 cursor-pointer py-2.5 font-extrabold text-brand underline">Lost your phone?</summary>
        <ActionForm action={lostPhone} className="flex flex-col gap-3 pt-2">
          <Field big label="Your recovery code" name="recovery" autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCD-2345-EFGH" required />
          <p className="text-sm text-muted">This turns two-step sign-in off. Sign in with your password, then set it up again.</p>
          <Submit variant="outline">Use my recovery code</Submit>
        </ActionForm>
      </details>
    </AuthFrame>
  );
}
