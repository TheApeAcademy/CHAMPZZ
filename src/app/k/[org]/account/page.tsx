import { ActionForm } from "@/components/ui/action-form";
import { Submit } from "@/components/ui/submit";
import { deleteMyKidAccount, newGrownUpCode, newRecoveryCode } from "@/features/account/server/actions";
import { KidShell } from "@/features/kids/components/kid-shell";
import { PicturePin } from "@/features/kids/components/picture-pin";
import { getKidSnapshot } from "@/features/kids/server/data";
import { getViewer } from "@/lib/auth/viewer";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata = { title: "My account" };

const card = "flex flex-col gap-3 rounded-[24px] bg-surface p-4";

export default async function KidAccountPage({ params }: PageProps<"/k/[org]/account">) {
  const { org } = await params;
  const k = await getKidSnapshot(org);
  const viewer = await getViewer();
  const { data } = await (await supabaseServer()).rpc("my_account");
  const me = data?.[0];
  return (
    <KidShell slug={org} clubName={k.org.name} active="other" little={k.little}>
      <h1 className="font-display text-3xl font-black italic uppercase">My account</h1>
      <section className={card}>
        <p className="font-bold text-muted">Your username</p>
        <p className="font-mono text-2xl font-extrabold [overflow-wrap:anywhere]">{viewer.kind === "kid" ? viewer.kid.username : ""}</p>
      </section>
      <section className={card}>
        <h2 className="text-xl font-extrabold">Get-back-in code</h2>
        <p className="text-muted">{me?.has_recovery ? "You have one. If you lost it, make a new one and copy it down." : "If you forget your 4 pictures, this code lets you pick new ones."}</p>
        <ActionForm action={newRecoveryCode} okPanel={{ title: "Copy it down" }}><Submit variant="outline">{me?.has_recovery ? "Make a new code" : "Make my code"}</Submit></ActionForm>
      </section>
      <section className={card} data-testid="my-grown-up">
        <h2 className="text-xl font-extrabold">My grown-up</h2>
        {me?.has_grown_up ? <p className="text-muted">A grown-up is on your account. They can see how you are doing, but not your private notes.</p> : (
          <>
            <p className="text-muted">{me?.needs_grown_up ? "Because you are under 13, writing and recording open when a grown-up joins you. Everything else is yours already." : "You can add your mum, dad or the grown-up who looks after you. They will see how you are doing."}</p>
            <ActionForm action={newGrownUpCode} okPanel={{ title: "Show them this" }}><Submit variant="gold">Get a code for my grown-up</Submit></ActionForm>
          </>
        )}
      </section>
      <section className={card}>
        <h2 className="text-xl font-extrabold">Leave Champzz</h2>
        <p className="text-muted">This deletes your account for good: your points, trophies, house and everything you wrote. Nobody can bring it back.</p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2.5 font-extrabold text-danger underline">Delete my account</summary>
          <ActionForm action={deleteMyKidAccount} className="flex flex-col gap-4 pt-2">
            <PicturePin legend="Tap your 4 secret pictures to say yes" />
            <Submit variant="danger">Delete it for good</Submit>
          </ActionForm>
        </details>
      </section>
    </KidShell>
  );
}
