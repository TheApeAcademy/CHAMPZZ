import Link from "next/link";
import { AdultShell } from "@/components/shell";
import { ActionForm } from "@/components/ui/action-form";
import { PasswordField } from "@/components/ui/password-field";
import { Banner, Card, PageTitle, Pill } from "@/components/ui/primitives";
import { Submit } from "@/components/ui/submit";
import { changePassword, deleteMyAccount, newRecoveryCode, turnOffTwoStep } from "@/features/account/server/actions";
import { TwoStepSetup } from "@/features/account/components/two-step-setup";
import { homeFor, requireAdult } from "@/lib/auth/viewer";
import { env } from "@/lib/env";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata = { title: "Your account" };

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const viewer = await requireAdult("/account");
  const { setup, club } = await searchParams;
  const { data } = await (await supabaseServer()).rpc("my_account");
  const hasCode = Boolean(data?.[0]?.has_recovery);
  const domain = env().KID_EMAIL_DOMAIN;
  const username = viewer.email?.endsWith(`@${domain}`) ? viewer.email.slice(2, -(domain.length + 1)) : null;
  return (
    <AdultShell who={viewer.fullName || viewer.email || undefined}>
      <PageTitle title="Your account" lead={username ? <>Signed in as <strong>{username}</strong>. No email on this account.</> : <>Signed in as <strong>{viewer.email}</strong>.</>} />
      {club === "deleted" ? <Banner tone="ok">The club and everything in it has been deleted.</Banner> : null}
      {setup === "two-step" && viewer.twoStep === "none" ? <Banner tone="warn">Champzz admins must have two-step sign-in. Set it up below to open the console.</Banner> : null}
      {username && !hasCode ? <Banner tone="warn">You have no recovery code yet. Without one, a forgotten password means a lost account.</Banner> : null}
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
        <Card id="two-step">
          <h2 className="mb-1 flex flex-wrap items-center gap-2 text-lg font-extrabold">Two-step sign-in {viewer.twoStep === "done" ? <Pill tone="ok">On</Pill> : <Pill>Off</Pill>}</h2>
          <p className="mb-3 text-sm text-muted">After your password, you type 6 numbers from an app on your phone. Someone who learns your password still can&apos;t get in.</p>
          <TwoStepSetup on={viewer.twoStep === "done"}>
            <details>
              <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-extrabold underline">Turn it off or change phone</summary>
              <ActionForm action={turnOffTwoStep} className="flex flex-col gap-3 pt-2">
                <PasswordField label="Your password" name="password" autoComplete="current-password" required />
                <p className="text-sm text-muted">You will be signed out. Sign in again to set it up on a new phone.</p>
                <div><Submit variant="outline">Turn it off</Submit></div>
              </ActionForm>
            </details>
          </TwoStepSetup>
        </Card>
        <Card>
          <h2 className="mb-1 flex flex-wrap items-center gap-2 text-lg font-extrabold">Recovery code {hasCode ? <Pill tone="ok">You have one</Pill> : <Pill tone="warn">None yet</Pill>}</h2>
          <p className="mb-3 text-sm text-muted">Gets you back in if you forget your password{viewer.twoStep === "done" ? " or lose your phone" : ""}. Each code works once.</p>
          <ActionForm action={newRecoveryCode} okPanel={{ title: "Write it down" }}><PasswordField label="Your password" name="password" autoComplete="current-password" required /><div><Submit variant="outline">{hasCode ? "Make a new code" : "Make my recovery code"}</Submit></div></ActionForm>
        </Card>
        <Card>
          <h2 className="mb-3 text-lg font-extrabold">Change password</h2>
          <ActionForm action={changePassword}>
            <PasswordField label="Current password" name="current" autoComplete="current-password" required />
            <PasswordField label="New password" name="password" autoComplete="new-password" minLength={8} required meter />
            <div><Submit variant="outline">Change password</Submit></div>
          </ActionForm>
        </Card>
        <Card>
          <h2 className="mb-1 text-lg font-extrabold">Delete your account</h2>
          <p className="mb-3 text-sm text-muted">This removes your sign-in, your name and your links to children and clubs, straight away and for good. Children&apos;s accounts are separate: delete those first from <Link className="font-bold underline" href="/p">My kids</Link> if you want them gone too.</p>
          <details>
            <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-extrabold text-danger underline">I want to delete my account</summary>
            <ActionForm action={deleteMyAccount} className="flex flex-col gap-3 pt-2">
              <PasswordField label="Your password" name="password" autoComplete="current-password" required />
              <div><Submit variant="danger">Delete my account for good</Submit></div>
            </ActionForm>
          </details>
        </Card>
      </div>
      <Link href={homeFor(viewer)} className="min-h-11 self-start py-2.5 font-extrabold text-brand underline">Back to my home page</Link>
    </AdultShell>
  );
}
