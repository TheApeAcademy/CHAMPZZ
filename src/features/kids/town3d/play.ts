import * as THREE from "three";
import { Champ, floatGeometry, nameOf, softMaterial, type Pose, type PupMood } from "./champ3d";
import type { PlaceId } from "./life";
import { FISH, MAX_PLACED, TRICKS, localDay, type Decor, type Food, type Seed, type TaleId, type TownSave, type Trick, type Who } from "./save";
import { CATCH, CROPS, HEARTS, INTRO, ITEM, LEARNT, NEIGHBOURS, RECIPES, SHOP, TRICK, USES, jobOf, jobsFor, needs, type Job } from "./story";
import { SPEAKERS, TALE, type Speaker } from "./tales-text";
import { hush, lasts, speak } from "./voice";
import { uniforms } from "./look";
import type { Spot, Town } from "./world";
import { Frame } from "./frame";
import { Yard } from "./yard";
import { School } from "./school";

// Everything there is to do in Champ Town: the neighbours and their jobs,
// baking, fishing, gardening, football, air hockey, hoops, the puppy and
// furnishing the house. world.ts walks and draws; this decides what happens.

export type Button = { id: string; label: string; main?: boolean; colour?: string; done?: boolean; hold?: boolean };
export type Hud =
  | { kind: "talk"; /** Long enough that a child may want to stop part way. */ leave?: boolean; who: string | null; name: string; job?: string; text: string; choices: { id: string; label: string }[] }
  | { kind: "game"; title: string; hint: string; buttons: Button[]; bar?: "needle" | "reel" | "fill"; score?: string }
  | { kind: "prize"; art: string; title: string; text: string }
  | { kind: "letter"; title: string; body: string }
  | { kind: "tales" } | { kind: "opening"; tale: TaleId }
  | { kind: "name" } | { kind: "shop" } | { kind: "pup" } | { kind: "decorate"; held: Decor | null; moving: boolean };
export type Guide = { text: string; count?: string } | null;

const STOP = Symbol("stop"), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a: number, b: number) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp;
const HIDE = [[-7, 30], [9.5, 37], [-15.5, 22.5], [17, 29], [3.5, -14], [-9.5, -17], [13.5, -19.5], [22, 2], [-21, -9], [-5.5, 46], [22, 40], [-3, 21]] as const;
const PARTY = ["#FF5A3C", "#F2B33D", "#2F5BFF", "#7EDDB4", "#FF7AB6"];
export const STOPPED = STOP;
type Folk = { champ: Champ; who: Who; spot: Spot; home: number; sign: THREE.Object3D; said: number };
export type Obj = THREE.Group;

export class Play {
  active = false;
  /** In a story, walking about between the talking parts. */
  roam = false; /** The kid has their hands full. */ holding = false;
  get locked() { return this.active && !this.roam; }
  /** Bible story people on the set right now. */
  cast = new Map<string, Champ>(); /** Runs just before each picture is drawn. */ late: ((dt: number) => void) | null = null;
  frame() { this.late?.(0); }
  cam: { p: THREE.Vector3; l: THREE.Vector3; f: number; /** Most a tall phone may back up, where there is a wall behind. */ back?: number } | null = null;
  meter = { v: 0, a: 0, b: 0, p: 0 };
  save: TownSave;
  things = new Map<string, THREE.BufferGeometry>(); private decor = new Map<string, THREE.BufferGeometry>(); private decorLoad: Promise<void> | null = null;
  private folk: Folk[] = []; private plots: Obj[] = []; private lost: { o: Obj; x: number; z: number }[] = []; private duckling: { o: THREE.Object3D; found: boolean } | null = null;
  each: ((dt: number) => boolean | void)[] = []; private waits: { ok: (v: string) => void; no: (e: unknown) => void; test?: () => boolean; ids?: string[] }[] = [];
  junk: THREE.Object3D[] = []; private follow: string | null = null; private arrow!: Obj; private floor!: Obj; held = false; tapAt: ((ray: THREE.Ray) => void) | null = null; dragAt: ((ray: THREE.Ray) => void) | null = null;
  private pieces: { o: Obj; solid: number[] | null; spot: Spot | null; n: number }[] = []; private guideText = ""; private back: { x: number; z: number; f: number } | null = null; walk = 0;

  readonly yard: Yard; readonly school: School;
  constructor(public t: Town, save: TownSave, public on: { hud: (h: Hud | null) => void; save: (s: TownSave) => void; guide: (g: Guide) => void; coins: (n: number) => void }) { this.save = save; this.newDay(); this.yard = new Yard(this); this.school = new School(this); }

  // ---------------------------------------------------------------- setting up
  async pack(file: string, into: Map<string, THREE.BufferGeometry>) {
    const g = await this.t.loader.loadAsync(`/town/${file}.glb`), by = new Map<string, { mat: string; geo: THREE.BufferGeometry }[]>(); g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const [n, mat] = nameOf(m).split("__") as [string, string]; by.set(n, [...(by.get(n) ?? []), { mat, geo: floatGeometry(m) }]); });
    for (const [n, list] of by) {
      const pos: number[] = [], nor: number[] = [], col: number[] = [], kind: number[] = [], idx: number[] = []; let v = 0;
      for (const { mat, geo } of list) { const p = geo.getAttribute("position"), q = geo.getAttribute("normal"), c = geo.getAttribute("color"), i = geo.getIndex()!; for (let k = 0; k < p.count; k++) { pos.push(p.getX(k), p.getY(k), p.getZ(k)); nor.push(q.getX(k), q.getY(k), q.getZ(k)); col.push(c.getX(k), c.getY(k), c.getZ(k)); kind.push(mat === "gloss" ? 3 : mat === "glow" ? 5 : 0); } for (let k = 0; k < i.count; k++) idx.push(i.getX(k) + v); v += p.count; }
      const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); out.setAttribute("kind", new THREE.Float32BufferAttribute(kind, 1)); out.setIndex(idx); out.computeBoundingBox(); into.set(n, out);
    }
  }
  async start() {
    await this.pack("things", this.things); const t = this.t, s = t.outside;
    for (const spot of s.spots.filter((q) => q.id.startsWith("who:"))) {
      const who = spot.id.slice(4) as Who, champ = new Champ(t.parts, who, t.farParts), sign = this.thing("arrow"); champ.root.position.set(spot.x, 0, spot.z); champ.root.rotation.y = spot.ry; s.scene.add(champ.root, sign); sign.visible = false; t.blob(champ.root, 0.5, s.scene);
      if (who === "musa") { champ.setPose("fish"); const r = this.thing("rod"); r.scale.setScalar(0.8); r.rotation.x = 1.9; champ.hand.add(r); }
      if (who === "femi") { const l = this.thing("letter"); l.rotation.x = 1.2; champ.hand.add(l); }
      this.folk.push({ champ, who, spot, home: spot.ry, sign, said: 0 });
    }
    s.spots.filter((q) => q.id.startsWith("plot:")).forEach((p) => { const g = new THREE.Group(); g.position.set(p.x, 0.35, p.z); s.scene.add(g); this.plots.push(g); }); this.drawPlots();
    this.arrow = this.thing("arrow"); this.arrow.scale.setScalar(2.2); this.floor = this.thing("arrow"); this.floor.rotation.order = "YXZ"; this.arrow.visible = this.floor.visible = false; s.scene.add(this.arrow, this.floor);
    if (this.save.intro >= 4) this.follow = this.save.day.jobs.find((j) => j.at === "doing" || j.at === "back")?.id ?? null; this.setOut(); this.tellGuide(); void this.yard.start();
  }
  /** Said when a kid comes back to town. */
  greeting() {
    const h = this.t.hour(), n = this.save.day.jobs.filter((j) => j.at !== "done").length, hi = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
    return `${hi}, ${this.t.o.name}! ${this.save.pup.name ? `${this.save.pup.name} missed you. ` : ""}${n ? `${n} ${n > 1 ? "neighbours need" : "neighbour needs"} a hand today.` : "Have a lovely day."}`;
  }
  /** The kid has closed the welcome card: greet a new kid at the gate. */
  hello() { if (this.save.intro === 0 && !this.active && !this.t.place) void this.run(() => this.welcome()); }
  thing(n: string): Obj { const g = new THREE.Group(), geo = this.things.get(n) ?? this.decor.get(n); if (geo) g.add(new THREE.Mesh(geo, softMaterial())); return g; }
  put(n: string, x: number, y: number, z: number, s = 1, scene = this.t.here.scene): Obj { const o = this.thing(n); o.position.set(x, y, z); o.scale.setScalar(s); scene.add(o); this.junk.push(o); return o; }
  keep() { this.on.save(this.save); this.on.coins(this.save.coins); }
  private newDay() { const d = localDay(); if (this.save.day.date !== d) this.save.day = { date: d, jobs: jobsFor(d), pay: {} }; }

  // ---------------------------------------------------------------- telling a story one step at a time
  /** Run one activity. Only one can happen at a time, and it always tidies up after itself. */
  async run(fn: () => Promise<void>) {
    if (this.active) return; const t = this.t; this.active = true; t.route = []; t.marker.visible = false; t.vel.set(0, 0, 0); t.set({ action: null, playing: true }); this.back = { x: t.pos.x, z: t.pos.z, f: t.face };
    try { await fn(); } catch (e) { if (e !== STOP) console.error("town play", e); }
    this.tidy(); this.active = false; this.cam = null; this.lift = 0; if (this.met) { this.met = false; t.turn(t.face); } t.set({ playing: false, roaming: false }); t.near = null; this.on.hud(null); this.tellGuide();
  }
  private tidy() { for (const o of this.junk) o.removeFromParent(); this.junk = []; this.each = []; this.waits = []; this.tapAt = this.dragAt = null; this.held = false; this.walk = 0; this.roam = this.holding = false; this.late = null; const t = this.t; t.me.setPose("stand"); t.me.watch = null; for (const f of this.folk) f.champ.watch = null; if (t.pup) t.pup.mood = "follow"; }
  /** Leave whatever is going on. */
  quit() { if (!this.active) return; hush(); this.t.sound.quiet = false; const w = this.waits; this.waits = []; for (const q of w) q.no(STOP); if (this.back && this.moved) { this.t.pos.set(this.back.x, this.t.support(this.back.x, this.back.z, 1), this.back.z); this.t.face = this.back.f; } this.moved = false; }
  moved = false; private met = false;
  place(x: number, z: number, face: number, y = 0) { this.moved = true; this.t.pos.set(x, y, z); this.t.face = face; }
  press(id: string) { const w = this.waits.find((q) => q.ids && (!q.ids.length || q.ids.includes(id))); if (w) { this.waits.splice(this.waits.indexOf(w), 1); w.ok(id); } }
  hold(on: boolean) { this.held = on; }
  tap(ray: THREE.Ray) { this.tapAt?.(ray); }
  drag(ray: THREE.Ray) { this.dragAt?.(ray); }
  pressed(...ids: string[]) { return new Promise<string>((ok, no) => this.waits.push({ ok, no, ids })); }
  until(test: () => boolean) { return new Promise<string>((ok, no) => this.waits.push({ ok, no, test })); }
  sleep(s: number) { const end = this.t.clock + s; return this.until(() => this.t.clock >= end); }
  either(test: () => boolean, ...ids: string[]) { return new Promise<string>((ok, no) => this.waits.push({ ok, no, test, ids })); }
  /** Glide something along an arc. */
  async arc(o: THREE.Object3D, to: THREE.Vector3, s: number, up = 0.4) { const a = o.position.clone(); let k = 0; this.each.push((dt) => { k = Math.min(1, k + dt / s); o.position.lerpVectors(a, to, k); o.position.y += Math.sin(k * Math.PI) * up; return k < 1; }); await this.until(() => k >= 1); }
  look(p: THREE.Vector3, l: THREE.Vector3, f = 42, back?: number) { this.cam = { p, l, f, back }; }
  /** How far to raise the picture so a card at the bottom does not cover faces. */
  lift = 0;
  say(h: Hud) { this.lift = h && (h.kind === "prize" || h.kind === "name" || h.kind === "talk") ? 0.17 : 0; this.on.hud(h); }

  /** Lock the kid in place for a scene, or let them walk about between scenes. */
  free(on: boolean, title = "", hint = "", score?: string) { const t = this.t; this.roam = on; t.route = []; t.near = null; if (on) { this.cam = null; t.me.watch = null; t.set({ playing: false, roaming: true }); this.say({ kind: "game", title, hint, buttons: [], score }); } else { t.vel.set(0, 0, 0); t.marker.visible = false; t.set({ playing: true, roaming: false, action: null }); this.on.hud(null); } }
  async talk(who: string | null, lines: [string, string][], choices: { id: string; label: string }[] = []): Promise<string> {
    const c = who ? (this.cast.get(who) ?? this.folk.find((q) => q.who === who)?.champ) : undefined, t = this.t, sp = who && who in SPEAKERS ? SPEAKERS[who as Speaker] : null; let last = "";
    for (const [i, [id, text]] of lines.entries()) {
      this.say({ kind: "talk", who, name: sp ? sp.name : who ? NEIGHBOURS[who as Who].name : t.o.name, job: sp ? sp.job : who ? NEIGHBOURS[who as Who].job : undefined, text, leave: t.mood !== null || t.place === "class", choices: i === lines.length - 1 && choices.length ? choices : [{ id: "next", label: i === lines.length - 1 ? "OK" : "Next" }] });
      if (c) c.say(lasts(text)); t.sound.quiet = true; speak(id, who ?? "", text, t.sound.muted); last = await this.pressed(); t.sound.quiet = false; hush(); if (c) c.talking = 0;
    }
    return last;
  }
  /** Stand the kid and a neighbour face to face and move the camera in. */
  private meet(f: Folk) {
    const t = this.t, r = f.champ.root, a = Math.atan2(t.pos.x - r.position.x, t.pos.z - r.position.z), d = V(Math.sin(a), 0, Math.cos(a)), side = V(d.z, 0, -d.x); r.rotation.y = a; this.met = true; t.pos.set(r.position.x + d.x * 1.35, t.pos.y, r.position.z + d.z * 1.35); t.face = a + Math.PI;
    f.champ.watch = V(t.pos.x, 1.0, t.pos.z); t.me.watch = V(r.position.x, 1.45, r.position.z); const mid = r.position.clone().addScaledVector(d, 0.35).setY(1.12);
    // whichever side has the clearer view
    const free = (s: number) => { let n = 0; for (let q = 0.5; q < 3.2; q += 0.3) { const p = mid.clone().addScaledVector(side, s * q * 0.75).addScaledVector(d, q * 0.75); if (t.here.solids.some((o) => o[5] > 1.2 && t.within(o, p.x, p.z, 0.2))) break; n++; } return n; }, s = free(1) >= free(-1) ? 1 : -1;
    this.look(mid.clone().addScaledVector(side, 1.75 * s).addScaledVector(d, 1.75).setY(1.5), mid, 44);
  }
  async prize(art: string, title: string, text: string) { this.t.sound.play("cheer"); this.t.puff(this.t.pos.clone().setY(1.9), PARTY, 46, 4, 7); this.t.me.setPose("cheer"); this.say({ kind: "prize", art, title, text }); await this.pressed(); this.t.me.setPose("stand"); }
  give(n: number, x = this.t.pos.x, z = this.t.pos.z) { if (n <= 0) return; this.save.coins += n; this.keep(); for (let i = 0; i < Math.min(6, n); i++) { const c = this.thing("coin"), a = rnd(0, 6.28); c.position.set(x + Math.cos(a) * 0.7, 1.2 + rnd(0, 0.6), z + Math.sin(a) * 0.7); this.t.here.scene.add(c); let k = -i * 0.12; const from = c.position.clone(); this.t.fx.push((dt) => { k += dt * 1.9; c.rotation.y += dt * 9; if (k > 0) c.position.lerpVectors(from, this.t.pos.clone().setY(1), Math.min(1, k)); if (k < 1) return true; c.removeFromParent(); this.t.sound.play("ding"); return false; }); } }
  /** Coins for playing, three times a day for each game. After that it is just for fun. */
  earn(key: string, n: number) { const p = this.save.day.pay, had = p[key] ?? 0; if (had >= 3) return 0; p[key] = had + 1; this.give(n); return n; }

  // ---------------------------------------------------------------- the first five minutes
  private async welcome() {
    const t = this.t, f = this.folk.find((q) => q.who === "bisi")!, home = f.champ.root.position.clone(); f.champ.root.position.set(1.0, 0, 56.6); f.champ.root.rotation.y = 0; this.place(0.2, 59.2, Math.PI); f.champ.setPose("wave"); f.champ.watch = V(0.2, 1, 59.2);
    try {
      this.look(V(-1.7, 1.75, 60.7), V(0.8, 1.25, 56.8), 46); await this.sleep(1.2); f.champ.setPose("stand"); this.meet(f); await this.talk("bisi", INTRO);
      const k = this.put("key", f.champ.root.position.x, 1.3, f.champ.root.position.z + 0.3, 1.6); this.each.push((dt) => { k.rotation.y += dt * 4; }); await this.arc(k, V(t.pos.x, 1.25, t.pos.z - 0.35), 0.9, 0.5); this.save.intro = 1; this.keep(); await this.prize("key", "Your house keys", "My House is all yours. Follow the gold arrow."); this.moved = false;
    } finally { f.champ.root.position.copy(home); f.champ.root.rotation.y = f.home; f.champ.setPose("stand"); }
  }
  /** The first time through the front door: a puppy is waiting. */
  private async surprise() {
    const t = this.t, p = t.pup!; t.pos.set(-0.15, 0, -0.55); t.face = -1.9; p.root.position.set(-1.95, 0.1, -1.8); p.root.rotation.y = 0.8; p.mood = "sleep"; this.look(V(-1.35, 0.95, 0.35), V(-1.9, 0.3, -1.75), 40); await this.sleep(1.6); p.mood = "sit"; p.joy = 3; t.sound.play("bark"); await this.sleep(1);
    this.pupTo(-0.85, -0.8, 3.2); this.look(V(-1.15, 1.1, 1.05), V(-0.5, 0.42, -0.7), 46); await this.sleep(1.3); p.mood = "beg"; t.me.setPose("kneel"); t.me.watch = V(-0.85, 0.4, -0.8); t.me.joy = 5; this.say({ kind: "name" }); const n = await this.pressed(); this.save.pup.name = n as TownSave["pup"]["name"]; this.save.intro = 2; this.keep(); p.mood = "spin"; t.sound.play("bark"); await this.prize("heart", `${n} loves the name!`, "Your puppy will follow you all over town."); p.mood = "follow";
    this.save.have.beanred = (this.save.have.beanred ?? 0) + 1; this.save.coins += 30; this.save.intro = 3; this.keep(); await this.ready(); await this.prize("beanred", "A present for your house", "Mama Bisi left you a beanbag and 30 coins. Pick a place for it.");
    this.follow = null; await this.decorate("beanred"); this.save.intro = 4; this.keep(); t.o.onToast("The neighbours need a hand today. Look for the gold arrows.");
  }

  // ---------------------------------------------------------------- using things
  /** The words on the gold button, when it is not the usual ones. */
  label(s: Spot): string | null {
    const more = this.yard.label(s) ?? this.school.label(s); if (more) return more;
    if (s.id.startsWith("who:")) { if (this.drop(s.id)) return "Hand it over"; return `Talk to ${NEIGHBOURS[s.id.slice(4) as Who].name}`; }
    if (this.drop(s.id)) return "Deliver it here";
    if (s.id.startsWith("plot:")) { const g = this.save.garden[+s.id.slice(5)]; return !g ? "Plant something" : g.n >= CROPS[g.s].days ? "Pick them" : g.d === localDay() ? "Look at my plants" : "Water my plants"; }
    const name = this.save.pup.name ?? "Puppy"; if (s.id === "pup:bowl") return `Feed ${name}`; if (s.id === "act:bath") return `Wash ${name}`; if (s.id === "pup:bed") return `Play with ${name}`;
    return null;
  }
  /** Returns true when this file deals with the spot. */
  use(s: Spot): boolean {
    if (this.yard.use(s) || this.school.use(s)) return true; const id = s.id; if (this.drop(id)) { void this.run(() => this.deliver(s)); return true; }
    const go = (fn: () => Promise<void>) => { void this.run(fn); return true; };
    if (id.startsWith("who:")) return go(() => this.neighbour(id.slice(4) as Who)); if (id.startsWith("plot:")) return go(() => this.plot(+id.slice(5)));
    switch (id) {
      case "act:cook": case "act:table": return go(() => this.bake()); case "fish": return go(() => this.fishing()); case "act:hockey": return go(() => this.hockey(s)); case "act:hoop": return go(() => this.hoops(s));
      case "pup:bowl": return go(() => this.feed()); case "act:bath": return go(() => this.wash()); case "pup:bed": return go(() => this.pupPanel()); case "tales": return go(() => this.library()); case "act:train": return go(() => this.train(s)); case "market:toys": return go(() => this.shop());
      case "decor:bounce": this.t.hop(V(s.x, 0.35, s.z), this.t.face, () => { let n = 0; const up = () => { if (n++ > 5 || this.t.stick.lengthSq() > 0.05 || this.t.route.length) return; this.t.vy = 5.4; this.t.grounded = false; this.t.sound.play("boing"); this.t.after(0.95, up); }; up(); }); return true;
      case "decor:hug": this.t.me.setPose("cheer"); this.t.sound.play("pop"); this.t.puff(V(s.x, 1.4, s.z), ["#FF7AB6", "#FF5A3C"], 10, 1.4, -0.6); this.t.after(1.6, () => this.t.me.setPose("stand")); this.t.o.onToast("Big, soft and always free for a hug."); return true;
      case "decor:stars": this.t.sound.play("ding"); this.t.o.onToast(["You found the Moon!", "A shooting star! Make a wish.", "That bright one is a planet called Venus.", "You counted 41 stars before you blinked."][Math.floor(rnd(0, 4))]!); return true;
      case "decor:robot": this.t.sound.note(4, "xylo"); this.t.after(0.2, () => this.t.sound.note(7, "xylo")); this.t.o.onToast("Beep boop. That means hello."); return true;
      case "decor:rocket": this.t.sound.play("whoosh"); this.t.puff(V(s.x, 0.2, s.z), ["#FF9A3C", "#FFE07A", "#ffffff"], 40, 2.4, 1); this.t.o.onToast("Blast off! Mind the ceiling."); return true;
    }
    return false;
  }
  /** Called when the kid has just walked into a place. */
  arrive(p: PlaceId | null) { this.yard.arrive(); void this.school.arrive(); if (p === "bible") void this.layBook(); this.setOut(); this.tellGuide(); if (p === "home" && this.save.intro >= 1 && this.save.intro < 4) void this.run(() => (this.save.pup.name ? this.gift() : this.surprise())); }
  private async gift() { await this.ready(); if (!this.save.have.beanred) { this.save.have.beanred = 1; this.save.coins += 30; } this.save.intro = 4; this.keep(); await this.prize("beanred", "A present for your house", "Mama Bisi left you a beanbag. Pick a place for it."); await this.decorate("beanred"); }

  // ---------------------------------------------------------------- the Bible stories (tales.ts)
  /** The great book in the Sunday School hall. */
  private async layBook() {
    const t = this.t; if (!t.o.faith) return; if (!this.things.has("bigbook")) await this.pack("props", this.things).catch(() => undefined); const room = t.rooms.get("bible"); if (!room || !this.things.has("bigbook") || room.spots.some((s) => s.id === "tales")) return;
    const b = this.thing("bigbook"), x = 3.75, z = -2.5, ry = -0.62; b.position.set(x, 0, z); b.rotation.y = ry; room.scene.add(b); room.solids.push([x, z, 0.75, 0.4, ry, 1.6]); room.spots.push({ id: "tales", label: "Step into a story", x: x + Math.sin(ry) * 0.6, y: 1.2, z: z + Math.cos(ry) * 0.6, ry, r: 1.5 });
  }
  private async library() { await this.ready(); this.say({ kind: "tales" }); const id = await this.pressed(...Object.keys(TALE), "end"); if (id !== "end") await this.enact(id as TaleId); }
  private async enact(id: TaleId, part = 1) { this.say({ kind: "opening", tale: id }); const { tell } = await import("./tales"); await tell(this, id, part); }
  /** Straight into a story from the Places list. */
  tale(id: TaleId, part = 1) { if (!this.active && !this.t.busy) void this.run(() => this.enact(id, part)); }

  // ---------------------------------------------------------------- neighbours and jobs
  private entry(id: string | null) { return this.save.day.jobs.find((j) => j.id === id); }
  private jobFor(who: Who) { for (const j of this.save.day.jobs) { const d = jobOf(j.id); if (d?.who === who && j.at !== "done") return { j, d }; } return null; }
  private async neighbour(who: Who) {
    const f = this.folk.find((q) => q.who === who)!, N = NEIGHBOURS[who], s = this.save, job = this.jobFor(who), first = !s.hearts[who]; this.meet(f); this.t.sound.play("pop"); this.t.o.onDid("friend"); if (who !== "musa") { f.champ.setPose("wave"); this.t.after(1.3, () => f.champ.setPose("stand")); }
    if (first) { s.hearts[who] = 1; this.keep(); }
    const day = new Date().getDate(), hi: [string, string] = first ? [`${who}_first`, N.first] : [`${who}_h${(day % 3) + 1}`, N.hello[day % 3]!];
    if (job?.j.at === "back") { await this.thank(f, job.d, job.j); await this.friendship(f); return; }
    if (job?.j.at === "doing" && job.d.task.do === "goals") return this.penalties();
    if (job?.j.at === "doing") { await this.talk(who, [[`${job.d.id}_todo`, `${job.d.todo}, then come back to me. No rush!`]]); this.follow = job.d.id; return; }
    if (job) { const c = await this.talk(who, [hi, [`${job.d.id}_ask`, job.d.ask]], [{ id: "yes", label: "Yes, I will help" }, { id: "later", label: "Maybe later" }]); if (c === "yes") this.take(job.d, job.j); else this.t.o.onToast("That is fine. The job will wait for you."); return; }
    const food = (["pancakes", "cupcakes", "puffs"] as Food[]).find((k) => s.bag[k]), extra: { id: string; label: string }[] = []; if (food) extra.push({ id: "food", label: `Share my ${RECIPES[food].name.toLowerCase()}` }); if (who === "ada") extra.push({ id: "goals", label: "Take penalties" }); if (who === "teju") extra.push({ id: "shop", label: "Look in the shop" }); extra.push({ id: "bye", label: "Goodbye" });
    const c = await this.talk(who, [hi], extra); if (c === "food" && food) { s.bag[food] = 0; s.hearts[who] = (s.hearts[who] ?? 0) + 1; this.keep(); this.t.sound.play("eat"); f.champ.joy = 3; this.love(f); await this.talk(who, [[`${who}_yum`, "For me? Mmm! That is the kindest thing anyone has done all day."]]); await this.friendship(f); } else if (c === "shop") await this.shop(); else if (c === "goals") await this.penalties();
  }
  private love(f: Folk) { const h = this.put("heart", f.champ.root.position.x, 2, f.champ.root.position.z, 1.6, this.t.outside.scene); this.each.push((dt) => { h.position.y += dt * 0.5; h.rotation.y += dt * 3; h.scale.multiplyScalar(1 - dt * 0.35); }); }
  private take(d: Job, j: TownSave["day"]["jobs"][number]) { j.at = "doing"; j.n = 0; this.follow = d.id; this.keep(); this.t.sound.play("ding"); this.setOut(); this.t.o.onToast(d.todo); }
  private async thank(f: Folk, d: Job, j: TownSave["day"]["jobs"][number]) {
    if (d.task.do === "bake") { this.save.bag[d.task.food] = 0; } f.champ.joy = 4; this.love(f); f.champ.setPose("cheer"); this.t.after(1.5, () => f.champ.setPose("stand")); this.t.sound.play("cheer"); await this.talk(d.who, [[`${d.id}_thanks`, d.thanks]]);
    j.at = "done"; this.save.hearts[d.who] = (this.save.hearts[d.who] ?? 0) + 2; this.follow = this.save.day.jobs.find((q) => q.at === "doing" || q.at === "back")?.id ?? null; this.give(d.coins); this.t.o.onDid("kind"); this.t.o.onToast(`${d.coins} coins. ${NEIGHBOURS[d.who].name} likes you even more.`); await this.sleep(1.2);
    if (this.save.day.jobs.every((q) => q.at === "done")) { this.give(20); await this.prize("coin", "Every job done!", "20 extra coins for a very helpful Champ. New jobs come tomorrow."); }
  }
  /** Friends tell you more about themselves, and later give you something of theirs. */
  private async friendship(f: Folk) {
    const s = this.save, n = s.heard[f.who] ?? 0; if (n >= 3 || (s.hearts[f.who] ?? 0) < HEARTS[n]!) return; const N = NEIGHBOURS[f.who]; this.meet(f); await this.talk(f.who, [N.story[n]!]); s.heard[f.who] = n + 1; this.keep(); if (n === 0) return;
    const g = N.gift[n - 1]!; s.have[g] = (s.have[g] ?? 0) + 1; this.keep(); await this.ready(); await this.prize(g, `${SHOP[g].name}, for you`, `${N.name} wants you to have this. Put it in your house.`);
  }
  /** Something finished that a job may be waiting for. */
  private did(kind: string, what?: string) { for (const j of this.save.day.jobs) { const d = jobOf(j.id); if (!d || j.at !== "doing" || d.task.do !== kind) continue; if (d.task.do === "bake" && d.task.food !== what) continue; j.n++; if (j.n >= needs(d.task)) { j.at = "back"; this.follow = j.id; this.t.o.onToast(`Done! Go back to ${NEIGHBOURS[d.who].name}.`); } } this.keep(); this.tellGuide(); }
  private drop(id: string) { for (const j of this.save.day.jobs) { const d = jobOf(j.id); if (d && j.at === "doing" && d.task.do === "post" && d.task.to[j.n] === id) return d; } return null; }
  private async deliver(s: Spot) {
    const d = this.drop(s.id)!, task = d.task as Extract<Job["task"], { do: "post" }>, t = this.t, f = this.folk.find((q) => `who:${q.who}` === s.id), o = this.put(task.what, t.pos.x + Math.sin(t.face) * 0.35, 0.95, t.pos.z + Math.cos(t.face) * 0.35, 1.2); t.me.setPose("carry");
    if (f) { this.meet(f); o.position.set(t.pos.x, 1.05, t.pos.z).addScaledVector(V(Math.sin(t.face), 0, Math.cos(t.face)), 0.4); await this.arc(o, V(f.champ.root.position.x, 1.25, f.champ.root.position.z), 0.8, 0.3); o.visible = false; f.champ.joy = 3; t.me.setPose("wave"); await this.talk(f.who, [[`${f.who}_got_${task.what}`, task.what === "letter" ? "A letter, for me? You have made my whole day." : "A present! I am going to guess what it is before I open it."]]); }
    else { await this.sleep(0.4); await this.arc(o, V(s.x, 1, s.z), 0.8, 0.5); o.visible = false; t.sound.play("ding"); t.me.setPose("wave"); await this.sleep(0.8); } this.did("post"); const j = this.entry(d.id); if (j?.at === "doing") t.o.onToast(`${needs(task) - j.n} more to go.`);
  }
  /** Put out whatever today's jobs have hidden round the town. */
  private setOut() {
    for (const l of this.lost) l.o.removeFromParent(); this.lost = []; const s = this.t.outside; if (this.duckling && !this.duckling.found) { this.duckling.o.removeFromParent(); this.duckling = null; } let seed = 0; for (const c of this.save.day.date) seed = (seed * 31 + c.charCodeAt(0)) % 9973;
    for (const j of this.save.day.jobs) {
      const d = jobOf(j.id); if (!d || j.at !== "doing") continue;
      if (d.task.do === "find") for (let i = j.n; i < d.task.n; i++) { const h = HIDE[(seed + i * 5) % HIDE.length]!, p = this.t.openGround(h[0], h[1], s), o = this.thing(d.task.what); o.scale.setScalar(d.task.what === "ball" ? 1.7 : 3); o.position.set(p.x, d.task.what === "ball" ? 0.25 : 0.06, p.y); s.scene.add(o); this.lost.push({ o, x: p.x, z: p.y }); }
      if (d.task.do === "duck" && !this.duckling) { const h = HIDE[(seed + 7) % HIDE.length]!, p = this.t.openGround(h[0], h[1], s), o = this.t.spare("duck"); o.scale.setScalar(0.75); o.position.set(p.x, 0.02, p.y); s.scene.add(o); this.duckling = { o, found: false }; }
    }
  }
  /** Where the gold arrow should point right now. */
  private target(): { x: number; z: number; text: string; count?: string; spot?: string } | null {
    const t = this.t, at = (id: string) => t.outside.spots.find((s) => s.id === id)!, out = (id: string, text: string, count?: string) => ({ x: at(id).x, z: at(id).z, text, count, spot: id });
    if (this.save.intro === 0) return null; if (this.save.intro < 4) return out("door:home", "Go to My House"); if (this.follow === "class") return out("door:class", "Your class is open"); const picked = this.yard.target(this.follow ?? "none"); if (picked) return picked; const j = this.entry(this.follow), d = j && jobOf(j.id); if (!j || !d || j.at === "done" || j.at === "new") return j && d && j.at === "new" ? out(`who:${d.who}`, `Talk to ${NEIGHBOURS[d.who].name}`) : this.yard.target(null);
    if (j.at === "back") return out(`who:${d.who}`, `Go back to ${NEIGHBOURS[d.who].name}`); const k = d.task, n = needs(k), count = n > 1 ? `${j.n} of ${n}` : undefined;
    switch (k.do) {
      case "bake": return out("door:home", d.todo); case "water": { const i = this.save.garden.findIndex((g) => !g || (g.d !== localDay() && g.n < CROPS[g.s].days)); return out(`plot:${Math.max(0, i)}`, d.todo, count); } case "fish": return out("fish", d.todo, count);
      case "post": { const to = k.to[j.n]!; return out(to, to.startsWith("who:") ? `Take it to ${NEIGHBOURS[to.slice(4) as Who].name}` : `Take it to ${t.placeName(to.slice(5) as PlaceId)}`, count); }
      case "goals": return out("who:ada", d.todo, count); case "find": { const l = [...this.lost].sort((a, b) => Math.hypot(a.x - t.pos.x, a.z - t.pos.z) - Math.hypot(b.x - t.pos.x, b.z - t.pos.z))[0]; return l ? { x: l.x, z: l.z, text: d.todo, count } : null; }
      case "duck": return this.duckling?.found ? out("ducks", "Walk the duck home to the pond") : this.duckling ? { x: this.duckling.o.position.x, z: this.duckling.o.position.z, text: d.todo } : null;
    }
  }
  /** Something the guide might point at has changed. */
  refresh() { this.guideText = "\u0000"; this.tellGuide(); }
  private tellGuide() { const g = this.active ? null : this.target(), k = g ? g.text + g.count : ""; if (k === this.guideText) return; this.guideText = k; this.on.guide(g ? { text: g.text, count: g.count } : null); }
  /** Follow a job from the list: the arrow leads to it. */
  chase(id: string) { this.follow = id; this.guideText = ""; this.tellGuide(); }
  /** Walk there without steering. */
  lead() { const g = this.target(), t = this.t; if (!g || this.active) return; if (t.place) { const e = t.here.spots.find((s) => s.id === "exit"); if (g.spot === `door:${t.place}` && this.save.intro >= 4) { const c = t.here.spots.find((s) => s.id === "act:cook"); if (c) t.goTo(c); } else if (e) t.goTo(e); return; } const s = g.spot ? t.outside.spots.find((q) => q.id === g.spot) : null; if (s) t.goTo(s); else t.walkTo(g.x, g.z, null); }

  // ---------------------------------------------------------------- baking
  private async bake() {
    const t = this.t, s = this.save, want = s.day.jobs.map((j) => ({ j, d: jobOf(j.id) })).find((q) => q.j.at === "doing" && q.d?.task.do === "bake")?.d?.task as { food: Food } | undefined, tb = t.here.spots.find((q) => q.id === "act:table")!, C = V(tb.x + 0.45, 0.565, tb.z - 0.45);
    this.place(C.x, C.z - 0.72, 0); this.look(V(C.x - 0.1, 1.5, C.z + 1.55), V(C.x, 0.66, C.z - 0.2), 44); t.me.watch = V(C.x, 0.6, C.z + 0.2); const names = Object.keys(RECIPES) as Food[];
    this.say({ kind: "game", title: "What shall we make?", hint: want ? `Mama Bisi would like ${RECIPES[want.food].name.toLowerCase()}.` : "You choose.", buttons: names.map((n) => ({ id: n, label: RECIPES[n].name, main: n === want?.food })) });
    const food = (await this.pressed(...names)) as Food, R = RECIPES[food], bowl = this.put("bowl", C.x, C.y, C.z, 0.8), mix = this.put("batter", C.x, C.y + 0.03, C.z, 0.5); mix.visible = false;
    // everything out on the table: what the recipe needs, and one thing it does not
    const odd = Object.keys(ITEM).filter((k) => !R.mix.includes(k)), out = [...R.mix, odd[Math.floor(rnd(0, odd.length))]!].sort(() => Math.random() - 0.5), items = new Map(out.map((k, i) => [k, this.put(k, C.x + Math.sin((i - 2) * 0.62) * 0.36, C.y, C.z + Math.cos((i - 2) * 0.62) * 0.31, 0.8)] as const)), left = [...R.mix];
    this.tapAt = (ray) => { let best = "", bd = 0.16; for (const [k, o] of items) if (o.visible) { const d = ray.distanceToPoint(o.position.clone().setY(C.y + 0.08)); if (d < bd) { bd = d; best = k; } } if (best) this.press(best); };
    while (left.length) {
      this.say({ kind: "game", title: R.name, hint: `Put in the ${ITEM[left[0]!]!.toLowerCase()}`, buttons: out.map((k) => ({ id: k, label: ITEM[k]!, done: R.mix.includes(k) && !left.includes(k), main: k === left[0] })) });
      const k = await this.pressed(...out), o = items.get(k)!; if (!left.includes(k)) { if (o.visible) { t.sound.play("boing"); t.o.onToast(`No ${ITEM[k]!.toLowerCase()} in this one. Good for another day!`); } continue; }
      left.splice(left.indexOf(k), 1); t.sound.play("pop"); await this.arc(o, V(C.x, C.y + 0.36, C.z), 0.45, 0.12); let a = 0; this.each.push((dt) => { a = Math.min(2.1, a + dt * 6); o.rotation.z = a; return a < 2.1; }); await this.sleep(0.35);
      t.puff(V(C.x, C.y + 0.18, C.z), k === "flour" || k === "sugar" ? ["#ffffff", "#f3e9d6"] : k === "milk" ? ["#ffffff"] : ["#F2DBA2", "#F4CF45"], 12, 0.7, k === "flour" ? -0.2 : 4); t.sound.play(k === "milk" ? "splash" : "pop"); await this.sleep(0.25); o.visible = false; mix.visible = true; const m = (R.mix.length - left.length) / R.mix.length; mix.scale.setScalar(0.38 + m * 0.38); mix.position.y = C.y + 0.02 + m * 0.06;
    }
    for (const o of items.values()) o.visible = false;
    // stir: hold the button or drag round
    const sp = this.thing("spoon"); sp.rotation.x = Math.PI; sp.position.set(0, 0.02, 0.05); this.junk.push(sp); t.scene().add(sp); let done = 0, turn = 0; this.dragAt = () => { done += 0.012; turn += 0.16; }; t.me.setPose("stir"); this.meter = { v: 0, a: 0, b: 0, p: 0 };
    this.each.push((dt) => { if (this.held) { done += dt * 0.42; turn += dt * 8; } sp.position.set(C.x + Math.cos(turn) * 0.07, C.y + 0.42, C.z + Math.sin(turn) * 0.07); sp.rotation.set(Math.PI + Math.sin(turn) * 0.2, 0, Math.cos(turn) * 0.2); mix.rotation.y = -turn * 0.6; this.meter.p = Math.min(1, done); return done < 1; });
    this.say({ kind: "game", title: "Stir, stir, stir", hint: "Hold the button, or draw circles", bar: "fill", buttons: [{ id: "stir", label: "Stir", main: true, hold: true }] }); await this.until(() => done >= 1); this.dragAt = null; sp.visible = false; t.sound.play("ding"); this.tapAt = null;
    // cook: take it out while it is golden
    bowl.visible = mix.visible = false; const pale = new THREE.Color("#F5E3B4"), gold = new THREE.Color("#D9923E"), burnt = new THREE.Color("#5A3A24"), food3: { o: THREE.Object3D; m: THREE.MeshLambertMaterial }[] = [], group = new THREE.Group(); group.position.copy(C); t.scene().add(group); this.junk.push(group);
    const add = (n: string, x: number, y: number, z: number, k = 1) => { const geo = this.things.get(n)!, m = new THREE.MeshLambertMaterial({ color: pale }), o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.setScalar(k); group.add(o); food3.push({ o, m }); return o; };
    if (food === "pancakes") { const p = this.thing("pan"); p.scale.setScalar(1.15); group.add(p); add("pancake", 0, 0.012, 0, 1.2); } else if (food === "cupcakes") { group.add(this.thing("tray")); for (let i = 0; i < 6; i++) add("cup", ((i % 3) - 1) * 0.13, 0.012, i < 3 ? -0.065 : 0.065); } else { const p = this.thing("pan"); p.scale.setScalar(1.35); group.add(p); for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.042, 3), new THREE.MeshLambertMaterial({ color: pale })); b.position.set(Math.cos(i * 1.05) * 0.1, 0.045, Math.sin(i * 1.05) * 0.1); group.add(b); food3.push({ o: b, m: b.material }); } }
    t.me.setPose("stand"); this.meter = { v: 0, a: 0.58, b: 0.8, p: 0 }; let heat = 0, on = true, fz = 0; this.each.push((dt) => { if (!on) return false; heat = Math.min(1.05, heat + dt * 0.135); this.meter.v = Math.min(1, heat); const c = heat < 0.69 ? pale.clone().lerp(gold, heat / 0.69) : gold.clone().lerp(burnt, clamp((heat - 0.8) / 0.3, 0, 1)); for (const f of food3) { f.m.color.copy(c); f.o.scale.y = f.o.scale.x * (food === "pancakes" ? 1 : 0.65 + Math.min(1, heat * 1.4) * 0.35); } fz -= dt; if (fz < 0) { fz = 0.4; t.sound.play("sizzle"); t.puff(C.clone().setY(C.y + 0.12), ["#ffffff", "#f1f1f1"], 2, 0.35, -0.5); } });
    this.say({ kind: "game", title: "Watch it cook", hint: "Press when it turns golden", bar: "needle", buttons: [{ id: "out", label: R.cook, main: true }] }); await this.either(() => heat >= 1.04, "out"); on = false; const good = heat >= 0.58 && heat <= 0.8, close = heat > 0.46 && heat < 0.9; t.sound.play(good ? "cheer" : "ding"); if (good) t.puff(C.clone().setY(1), PARTY, 24, 2, 6);
    if (!good) for (const f of food3) f.m.color.lerp(gold, 0.6);
    // finish it off
    this.say({ kind: "game", title: good ? "Perfectly golden!" : heat < 0.58 ? "A bit soft, and still tasty" : "Extra crunchy!", hint: "How shall we finish it?", buttons: R.tops.map((q) => ({ id: q.id, label: q.label, colour: q.colour })) }); const pick = await this.pressed(...R.tops.map((q) => q.id)), T = R.tops.find((q) => q.id === pick)!;
    group.visible = false; const plate = new THREE.Group(); plate.position.copy(C); t.scene().add(plate); this.junk.push(plate); if (food === "pancakes") { plate.add(this.thing("stack")); if (pick !== "butter") for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), new THREE.MeshLambertMaterial({ color: T.colour })); b.position.set(Math.cos(i * 1.3) * 0.055, 0.115, Math.sin(i * 1.3) * 0.055); plate.add(b); } } else if (food === "cupcakes") for (let i = 0; i < 3; i++) { const c = new THREE.Group(), ic = new THREE.Mesh(this.things.get("icing"), new THREE.MeshLambertMaterial({ color: T.colour })), ch = this.thing("cherry"); ic.position.y = 0.058; ch.position.y = 0.122; c.add(this.thing("cup"), ic, ch); c.position.x = (i - 1) * 0.13; c.scale.setScalar(1.25); plate.add(c); } else { plate.add(this.thing("puffs")); if (pick !== "plain") t.puff(C.clone().setY(C.y + 0.4), [T.colour], 20, 0.4, 3); }
    this.look(V(C.x - 0.35, 1.25, C.z + 1.5), V(C.x, 0.5, C.z - 0.1), 42); t.me.setPose("cheer"); t.sound.play("cheer"); s.bag[food] = 1; const c = this.earn("bake", good ? 8 : close ? 6 : 4); t.o.onDid("eat"); this.say({ kind: "prize", art: food === "pancakes" ? "stack" : food === "cupcakes" ? "cup" : "puffs", title: R.name, text: `${good ? "Baked just right." : "Baked by you."}${c ? ` ${c} coins!` : ""} They are in your bag to share with a neighbour.` }); await this.pressed(); this.did("bake", food);
  }

  // ---------------------------------------------------------------- fishing
  private async fishing() {
    const t = this.t, s = t.near ?? t.outside.spots.find((q) => q.id === "fish")!, [px, pz] = t.marks.pond, a = Math.atan2(px - s.x, pz - s.z), d = V(Math.sin(a), 0, Math.cos(a)), side = V(d.z, 0, -d.x); this.place(s.x, s.z, a, t.support(s.x, s.z, 1.2)); t.me.setPose("fish"); const y = t.pos.y, me = V(s.x, y, s.z);
    this.look(me.clone().addScaledVector(d, -1.0).addScaledVector(side, 2.3).setY(y + 1.5), me.clone().addScaledVector(d, t.camera.aspect < 0.8 ? 0.7 : 1.7).setY(y + 0.4), 50); const rod = this.thing("rod"); rod.rotation.x = 1.95; rod.scale.setScalar(0.85); t.me.hand.add(rod); this.junk.push(rod);
    const bob = this.put("bobber", 0, -9, 0, 1.2), line = new THREE.Line(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(27), 3)), new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85 })); line.frustumCulled = false; t.scene().add(line); this.junk.push(line); const tip = V(); let sag = 0.35;
    this.each.push(() => { rod.updateWorldMatrix(true, false); tip.set(0, 1.45, 0.12).applyMatrix4(rod.matrixWorld); const p = line.geometry.getAttribute("position") as THREE.BufferAttribute; for (let i = 0; i < 9; i++) { const k = i / 8; p.setXYZ(i, tip.x + (bob.position.x - tip.x) * k, tip.y + (bob.position.y + 0.08 - tip.y) * k - Math.sin(k * Math.PI) * sag, tip.z + (bob.position.z - tip.z) * k); } p.needsUpdate = true; line.visible = bob.position.y > -5; });
    for (let first = true; ; first = false) {
      this.say({ kind: "game", title: "Fishing", hint: first ? "Throw your line in" : "Have another go", buttons: [{ id: "cast", label: "Throw", main: true }] }); await this.pressed("cast"); t.sound.play("whoosh"); rod.updateWorldMatrix(true, false); bob.position.set(0, 1.45, 0.12).applyMatrix4(rod.matrixWorld); const rest = me.clone().addScaledVector(d, rnd(2.6, 3.8)).addScaledVector(side, rnd(-0.9, 0.5)).setY(0.14); sag = 0.1; await this.arc(bob, rest, 0.7, 0.9); sag = 0.35; t.sound.play("splash"); t.puff(rest, ["#BFE8F7", "#ffffff"], 12, 1.1, 7);
      let dip = 0; this.each.push(() => { bob.position.y = rest.y + Math.sin(t.clock * 2.2) * 0.018 - dip; bob.rotation.z = Math.sin(t.clock * 1.7) * 0.12 + dip * 2; }); this.say({ kind: "game", title: "Shh, wait for it", hint: "Press Pull when the float goes right under", buttons: [{ id: "pull", label: "Pull", main: true }] }); let hooked = false;
      for (let n = Math.floor(rnd(1, 4)); n >= 0 && !hooked; n--) {
        const w = t.clock + rnd(1, 2.4); let early = (await this.either(() => t.clock > w, "pull")) === "pull"; if (!early && n > 0) { dip = 0.05; t.sound.play("pop"); const q = t.clock + 0.25; early = (await this.either(() => t.clock > q, "pull")) === "pull"; dip = 0; } if (early) { t.o.onToast("Not yet! It was only having a nibble."); continue; }
        if (n === 0) { dip = 0.2; t.sound.play("splash"); t.puff(rest, ["#ffffff"], 10, 1, 7); this.say({ kind: "game", title: "Now!", hint: "It has got it! Pull!", buttons: [{ id: "pull", label: "Pull", main: true }] }); const q = t.clock + 1.8; hooked = (await this.either(() => t.clock > q, "pull")) === "pull"; }
      }
      dip = 0; if (!hooked) { t.o.onToast("It swam off. It will be back."); bob.position.y = -9; this.each.splice(1); continue; }
      // reel: keep the fish inside the band
      const kind = Math.random() < 0.08 ? "boot" : FISH[Math.min(4, Math.floor(Math.random() ** 1.5 * 5))]!, M = (this.meter = { v: 0.4, a: 0.35, b: 0.75, p: 0.25 }); let pull = 0, mid = 0.55; this.each.push((dt) => { if (M.p >= 1) return false; mid = 0.5 + Math.sin(t.clock * 0.9) * 0.2; M.a = mid - 0.2; M.b = mid + 0.2; pull += ((this.held ? 0.75 : -0.6) - pull) * Math.min(1, dt * 5); M.v = clamp(M.v + pull * dt, 0, 1); const ok = M.v > M.a && M.v < M.b; M.p = clamp(M.p + dt * (ok ? 0.26 : -0.05), 0.02, 1); bob.position.lerpVectors(rest, me.clone().addScaledVector(d, 1.3).setY(0.1), M.p); bob.position.x += Math.sin(t.clock * 7) * 0.09; if (Math.random() < dt * 6) t.puff(bob.position, ["#ffffff", "#BFE8F7"], 3, 0.8, 7); });
      this.say({ kind: "game", title: "Reel it in", hint: "Hold to pull, let go to rest. Stay in the gold.", bar: "reel", buttons: [{ id: "reel", label: "Hold to reel", main: true, hold: true }] }); await this.until(() => M.p >= 1); this.held = false; bob.position.y = -9;
      const f = this.put(kind, bob.position.x, 0.2, bob.position.z, 1.7); f.position.copy(me).addScaledVector(d, 1.3).setY(0.2); f.rotation.y = a + Math.PI / 2; t.sound.play("splash"); this.each.push(() => { f.rotation.z = Math.sin(t.clock * 14) * 0.25; }); const hand = me.clone().addScaledVector(d, 0.42).setY(y + 0.95); await this.arc(f, hand, 0.8, 0.9); rod.visible = line.visible = false; f.rotation.y += Math.PI / 2; t.me.setPose("carry"); t.turnTo(a + Math.PI * 0.75); f.position.copy(me).addScaledVector(V(Math.sin(t.face), 0, Math.cos(t.face)), 0.4).setY(y + 0.95); f.rotation.y = t.face + Math.PI / 2; this.look(me.clone().addScaledVector(V(Math.sin(t.face), 0, Math.cos(t.face)), 2.1).setY(y + 1.3), me.clone().setY(y + 0.95), 38);
      const seen = this.save.fish[kind] ?? 0; this.save.fish[kind] = seen + 1; const c = this.earn("fish", kind === "boot" ? 2 : 5); t.sound.play("cheer"); t.o.onDid("play"); const kinds = FISH.filter((k) => this.save.fish[k]).length;
      this.say({ kind: "prize", art: kind, title: seen ? `Another ${CATCH[kind]}` : kind === "boot" ? "You caught an old boot!" : `Your first ${CATCH[kind]}!`, text: `${kind === "boot" ? "The pond is a bit cleaner now." : `You have found ${kinds} of the 5 kinds.`}${c ? ` ${c} coins!` : ""}` }); await this.pressed(); if (kind !== "boot") { await this.arc(f, me.clone().addScaledVector(d, 2.4).setY(0), 0.8, 0.8); t.sound.play("splash"); t.puff(f.position, ["#ffffff", "#BFE8F7"], 14, 1.3, 7); t.o.onToast("Back you go, little one."); this.did("fish"); }
      f.removeFromParent(); this.each.splice(1); rod.visible = true; t.face = a; t.me.setPose("fish"); this.look(me.clone().addScaledVector(d, -1.0).addScaledVector(side, 2.3).setY(y + 1.5), me.clone().addScaledVector(d, t.camera.aspect < 0.8 ? 0.7 : 1.7).setY(y + 0.4), 50);
    }
  }

  // ---------------------------------------------------------------- the garden
  drawPlots() { this.plots.forEach((g, i) => { g.clear(); const p = this.save.garden[i]; if (!p) return; const ripe = p.n >= CROPS[p.s].days, m = this.thing(ripe ? p.s : p.n === 0 ? "sprout" : p.n === 1 ? "sprout" : "young"); if (ripe) m.scale.setScalar(p.s === "sunflower" ? 1.15 : 1.35); else for (const [x, z] of [[-0.3, 0.45], [0.3, 0.45], [-0.3, -0.45], [0.3, -0.45]] as const) { const q = m.clone(); q.position.set(x, 0, z); q.scale.setScalar(p.n > 1 ? 1.5 : 1.8); g.add(q); } if (ripe) { for (const z of [-0.5, 0.4]) { const q = m.clone(); q.position.set(0, 0, z); g.add(q); } } else m.visible = false; }); }
  private async plot(i: number) {
    const t = this.t, s = t.outside.spots.find((q) => q.id === `plot:${i}`)!, save = this.save, today = localDay(), g = save.garden[i], P = V(s.x, 0.4, s.z), dir = Math.sign(t.pos.z - s.z) || -1; this.place(s.x, s.z + dir * 1.65, dir > 0 ? Math.PI : 0); this.look(V(s.x + 1.7, 1.65, s.z + dir * 2.5), V(s.x, 0.55, s.z + dir * 0.55), 44); t.me.watch = P.clone(); const near = V(s.x, 0.95, s.z + dir * 1.1);
    const water = async () => { const c = this.put("can", near.x, near.y, near.z, 1.3); c.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; t.me.setPose("carry"); let k = 0; this.each.push((dt) => { k = Math.min(1, k + dt * 3); c.rotation.z = -k * 0.6; if (k >= 1 && Math.random() < dt * 30) t.puff(V(s.x + rnd(-0.35, 0.35), 0.95, s.z + rnd(-0.3, 0.5)), ["#8FD3F2", "#CDEFFB"], 3, 0.3, 9); }); t.sound.play("splash"); await this.sleep(1); t.sound.play("splash"); await this.sleep(1); c.visible = false; };
    if (!g) {
      this.say({ kind: "game", title: "What shall we grow?", hint: "Water them on different days and they will grow", buttons: (Object.keys(CROPS) as Seed[]).map((k) => ({ id: k, label: CROPS[k].name })) }); const k = (await this.pressed(...Object.keys(CROPS))) as Seed; this.on.hud(null); t.me.setPose("dig"); t.sound.play("pop"); t.puff(P, ["#5A3B26", "#7A5336"], 18, 1.1, 8); await this.sleep(1.5); await water(); save.garden[i] = { s: k, n: 1, d: today }; this.drawPlots(); t.sound.play("ding"); t.o.onToast("Look, a little green shoot already! Come back tomorrow."); this.did("water"); t.o.onDid("garden"); await this.sleep(0.8); return;
    }
    if (g.n >= CROPS[g.s].days) { t.me.setPose("dig"); await this.sleep(1.1); save.garden[i] = null; save.bag[g.s] = (save.bag[g.s] ?? 0) + 1; this.drawPlots(); t.puff(P, ["#5A3B26", "#8CC653"], 20, 1.4, 7); const c = this.earn("crop", CROPS[g.s].coins); this.keep(); await this.prize(g.s, `You grew ${CROPS[g.s].name.toLowerCase()}!`, c ? `${c} coins! The bed is ready for a new seed.` : "The bed is ready for a new seed."); return; }
    if (g.d === today) { const n = CROPS[g.s].days - g.n; t.o.onToast(`${CROPS[g.s].name}: watered today. Ready in ${n} more ${n === 1 ? "day" : "days"} of water.`); await this.sleep(1.4); return; }
    await water(); g.n++; g.d = today; this.drawPlots(); t.sound.play("ding"); t.o.onToast(g.n >= CROPS[g.s].days ? "They are ready to pick!" : "They grew!"); this.did("water"); t.o.onDid("garden"); await this.sleep(0.9);
  }

  // ---------------------------------------------------------------- football
  private async penalties() {
    const t = this.t, [x, z, a] = t.marks.pitch, gx = x + a - 0.4, ada = this.folk.find((q) => q.who === "ada")!, from = ada.champ.root.position.clone(), K = ada.champ.root; const B = t.ball, home = V(x, 0.24, z), spot = V(gx - 5, 0.24, z); let goals = 0;
    this.place(spot.x - 1.1, z, Math.PI / 2); this.look(V(spot.x - 3.6, 2.0, z + 0.9), V(gx, 0.95, z), 46); let kz = 0, dive = 0, ph = rnd(0, 6), frozen = false; ada.champ.setPose("stand"); ada.champ.watch = null;
    this.each.push((dt) => { if (!frozen) { ph += dt * 1.45; kz = Math.sin(ph) * 1.0; } K.position.set(gx - 0.25, dive ? 0.12 : 0, z + kz); K.rotation.set(0, -Math.PI / 2, dive * 0.9, "YXZ"); }); B.position.copy(spot); t.ballV.set(0, 0, 0);
    try {
      for (let n = 0; n < 5; n++) {
        this.say({ kind: "game", title: "Penalty shoot-out", hint: "Coach Ada moves side to side. Kick where she is not.", score: `${goals} scored, ${5 - n} left`, buttons: [{ id: "l", label: "Left", main: true }, { id: "m", label: "Middle", main: true }, { id: "r", label: "Right", main: true }] });
        let aim: number | null = null, high = 0.7; this.tapAt = (ray) => { const k = (gx - ray.origin.x) / ray.direction.x; if (k <= 0) return; const p = ray.at(k, V()); if (Math.abs(p.z - z) < 2.2 && p.y < 2.6) { aim = clamp(p.z - z, -1.35, 1.35); high = clamp(p.y, 0.3, 1.5); this.press("m"); } }; const side = await this.pressed("l", "m", "r"); this.tapAt = null; const goal = aim ?? (side === "l" ? -1.15 : side === "r" ? 1.15 : 0);
        let k = 0; this.walk = 3; const run = spot.x - 0.42; this.each.push((dt) => { t.pos.x = Math.min(run, t.pos.x + dt * 3); return t.pos.x < run; }); await this.until(() => t.pos.x >= run); this.walk = 0; t.sound.play("kick"); const b0 = B.position.clone(), end = V(gx + 0.1, high, z + goal), ahead = Math.sin(ph + 1.45 * 0.28) * 1.0, saved = Math.abs(ahead - goal) < 0.52; this.each.push((dt) => { k += dt / 0.5; if (k > 0.5 && !frozen) { frozen = true; const dz = clamp(goal - kz, -0.55, 0.55); dive = Math.abs(dz) > 0.25 ? -Math.sign(dz) : 0; kz += dz * 0.7; } B.position.lerpVectors(b0, saved ? end.clone().setX(gx - 0.5) : end, Math.min(1, k)); B.position.y += Math.sin(Math.min(1, k) * Math.PI) * 0.35; B.rotation.z -= dt * 16; return k < 1; }); await this.until(() => k >= 1);
        if (saved) { t.sound.play("whoosh"); t.o.onToast("What a save! Try the other side."); let q = 0; const p0 = B.position.clone(); this.each.push((dt) => { q += dt; B.position.set(p0.x - q * 2.4, Math.max(0.24, p0.y + q * 1.2 - q * q * 5), p0.z + q * 0.7); return q < 0.8; }); } else { goals++; t.sound.play("cheer"); t.me.setPose("cheer"); t.puff(end, PARTY, 40, 3.6, 7); this.did("goals"); }
        await this.sleep(1.25); frozen = false; dive = 0; t.me.setPose("stand"); t.pos.set(spot.x - 1.1, 0, z); B.position.copy(spot);
      }
      const best = Math.max(goals, this.save.best.goals ?? 0); this.save.best.goals = best; const c = this.earn("goals", 2 + goals * 2); t.o.onDid("play"); this.keep(); await this.prize("football", `${goals} out of 5`, `${goals >= 4 ? "Coach Ada shakes your hand." : "Coach Ada says you are getting better."}${c ? ` ${c} coins!` : ""}`);
    } finally { K.position.copy(from); K.rotation.set(0, ada.home, 0); B.position.copy(home); t.ballV.set(0, 0, 0); this.back = { x: from.x + Math.sin(ada.home) * 1.6, z: from.z + Math.cos(ada.home) * 1.6, f: ada.home + Math.PI }; this.t.pos.set(this.back.x, 0, this.back.z); this.t.turnTo(this.back.f); }
  }

  // ---------------------------------------------------------------- air hockey, with a real puck
  private async hockey(s: Spot) {
    const t = this.t, [bx, by, bz, W, L] = (s.board ?? [-1.75, 0.72, 0.75, 0.98, 1.84]) as [number, number, number, number, number], rp = 0.055, rm = 0.075, hw = W / 2 - 0.02, hl = L / 2 - 0.02, G = 0.19, rival = t.friend(4); this.place(bx, bz + hl + 0.6, Math.PI); rival.root.position.set(bx, 0, bz - hl - 0.42); rival.root.rotation.y = 0; t.scene().add(rival.root); this.junk.push(rival.root); this.look(V(bx, by + 1.6, bz + hl + 0.95), V(bx, by - 0.05, bz + 0.08), 48);
    const puck = this.put("puck", bx, by, bz, 1), A = this.put("mallet", bx, by, bz + hl * 0.7, 1), Z = this.put("mallet", bx, by, bz - hl * 0.7, 1), paint = (o: THREE.Object3D, c: string) => o.traverse((q) => { if (q instanceof THREE.Mesh) { const m = (q.material as THREE.MeshLambertMaterial).clone(); m.onBeforeCompile = (q.material as THREE.Material).onBeforeCompile; m.color.set(c); q.material = m; } }), p = new THREE.Vector2(0, 0.3), v = new THREE.Vector2(), a = new THREE.Vector2(0, hl * 0.7), av = new THREE.Vector2(), z = new THREE.Vector2(0, -hl * 0.7), zv = new THREE.Vector2(), want = a.clone(); let me = 0, you = 0, rest = 0.8, still = 0;
    paint(A, "#ff6a3d"); paint(Z, "#1fa39a"); const plane = new THREE.Plane(V(0, 1, 0), -by), aim = (ray: THREE.Ray) => { const q = ray.intersectPlane(plane, V()); if (q) want.set(clamp(q.x - bx, -hw + rm, hw - rm), clamp(q.z - bz - 0.06, rm, hl - rm)); }; this.dragAt = this.tapAt = aim; const show = () => this.say({ kind: "game", title: "Air hockey", hint: "Slide your finger to move. First to 5!", score: `You ${me}, Leo ${you}`, buttons: [] }); show();
    const hit = (m: THREE.Vector2, mv: THREE.Vector2) => { const d = p.clone().sub(m), l = d.length(); if (l > rp + rm || l < 1e-5) return; d.divideScalar(l); p.copy(m).addScaledVector(d, rp + rm + 0.001); const rel = v.clone().sub(mv).dot(d); if (rel < 0) { v.addScaledVector(d, -1.85 * rel); t.sound.play("pop"); } };
    this.each.push((dt) => {
      const k = t.inputs(); if (k.lengthSq() > 0.02) want.set(clamp(want.x + k.x * dt * 1.9, -hw + rm, hw - rm), clamp(want.y - k.y * dt * 1.9, rm, hl - rm)); const n = 4, h = dt / n;
      for (let i = 0; i < n; i++) {
        av.copy(want).sub(a).multiplyScalar(18).clampLength(0, 3.4); a.addScaledVector(av, h); const tx = v.y < -0.05 || p.y < 0 ? clamp(p.x + v.x * 0.12, -hw + rm, hw - rm) : p.x * 0.35, ty = p.y < -0.02 && p.y > z.y + 0.02 ? p.y - 0.02 : p.y < z.y ? -hl + rm : -hl * 0.72; zv.set(tx - z.x, ty - z.y).multiplyScalar(6.5).clampLength(0, clamp(0.8 + (me - you) * 0.12, 0.45, 1.3)); z.addScaledVector(zv, h); z.y = clamp(z.y, -hl + rm, -rm); if (rest > 0) { rest -= h; continue; } still = v.length() < 0.12 && (p.y < 0 || Math.abs(p.x) > hw - rp - 0.03) ? still + h : Math.abs(p.x) > hw - rp - 0.02 && Math.abs(p.y) > hl - rp - 0.12 ? still + h * 0.6 : 0; if (still > 1) { still = 0; p.set(0, p.y < 0 ? -0.15 : 0.15); v.set(rnd(-0.2, 0.2), p.y < 0 ? 0.35 : 0); t.sound.play("pop"); }
        p.addScaledVector(v, h); v.multiplyScalar(1 - 0.12 * h); hit(a, av); hit(z, zv); if (v.length() > 3) v.setLength(3); if (Math.abs(p.x) > hw - rp) { p.x = Math.sign(p.x) * (hw - rp); v.x *= -0.92; t.sound.play("step"); }
        if (Math.abs(p.y) > hl - rp) { if (Math.abs(p.x) < G) { const mine = p.y < 0; if (mine) me++; else you++; t.sound.play(mine ? "cheer" : "whoosh"); if (mine) t.puff(V(bx, by + 0.2, bz - hl), PARTY, 24, 1.8, 6); p.set(0, mine ? -0.28 : 0.28); v.set(0, 0); rest = 0.9; show(); } else { p.y = Math.sign(p.y) * (hl - rp); v.y *= -0.92; t.sound.play("step"); } } else if (Math.abs(p.y) < 0.05 && v.length() < 0.03) v.y += h * 0.6 * (Math.random() - 0.5);
      }
      puck.position.set(bx + p.x, by + 0.004, bz + p.y); A.position.set(bx + a.x, by, bz + a.y); Z.position.set(bx + z.x, by, bz + z.y); rival.watch = puck.position; rival.setPose("carry"); t.me.setPose("carry"); rival.update(dt, 0, false); return me < 5 && you < 5;
    });
    await this.until(() => me >= 5 || you >= 5); const c = this.earn("hockey", me > you ? 8 : 4); if (me > you) { this.save.best.hockey = (this.save.best.hockey ?? 0) + 1; } this.keep(); t.o.onDid("play"); rival.setPose(me > you ? "wave" : "cheer"); await this.prize("puck", me > you ? `You won ${me} to ${you}!` : `Leo won ${you} to ${me}`, `${me > you ? "Leo wants to play you again." : "So close. Leo says good game."}${c ? ` ${c} coins!` : ""}`);
  }

  // ---------------------------------------------------------------- hoops
  private async hoops(s: Spot) {
    const t = this.t, H = s.hoop && s.hoop[2]! > 1 ? V(...(s.hoop as [number, number, number])) : V(s.x - Math.sin(s.ry) * 2.2, 1.95, s.z - Math.cos(s.ry) * 2.2), d = V(H.x - s.x, 0, H.z - s.z).normalize(), at = V(H.x, 0, H.z).addScaledVector(d, -2.5), b = t.here.bounds!; at.x = clamp(at.x, -b[0] + 0.5, b[0] - 0.5); at.z = clamp(at.z, -b[1] + 0.6, b[1] - 0.6); this.place(at.x, at.z, Math.atan2(d.x, d.z)); const side = V(d.z, 0, -d.x); this.look(at.clone().addScaledVector(d, -1.5).addScaledVector(side, 0.95).setY(1.55), V(H.x, 1.45, H.z).addScaledVector(d, -0.9), 54); let inn = 0; this.meter = { v: 0, a: 0.6, b: 0.78, p: 0 }; let go = true, ph = 0; this.each.push((dt) => { if (go) { ph += dt; this.meter.v = 0.5 - Math.cos(ph * 2.3) * 0.5; } });
    for (let n = 0; n < 5; n++) {
      const g = 0.5 + ((n * 37) % 5) * 0.06; this.meter.a = g; this.meter.b = g + 0.2; go = true; const o = this.put("ball", 0, 0, 0, 1); o.position.copy(at).addScaledVector(d, 0.35).setY(1.0); t.me.setPose("carry"); this.say({ kind: "game", title: "Shoot some hoops", hint: "Press when the marker is in the gold", bar: "needle", score: `${inn} in, ${5 - n} left`, buttons: [{ id: "go", label: "Shoot", main: true }] }); await this.pressed("go"); go = false; const m = this.meter, ok = m.v >= m.a && m.v <= m.b, off = m.v - (m.a + m.b) / 2; t.sound.play("whoosh"); t.me.setPose("cheer"); this.each.push((dt) => { o.rotation.x -= dt * 9; return o.visible; }); await this.arc(o, H.clone().addScaledVector(d, ok ? 0 : off > 0 ? 0.24 : -0.28).setY(H.y + 0.1), 0.8, 0.95);
      if (ok) { inn++; t.sound.play("cheer"); t.puff(H, PARTY, 22, 2, 7); } else { t.sound.play("kick"); t.o.onToast(off > 0 ? "A bit too strong." : "A bit too soft."); } const e = o.position.clone(); let q = 0; this.each.push((dt) => { q += dt; o.position.set(e.x - (ok ? 0 : d.x * q), Math.max(0.13, e.y - q * q * 5), e.z - (ok ? 0 : d.z * q)); return q < 0.8; }); await this.sleep(0.85); o.visible = false; t.me.setPose("stand");
    }
    this.save.best.hoop = Math.max(inn, this.save.best.hoop ?? 0); const c = this.earn("hoop", 2 + inn); this.keep(); t.o.onDid("play"); await this.prize("ball", `${inn} out of 5`, `${inn >= 4 ? "Nothing but net!" : "Every shot makes you better."}${c ? ` ${c} coins!` : ""}`);
  }
  private async train(s: Spot) {
    const t = this.t, tr = (s.track ?? [s.x, s.z, 0.62, 0.42]) as [number, number, number, number]; const cars = [0, 1, 2].map((i) => { const g = new THREE.Group(), c = new THREE.MeshLambertMaterial({ color: ["#C9402E", "#E3A93C", "#3F7F87"][i] }), dark = new THREE.MeshLambertMaterial({ color: "#2B2A2E" }), b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.13), c); b.position.y = 0.055; g.add(b); for (const x of [-0.035, 0.035]) for (const z of [-0.04, 0.04]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 12).rotateZ(Math.PI / 2), dark); w.position.set(x, 0.02, z); g.add(w); } if (!i) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.01, 0.05, 10), dark); f.position.set(0, 0.105, 0.035); g.add(f); } t.scene().add(g); this.junk.push(g); return g; }); t.me.setPose("kneel"); t.me.watch = V(tr[0], 0.1, tr[1]); this.look(V(tr[0] + 1.2, 1.2, tr[1] + 1.25), V(tr[0], 0.1, tr[1]), 42); let sp = 0.5, a = 0, puffT = 0;
    this.each.push((dt) => { sp += ((this.held ? 1 : 0.35) - sp) * dt * 1.5; a += (dt * sp * 1.7) / 0.6; if (a > Math.PI * 2) { a -= Math.PI * 2;  } cars.forEach((c, i) => { const q = a - i * 0.3; c.position.set(tr[0] + Math.cos(q) * tr[2], 0.045, tr[1] + Math.sin(q) * tr[3]); c.rotation.y = Math.atan2(-Math.sin(q) * tr[2], Math.cos(q) * tr[3]); }); puffT -= dt * sp * 4; if (puffT < 0) { puffT = 0.6; t.puff(cars[0]!.position.clone().setY(0.18), ["#ffffff", "#E9EEF5"], 1, 0.3, -0.4); } });
    this.say({ kind: "game", title: "Train set", hint: "Hold to go faster", buttons: [{ id: "fast", label: "Full steam", main: true, hold: true }, { id: "toot", label: "Toot toot" }, { id: "end", label: "All done" }] }); for (;;) { const b = await this.pressed("toot", "end"); if (b === "end") break; t.sound.note(5, "guitar"); t.after(0.25, () => t.sound.note(5, "guitar")); } t.o.onDid("play");
  }

  // ---------------------------------------------------------------- the puppy
  private pupTo(x: number, z: number, v = 3) { this.pupWalk = { x, z, v }; }
  private pupWalk: { x: number; z: number; v: number } | null = null;
  get pupBusy() { return this.active && this.pupHeld; } private pupHeld = false;
  private get pupName() { return this.save.pup.name ?? "Your puppy"; }
  private hearts3(x: number, z: number) { for (let i = 0; i < 3; i++) { const h = this.put("heart", x + rnd(-0.2, 0.2), 0.6 + i * 0.12, z, 0.7); this.each.push((dt) => { h.position.y += dt * 0.45; h.rotation.y += dt * 3; h.scale.multiplyScalar(1 - dt * 0.5); }); } }
  private async feed() {
    const t = this.t, s = t.here.spots.find((q) => q.id === "pup:bowl")!, p = t.pup!; this.place(s.x - 0.5, s.z + 0.05, 2.3); this.look(V(s.x - 0.22, 1.3, s.z + 1.75), V(s.x + 0.08, 0.34, s.z - 0.1), 42); t.me.setPose("kneel"); t.me.watch = V(s.x, 0.2, s.z); this.pupTo(s.x + 0.6, s.z - 0.22, 3); t.puff(V(s.x, 0.5, s.z), ["#B8702E", "#8A5A32"], 16, 0.4, 8); t.sound.play("pop"); await this.sleep(1.1); this.pupHeld = true; this.pupWalk = null; p.root.position.set(s.x + 0.36, 0, s.z + 0.02); p.root.rotation.y = -Math.PI / 2; p.mood = "eat"; for (let i = 0; i < 3; i++) { t.sound.play("eat"); await this.sleep(0.8); } this.pupHeld = false; p.mood = "spin"; p.joy = 4; t.sound.play("bark"); this.hearts3(p.root.position.x, p.root.position.z); const today = localDay(), first = this.save.pup.fed !== today; this.save.pup.fed = today; if (first) this.earn("pup", 5); this.keep(); t.o.onToast(first ? `${this.pupName} licked the bowl clean. 5 coins!` : `${this.pupName} had seconds!`); await this.sleep(1.4);
  }
  private async wash() {
    const t = this.t, s = t.here.spots.find((q) => q.id === "act:bath")!, p = t.pup!, tub = V(s.x + 0.08, 0.4, s.z + 0.62); this.place(s.x + 0.5, s.z, -0.35); this.pupHeld = true; try {
      p.root.position.copy(tub); p.root.rotation.y = -2.2; p.mood = "sit"; this.look(V(tub.x - 1.6, 1.75, tub.z - 1.35), V(tub.x + 0.1, 0.72, tub.z - 0.1), 42); t.me.watch = tub.clone(); t.me.setPose("stir"); t.sound.play("splash"); const sp = this.put("sponge", tub.x, 1.0, tub.z, 1.1), foam: THREE.Mesh[] = [], mat = new THREE.MeshLambertMaterial({ color: "#ffffff", transparent: true, opacity: 0.92 }), ball = new THREE.SphereGeometry(1, 14, 10); let done = 0, k = 0; this.dragAt = () => { done += 0.009; k += 0.12; };
      this.each.push((dt) => { if (this.held) { done += dt * 0.3; k += dt * 7; } sp.position.set(tub.x + Math.cos(k) * 0.14, 0.86 + Math.sin(k * 2) * 0.05, tub.z + Math.sin(k) * 0.16); this.meter.p = Math.min(1, done); while (foam.length < done * 30) { const m = new THREE.Mesh(ball, mat), a = rnd(0, 6.28), r = rnd(0.05, 0.27); m.position.set(tub.x + Math.cos(a) * r, 0.5 + rnd(0, 0.32) * (1 - r * 2), tub.z + Math.sin(a) * r); m.scale.setScalar(rnd(0.03, 0.075)); t.scene().add(m); this.junk.push(m); foam.push(m); if (foam.length % 6 === 0) t.sound.play("splash"); } return done < 1; });
      this.meter = { v: 0, a: 0, b: 0, p: 0 }; this.say({ kind: "game", title: `Wash ${this.pupName}`, hint: "Hold the button, or rub to scrub", bar: "fill", buttons: [{ id: "scrub", label: "Scrub", main: true, hold: true }] }); await this.until(() => done >= 1); sp.visible = false; for (const m of foam) m.visible = false; t.puff(tub.clone().setY(0.9), ["#ffffff", "#BFE8F7"], 40, 2.4, 6); t.sound.play("splash"); p.mood = "roll"; await this.sleep(0.9); p.mood = "sit"; p.joy = 4; t.sound.play("bark"); this.hearts3(tub.x, tub.z); const today = localDay(), first = this.save.pup.washed !== today; this.save.pup.washed = today; if (first) this.earn("pup", 5); this.keep(); t.o.onToast(first ? `${this.pupName} smells of flowers. 5 coins!` : "Squeaky clean, again!"); await this.sleep(1.4);
    } finally { this.pupHeld = false; p.root.position.set(t.pos.x - 0.6, 0, t.pos.z - 0.6); }
  }
  /** The paw button: tricks and fetch, wherever you are. */
  paw() { if (this.save.pup.name) void this.run(() => this.pupPanel()); }
  private async pupPanel() {
    const t = this.t, p = t.pup!, d = V(Math.sin(t.face), 0, Math.cos(t.face)), side = V(d.z, 0, -d.x); let px = t.pos.x + d.x * 1.15, pz = t.pos.z + d.z * 1.15; if (t.here.solids.some((s) => s[5] > 0.3 && t.within(s, px, pz, 0.15))) { const o = t.openGround(px, pz); px = o.x; pz = o.y; } const f = Math.atan2(px - t.pos.x, pz - t.pos.z); t.face = f; this.pupTo(px, pz, 4); const mid = V((px + t.pos.x) / 2, 0.55, (pz + t.pos.z) / 2), cam = () => this.look(mid.clone().addScaledVector(side, 1.9).addScaledVector(d, 0.5).setY(1.05), mid, 42); cam(); t.me.watch = V(px, 0.35, pz); await this.sleep(0.5); p.mood = "sit"; const face = () => { p.root.rotation.y = f + Math.PI; }; face();
    for (;;) {
      const T = this.save.pup.tricks, open = TRICKS.filter((k, i) => i === 0 || (T[TRICKS[i - 1]!] ?? 0) >= LEARNT); this.say({ kind: "game", title: this.pupName, hint: "Ask for a trick. Practise three times to learn it.", buttons: [...open.map((k) => ({ id: k, label: (T[k] ?? 0) >= LEARNT ? TRICK[k] : `${TRICK[k]} (${T[k] ?? 0} of ${LEARNT})`, main: (T[k] ?? 0) < LEARNT })), { id: "pet", label: "Stroke" }, ...(t.place ? [] : [{ id: "fetch", label: "Throw the ball" }]), { id: "end", label: "Good dog. All done" }] }); const b = await this.pressed(); if (b === "end") return;
      if (b === "pet") { t.me.setPose("kneel"); p.joy = 4; p.mood = "roll"; this.hearts3(px, pz); t.sound.play("pop"); await this.sleep(1.8); p.mood = "sit"; t.me.setPose("stand"); continue; }
      if (b === "fetch") { await this.fetch(f); this.pupTo(px, pz, 5); cam(); await this.sleep(0.7); face(); continue; }
      const k = b as Trick, n = T[k] ?? 0; t.me.setPose("point"); await this.sleep(0.4); const MOOD: Record<Trick, PupMood> = { sit: "sit", spin: "spin", beg: "beg", roll: "roll", shake: "shake" }, ok = n > 0 || Math.random() < 0.6; if (!ok) { p.mood = pickOther(k, MOOD); t.sound.play("bark"); await this.sleep(1.2); t.o.onToast(`${this.pupName} is thinking about it. Try again!`); T[k] = n + 1; this.keep(); p.mood = "sit"; t.me.setPose("stand"); continue; }
      p.mood = MOOD[k]; if (k === "sit") p.joy = 3; t.sound.play("bark"); await this.sleep(1.5); if (n < LEARNT) { T[k] = n + 1; this.keep(); const tr = this.put("treat", t.pos.x, 0.9, t.pos.z, 1.6); await this.arc(tr, V(px, 0.5, pz), 0.45, 0.25); tr.visible = false; t.sound.play("eat"); if (n + 1 === LEARNT) { this.earn("pup", 5); t.sound.play("cheer"); this.hearts3(px, pz); t.o.onToast(`${this.pupName} knows ${TRICK[k].toLowerCase()}!`); } } else this.hearts3(px, pz); p.mood = "sit"; face(); t.me.setPose("stand"); await this.sleep(0.4);
    }
  }
  private async fetch(f: number) {
    const t = this.t, p = t.pup!, o = this.put("pupball", t.pos.x, 1.1, t.pos.z, 1.5), e = t.openGround(t.pos.x + Math.sin(f) * 7, t.pos.z + Math.cos(f) * 7); this.look(t.pos.clone().add(V(-Math.sin(f) * 2.6, 2, -Math.cos(f) * 2.6)), V(t.pos.x + Math.sin(f) * 3.5, 0.4, t.pos.z + Math.cos(f) * 3.5), 50); t.me.setPose("wave"); t.sound.play("whoosh"); p.mood = "follow"; const fly = this.arc(o, V(e.x, 0.1, e.y), 0.9, 1.5); await this.sleep(0.25); this.pupTo(e.x, e.y, 6); await fly; await this.until(() => !this.pupWalk); t.sound.play("bark"); let hold = true; this.each.push(() => { if (hold) o.position.copy(p.root.position).add(V(Math.sin(p.root.rotation.y) * 0.32, 0.36, Math.cos(p.root.rotation.y) * 0.32)); return hold; }); t.me.setPose("stand"); this.pupTo(t.pos.x + Math.sin(f) * 0.8, t.pos.z + Math.cos(f) * 0.8, 6); await this.until(() => !this.pupWalk); hold = false; o.visible = false; p.joy = 4; t.o.onDid("play"); this.hearts3(p.root.position.x, p.root.position.z);
  }

  // ---------------------------------------------------------------- furniture
  /** Load the furniture once, the first time it is needed. */
  ready() { return (this.decorLoad ??= this.pack("decor", this.decor).then(() => { for (const [k, u] of this.t.snap([...this.decor])) this.shots.set(k, u); }).catch((e: unknown) => { this.decorLoad = null; throw e; })); }
  private shots = new Map<string, string>();
  /** A little picture of a thing, for the shop and prizes. */
  art(n: string): string {
    const got = this.shots.get(n), geo = this.things.get(n) ?? this.decor.get(n); if (got || !geo) return got ?? ""; const url = this.t.snap([[n, geo]])[0]![1]; this.shots.set(n, url); return url;
  }
  private async shop() { await this.ready(); this.t.sound.play("ding"); for (;;) { this.say({ kind: "shop" }); const b = await this.pressed(); if (b === "end") return; const d = b as Decor, p = SHOP[d]?.price; if (p == null || this.save.coins < p) continue; this.save.coins -= p; this.save.have[d] = (this.save.have[d] ?? 0) + 1; this.keep(); this.t.sound.play("cheer"); this.t.o.onToast(`${SHOP[d].name}! It is waiting at your house.`); } }
  /** Open the furniture box (only in My House). */
  furnish() { if (this.t.place === "home") void this.run(async () => { await this.ready(); await this.decorate(null); }); }
  left(d: Decor) { return (this.save.have[d] ?? 0) - this.save.placed.filter((p) => p.i === d).length; }
  private fits(d: Decor, x: number, z: number, r: number, skip: number) {
    const b = this.t.here.bounds!, g = this.decor.get(d)!.boundingBox!, c = Math.abs(Math.cos(r)), q = Math.abs(Math.sin(r)), hx = (g.max.x - g.min.x) / 2, hz = (g.max.z - g.min.z) / 2, ex = hx * c + hz * q, ez = hx * q + hz * c, flat = g.max.y < 0.1; if (Math.abs(x) + ex > b[0] - 0.02 || Math.abs(z) + ez > b[1] - 0.02) return false; if (flat) return true; if (Math.hypot(x, z - b[1] + 0.4) < 1.15) return false;
    const mine = this.pieces.find((p) => p.n === skip)?.solid; for (const s of this.t.here.solids) { if (s === mine || s[5] <= 0.25) continue; const sc = Math.abs(Math.cos(s[4])), sq = Math.abs(Math.sin(s[4])), sx = s[2] * sc + s[3] * sq, sz = s[2] * sq + s[3] * sc; if (Math.abs(s[0] - x) < sx + ex * 0.92 && Math.abs(s[1] - z) < sz + ez * 0.92) return false; } return true;
  }
  /** Stand everything the kid has placed in the room. */
  private wall: Frame | null = null;
  async dress(room: { scene: THREE.Scene; solids: number[][]; spots: Spot[] }) {
    if (!this.wall || !this.wall.root.parent || this.wall.root.parent !== room.scene) { this.wall?.dispose(); this.wall = new Frame(this.t.o.owner); room.scene.add(this.wall.root); room.spots.push(this.wall.spot); }
    if (this.save.placed.length) await this.ready().catch(() => undefined); for (const p of this.pieces) { p.o.removeFromParent(); if (p.solid) room.solids.splice(room.solids.indexOf(p.solid), 1); if (p.spot) room.spots.splice(room.spots.indexOf(p.spot), 1); } this.pieces = [];
    this.save.placed.forEach((p, n) => { const geo = this.decor.get(p.i); if (!geo) return; const o = this.thing(p.i), g = geo.boundingBox!, hx = (g.max.x - g.min.x) / 2, hz = (g.max.z - g.min.z) / 2, h = g.max.y, soft = p.i === "beanred" || p.i === "beanblue"; o.position.set(p.x, h < 0.1 ? 0.012 + n * 0.0015 : 0, p.z); o.rotation.y = p.r; room.scene.add(o); const solid = h < 0.1 ? null : [p.x, p.z, hx * 0.86, hz * 0.86, p.r, soft ? 0.29 : h]; if (solid) room.solids.push(solid); const u = USES[p.i], spot: Spot | null = u ? { id: u.id, label: u.label, x: p.x, y: soft ? 0.32 : p.i === "chair" ? 0.42 : 0.8, z: p.z, ry: p.r, r: Math.max(hx, hz) + 0.75 } : null; if (spot) room.spots.push(spot); this.pieces.push({ o, solid, spot, n }); });
  }
  private async decorate(first: Decor | null) {
    const t = this.t, room = t.here, b = room.bounds!, S = this.save, tint = (ok: boolean) => ring.material.color.set(ok ? "#7EDDB4" : "#FF5A3C"), ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#7EDDB4", transparent: true, opacity: 0.85, depthWrite: false })); ring.position.y = 0.03; ring.visible = false; room.scene.add(ring); this.junk.push(ring); uniforms.uCut.value = b[2] - 0.55; const over = () => this.look(V(0, b[2] + 3.4, b[1] * 0.95), V(0, 0, -0.35), 58); over();
    let held: Decor | null = first, x = 0, z = 1.1, r = 0, ghost: Obj | null = null, skip = -1; const show = () => { this.say({ kind: "decorate", held, moving: skip >= 0 }); }, at = (nx: number, nz: number) => { x = nx; z = nz; if (!ghost || !held) return; ghost.position.set(x, 0.03, z); ghost.rotation.y = r; const g = this.decor.get(held)!.boundingBox!, k = Math.max(g.max.x - g.min.x, g.max.z - g.min.z) * 0.62; ring.visible = true; ring.scale.setScalar(k); ring.position.set(x, 0.035, z); tint(this.fits(held, x, z, r, skip)); };
    const pick = (d: Decor | null) => { ghost?.removeFromParent(); ghost = null; ring.visible = false; held = d; if (d) { ghost = this.thing(d); room.scene.add(ghost); this.junk.push(ghost); let bx = x, bz = z; if (skip < 0) { outer: for (let k = 0; k < 9; k++) for (let a = 0; a < 12; a++) { const tx = -0.6 + Math.cos(a * 0.52) * k * 0.4, tz = -0.9 + Math.sin(a * 0.52) * k * 0.35; if ([-0.22, 0, 0.22].every((e) => this.fits(d, tx + e, tz, r, -1) && this.fits(d, tx, tz + e, r, -1))) { bx = tx; bz = tz; break outer; } } } at(bx, bz); } show(); };
    const floor = (ray: THREE.Ray) => ray.intersectPlane(new THREE.Plane(V(0, 1, 0), 0), V()); this.dragAt = (ray) => { const p = held && floor(ray); if (p) at(p.x, p.z); };
    this.tapAt = (ray) => { const p = floor(ray); if (!p) return; if (held) return at(p.x, p.z); let best = -1, bd = 0.6; S.placed.forEach((q, i) => { const g = this.decor.get(q.i)?.boundingBox; if (!g) return; const d = ray.distanceToPoint(V(q.x, Math.min(0.5, g.max.y / 2), q.z)) / Math.max(0.6, (g.max.x - g.min.x) * 0.8); if (d < bd) { bd = d; best = i; } }); if (best >= 0) { const q = S.placed[best]!; skip = best; x = q.x; z = q.z; r = q.r; const o = this.pieces.find((y) => y.n === best)?.o; if (o) o.visible = false; pick(q.i); } };
    pick(held); try {
      for (;;) {
        const k = await this.pressed(); if (k === "end") break; if (k === "turn") { r = (r + Math.PI / 4) % (Math.PI * 2); at(x, z); continue; }
        if (k === "away") { if (skip >= 0) S.placed.splice(skip, 1); skip = -1; pick(null); this.keep(); await this.dress(room); show(); continue; }
        if (k === "put" && held) { if (!this.fits(held, x, z, r, skip)) { t.sound.play("boing"); t.o.onToast("It does not fit there. Try another place."); continue; } if (skip < 0 && S.placed.length >= MAX_PLACED) { t.o.onToast("Your house is full! Put something away first."); continue; } const item = { i: held, x: +x.toFixed(2), z: +z.toFixed(2), r: +r.toFixed(3) }; if (skip >= 0) S.placed[skip] = item; else S.placed.push(item); skip = -1; t.sound.play("ding"); t.puff(V(x, 0.4, z), PARTY, 16, 1.6, 6); pick(null); this.keep(); await this.dress(room); show(); continue; }
        if (k.startsWith("item:")) { const d = k.slice(5) as Decor; if (this.left(d) > 0) { skip = -1; r = 0; pick(d); } }
      }
    } finally { uniforms.uCut.value = 1e3; await this.dress(room); }
  }

  // ---------------------------------------------------------------- every frame
  tick(dt: number) {
    for (const w of [...this.waits]) if (w.test?.()) { const i = this.waits.indexOf(w); if (i >= 0) { this.waits.splice(i, 1); w.ok(""); } } this.each = this.each.filter((f) => f(dt) !== false); this.yard.tick(dt); this.school.tick(dt); const t = this.t, out = !t.place, p = t.pup?.root;
    if (this.pupWalk && p) { const w = this.pupWalk, dx = w.x - p.position.x, dz = w.z - p.position.z, d = Math.hypot(dx, dz); if (d < 0.1) this.pupWalk = null; else { const s = Math.min(d, w.v * dt); p.position.x += (dx / d) * s; p.position.z += (dz / d) * s; p.rotation.y = Math.atan2(dx, dz); } } if (!this.active) this.pupWalk = null;
    if (!out || !this.folk.length) return;
    for (const f of this.folk) {
      const r = f.champ.root, d = Math.hypot(r.position.x - t.pos.x, r.position.z - t.pos.z), job = this.save.intro >= 4 ? this.jobFor(f.who) : null; r.visible = d < 60; f.champ.seen(t.camera.position.distanceTo(r.position)); f.sign.visible = !this.active && !!job && job.j.at !== "doing"; if (f.sign.visible) { f.sign.position.set(r.position.x, 2.35 + Math.sin(t.clock * 3) * 0.08, r.position.z); f.sign.rotation.y = t.clock * 1.5; } if (d > 26) continue; if (!this.active) { const near = d < 4.5; f.champ.watch = near ? V(t.pos.x, 1, t.pos.z) : null; const want = near && f.who !== "musa" ? Math.atan2(t.pos.x - r.position.x, t.pos.z - r.position.z) : f.home; r.rotation.y += Math.atan2(Math.sin(want - r.rotation.y), Math.cos(want - r.rotation.y)) * Math.min(1, dt * 4); if (near && f.said < t.clock && f.who !== "musa") { f.said = t.clock + 40; f.champ.setPose("wave"); t.after(1.5, () => { if (f.champ.pose === "wave") f.champ.setPose(this.idle(f.who)); }); } else if (!near && f.champ.pose === "stand") f.champ.setPose(this.idle(f.who)); } f.champ.update(dt, 0, false);
    }
    for (const l of this.lost) { l.o.rotation.y += dt * 1.6; l.o.position.y = 0.16 + Math.abs(Math.sin(t.clock * 2.4)) * 0.14; if (!this.active && Math.hypot(l.x - t.pos.x, l.z - t.pos.z) < 0.95) { l.o.removeFromParent(); this.lost.splice(this.lost.indexOf(l), 1); t.sound.play("ding"); t.puff(l.o.position, PARTY, 16, 2, 6); t.o.onToast("Found one!"); this.did("find"); break; } }
    this.duck(dt); const g = this.active ? null : this.target(); this.arrow.visible = this.floor.visible = !!g; if (g) { this.arrow.position.set(g.x, 3 + Math.sin(t.clock * 3.2) * 0.2, g.z); this.arrow.rotation.y = t.clock * 1.3; const dx = g.x - t.pos.x, dz = g.z - t.pos.z, d = Math.hypot(dx, dz); this.arrow.visible = !g.spot?.startsWith("who:") || !this.folk.some((f) => f.sign.visible && `who:${f.who}` === g.spot); this.floor.visible = d > 5; const k = 1.25 + Math.sin(t.clock * 5) * 0.1; this.floor.position.set(t.pos.x + (dx / d) * k, 0.12, t.pos.z + (dz / d) * k); this.floor.rotation.set(-Math.PI / 2, Math.atan2(dx, dz), 0); }
    this.tellGuide();
  }
  private idle(w: Who): Pose { return w === "musa" ? "fish" : w === "bisi" ? "stir" : w === "okoro" ? "dig" : "stand"; }
  private duck(dt: number) {
    const d = this.duckling, t = this.t; if (!d) return; const o = d.o, dx = t.pos.x - o.position.x, dz = t.pos.z - o.position.z, l = Math.hypot(dx, dz); if (!d.found) { o.rotation.y += dt * Math.sin(t.clock); if (l < 1.6 && !this.active) { d.found = true; t.sound.play("quack"); t.o.onToast("There you are! Follow me, little duck."); } return; }
    if (l > 1.1) { const s = Math.min(l - 1, 4.2 * dt); o.position.x += (dx / l) * s; o.position.z += (dz / l) * s; o.rotation.y = Math.atan2(dx, dz); o.position.y = 0.02 + Math.abs(Math.sin(t.clock * 12)) * 0.06; if (Math.random() < dt * 0.35) t.sound.play("quack"); } const [px, pz, rx, rz] = t.marks.pond; if (((o.position.x - px) / (rx + 2.4)) ** 2 + ((o.position.z - pz) / (rz + 2.4)) ** 2 < 1) { this.duckling = null; const a = o.position.clone(), e = V(px + (a.x - px) * 0.55, 0.12, pz + (a.z - pz) * 0.55); let k = 0; t.fx.push((q) => { k += q / 1.3; o.position.lerpVectors(a, e, Math.min(1, k)); o.position.y += Math.sin(Math.min(1, k) * Math.PI) * 0.6; if (k < 1) return true; t.sound.play("splash"); t.sound.play("quack"); t.puff(e, ["#ffffff", "#BFE8F7"], 18, 1.6, 7); return false; }); this.did("duck"); }
  }
  /** How fast the kid's legs should move while an activity drives them. */
  get speed() { return this.walk; }
  jobs() { return this.save.day.jobs.map((j) => ({ ...j, d: jobOf(j.id)! })).filter((j) => j.d); }
  dispose() { this.wall?.dispose(); hush(); this.quit(); }
}
function pickOther(k: Trick, m: Record<Trick, PupMood>): PupMood { const o = (Object.keys(m) as Trick[]).filter((q) => q !== k); return m[o[Math.floor(Math.random() * o.length)]!]; }
