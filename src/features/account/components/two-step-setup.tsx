"use client";
import { useState, useTransition, type ReactNode } from "react";
import { ActionForm } from "@/components/ui/action-form";
import { Banner, Field, buttonClass } from "@/components/ui/primitives";
import { Submit } from "@/components/ui/submit";
import { finishTwoStep, startTwoStep, type TwoStepStart } from "../server/actions";

/**
 * Set-up in one place: scan, type the 6 numbers, keep the recovery code. The page
 * refreshes itself when two-step comes on, so this stays mounted (`on`) or the
 * code would vanish before it could be copied.
 */
export function TwoStepSetup({ on, children }: { on: boolean; children: ReactNode }) {
  const [step, setStep] = useState<TwoStepStart | null>(null);
  const [busy, start] = useTransition();
  if (step && "factorId" in step) {
    return (
      <ActionForm action={finishTwoStep.bind(null, step.factorId)} okPanel={{ title: "It's on" }}>
        <ol className="flex list-decimal flex-col gap-3 pl-5">
          <li>Open an authenticator app on your phone, such as Google Authenticator, and scan this.
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={step.qr} alt="Set-up picture to scan with your authenticator app" width={200} height={200} className="mt-2 h-[200px] w-[200px] rounded-[16px] border-2 border-ink bg-white p-2" />
            <details className="mt-2 text-sm"><summary className="min-h-11 cursor-pointer py-2.5 font-extrabold text-brand">On this phone? Type this key instead</summary><p className="select-all break-all font-mono font-bold" data-testid="totp-secret">{step.secret}</p></details>
          </li>
          <li>Type the 6 numbers it shows.</li>
        </ol>
        <Field label="6 numbers" name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={7} />
        <div><Submit>Switch it on</Submit></div>
      </ActionForm>
    );
  }
  if (on) return children;
  return (
    <div className="flex flex-col items-start gap-3">
      {step && "error" in step ? <Banner tone="error">{step.error}</Banner> : null}
      <button type="button" disabled={busy} onClick={() => start(async () => setStep(await startTwoStep()))} className={buttonClass()}>{busy ? "Working..." : "Set up two-step sign-in"}</button>
    </div>
  );
}
