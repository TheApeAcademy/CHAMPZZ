/** How much the 3D town draws. "auto" looks at the device, then remembers if it struggled. */
export type Quality = "low" | "medium" | "high";
export type Choice = Quality | "auto";
const CHOICE = "cz-town-quality", LEARNT = "cz-town-learnt";
const read = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

export const QUALITY: Record<Quality, { ratio: number; smooth: boolean; fog: [number, number]; small: number; friends: number; lite: boolean; gap: number; grass: number; shade: number }> = {
  // ratio: most pixels per point. grass: tufts round the kid. shade: size of the sun's shadow picture. small: how far off flowers and grass are drawn. gap: least time between frames.
  low: { ratio: 1, smooth: false, fog: [24, 72], small: 14, friends: 2, lite: true, gap: 1 / 31, grass: 0, shade: 0 },
  medium: { ratio: 1.5, smooth: true, fog: [42, 125], small: 26, friends: 4, lite: false, gap: 0, grass: 3000, shade: 1024 },
  high: { ratio: 2, smooth: true, fog: [42, 125], small: 30, friends: 5, lite: false, gap: 0, grass: 6500, shade: 2048 },
};

export const getChoice = (): Choice => { const v = read(CHOICE); return v === "low" || v === "medium" || v === "high" ? v : "auto"; };
export const setChoice = (c: Choice) => { write(CHOICE, c); if (c === "auto") write(LEARNT, ""); };

/** Budget phones and tablets start low; computers with plenty of power start high. "fresh" looks at the device alone, not at how it did before. */
export function pickQuality(fresh = false): Quality {
  const c = getChoice(); if (c !== "auto") return c;
  const n = navigator as Navigator & { deviceMemory?: number }, memory = n.deviceMemory ?? 4, cores = n.hardwareConcurrency || 4, touch = matchMedia("(pointer: coarse)").matches;
  const first: Quality = memory <= 2 || cores <= 2 || (touch && cores <= 4) ? "low" : !touch && cores >= 8 ? "high" : "medium", learnt = fresh ? null : read(LEARNT);
  return learnt === "low" || (learnt === "medium" && first === "high") ? learnt : first;
}
/** Called when frames stay slow: the next visit starts one step lower. */
export const learnSlower = (q: Quality) => { if (getChoice() === "auto" && q !== "low") write(LEARNT, q === "high" ? "medium" : "low"); };
