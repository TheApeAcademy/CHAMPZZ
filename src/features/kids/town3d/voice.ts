// Neighbours speak out loud. A recording is used when there is one; until then
// the device reads the line in its own voice. Off when the sound is off.
import recorded from "./voice.json";

const have = new Set<string>(recorded), PITCH: Record<string, [number, number]> = { bisi: [1.05, 0.92], okoro: [0.72, 0.9], femi: [1, 1.04], musa: [0.62, 0.86], ada: [1.18, 1.04], teju: [1.25, 1], teller: [0.95, 0.88], noah: [0.7, 0.92], nwife: [1.08, 0.95], daniel: [0.9, 0.9], darius: [0.75, 1], moses: [0.78, 0.92], miriam: [1.2, 1] };
let clip: HTMLAudioElement | null = null;
export function hush() { clip?.pause(); clip = null; if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); }
/** About how long a line takes to say, so mouths stop on time. */
export const lasts = (text: string) => 0.6 + text.length * 0.062;
export function speak(id: string, who: string, text: string, muted: boolean) {
  hush(); if (muted) return;
  if (have.has(id)) { clip = new Audio(`/town/voice/${id}.mp3`); void clip.play().catch(() => undefined); return; }
  if (typeof speechSynthesis === "undefined") return; const u = new SpeechSynthesisUtterance(text), [p, r] = PITCH[who] ?? [1, 1]; u.pitch = p; u.rate = r; u.lang = "en-GB"; const v = speechSynthesis.getVoices().find((q) => q.localService && /^en[-_](GB|NG|ZA|US)/.test(q.lang)); if (v) u.voice = v; speechSynthesis.speak(u);
}
