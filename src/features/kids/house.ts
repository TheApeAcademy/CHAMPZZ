/** What My House shows on its noticeboard, calendar, desk and shelves. Plain data, so the 3D town and the page share it. */
export type Notice = { id: string; kind: "class" | "work" | "news"; title: string; body: string | null; when: string; path: string };
export type Day = { id: string; date: string; label: string; title: string; detail: string | null; path: string };
export type House = {
  faith: boolean; home: boolean;
  notices: Notice[];
  days: Day[];
  desk: { place: string | null; reading: { title: string; reference: string; dayId: string } | null; work: { title: string; status: string }[] };
};
