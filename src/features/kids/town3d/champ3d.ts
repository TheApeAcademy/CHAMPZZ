import * as THREE from "three";
import { HAIR_COLORS, OUTFITS, SKINS, type AvatarConfig } from "@/features/kids/avatar";

export type Pose = "stand" | "sit" | "sleep" | "slide" | "wave" | "cheer" | "kneel" | "eat";
type Parts = Map<string, { mat: string; geo: THREE.BufferGeometry }[]>;

/** Champ and puppy parts out of champ.glb, as plain float geometry around each joint. */
export function readParts(root: THREE.Object3D): Parts {
  const parts: Parts = new Map();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const [grp, mat] = nameOf(m).split("__") as [string, string];
    parts.set(grp, [...(parts.get(grp) ?? []), { mat, geo: floatGeometry(m) }]);
  });
  return parts;
}
export function nameOf(m: THREE.Object3D): string { return m.name.includes("__") ? m.name : (m.parent?.name ?? m.name); }
/** Undo meshopt quantisation so a geometry can be instanced or re-parented. */
export function floatGeometry(m: THREE.Mesh): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const key of ["position", "normal", "color"]) {
    const a = m.geometry.getAttribute(key);
    if (!a) continue;
    const n = key === "color" ? 3 : a.itemSize, out = new Float32Array(a.count * n);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) out[i * n + k] = a.getComponent(i, k);
    g.setAttribute(key, new THREE.BufferAttribute(out, n));
  }
  g.setIndex(m.geometry.getIndex());
  g.applyMatrix4(m.matrixWorld);
  return g;
}

const J = { torso: [0, 0.34, 0], head: [0, 0.74, 0], arm_l: [-0.205, 0.68, 0], arm_r: [0.205, 0.68, 0], leg_l: [-0.095, 0.36, 0], leg_r: [0.095, 0.36, 0] } as const;
const vert = "#include <color_vertex>\n#ifdef USE_COLOR_ALPHA\n vColor.rgb *= vColor.rgb;\n#elif defined(USE_COLOR)\n vColor *= vColor;\n#endif";
function tint(hex: string | null) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, color: hex ?? "#ffffff" });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <color_vertex>", vert); };
  m.customProgramCacheKey = () => "champ";
  return m;
}

export class Champ {
  readonly root = new THREE.Group();
  readonly body = new THREE.Group();
  pose: Pose = "stand";
  private j: Record<string, THREE.Group> = {};
  private eyes: THREE.Group;
  private cape: THREE.Group | null = null;
  private t = Math.random() * 10;
  private stride = 0;
  private blink = 2;
  private poseT = 0;

  constructor(parts: Parts, a: AvatarConfig) {
    const mats: Record<string, THREE.Material> = { solid: tint(null), skin: tint(SKINS[a.skin]!), outfit: tint(OUTFITS[a.outfit]!), hair: tint(HAIR_COLORS[a.hairColor]!) };
    const add = (name: string, to: THREE.Object3D) => { for (const p of parts.get(name) ?? []) to.add(new THREE.Mesh(p.geo, mats[p.mat] ?? mats.solid!)); };
    this.root.add(this.body);
    for (const [k, p] of Object.entries(J)) { const g = new THREE.Group(); g.position.set(p[0], p[1], p[2]); add(k, g); this.body.add(g); this.j[k] = g; }
    this.eyes = new THREE.Group(); this.eyes.position.y = 0.255; add("eyes", this.eyes); this.j.head!.add(this.eyes);
    add(`hair_${a.hair}`, this.j.head!);
    if (a.extra === "headband" || a.extra === "crown") add(`x_${a.extra}`, this.j.head!);
    if (a.extra === "medal") add("x_medal", this.j.torso!);
    if (a.extra === "cape") { this.cape = new THREE.Group(); add("x_cape", this.cape); this.j.torso!.add(this.cape); }
  }
  setPose(p: Pose) { if (p !== this.pose) { this.pose = p; this.poseT = 0; } }
  /** speed in metres a second, air = off the ground. */
  update(dt: number, speed: number, air: boolean) {
    this.t += dt; this.poseT += dt; this.stride += dt * (3 + speed * 2.5) * (speed > 0.1 ? 1 : 0);
    const k = Math.min(1, dt * 12), w = Math.min(1, speed / 3.4), s = Math.sin(this.stride * 2.1), j = this.j;
    const to = (g: THREE.Group, x: number, y = 0, z = 0) => { g.rotation.x += (x - g.rotation.x) * k; g.rotation.y += (y - g.rotation.y) * k; g.rotation.z += (z - g.rotation.z) * k; };
    let lift = 0, tilt = 0, bodyY = 0;
    const br = Math.sin(this.t * 2) * 0.02;
    if (air) { to(j.leg_l!, -0.7); to(j.leg_r!, 0.45); to(j.arm_l!, 0, 0, -2.3); to(j.arm_r!, 0, 0, 2.3); to(j.head!, -0.08); }
    else if (this.pose === "sit" || this.pose === "slide" || this.pose === "eat") {
      const back = this.pose === "slide" ? -0.35 : 0;
      to(j.leg_l!, -1.45); to(j.leg_r!, -1.45); bodyY = -0.27; tilt = back;
      if (this.pose === "slide") { to(j.arm_l!, 0, 0, -2.2); to(j.arm_r!, 0, 0, 2.2); } else if (this.pose === "eat") { to(j.arm_r!, -1.9 + Math.sin(this.t * 7) * 0.35, 0, -0.35); to(j.arm_l!, -0.5); } else { to(j.arm_l!, -0.55, 0, 0.1); to(j.arm_r!, -0.55, 0, -0.1); }
      to(j.head!, Math.sin(this.t * 0.7) * 0.05, Math.sin(this.t * 0.45) * 0.3);
    } else if (this.pose === "sleep") { tilt = -Math.PI / 2; to(j.leg_l!, 0); to(j.leg_r!, 0); to(j.arm_l!, 0, 0, -0.1); to(j.arm_r!, 0, 0, 0.1); to(j.head!, 0.1, 0, 0.12); }
    else if (this.pose === "kneel") { bodyY = -0.17; tilt = 0.25; to(j.leg_l!, -1.1); to(j.leg_r!, 0.6); to(j.arm_l!, -1.1 + Math.sin(this.t * 6) * 0.2); to(j.arm_r!, -1.1 - Math.sin(this.t * 6) * 0.2); to(j.head!, 0.15); }
    else if (this.pose === "wave" && w < 0.1) { to(j.arm_r!, 0, 0, 2.5 + Math.sin(this.t * 11) * 0.35); to(j.arm_l!, 0, 0, -0.08); to(j.leg_l!, 0); to(j.leg_r!, 0); to(j.head!, 0, 0, 0.12); }
    else if (this.pose === "cheer" && w < 0.1) { lift = Math.abs(Math.sin(this.t * 7)) * 0.2; to(j.arm_l!, 0, 0, -2.6 + Math.sin(this.t * 14) * 0.2); to(j.arm_r!, 0, 0, 2.6 - Math.sin(this.t * 14) * 0.2); to(j.leg_l!, 0, 0, -0.12); to(j.leg_r!, 0, 0, 0.12); to(j.head!, -0.15); }
    else {
      to(j.leg_l!, s * 0.85 * w); to(j.leg_r!, -s * 0.85 * w); to(j.arm_l!, -s * 0.8 * w, 0, -0.08 - br); to(j.arm_r!, s * 0.8 * w, 0, 0.08 + br);
      to(j.head!, br, w > 0.1 ? 0 : Math.sin(this.t * 0.5) * 0.25); lift = Math.abs(Math.cos(this.stride * 2.1)) * 0.045 * w; tilt = w * 0.07;
    }
    this.body.position.y += (bodyY + lift - this.body.position.y) * Math.min(1, k * 1.5);
    this.body.rotation.x += (tilt - this.body.rotation.x) * k;
    this.j.torso!.scale.y = 1 + br * 0.5;
    if (this.cape) this.cape.rotation.x = 0.08 + w * 0.5 + Math.sin(this.t * 6) * 0.05 * (0.3 + w) + (air ? 0.6 : 0);
    this.blink -= dt; if (this.blink < 0) this.blink = 2 + Math.random() * 3.5;
    this.eyes.scale.y = this.pose === "sleep" || this.blink < 0.11 ? 0.12 : 1;
  }
}

export class Puppy {
  readonly root = new THREE.Group();
  private legs: THREE.Group[] = [];
  private head = new THREE.Group();
  private tail = new THREE.Group();
  private t = 0;
  constructor(parts: Parts) {
    const m = tint(null), add = (n: string, g: THREE.Object3D) => { for (const p of parts.get(n) ?? []) g.add(new THREE.Mesh(p.geo, m)); };
    add("dog_body", this.root); this.head.position.set(0, 0.4, 0.21); add("dog_head", this.head); this.tail.position.set(0, 0.32, -0.22); add("dog_tail", this.tail); this.root.add(this.head, this.tail);
    for (const [x, z] of [[-0.085, 0.13], [0.085, 0.13], [-0.085, -0.14], [0.085, -0.14]] as const) { const g = new THREE.Group(); g.position.set(x, 0.17, z); add("dog_leg", g); this.legs.push(g); this.root.add(g); }
  }
  update(dt: number, speed: number) {
    this.t += dt * (speed > 0.15 ? 5 + speed * 3.4 : 1); const w = Math.min(1, speed / 2);
    this.legs.forEach((l, i) => { l.rotation.x = Math.sin(this.t * 1.6 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.7 * w; });
    this.tail.rotation.z = Math.sin(performance.now() / 70) * 0.6; this.head.rotation.x = Math.sin(this.t * 0.8) * 0.08; this.head.rotation.z = w < 0.1 ? Math.sin(performance.now() / 1300) * 0.2 : 0;
  }
}
