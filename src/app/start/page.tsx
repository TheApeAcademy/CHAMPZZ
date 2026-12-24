import Link from "next/link";
import { ActionForm } from "@/components/ui/action-form";
import { Logo } from "@/components/ui/logo";
import { Submit } from "@/components/ui/submit";
import { startKidAccount } from "@/features/kids/server/actions";
import { PicturePin } from "@/features/kids/components/picture-pin";

export const metadata = { title: "Make your Champzz account", description: "Say how old you are, pick 4 secret pictures and walk into Champ Town." };

const box = "cz-input min-h-[60px] w-full min-w-0 rounded-[18px] border-[2.5px] border-ink bg-cream px-4 text-[20px] font-extrabold text-ink";

/** A child makes their own account. The age question is the same for everyone and we keep only a band. */
export default function StartPage() {
  return (
    <div className="flex min-h-[100svh] flex-col bg-cream">
      <main className="mx-auto flex w-full max-w-[520px] flex-1 flex-col gap-5 px-4 pb-16 pt-4">
        <Link href="/" aria-label="Champzz home" className="self-start"><Logo size={30} /></Link>
        <div>
          <h1 className="cz-rise cz-display text-[clamp(56px,17vw,104px)] text-coral [text-shadow:3px_3px_0_#D9452A,6px_6px_0_var(--ink)]">Become a Champ</h1>
          <p className="mt-3 text-muted">No name, no email. We make you a username and you&apos;re in.</p>
        </div>
        <div className="rounded-[36px] border-4 border-ink bg-[#FFFDF7] p-[clamp(16px,5vw,22px)] shadow-[0_10px_0_var(--ink)]">
          <ActionForm action={startKidAccount} className="flex flex-col gap-[18px]" okPanel={{ title: "You did it!" }}>
            <label className="flex flex-col gap-2 text-[17px] font-black">
              How old are you?
              <select name="age" required defaultValue="" className={box}>
                <option value="" disabled>Pick your age</option>
                {Array.from({ length: 15 }, (_, i) => i + 3).map((n) => <option key={n} value={n}>{n}</option>)}
                <option value="18">18 or older</option>
              </select>
            </label>
            <PicturePin big legend="Pick your 4 secret pictures" />
            <details>
              <summary className="min-h-11 cursor-pointer py-2 text-[17px] font-black text-brand">Got a code from your church or club?</summary>
              <label className="mt-1 flex flex-col gap-2 text-[17px] font-black">
                Club code
                <input name="joinCode" maxLength={9} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCD-2345" className={box} />
                <span className="text-sm font-semibold text-muted">Your leader has to let you in before you can play.</span>
              </label>
            </details>
            <label className="flex items-start gap-3 text-[15px] font-bold">
              <input type="checkbox" name="agree" required className="mt-0.5 h-6 w-6 flex-none" />
              <span>I told the truth about my age, and I agree to the <Link className="text-brand underline" href="/terms">rules</Link> and how Champzz <Link className="text-brand underline" href="/privacy">looks after my information</Link>.</span>
            </label>
            <Submit variant="gold" size="lg">Make my account</Submit>
          </ActionForm>
        </div>
        <p className="text-center text-[15px] text-muted">Already a Champ? <Link className="font-black text-brand underline" href="/login?kid=1">Sign in</Link></p>
      </main>
    </div>
  );
}
