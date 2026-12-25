import * as THREE from "three";
import { KIND, softMaterial, type Parts } from "./champ3d";

// The animals in the Bible stories. Shapes come from beasts.glb; the walk, the
// looks and the naps happen here.

export type BeastKind = "elephant" | "giraffe" | "zebra" | "donkey" | "camel" | "sheep" | "lion" | "lioness" | "rabbit" | "tortoise" | "dove";
export type Pivots = Record<string, Record<string, [number, number, number]>>;
export type BeastMood = "stand" | "lie" | "sleep" | "eat" | "happy" | "fly";
/** How fast its legs go round, how far they swing, and its walking pace. */
const GAIT: Record<BeastKind, [step: number, swing: number, pace: number]> = { elephant: [2.6, 0.38, 3.1], giraffe: [2.4, 0.42, 3.2], zebra: [3.6, 0.5, 3.6], donkey: [3.6, 0.5, 3.4], camel: [2.9, 0.42, 3.2], sheep: [5.4, 0.5, 3.3], lion: [3.6, 0.5, 3.4], lioness: [3.6, 0.5, 3.4], rabbit: [9, 0.7, 3.8], tortoise: [7, 0.5, 0.42], dove: [10, 0.4, 1] };

export class Beast {
  readonly root = new THREE.Group();
  readonly body = new THREE.Group();
  mood: BeastMood = "stand"; joy = 0; speed = 0; /** Something to look at. */ watch: THREE.Vector3 | null = null;
  private p: Record<string, THREE.Group> = {}; private t = Math.random() * 20; private step = Math.random() * 6; private low = 0; private hip: number; private gaze = 0; private nod = 0;

  constructor(parts: Parts, pivots: Pivots, public kind: BeastKind, public size = 1) {
    const at = pivots[kind]!, mat = softMaterial(), inHead = (n: string) => n === "trunk" || n === "earl" || n === "earr";
    for (const [n, [x, y, z]] of Object.entries(at)) {
      const g = new THREE.Group(), h = at.head; g.position.set(x, y, z); if (inHead(n) && h) g.position.sub(new THREE.Vector3(...h)); this.p[n] = g;
      for (const q of parts.get(`${kind}${n}`) ?? []) { if (!q.geo.getAttribute("kind")) q.geo.setAttribute("kind", new THREE.BufferAttribute(new Float32Array(q.geo.getAttribute("position").count).fill(KIND[q.mat] ?? 0), 1)); g.add(new THREE.Mesh(q.geo, mat)); }
    }
    for (const n of Object.keys(at)) (inHead(n) ? this.p.head! : n === "leaf" && this.p.head ? this.p.head : this.body).add(this.p[n]!);
    this.hip = at.leg0l?.[1] ?? 0; this.root.add(this.body); this.root.scale.setScalar(size); if (this.p.leaf) this.p.leaf.visible = false;
  }
  leaf(on: boolean) { if (this.p.leaf) this.p.leaf.visible = on; }
  get pace() { return GAIT[this.kind][2] * this.size ** 0.5; }
  update(dt: number) {
    this.t += dt; this.joy = Math.max(0, this.joy - dt); const t = this.t, p = this.p, [f, sw] = GAIT[this.kind], w = Math.min(1, this.speed / 0.8), k = 1 - Math.exp(-dt * 7), fold = (this.mood === "lie" || this.mood === "sleep") && w < 0.1;
    this.step += dt * (w > 0.05 ? f * (0.8 + this.speed * 0.55) : 0); const s = Math.sin(this.step), hop = this.kind === "rabbit" ? Math.abs(Math.sin(this.step * 0.5)) * 0.16 * w : 0, glad = this.joy > 0 ? Math.abs(Math.sin(t * 8)) * 0.07 : 0;
    this.low += ((fold ? 1 : 0) - this.low) * (1 - Math.exp(-dt * 2.6));
    const drop = this.low * Math.max(0, this.hip - 0.17); this.body.position.y = -drop + hop + glad + Math.abs(s) * 0.025 * w; this.body.rotation.z = s * 0.018 * w; this.body.scale.y = 1 + Math.sin(t * (fold ? 1.4 : 2.1)) * 0.008;
    for (const [n, a] of [["leg0l", s], ["leg1r", s], ["leg0r", -s], ["leg1l", -s]] as const) { const g = p[n]; if (g) g.rotation.x = a * sw * w * (1 - this.low) + this.low * (n[3] === "0" ? -1.42 : -1.3); }
    if (p.head) {
      let y = 0; if (this.watch) { const a = Math.atan2(this.watch.x - this.root.position.x, this.watch.z - this.root.position.z) - this.root.rotation.y; y = THREE.MathUtils.clamp(Math.atan2(Math.sin(a), Math.cos(a)), -0.8, 0.8); } else y = Math.sin(t * 0.4) * 0.22 * (1 - w);
      const n = this.mood === "sleep" ? 0.42 : this.mood === "eat" ? 0.5 + Math.sin(t * 6) * 0.07 : Math.sin(t * 0.8) * 0.05 + s * 0.05 * w - (this.joy > 0 ? 0.12 : 0); this.gaze += (y - this.gaze) * k * 0.6; this.nod += (n - this.nod) * k; p.head.rotation.set(this.nod, this.gaze, this.mood === "sleep" ? 0.16 * this.low : 0);
    }
    if (p.trunk) { p.trunk.rotation.x = this.joy > 0 ? -1.1 + Math.sin(t * 7) * 0.12 : this.mood === "eat" ? 0.5 + Math.sin(t * 4) * 0.3 : Math.sin(t * 1.1) * 0.1; p.trunk.rotation.z = Math.sin(t * 0.9) * 0.09; }
    if (p.earl && p.earr) { const e = 0.1 + Math.max(0, Math.sin(t * 1.7)) * 0.28; p.earl.rotation.y = -e; p.earr.rotation.y = e; }
    if (p.tail) p.tail.rotation.z = Math.sin(t * (this.joy > 0 ? 9 : 2.2)) * (this.kind === "dove" ? 0.03 : 0.22);
    if (p.wingl && p.wingr) { const a = this.mood === "fly" ? Math.sin(t * 17) * 0.95 + 0.15 : 0; p.wingl.rotation.z = -a; p.wingr.rotation.z = a; }
  }
}

type Point = { x: number; z: number };
/** A line of animals behind the kid, each one stepping where the last one stepped. */
export class Parade {
  readonly line: Beast[] = []; private trail: Point[] = [];
  join(b: Beast) { this.line.push(b); }
  update(dt: number, lead: THREE.Vector3, floor: (x: number, z: number, y: number) => number) {
    const top = this.trail[0]; if (!top || Math.hypot(top.x - lead.x, top.z - lead.z) > 0.18) { this.trail.unshift({ x: lead.x, z: lead.z }); if (this.trail.length > 160) this.trail.pop(); }
    let want = 0.55;
    for (const b of this.line) {
      const len = LENGTH[b.kind] * b.size; want += len * 0.75 + 0.25; const g = this.trail[Math.min(this.trail.length - 1, Math.floor(want / 0.18))] ?? lead; want += len * 0.35; const r = b.root, dx = g.x - r.position.x, dz = g.z - r.position.z, d = Math.hypot(dx, dz), v = d < 0.25 ? 0 : Math.min(d * 1.9, 5.2);
      walk(b, dx, dz, d, v, dt); r.position.y += (floor(r.position.x, r.position.z, r.position.y + 0.3) - r.position.y) * Math.min(1, dt * 9);
    }
  }
}
export const LENGTH: Record<BeastKind, number> = { elephant: 1.9, giraffe: 1.4, zebra: 1.3, donkey: 1.3, camel: 1.4, sheep: 0.9, lion: 1.3, lioness: 1.3, rabbit: 0.45, tortoise: 0.55, dove: 0.3 };
function walk(b: Beast, dx: number, dz: number, d: number, v: number, dt: number) {
  b.speed += (v - b.speed) * Math.min(1, dt * 6); if (d < 1e-3) return; const r = b.root, s = Math.min(d, b.speed * dt); r.position.x += (dx / d) * s; r.position.z += (dz / d) * s;
  if (b.speed > 0.15) { const a = Math.atan2(dx, dz); r.rotation.y += Math.atan2(Math.sin(a - r.rotation.y), Math.cos(a - r.rotation.y)) * Math.min(1, dt * 5); }
}
/** Send an animal somewhere. Call every frame; true once it has arrived. */
export function send(b: Beast, x: number, z: number, dt: number, pace = b.pace): boolean {
  const dx = x - b.root.position.x, dz = z - b.root.position.z, d = Math.hypot(dx, dz), there = d < 0.08; walk(b, dx, dz, d, there ? 0 : Math.min(pace, 0.35 + d * 1.8), dt); if (there) b.speed = 0; return there;
}
