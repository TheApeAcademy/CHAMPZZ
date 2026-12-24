import Link from "next/link";
import { ActionForm } from "@/components/ui/action-form";
import { Logo } from "@/components/ui/logo";
import { Submit } from "@/components/ui/submit";
import { setNewPictures } from "@/features/kids/server/actions";
import { PicturePin } from "@/features/kids/components/picture-pin";

export const metadata = { title: "Pick new pictures" };

const box = "cz-input min-h-[60px] w-full min-w-0 rounded-[18px] border-[2.5px] border-ink bg-cream px-4 text-[20px] font-extrabold text-ink";

export default function ForgotPicturesPage() {
  return (
    <div className="flex min-h-[100svh] flex-col bg-cream">
      <main className="mx-auto flex w-full max-w-[520px] flex-1 flex-col gap-5 px-4 pb-16 pt-4">
        <Link href="/" aria-label="Champzz home" className="self-start"><Logo size={30} /></Link>
        <div>
          <h1 className="cz-rise cz-display text-[clamp(56px,17vw,104px)] text-brand [text-shadow:3px_3px_0_#1F3EC0,6px_6px_0_var(--ink)]">New pictures</h1>
          <p className="mt-3 text-muted">Type the get-back-in code you copied down when you joined, then pick 4 new pictures.</p>
        </div>
        <div className="rounded-[36px] border-4 border-ink bg-[#FFFDF7] p-[clamp(16px,5vw,22px)] shadow-[0_10px_0_var(--ink)]">
          <ActionForm action={setNewPictures} className="flex flex-col gap-[18px]" okPanel={{ title: "All sorted!" }}>
            <label className="flex flex-col gap-2 text-[17px] font-black">Your username
              <input name="username" required autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="brave-lion-27" className={box} />
            </label>
            <label className="flex flex-col gap-2 text-[17px] font-black">Your get-back-in code
              <input name="code" required autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} placeholder="ABCD-2345-EFGH" className={box} />
            </label>
            <PicturePin big legend="Pick 4 new pictures" />
            <Submit variant="gold" size="lg">Save my pictures</Submit>
          </ActionForm>
        </div>
        <p className="rounded-[18px] bg-[#DDE4FF] p-4 text-[15px] font-bold text-[#1D3BB8]">No code? Your teacher can set new pictures for you, and so can the grown-up on your account.</p>
        <p className="text-center text-[15px]"><Link className="font-black text-brand underline" href="/login?kid=1">Back to sign in</Link></p>
      </main>
    </div>
  );
}
