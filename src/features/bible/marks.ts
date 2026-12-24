export const MARK_COLOURS = ["gold", "mint", "sky", "pink"] as const;
export type MarkColour = (typeof MARK_COLOURS)[number];
/** Book is 1 to 66. Verse 0 is the whole chapter. */
export type Mark = { book: number; chapter: number; verse: number; color: MarkColour | null; saved: boolean; note: string | null };
export const MARK_BG: Record<MarkColour, string> = { gold: "#FFE08A", mint: "#B9F0D2", sky: "#C3DAFF", pink: "#FFCFE0" };
