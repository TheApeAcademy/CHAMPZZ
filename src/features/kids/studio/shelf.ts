// A child's pictures. They live only on this device, in the browser's own
// database, one shelf for each child who uses it. Nothing here is sent anywhere.

export type Sticker = { id: number; kind: "sticker"; name: string; x: number; y: number; size: number; turn: number };
export type Words = { id: number; kind: "words"; text: string; x: number; y: number; size: number; turn: number; colour: string };
export type Thing = Sticker | Words;
export type Picture = { id: string; owner: string; title: string; page: string; paper: string; paint: Blob; things: Thing[]; whole: Blob; at: number };
export const MOST = 24;

let opening: Promise<IDBDatabase> | null = null;
const db = () => (opening ??= new Promise((ok, no) => { const r = indexedDB.open("champzz-studio", 1); r.onupgradeneeded = () => { r.result.createObjectStore("pictures", { keyPath: "id" }).createIndex("owner", "owner"); }; r.onsuccess = () => ok(r.result); r.onerror = () => { opening = null; no(r.error); }; }));
const ask = <T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => db().then((d) => new Promise<T>((ok, no) => { const r = f(d.transaction("pictures", mode).objectStore("pictures")); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));

export const allPictures = async (owner: string): Promise<Picture[]> => (await ask("readonly", (s) => s.index("owner").getAll(owner) as IDBRequest<Picture[]>)).sort((a, b) => b.at - a.at);
export const keepPicture = (p: Picture) => ask("readwrite", (s) => s.put(p)).then(() => undefined);
export const binPicture = (id: string) => ask("readwrite", (s) => s.delete(id)).then(() => undefined);

const HUNG = "cz-hung-", hungKey = (owner: string) => HUNG + owner;
/** The picture on the wall in My House, by id. */
export const hung = (owner: string): string | null => { try { return localStorage.getItem(hungKey(owner)); } catch { return null; } };
export const hang = (owner: string, id: string | null) => { try { if (id) localStorage.setItem(hungKey(owner), id); else localStorage.removeItem(hungKey(owner)); } catch { /* private mode */ } window.dispatchEvent(new Event("cz-hung")); };
export async function hungPicture(owner: string): Promise<Blob | null> { const id = hung(owner); if (!id) return null; return (await allPictures(owner).catch(() => [])).find((p) => p.id === id)?.whole ?? null; }
