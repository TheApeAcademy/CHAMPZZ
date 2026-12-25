import * as THREE from "three";
import { Champ, readParts, type Cast, type Parts, type Pose } from "./champ3d";
import { Beast, LENGTH, Parade, send, type BeastKind, type Pivots } from "./beasts3d";
import { Flood, Rain, Sea, lightShaft } from "./weather";
import type { Obj, Play } from "./play";
import type { StageId } from "./life";
import type { TaleId } from "./save";
import { LINES, TALE, type LineId } from "./tales-text";

// Bible stories a kid walks inside. Each one is told in order, a scene at a
// time, on its own small set. Stopping half way always leads back to town.

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), mix = THREE.MathUtils.lerp, soft = (k: number) => k * k * (3 - 2 * k), rnd = (a: number, b: number) => a + Math.random() * (b - a), S = Math.PI;
const PARTY = ["#FF5A3C", "#F2B33D", "#2F5BFF", "#7EDDB4", "#FF7AB6"];
type Kit = { cast: Parts; castFar: Parts; beasts: Parts; pivots: Pivots };
let kit: Promise<Kit> | null = null;

/** Everything on one set, and the few verbs the stories are told with. */
class Stage {
  people: Champ[] = []; beasts: Beast[] = []; extra: THREE.Object3D[] = []; dynamic: string[] = []; at: StageId | null = null; seen = new Set<StageId>();
  rain: Rain; private wet = 0; private t; carried: THREE.Object3D | null = null;
  constructor(public p: Play, private k: Kit) { this.t = p.t; this.rain = new Rain(this.t.q.lite ? 260 : 700); }
  /** Black out, change the set, and start again somewhere new. */
  async go(id: StageId, mood: number, dress: () => void) {
    const { t, p } = this; p.on.hud(null); p.each = [];
    await t.cut(async () => { this.clear(); await t.show(id); this.at = id; this.seen.add(id); t.mood = mood; t.rock = 0; t.here.scene.add(this.rain.mesh); this.downpour(0); t.vel.set(0, 0, 0); t.me.setPose("stand"); dress(); t.cutTo = true; p.each.push((dt) => this.tick(dt)); });
    if (this.at !== id || t.place !== id) throw new Error(`could not open ${id}`);
  }
  tick(dt: number) {
    const { t } = this; for (const c of this.people) c.update(dt, (c.root.userData.speed as number) ?? 0, false); for (const b of this.beasts) { if (b.root.visible) b.update(dt); }
    this.rain.set(this.wet, t.camera.position);
  }
  downpour(how: number) { this.wet = how; this.t.sound.weather("rain", this.at === "arkin" ? how * 0.5 : how); }
  /** Someone from the story. */
  who(name: Cast, x: number, z: number, ry: number, pose: Pose = "stand", y = 0) { const c = new Champ(this.k.cast, name, this.k.castFar); this.stand(c, x, z, ry, y); c.setPose(pose); this.p.cast.set(name, c); return c; }
  /** A child in the crowd. */
  child(i: number, x: number, z: number, ry: number, pose: Pose = "stand") { const c = this.t.friend(i); this.stand(c, x, z, ry, 0); c.setPose(pose); return c; }
  private stand(c: Champ, x: number, z: number, ry: number, y: number) { c.root.position.set(x, y, z); c.root.rotation.y = ry; this.t.here.scene.add(c.root); this.t.blob(c.root, 0.45, this.t.here.scene); this.people.push(c); }
  beast(kind: BeastKind, x: number, z: number, ry: number, size = 1, y = 0) { const b = new Beast(this.k.beasts, this.k.pivots, kind, size); b.root.position.set(x, y, z); b.root.rotation.y = ry; this.t.here.scene.add(b.root); this.beasts.push(b); this.t.blob(b.root, LENGTH[kind] * size * 0.55, this.t.here.scene); return b; }
  add<T extends THREE.Object3D>(o: T): T { this.t.here.scene.add(o); this.extra.push(o); return o; }
  prop(n: string, x: number, y: number, z: number, s = 1): Obj { const o = this.p.thing(n); o.position.set(x, y, z); o.scale.setScalar(s); return this.add(o); }
  /** Show or hide a named part of the set, such as the rainbow. */
  part(n: string, on: boolean) { this.t.here.scene.traverse((o) => { if (o.name === `set:${n}`) o.visible = on; }); }
  parts(n: string) { const l: THREE.Object3D[] = []; this.t.here.scene.traverse((o) => { if (o.name === `set:${n}`) l.push(o); }); return l; }
  /** Put the kid somewhere. */
  me(x: number, z: number, face: number, y = 0) { this.t.pos.set(x, y, z); this.t.turn(face); }
  spot(id: string, label: string, x: number, z: number, r = 1.6, y = 1) { this.unspot(id); this.t.here.spots.push({ id, label, x, y, z, ry: 0, r }); this.dynamic.push(id); }
  unspot(...ids: string[]) { const l = this.t.here.spots; for (let i = l.length - 1; i >= 0; i--) if (ids.includes(l[i]!.id)) l.splice(i, 1); if (this.t.near && ids.includes(this.t.near.id)) this.t.near = null; }
  /** A glowing arrow over something worth walking to. */
  hint(x: number, y: number, z: number) { const a = this.prop("arrow", x, y, z, 1.7); this.p.each.push((dt) => { a.rotation.y += dt * 1.6; a.position.y = y + Math.sin(this.t.clock * 3) * 0.1; return !!a.parent; }); return a; }
  shot(p: [number, number, number], l: [number, number, number], f = 42, cut = false, back?: number) { this.p.look(V(...p), V(...l), f, back); if (cut) this.t.cutTo = true; }
  /** Two people talking, seen from the side. */
  face(c: Champ, side = 1, gap = 1.35) {
    const { t } = this, r = c.root.position, a = Math.atan2(t.pos.x - r.x, t.pos.z - r.z), d = V(Math.sin(a), 0, Math.cos(a)), s = V(d.z, 0, -d.x); c.root.rotation.y = a; t.pos.set(r.x + d.x * gap, r.y, r.z + d.z * gap); t.face = a + S; c.watch = V(t.pos.x, r.y + 1, t.pos.z); t.me.watch = V(r.x, r.y + 1.45, r.z);
    const m = r.clone().addScaledVector(d, 0.35).setY(r.y + 1.12); this.p.look(m.clone().addScaledVector(s, 1.75 * side).addScaledVector(d, 1.75).setY(r.y + 1.5), m, 44, 1.2);
  }
  async say(...ids: LineId[]) { for (const id of ids) { const [who, text] = LINES[id]; await this.p.talk(who, [[id, text]]); } this.p.on.hud(null); this.p.lift = 0; }
  /** Something that takes s seconds, from 0 to 1. */
  async over(s: number, f: (k: number) => void) { let k = 0; this.p.each.push((dt) => { k = Math.min(1, k + dt / s); f(k); return k < 1; }); await this.p.until(() => k >= 1); }
  /** Like over, but the story carries on meanwhile. */
  during(s: number, f: (k: number) => void) { let k = 0; this.p.each.push((dt) => { k = Math.min(1, k + dt / s); f(k); return k < 1; }); }
  /** Walk a person along some points. */
  async walk(c: Champ, pts: [number, number][], pace = 1.7) { let i = 0; this.p.each.push((dt) => { const g = pts[i]; if (!g) return false; const r = c.root, dx = g[0] - r.position.x, dz = g[1] - r.position.z, d = Math.hypot(dx, dz), s = Math.min(d, pace * dt); if (d < 0.05) { if (++i >= pts.length) { r.userData.speed = 0; return false; } return; } r.userData.speed = pace; r.position.x += (dx / d) * s; r.position.z += (dz / d) * s; this.turnTo(r, Math.atan2(dx, dz), dt); r.position.y += (this.floor(r.position.x, r.position.z, r.position.y + 0.2) - r.position.y) * Math.min(1, dt * 10); return; }); await this.p.until(() => i >= pts.length); }
  async march(pts: [number, number][], pace = 1.7) { const { t, p } = this; let i = 0; p.walk = pace; p.each.push((dt) => { const g = pts[i]; if (!g) { p.walk = 0; return false; } const dx = g[0] - t.pos.x, dz = g[1] - t.pos.z, d = Math.hypot(dx, dz), s = Math.min(d, pace * dt); if (d < 0.05) { if (++i >= pts.length) { p.walk = 0; return false; } return; } t.pos.x += (dx / d) * s; t.pos.z += (dz / d) * s; const a = Math.atan2(dx, dz); t.face += Math.atan2(Math.sin(a - t.face), Math.cos(a - t.face)) * Math.min(1, dt * 7); t.pos.y += (this.floor(t.pos.x, t.pos.z, t.pos.y + 0.2) - t.pos.y) * Math.min(1, dt * 10); return; }); await p.until(() => i >= pts.length); }
  turnTo(o: THREE.Object3D, a: number, dt: number) { o.rotation.y += Math.atan2(Math.sin(a - o.rotation.y), Math.cos(a - o.rotation.y)) * Math.min(1, dt * 6); }
  floor = (x: number, z: number, y: number) => this.t.support(x, z, y);
  /** Send an animal along some points. */
  herd(b: Beast, pts: [number, number][], late = 0, then?: () => void, pace?: number) { let i = 0, w = late; this.p.each.push((dt) => { if ((w -= dt) > 0) return; const g = pts[i]; if (!g) return false; const last = i === pts.length - 1, r = b.root.position; const there = last ? send(b, g[0], g[1], dt, pace) : (send(b, g[0], g[1], dt, pace), Math.hypot(g[0] - r.x, g[1] - r.z) < 0.35); r.y += (this.floor(r.x, r.z, r.y + 0.3) - r.y) * Math.min(1, dt * 9); if (there && ++i >= pts.length) { b.speed = 0; then?.(); return false; } return; }); }
  /** Give the kid something to carry in front of them. */
  carry(o: THREE.Object3D | null, y = 0.62, z = 0.36) { this.carried?.removeFromParent(); this.carried = o; this.p.holding = !!o; this.t.me.setPose(o ? "carry" : "stand"); if (o) { o.position.set(0, y, z); o.rotation.set(0, 0, 0); this.t.me.root.add(o); } }
  /** Hold the button down until the job is done. on(k) is called with how far along it is. */
  async holding(title: string, hint: string, label: string, s: number, on: (k: number, held: boolean, dt: number) => void) {
    const { p } = this; let k = 0; p.meter = { v: 0, a: 0, b: 0, p: 0 }; p.held = false; p.say({ kind: "game", title, hint, bar: "fill", buttons: [{ id: "hold", label, hold: true, main: true }] });
    p.each.push((dt) => { k = Math.min(1, Math.max(0, k + (p.held ? dt / s : -dt / (s * 3)))); p.meter.p = k; on(k, p.held, dt); return k < 1; }); await p.until(() => k >= 1); p.held = false; p.on.hud(null);
  }
  clear() {
    this.carry(null); for (const c of this.people) { this.t.unblob(c.root); c.dispose(); } for (const b of this.beasts) { this.t.unblob(b.root); b.root.removeFromParent(); } for (const o of this.extra) o.removeFromParent(); if (this.dynamic.length && this.at) this.unspot(...this.dynamic);
    this.people = []; this.beasts = []; this.extra = []; this.dynamic = []; this.p.cast.clear(); this.rain.mesh.removeFromParent();
  }
}

async function load(p: Play): Promise<Kit> {
  const t = p.t, lite = t.q.lite ? "-lite" : "", get = (n: string) => t.loader.loadAsync(`/town/${n}.glb`).then((g) => readParts(g.scene));
  return (kit ??= Promise.all([fetch("/town/tales.json").then((r) => { if (!r.ok) throw new Error(`tales.json ${r.status}`); return r.json() as Promise<Record<string, never> & { pivots: Pivots }>; }), get(`cast${lite}`), get("cast-lite"), get(`beasts${lite}`), p.things.has("staff") ? null : p.pack("props", p.things)]).then(([d, cast, castFar, beasts]) => { const { pivots, ...sets } = d; Object.assign(t.data, sets); return { cast, castFar: lite ? cast : castFar, beasts, pivots }; }).catch((e: unknown) => { kit = null; throw e; }));
}

/** Tell one story from beginning to end, then bring the kid back where they were. */
export async function tell(p: Play, id: TaleId, part = 1) {
  const t = p.t, from = { place: t.place, x: t.pos.x, z: t.pos.z, face: t.face }; let st: Stage | null = null, whole = false;
  try { const k = await load(p).catch(() => null); if (!k) { t.o.onToast("The book will not open. Check your internet and try again."); return; } st = new Stage(p, k); await { noah, daniel, moses }[id](st, part); whole = true; await reward(st, id); }
  catch (e) { if (e instanceof Error) { console.error("tale", e); t.o.onToast("The story stopped. Please try again."); } }
  finally {
    p.on.hud(null); p.roam = false; if (st?.at) {
      const s = st; await t.cut(async () => { p.cam = null; t.blend = 0; s.clear(); t.mood = null; t.rock = 0; for (const w of ["rain", "wind", "waves"] as const) t.sound.weather(w, 0); if (from.place) await t.show(from.place); else t.show(null); t.pos.set(from.x, 0, from.z); t.turn(from.face); for (const q of s.seen) t.strike(q); });
      if (whole) t.o.onDid("read");
    }
  }
}
async function reward(st: Stage, id: TaleId) {
  const { p } = st, T = TALE[id], first = !p.save.tales[id]; p.save.tales[id] = Math.min(99, (p.save.tales[id] ?? 0) + 1);
  if (first) { p.save.have[T.gift] = (p.save.have[T.gift] ?? 0) + 1; p.keep(); p.give(40); await p.ready(); await p.prize(T.gift, T.giftName, `${T.think} Read it for yourself in ${T.where}.`); }
  else { p.keep(); p.earn("tale", 15); await p.ready(); await p.prize(T.gift, "The end", `${T.think} Read it for yourself in ${T.where}.`); }
}

// ---------------------------------------------------------------- Noah
type Pair = { kind: BeastKind; mate?: BeastKind; name: string; size: number; from: [number, number]; to: [number, number] };
const PAIRS: Pair[] = [
  { kind: "elephant", name: "elephants", size: 0.92, from: [-20, 7], to: [-8.2, 4.4] }, { kind: "giraffe", name: "giraffes", size: 0.95, from: [20, 9], to: [6.2, 6.4] }, { kind: "zebra", name: "zebras", size: 1, from: [21, 2], to: [7.4, 2.6] },
  { kind: "sheep", name: "sheep", size: 1, from: [-16, 12], to: [-4.2, 7.2] }, { kind: "lion", mate: "lioness", name: "lions", size: 1, from: [-20, 1], to: [-6.4, -0.6] },
];
async function noah(st: Stage, part = 1) { if (part < 2) await building(st); if (part < 3) await inTheArk(st); await promise(st); }
async function building(st: Stage) {
  const { p } = st, t = p.t; const flood = new Flood(260, 260); let N!: Champ, W!: Champ;
  await st.go("noah", 0, () => { st.part("rainbow", false); st.me(1.3, 6.2, S); N = st.who("noah", 0.2, 1.8, 0); W = st.who("nwife", -4.6, -1.0, 0.5, "carry"); const b = p.thing("corn"); b.scale.setScalar(0.62); b.position.set(0, -0.05, 0.16); W.hand.add(b); st.shot([3.8, 1.5, 12.6], [-0.2, 3.3, -7], 54, true, 1.12); });
  let glide = 0; p.each.push((dt) => { glide += dt; if (p.cam && glide < 40 && !stop) p.cam.p.set(3.8 - glide * 0.2, 1.5 + glide * 0.1, 12.6 - glide * 0.09); return !stop; }); let stop = false;
  await st.say("noah_1", "noah_2"); stop = true; N.setPose("wave"); st.face(N); await p.sleep(0.8); N.setPose("stand"); await st.say("noah_3", "noah_4");
  // three pegs
  const pegs = t.here.spots.filter((s) => s.id.startsWith("peg:")).map((s) => ({ ...s })), left = new Map<string, Obj>(), arrows = new Map<string, THREE.Object3D>(); st.unspot(...pegs.map((s) => s.id));
  for (const s of pegs) { const o = st.prop("peg", s.x, s.y, s.z - 0.04); left.set(s.id, o); arrows.set(s.id, st.hint(s.x, s.y + 0.75, s.z + 0.25)); st.spot(s.id, "Hammer this peg", s.x, s.z, 1.7, s.y); }
  for (let n = 0; n < pegs.length; n++) { p.free(true, "Finish the ark", "Find a gold arrow and hammer the peg.", `${n} of ${pegs.length} pegs`); const id = await p.pressed(...left.keys()); p.free(false); arrows.get(id)!.removeFromParent(); st.unspot(id); await hammer(st, pegs.find((s) => s.id === id)!, left.get(id)!); left.delete(id); }
  // two by two
  t.me.setPose("cheer"); st.me(1.2, -0.6, 0); N.root.position.set(-0.5, 0, -0.2); N.root.rotation.y = 0.3; t.me.watch = V(0, 1, 9); N.watch = V(0, 1, 9); st.shot([1.7, 1.75, -2.9], [-0.4, 0.95, 5], 50, true, 1); await st.say("noah_5"); t.me.setPose("stand");
  const herd = new Map<BeastKind, [Beast, Beast]>(); for (const q of PAIRS) { const s = q.size, gap = LENGTH[q.kind] * 0.42 + 0.25, a = st.beast(q.kind, q.from[0], q.from[1], 0, s), b = st.beast(q.mate ?? q.kind, q.from[0] * 1.09, q.from[1] + gap * 2, 0, s * 0.96); herd.set(q.kind, [a, b]); st.herd(a, [[q.to[0] - gap, q.to[1]]], 0); st.herd(b, [[q.to[0] + gap, q.to[1] + 0.3]], 0.3); }
  st.shot([4.8, 4.4, -4.6], [-1.6, 0.6, 5.4], 60, false, 1); t.sound.play("elephant"); N.setPose("cheer"); await st.say("noah_6"); await p.until(() => [...herd.values()].flat().every((b) => b.speed < 0.05)); N.setPose("stand"); st.face(N, -1); await st.say("noah_7");
  const parade = new Parade(); p.each.push((dt) => parade.update(dt, t.pos, st.floor)); let inside = 0; const ask = (q: Pair) => st.spot(`pair:${q.kind}`, `Come along, ${q.name}`, q.to[0], q.to[1], 2.6); PAIRS.forEach(ask); const pointers = new Map(PAIRS.map((q) => [q.kind, st.hint(q.to[0], q.kind === "giraffe" ? 4 : q.kind === "elephant" ? 3 : 2.1, q.to[1])]));
  N.root.position.set(2.6, 0, -1.6); N.root.rotation.y = -0.5; N.watch = null;
  while (inside < PAIRS.length) {
    const n = parade.line.length / 2; p.free(true, "Two by two", n ? "Lead them up the ramp, or find some more." : "Walk up to a pair of animals.", `${inside} of ${PAIRS.length} pairs inside`); if (n) st.spot("ramp", "In you go!", 0, -4.6, 2.2, 0.6); else st.unspot("ramp");
    const id = await p.pressed(...PAIRS.map((q) => `pair:${q.kind}`), "ramp");
    if (id !== "ramp") { const q = PAIRS.find((x) => id.endsWith(x.kind))!, [a, b] = herd.get(q.kind)!; st.unspot(id); pointers.get(q.kind)!.removeFromParent(); parade.join(a); parade.join(b); a.joy = b.joy = 1.6; t.sound.play(q.kind === "elephant" ? "elephant" : q.kind === "lion" ? "lion" : "pop"); continue; }
    p.free(false); st.unspot("ramp"); const go = parade.line.splice(0); st.me(2.3, -2.2, -1.9); t.me.watch = V(0, 1, -4); st.shot([4.6, 2.5, 1.6], [-0.2, 1.4, -4.8], 50); t.me.setPose("wave"); let gone = 0;
    go.forEach((b, i) => { const r = b.root.position; st.herd(b, [...(r.z < -1.6 && Math.abs(r.x) < 1.2 ? [] : [[0, -0.6] as [number, number]]), [0, -3], [0, -8.6]], i * 0.75, () => { b.root.visible = false; gone++; t.sound.play("step"); }); }); await p.until(() => gone === go.length); inside += go.length / 2; t.sound.play("ding"); t.puff(V(0, 2.4, -5.8), PARTY, 30, 3, 6); t.me.setPose("stand");
  }
  // and the tortoises
  const tt = [st.beast("tortoise", -0.6, 9.4, S, 0.95), st.beast("tortoise", 0.3, 9.9, S, 0.85)]; for (const [i, b] of tt.entries()) st.herd(b, [[-0.5 + i * 0.9, 4.6]]); st.me(1.4, -0.4, 0); st.face(N); await st.say("noah_8"); st.shot([1.9, 0.95, 4.9], [0, 0.3, 8.6], 44, true); const slowly = () => { if (!p.cam) return; const m = (tt[0]!.root.position.z + tt[1]!.root.position.z) / 2; p.cam.l.set(0, 0.12, m); p.cam.p.set(2.1, 0.95, m - 3); }; let watching = true; p.each.push(() => { if (watching) slowly(); return watching; }); await st.say("noah_9"); watching = false;
  st.spot("slow", "Pick them up", 0, 6.4, 3, 0.3); const at = st.hint(0, 1.3, 7.4); p.each.push(() => { const m = (tt[0]!.root.position.z + tt[1]!.root.position.z) / 2; at.position.z = m; const s = t.here.spots.find((q) => q.id === "slow"); if (s) s.z = m; return !!at.parent; });
  p.free(true, "One more pair", "Go and pick up the tortoises."); await p.pressed("slow"); at.removeFromParent(); st.unspot("slow"); const arms = new THREE.Group(); st.beasts = st.beasts.filter((b) => !tt.includes(b)); tt.forEach((b, i) => { t.unblob(b.root); b.root.position.set(0, i * 0.27, 0); b.root.rotation.set(0, S / 2, 0); b.root.scale.setScalar(0.62 - i * 0.1); b.speed = 0; b.joy = 9; arms.add(b.root); }); p.each.push((dt) => { tt.forEach((b) => b.update(dt)); return !!arms.parent || !!t.me; }); st.carry(arms, 0.55, 0.34); t.sound.play("pop");
  st.spot("ramp", "Carry them in", 0, -4.6, 2.2, 0.6); const up = st.hint(0, 3.4, -4.6); p.free(true, "One more pair", "Carry them up the ramp. Slow and steady!"); await p.pressed("ramp"); p.free(false); up.removeFromParent(); st.unspot("ramp"); st.carry(null); t.sound.play("cheer");
  // rain
  st.me(1.2, -0.6, 0); N.root.position.set(-0.2, 0, 0.2); st.during(6, (k) => { t.mood = soft(k) * 0.55; }); st.downpour(0.2); st.face(N, -1); t.sound.play("thunder"); await st.say("noah_10"); W.hand.clear(); W.setPose("stand");
  st.shot([3.6, 1.3, 0.8], [0, 1.5, -6], 50); st.during(5, (k) => { t.mood = 0.55 + k * 0.45; st.downpour(0.2 + k * 0.8); }); W.root.position.set(-1.8, 0, -0.9); t.me.watch = null; N.watch = null; void st.walk(W, [[0, -1.4], [0, -8.4]], 1.9).catch(quiet); void st.walk(N, [[0, -0.8], [0, -8.4]], 1.7).catch(quiet); await p.sleep(0.9); await st.march([[0, -1.2], [0, -8.4]], 1.75); t.me.root.visible = false; const hide = () => { t.me.root.visible = false; }; p.late = hide;
  const hinge = new THREE.Group(), [dx, dy, dz] = t.data.noah!.more!.door as [number, number, number]; hinge.position.set(dx, dy, dz); st.add(hinge); hinge.updateMatrixWorld(); const ramp = st.parts("ramp"); for (const o of ramp) hinge.attach(o); t.sound.play("door"); await st.over(2.6, (k) => { hinge.rotation.x = -soft(k) * (S / 2 + 0.17); }); t.sound.play("drum"); await st.say("noah_11");
  const sea = flood.mesh; st.add(sea); sea.visible = true; t.sound.weather("waves", 0.6); st.shot([9, 3.4, 9], [0, 3.4, -8], 50); await st.over(7, (k) => { sea.position.y = mix(-0.5, 2.3, soft(k)); if (p.cam) p.cam.p.set(9 - k * 3, 3.4 + k * 2.6, 9 + k * 8); }); t.rock = 1.6; let drift = 0, sailing = true; p.each.push((dt) => { drift += dt; if (sailing && p.cam) p.cam.p.set(6 - drift * 0.4, 6 + Math.sin(drift * 0.9) * 0.35, 17 - drift * 0.2); return sailing; }); t.sound.play("thunder"); await st.say("noah_12"); sailing = false; p.late = null;
  for (const o of ramp) { hinge.rotation.x = 0; hinge.updateMatrixWorld(); t.here.scene.attach(o); }
}
/** Out into the sunshine. */
async function promise(st: Stage) {
  const { p } = st, t = p.t; let N!: Champ, W!: Champ;
  await st.go("noah", 0, () => { st.part("rainbow", false); st.me(3.2, 1.6, -2.6); N = st.who("noah", 2.0, 0.4, -2.4); W = st.who("nwife", -3, 0.6, 2.6); st.shot([6.8, 2.7, 5.4], [-0.6, 1.4, -4.6], 50, true); PAIRS.forEach((q, i) => { const s = q.size, a = st.beast(q.kind, 0, -8.4, 0, s, 1), b = st.beast(q.mate ?? q.kind, 0, -8.8, 0, s * 0.96, 1), gap = LENGTH[q.kind] * 0.42 + 0.25; for (const [j, x] of [a, b].entries()) { x.root.visible = false; const w = i * 1.7 + j * 0.8; t.after(w, () => { x.root.visible = true; x.joy = 4; }); st.herd(x, [[0, -3], [0, -0.6], [q.to[0] + (j ? gap : -gap), q.to[1] + j * 0.3]], w); } }); }); t.sound.play("cheer"); t.me.setPose("wave");
  await st.say("noah_21"); await p.sleep(3); t.me.setPose("stand"); st.part("rainbow", true); t.sound.play("ding"); t.me.watch = N.watch = W.watch = V(4, 12, -40); st.me(1.4, 5.2, S); N.root.position.set(0, 0, 4.7); N.root.rotation.y = S; W.root.position.set(-1.4, 0, 5); W.root.rotation.y = S; st.shot([0.6, 1.0, 12.4], [0.3, 8.2, -10], 70, true); await st.say("noah_22"); t.me.watch = null; st.face(N); await st.say("noah_23");
}
const quiet = () => undefined;

/** Tap when the marker is in the gold: a good hit drives the peg further. */
async function hammer(st: Stage, s: { x: number; y: number; z: number }, peg: Obj) {
  const { p } = st, t = p.t, h = p.thing("hammer"); h.rotation.x = S / 2; h.position.set(0, -0.02, 0.05); t.me.hand.add(h); const side = s.x < 0 ? 1 : -1; st.me(s.x - 0.42 * side, s.z + 0.66, S - 0.4 * side); t.me.setPose("hold"); t.me.watch = V(s.x, s.y, s.z); st.shot([s.x + 1.55 * side, Math.max(1.5, s.y + 0.5), s.z + 1.9], [s.x - 0.1 * side, Math.min(1.05, s.y - 0.15), s.z + 0.25], 46);
  let deep = 0, hits = 0; const z0 = peg.position.z; try {
    while (deep < 3) {
      const a = rnd(0.32, 0.55), go = 1.9 + hits * 0.25; let ph = Math.random() * 6; p.meter = { v: 0, a, b: a + 0.24, p: 0 }; p.say({ kind: "game", title: "Bang it in", hint: hits ? "Again! Wait for the gold." : "Hit when the marker is in the gold.", bar: "needle", buttons: [{ id: "hit", label: "Hit", main: true }] }); let live = true; p.each.push((dt) => { ph += dt * go; p.meter.v = 0.5 + Math.sin(ph) * 0.48; return live; }); await p.pressed("hit"); live = false; hits++; const good = p.meter.v > a - 0.02 && p.meter.v < a + 0.26; t.me.setPose("hammer"); await p.sleep(0.22); deep += good ? 1.5 : 0.75; t.sound.play("drum"); t.puff(V(s.x, s.y, s.z + 0.35), ["#F2C14E", "#FFE9A8", "#D9A45C"], good ? 14 : 6, 1.6, 5); const to = z0 - 0.27 * Math.min(1, deep / 3), was = peg.position.z; await st.over(0.12, (k) => { peg.position.z = mix(was, to, k); }); t.me.setPose("hold"); if (good) t.sound.note(2 + hits, "xylo"); await p.sleep(0.2);
    }
    p.on.hud(null); t.sound.play("ding"); t.puff(V(s.x, s.y, s.z + 0.3), PARTY, 24, 2.4, 6); t.me.setPose("cheer"); await p.sleep(0.9);
  } finally { h.removeFromParent(); t.me.setPose("stand"); t.me.watch = null; }
}

/** Inside: feed them, calm the lion, and send out the dove. */
async function inTheArk(st: Stage) {
  const { p } = st, t = p.t; let N!: Champ, W!: Champ; const home = new Map<BeastKind, Beast[]>();
  await st.go("arkin", 1, () => {
    const stalls = t.data.arkin!.more!.stalls as unknown as [number, number][]; ([["elephant", 0.78], ["giraffe", 0.8], ["lion", 0.95], ["sheep", 1], ["zebra", 0.95]] as const).forEach(([k, s], i) => { const [x, z] = stalls[i]!, g = i === 0 ? 0.62 : 0.58; home.set(k, [st.beast(k, x - g, z + 0.1, 0.06, s), st.beast(k === "lion" ? "lioness" : k, x + g, z - 0.25, -0.08, s * 0.95)]); });
    N = st.who("noah", 3.1, 1.2, -1.2); W = st.who("nwife", -0.9, 0.7, 0.4); st.me(0.4, 1.9, S + 0.5); t.rock = 1; st.downpour(0.8); st.rain.mesh.removeFromParent(); st.shot([5.4, 2.7, 3.2], [-1.2, 1.0, -1.6], 60, true);
  }); const L = home.get("lion")!; L.forEach((b) => { b.mood = "lie"; }); t.sound.weather("waves", 0.35); await p.sleep(1.6); st.face(W); await st.say("noah_13", "noah_14", "noah_15");
  W.root.position.set(-3.5, 0, 0.7); W.root.rotation.y = S; W.watch = null; const WANT = { elephant: "apples", giraffe: "hay", sheep: "corn", zebra: "hay" } as const, FOOD = { apples: [-5.6, 2.6], corn: [-4.4, 2.8], hay: [4.4, 2.8] } as const, NAME: Record<string, string> = { elephant: "the elephants", giraffe: "the giraffes", sheep: "the sheep", zebra: "the zebras" }, stall = (k: BeastKind) => (home.get(k)![0]!.root.position.x + home.get(k)![1]!.root.position.x) / 2;
  let have: keyof typeof FOOD | null = null; const todo = new Set<string>([...Object.keys(WANT), "lion"]), pointer = new Map<string, THREE.Object3D>(), total = todo.size;
  const lay = () => { for (const k of Object.keys(FOOD) as (keyof typeof FOOD)[]) { const id = `get:${k}`; if (have === k) st.unspot(id); else st.spot(id, k === "hay" ? "Take some hay" : k === "corn" ? "Take some corn" : "Take some apples", FOOD[k][0], FOOD[k][1], 1.4, 0.5); } for (const k of Object.keys(WANT)) { if (todo.has(k) && have) st.spot(`feed:${k}`, `Feed ${NAME[k]}`, stall(k as BeastKind), -0.7, 1.5, 1); else st.unspot(`feed:${k}`); } if (todo.has("lion") && !have) st.spot("lion", "Stroke the lion", stall("lion"), -0.7, 1.5, 1); else st.unspot("lion"); };
  for (const k of todo) pointer.set(k, st.hint(stall(k as BeastKind), k === "giraffe" ? 3.6 : k === "elephant" ? 2.75 : 2.15, -1.6));
  while (todo.size) {
    lay(); p.free(true, "Look after everyone", have ? `Who would like the ${have}?` : "Pick up some food, or stroke the lion.", `${total - todo.size} of ${total} happy`); const id = await p.pressed(...Object.keys(FOOD).map((k) => `get:${k}`), ...Object.keys(WANT).map((k) => `feed:${k}`), "lion"), key = id.split(":")[1] ?? id;
    if (id.startsWith("get:")) { have = key as keyof typeof FOOD; const o = p.thing(have); o.scale.setScalar(0.72); st.carry(o, 0.5, 0.4); t.sound.play("pop"); continue; }
    if (id.startsWith("feed:")) {
      const k = key as keyof typeof WANT, two = home.get(k)!; if (WANT[k] !== have) { t.sound.play("boing"); two[0]!.root.rotation.y += 0.25; t.after(0.5, () => { two[0]!.root.rotation.y -= 0.25; }); t.o.onToast(`${NAME[k]![0]!.toUpperCase()}${NAME[k]!.slice(1)} would like ${WANT[k]}.`); continue; }
      p.free(false); const x = stall(k); st.unspot(id); st.me(x + 0.1, -0.55, S); t.me.setPose("carry"); const cx = k === "elephant" ? x + 0.75 : k === "zebra" ? x - 1.3 : x + 1.2; st.shot([cx, 1.75, 1.7], [x - 0.05, k === "giraffe" ? 1.6 : 1.1, -1.9], 48); two.forEach((b) => { b.watch = V(x, 0.5, -0.6); }); await p.sleep(0.6); st.carry(null); const o = st.prop(have, x, 0.02, -1.62, 0.8); two.forEach((b) => { b.mood = "eat"; }); for (let i = 0; i < 3; i++) { t.sound.play("eat"); t.puff(V(x, 0.7, -1.6), have === "hay" ? ["#E8C766", "#D9AE46"] : have === "corn" ? ["#F2C14E"] : ["#D8453A", "#8CB84E"], 5, 1.1, 5); await p.sleep(0.6); } if (k === "elephant") t.sound.play("elephant"); two.forEach((b) => { b.mood = "stand"; b.joy = 3; b.watch = null; }); t.puff(V(x, 1.7, -1.8), ["#FF7AB6", "#FF5A3C"], 12, 1.4, -0.5); void o; have = null;
    } else {
      p.free(false); const x = stall("lion"); st.me(x - 0.5, -0.62, S - 0.1); t.me.setPose("hold"); L.forEach((b) => { b.watch = V(x - 0.5, 0.9, -0.6); }); st.shot([x + 1.7, 1.5, 0.9], [x - 0.45, 0.75, -1.9], 44); t.sound.play("thunder"); let pr = 0; await st.holding("Poor lion", "Hold the button and stroke him gently.", "Stroke", 4.5, (k, held, dt) => { t.me.setPose(held ? "stir" : "hold"); if (held && (pr -= dt) < 0) { pr = 1; t.sound.play("purr"); } if (k > 0.6) L.forEach((b) => { b.mood = "sleep"; }); }); L.forEach((b) => { b.watch = null; }); t.puff(V(x, 1.3, -1.6), ["#FF7AB6"], 10, 1.1, -0.5);
    }
    t.me.setPose("stand"); todo.delete(key); pointer.get(key)!.removeFromParent(); t.sound.play("ding"); await p.sleep(0.5);
  }
  p.free(false); st.unspot(...Object.keys(FOOD).map((k) => `get:${k}`)); st.shot([-4.4, 2.9, 3.0], [1.2, 1.2, -1.2], 58); st.during(6, (k) => { st.downpour(0.8 * (1 - k)); t.rock = 1 - k * 0.7; }); st.during(9, (k) => { t.mood = 1 - soft(k); }); t.sound.weather("waves", 0.12); await st.say("noah_16"); t.sound.weather("rain", 0);
  // the dove, three times at the window
  const D = V(6.28, 2.25, 1.0), dove = st.beast("dove", D.x, D.z, S / 2, 1.15, D.y), out = V(7.6, 3.4, 1.0); t.unblob(dove.root); dove.root.visible = false; N.root.position.set(4.35, 0, 2.05); N.root.rotation.y = 2.3; W.root.position.set(3.2, 0, 3.2); W.root.rotation.y = 1.9; st.me(3.9, 1.1, 0.6); st.face(N, 1, 1.3); await st.say("noah_17");
  st.part("shutter", false); t.sound.play("door"); st.me(5.95, 1.0, S / 2, 0.72); t.me.setPose("raise"); N.root.position.set(4.5, 0, -0.25); W.root.position.set(3.5, 0, -0.4); N.watch = W.watch = t.me.watch = out; N.root.rotation.y = W.root.rotation.y = 1.1; dove.root.visible = true; t.sound.play("coo"); st.shot([4.1, 2.35, 2.9], [6.3, 2.05, 0.75], 50);
  const fly = async (a: THREE.Vector3, b: THREE.Vector3) => { dove.mood = "fly"; dove.root.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); t.sound.play("whoosh"); await st.over(1.5, (k) => { dove.root.position.lerpVectors(a, b, soft(k)); dove.root.position.y += Math.sin(k * S) * 0.35; }); }, let_ = async (n: string) => { p.say({ kind: "game", title: "The dove", hint: n, buttons: [{ id: "go", label: "Let her fly", main: true }] }); await p.pressed("go"); p.on.hud(null); await fly(D, out); dove.root.visible = false; };
  const day = async () => { await st.over(1.6, (k) => { t.mood = Math.sin(k * S) * 0.85; }); t.mood = 0; }, back = async () => { dove.root.visible = true; await fly(out, D); dove.mood = "stand"; dove.root.rotation.y = -S / 2 + 0.5; t.sound.play("coo"); };
  await let_("Is there any dry land out there?"); await day(); await back(); await st.say("noah_18", "noah_19"); await day(); await day(); await let_("Seven days later. Try again!"); await day(); dove.leaf(true); await back(); st.shot([5.0, 2.65, 0.25], [6.2, 2.3, 1.0], 34); t.puff(D.clone().setY(2.6), ["#7EDDB4", "#A6D96A"], 14, 1.2, 3); await st.say("noah_20");
}

// ---------------------------------------------------------------- Daniel
async function daniel(st: Stage) {
  const { p } = st, t = p.t; let D!: Champ, lions: Beast[] = []; const shaft = lightShaft(1.5, 2.7, 7.2, "#ffd489"), LAIR = [[-4.5, -3.0, 0.62, 0.62], [4.6, -2.8, 0.76, -0.75], [0, -4.8, 0.9, 0.05], [-4.9, 1.6, 0.5, 1.5]] as const;
  await st.go("den", 1, () => { st.me(0.9, 3.7, S); D = st.who("daniel", -0.7, 0.9, 0.5, "kneel"); lions = LAIR.map(([x, z, y, r], i) => { const b = st.beast(i % 2 ? "lioness" : "lion", x, z, r, 1, y); b.mood = i === 1 ? "stand" : "lie"; b.watch = V(0, 0.8, 1.2); return b; }); shaft.mesh.position.set(-0.5, 0, 0.4); st.add(shaft.mesh); st.shot([4.1, 3.9, 5.0], [-1.1, 0.5, -1.6], 56, true, 1.2); });
  let g = 0, wide = true; p.each.push((dt) => { g += dt; if (wide && p.cam) p.cam.p.set(4.1 - g * 0.1, 3.9 - g * 0.045, 5.0); return wide; }); await st.say("daniel_1", "daniel_2", "daniel_3"); wide = false; D.setPose("stand"); st.face(D); await st.say("daniel_4", "daniel_5");
  // straw to sit on
  const heaps = [[-2.7, 2.7], [3.0, 2.9], [3.7, -0.7]] as const, arrows = heaps.map(([x, z]) => st.hint(x, 1.15, z)); let got = 0, bed: Obj | null = null; heaps.forEach(([x, z], i) => st.spot(`straw:${i}`, "Gather some straw", x, z, 1.5, 0.3)); D.watch = null; t.after(3, () => t.sound.play("lion"));
  while (got < 3) { p.free(true, "Straw for a bed", "The lions are watching. Walk softly.", `${got} of 3 armfuls`); const id = await p.pressed("straw:0", "straw:1", "straw:2"), i = +id.slice(6); p.free(false); st.unspot(id); arrows[i]!.removeFromParent(); t.me.setPose("dig"); t.puff(V(heaps[i]![0], 0.5, heaps[i]![1]), ["#E8C766", "#F2DB8C", "#D9AE46"], 14, 1.5, 5); t.sound.play("step"); await p.sleep(0.9); got++; const o = p.thing("hay"); o.scale.setScalar(0.5 + got * 0.12); st.carry(o, 0.5, 0.36); t.sound.play("pop"); }
  st.spot("bed", "Put it down here", -0.7, -0.7, 1.7, 0.2); const there = st.hint(-0.7, 1.3, -0.7); p.free(true, "Straw for a bed", "Bring it back to Daniel."); await p.pressed("bed"); p.free(false); there.removeFromParent(); st.unspot("bed"); st.carry(null); bed = st.prop("hay", -0.7, -0.05, -0.75, 1); bed.scale.set(2.1, 0.55, 1.5); t.puff(V(-0.7, 0.4, -0.7), ["#E8C766", "#F2DB8C"], 20, 1.8, 5); st.me(0.6, 0.2, -1.2); D.root.position.set(-0.75, 0, 0.35); st.face(D, -1, 1.2); await st.say("daniel_6");
  // as still as a stone
  D.root.position.set(-1.15, 0, -0.1); D.root.rotation.y = 0.15; D.setPose("kneel"); st.me(-0.1, 0, 0.0); t.me.setPose("kneel"); D.watch = t.me.watch = null; st.shot([0.5, 1.15, 3.9], [-0.6, 0.62, -0.8], 52); t.sound.play("lion"); const ring = [[-2.7, -0.9, 1.2], [1.6, -1.0, -1.1], [-0.5, -2.35, 0.05], [-2.5, 1.2, 2.2]] as const, from = lions.map((b) => b.root.position.clone());
  let still = 0, moved = 0, calm = 0; const stirred = () => { if (moved <= 0) { t.sound.play("lion"); t.o.onToast("Shh. Be very still."); } moved = 0.9; }; p.tapAt = stirred; p.meter = { v: 0, a: 0, b: 0, p: 0 }; p.say({ kind: "game", title: "As still as a stone", hint: "Hands off! Breathe in slowly, and out slowly.", bar: "fill", buttons: [] });
  p.each.push((dt) => { if (t.stick.lengthSq() > 0.02 || t.keys.size) stirred(); moved = Math.max(0, moved - dt); still = moved > 0 ? Math.max(0, still - dt * 1.2) : still + dt; p.meter.p = Math.min(1, still / 9); calm = Math.max(calm, p.meter.p); shaft.set(soft(Math.max(0, calm - 0.35) / 0.65)); lions.forEach((b, i) => { const r = ring[i]!, on = moved <= 0 && still > i * 0.9; b.mood = "stand"; b.watch = V(-0.6, 0.8, 0); if (on) { const there = send(b, r[0], r[1], dt, 0.75); if (there) st.turnTo(b.root, r[2], dt); } else b.speed = 0; const q = b.root.position, f = from[i]!, k = Math.min(1, Math.hypot(q.x - f.x, q.z - f.z) / 1.3); q.y = f.y * (1 - soft(k)); }); return still < 9; }); await p.until(() => still >= 9); p.tapAt = null; p.on.hud(null); t.sound.note(4, "xylo"); t.sound.note(7, "xylo"); let glow = 0; p.each.push((dt) => { if ((glow -= dt) < 0) { glow = 0.4; t.puff(V(rnd(-2, 1), rnd(1.6, 3), rnd(-1.2, 1.2)), ["#FFE9A8", "#FFD27A"], 1, 0.5, -0.12); } lions.forEach((b, i) => st.turnTo(b.root, ring[i]![2], dt)); return !morning; }); let morning = false;
  lions.forEach((b) => { b.speed = 0; b.mood = "lie"; b.watch = null; }); st.shot([3.2, 2.5, 3.8], [-0.6, 0.7, -0.6], 50); await st.say("daniel_7"); lions[1]!.mood = "sleep"; lions[3]!.mood = "sleep"; D.setPose("stand"); D.watch = V(0, 1, 0); await st.say("daniel_8");
  const L = lions[2]!; st.me(0.42, -1.75, -S * 0.62); t.me.setPose("hold"); L.watch = V(0.4, 0.9, -1.6); t.me.watch = V(-0.4, 0.6, -2.2); st.shot([-0.5, 1.6, 0.75], [-0.1, 0.62, -2.1], 44); let pr = 0; await st.holding("A gentle lion", "Hold the button and stroke his mane.", "Stroke", 4, (_k, held, dt) => { t.me.setPose(held ? "stir" : "hold"); if (held && (pr -= dt) < 0) { pr = 1; L.joy = 0.5; t.sound.play("purr"); } }); L.mood = "sleep"; L.watch = null;
  // thank you
  D.setPose("stand"); st.me(-0.05, 0.25, 0.1); t.me.setPose("stand"); t.me.watch = null; D.root.rotation.y = 0.1; st.shot([1.7, 1.5, 3.3], [-0.6, 0.75, 0], 44); await st.say("daniel_9"); D.setPose("kneel"); t.me.setPose("kneel"); p.say({ kind: "game", title: "A quiet minute", hint: "Take as long as you like.", buttons: [{ id: "amen", label: "Amen", main: true }] }); await p.pressed("amen"); p.on.hud(null);
  st.me(-0.5, 0.0, 0.12, 0.3); t.me.setPose("sleep"); D.root.position.set(-1.35, 0, 0.35); D.setPose("sit"); D.root.position.y = 0.12; st.shot([2.6, 2.3, 2.9], [-0.7, 0.4, -0.8], 48); t.sound.play("snore"); await st.say("daniel_10"); morning = true; t.sound.weather("wind", 0); await st.over(5, (k) => { t.mood = 1 - soft(k); shaft.set(1 - k); });
  // the king
  t.sound.play("door"); st.me(0.2, 1.1, S); t.me.setPose("stand"); D.setPose("stand"); D.root.position.set(-0.9, 0, 0.7); D.root.rotation.y = S; const K = st.who("darius", 0, -2.75, 0, "stand", 6.62); K.watch = V(-0.5, 0, 1); D.watch = t.me.watch = V(0, 7.6, -2.7); lions.forEach((b, i) => { b.mood = i % 2 ? "lie" : "stand"; b.watch = V(0, 7, -2.7); }); st.shot([0.5, 3.4, 2.3], [0, 7.3, -2.7], 50, true); await st.say("daniel_11"); D.watch = V(0, 7.6, -2.7); st.shot([0.35, 1.25, -1.3], [-0.45, 1.25, 0.9], 56, true); await st.say("daniel_12"); K.setPose("cheer"); st.shot([0.3, 3.6, 2.3], [0, 7.5, -2.7], 46, true); await st.say("daniel_13"); D.setPose("cheer"); t.me.setPose("cheer"); lions.forEach((b) => { b.joy = 4; }); D.watch = t.me.watch = null; D.root.rotation.y = 0; t.turnTo(0); st.shot([1.6, 1.6, 4.6], [-0.4, 0.8, 0], 48, true);
}

// ---------------------------------------------------------------- Moses
async function moses(st: Stage) {
  const { p } = st, t = p.t, more = { near: 21.5, far: -23.5, wall: 5.1 }; let M!: Champ, R!: Champ, sea!: Sea; let upright = () => {}; const folk: { c: Champ; x: number }[] = [], herd: Beast[] = [], shoal: { o: Obj; s: number; y: number; z: number; v: number }[] = [];
  await st.go("sea", 0.8, () => {
    sea = new Sea(more.near, more.far, more.wall); st.add(sea.root); sea.open(0); st.me(1.5, 30.4, S); M = st.who("moses", 0, 27.4, S); R = st.who("miriam", -2.0, 28.6, S + 0.4); const staff = p.thing("staff"); staff.position.set(-0.1, -0.02, 0.05); const lean = new THREE.Quaternion(), up = new THREE.Quaternion(); upright = () => { M.hand.getWorldQuaternion(lean).invert(); staff.quaternion.copy(lean).multiply(up.setFromEuler(new THREE.Euler(0.06, M.root.rotation.y, -0.05))); }; staff.scale.setScalar(0.86); M.hand.add(staff);
    [[0, -3.4, 30.2], [1, 3.4, 29.2], [2, 2.6, 31.6], [3, -1.4, 31.4]].forEach(([i, x, z]) => folk.push({ c: st.child(i!, x!, z!, S), x: x! })); herd.push(st.beast("camel", -5.2, 29.4, S - 0.3, 0.95), st.beast("donkey", 4.9, 28.0, S + 0.2, 0.95), st.beast("sheep", -4.0, 27.2, S, 0.9), st.beast("sheep", 5.6, 31, S, 0.85));
    if (!t.q.lite) for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, o = st.prop(["fish_sun", "fish_blue", "fish_pink", "fish_green"][i % 4]!, 0, 0, 0, rnd(1.4, 2.6)); o.visible = false; shoal.push({ o, s, y: rnd(0.7, 3.4), z: rnd(-20, 18), v: rnd(0.5, 1.3) * (i % 3 ? 1 : -1) }); }
    st.shot([8.4, 5.6, 38], [-1, 0.6, 16], 54, true); }); p.late = () => upright(); st.part("reef", false); t.sound.weather("waves", 0.6); t.sound.weather("wind", 0.25);
  let g = 0, wide = true; p.each.push((dt) => { g += dt; if (wide && p.cam) p.cam.p.set(8.4 - g * 0.22, 5.6 - g * 0.07, 38 - g * 0.12); return wide; }); await st.say("moses_1", "moses_2"); wide = false; R.setPose("point"); st.shot([1.9, 1.75, 25.2], [-0.9, 1.35, 28.2], 46); await st.say("moses_3"); R.setPose("stand"); st.face(M); await st.say("moses_4", "moses_5");
  // the sea opens
  M.root.position.set(-0.3, 0, 24.3); M.root.rotation.y = S; M.watch = V(0, 2, 0); st.me(1.0, 24.6, S); t.me.watch = V(0, 2, 0); st.shot([4.2, 2.7, 30.2], [0, 1.9, 13], 54); let puff = 0; await st.holding("Stretch out your hand", "Hold the button. The wind is starting to blow!", "Hand out", 9, (k, held, dt) => { const q = held ? "raise" : "stand"; if (t.me.pose !== q) t.me.setPose(q); if (M.pose !== q) M.setPose(q); sea.open(soft(k)); if (k > 0.25) st.part("reef", true); t.mood = 0.8 * (1 - soft(k)); t.sound.weather("wind", held ? 0.9 : 0.35); if (held && (puff -= dt) < 0) { puff = 1.5; t.sound.play("whoosh"); } if (p.cam) p.cam.p.set(4.2 - k * 3.4, 2.7 + k * 0.7, 30.2 - k * 1.2); });
  sea.open(1); t.mood = 0; t.sound.weather("wind", 0.3); t.sound.play("cheer"); M.setPose("stand"); t.me.setPose("cheer"); [...folk.map((f) => f.c), R].forEach((c) => c.setPose("cheer")); await st.say("moses_6"); [...folk.map((f) => f.c), R].forEach((c) => c.setPose("stand")); t.me.setPose("stand"); st.face(M, -1); await st.say("moses_7");
  // through the middle of the sea
  shoal.forEach((f) => { f.o.visible = true; }); p.each.push((dt) => { for (const f of shoal) { f.z += f.v * dt; if (Math.abs(f.z) > 19) f.v *= -1; f.o.position.set(f.s * (more.wall + 0.42 + Math.sin((f.y / 5.6) * 3.1) * 0.12), f.y + Math.sin(t.clock * 1.3 + f.y * 5) * 0.12, f.z); f.o.rotation.y = f.v > 0 ? -S / 2 : S / 2; } });
  const goal = -28.6; M.watch = null; let step = 0; const path = (x: number, z: number): [number, number][] => [[x * 0.45, 20], [x * 0.5, -22], [x, z]]; void st.walk(M, path(-0.9, goal), 1.55).catch(quiet); void st.walk(R, path(2.2, goal + 0.8), 1.5).catch(quiet); folk.forEach((f, i) => { t.after(0.8 + i * 1.1, () => { void st.walk(f.c, path(f.x, goal + (i % 2) * 1.2 + 0.4), 1.45 + (i % 2) * 0.1).catch(quiet); }); }); herd.forEach((b, i) => st.herd(b, path(b.root.position.x, goal - 1.5 + (i % 2) * 2.4), 2 + i * 1.4, undefined, 1.6));
  const lamb = st.beast("sheep", 2.4, 3.5, 2.4, 0.5), basket = st.prop("corn", -2.3, 0, 11, 0.85), train = new Parade(); p.each.push((dt) => { train.update(dt, t.pos, st.floor); if ((step += dt) > 7) { step = 0; if (!train.line.length) t.sound.play("pop"); } }); st.spot("basket", "Pick up the basket", -2.3, 11, 1.5, 0.4); st.spot("lamb", "Come with me, little lamb", 2.4, 3.5, 1.6, 0.4); const marks = new Map([["basket", st.hint(-2.3, 1.4, 11)], ["lamb", st.hint(2.4, 1.3, 3.5)]]);
  for (let n = 0; ;) {
    p.free(true, "Walk through the sea", n < 2 ? "Look for the lamb and the basket on the way." : "Both found! Head for the far shore.", `${n} of 2 found`); const id = await p.either(() => t.pos.z < more.far - 2.2, "lamb", "basket"); if (id) { n++; marks.get(id)!.removeFromParent(); st.unspot(id); t.sound.play("ding"); if (id === "lamb") { train.join(lamb); lamb.joy = 2; } else { basket.removeFromParent(); const o = p.thing("corn"); o.scale.setScalar(0.72); st.carry(o, 0.5, 0.4); } continue; }
    if (n >= 2) break; p.free(false); t.pos.z = more.far - 1.6; t.o.onToast(n ? "Something is still back there. Go and look!" : "The lamb and the basket are still back there!"); await p.sleep(0.4); t.pos.z = more.far - 0.8;
  }
  p.free(false); st.carry(null); const all = () => [M, R, ...folk.map((f) => f.c)]; M.root.position.set(-0.9, 0, goal); R.root.position.set(1.6, 0, goal + 0.6); st.me(0.6, goal + 1.9, S); p.each = p.each.slice(0, 1); for (const c of all()) { c.root.userData.speed = 0; } folk.forEach((f, i) => f.c.root.position.set([-3.6, 3.8, 4.8, -2.4][i]!, 0, goal + [0.6, -0.4, 1.4, 1.7][i]!)); herd.forEach((b, i) => { b.speed = 0; b.root.position.set([-5.6, 5.8, -4.6, 6.4][i]!, 0, goal + [-0.8, -1.4, 1.6, 1.0][i]!); }); lamb.speed = 0; lamb.root.position.set(1.1, 0, goal + 2.6); st.face(R); await st.say("moses_8");
  // and closes
  for (const c of all()) { c.root.rotation.y = 0; c.watch = V(0, 1, -10); } st.me(0.7, goal + 0.4, 0); t.me.watch = V(0, 1, -10); M.setPose("raise"); st.shot([3.6, 3.4, -35.6], [-0.4, 1.2, -16], 54, true); const shut = st.over(5, (k) => { sea.open(1 - soft(k)); if (k > 0.6) t.sound.weather("waves", 0.9); }); t.sound.play("thunder"); await shut; shoal.forEach((f) => { f.o.visible = false; }); st.part("reef", false); t.sound.play("splash"); t.puff(V(0, 1, -24), ["#ffffff", "#BFE8F7"], 60, 5, 8); await st.say("moses_9"); M.setPose("stand"); t.sound.weather("waves", 0.4); await st.say("moses_10");
  // Miriam's song
  const mine = p.thing("tambourine"), hers = p.thing("tambourine"); for (const o of [mine, hers]) { o.scale.setScalar(1.05); o.position.set(0, -0.12, 0.08); } R.hand.add(hers); for (const c of all()) c.watch = null; R.root.position.set(0.7, 0, goal + 0.6); st.me(-0.5, goal + 0.9, 0); st.face(R, 1, 1.2); await st.say("moses_11"); t.me.hand.add(mine);
  try {
    R.root.rotation.y = 0; R.watch = null; t.me.watch = null; t.turnTo(0); st.me(-0.35, goal + 0.7, 0.1); st.shot([1.0, 1.55, goal + 5.6], [0.1, 0.95, goal + 0.3], 50); all().forEach((c) => c.setPose("dance")); t.me.setPose("dance"); const TUNE = [0, 2, 4, 4, 5, 4, 2, 0, 4, 5, 7, 7], beat = 1.05; let ph = 0, n = 0, hit = false, last = -1; p.meter = { v: 0, a: 0.4, b: 0.62, p: 0 };
    const show = () => p.say({ kind: "game", title: "Miriam's song", hint: "Shake it when the marker is in the gold.", bar: "reel", score: `${n} of 10 shakes`, buttons: [{ id: "shake", label: "Shake!", main: true }] }); show(); p.each.push((dt) => { ph += dt / beat; const i = Math.floor(ph); p.meter.v = ph % 1; p.meter.p = n / 10; if (i !== last && ph % 1 > 0.5) { last = i; hit = false; t.sound.play("drum"); } herd.concat(lamb).forEach((b) => { b.joy = 0.5; }); return n < 10; });
    while (n < 10) { await p.pressed("shake"); t.sound.play("shake"); const v = p.meter.v; if (!hit && v > 0.36 && v < 0.68) { hit = true; t.sound.note(TUNE[n % TUNE.length]!, "guitar"); t.sound.note(TUNE[n % TUNE.length]!, "xylo"); n++; t.puff(V(t.pos.x + 0.3, 1.7, t.pos.z), PARTY, 8, 2, 5); show(); } }
    p.on.hud(null); all().forEach((c) => c.setPose("cheer")); t.me.setPose("cheer"); t.sound.play("cheer"); t.puff(V(0, 2, goal + 1), PARTY, 60, 4.5, 6); await st.say("moses_12"); all().forEach((c) => c.setPose("stand")); t.me.setPose("stand"); st.face(M, -1); await st.say("moses_13");
  } finally { mine.removeFromParent(); }
}
