import * as THREE from "three";
import { HAIR_COLORS, OUTFITS, SKINS, type AvatarConfig } from "@/features/kids/avatar";

export type Pose = "stand" | "sit" | "sleep" | "slide" | "wave" | "cheer" | "kneel" | "eat" | "stir" | "fish" | "carry" | "dig" | "dance" | "swing" | "point" | "raise" | "hold" | "hammer";
export type Parts = Map<string, { mat: string; geo: THREE.BufferGeometry }[]>;

/** People and puppy parts out of champ.glb, as plain float geometry around each joint. */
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

/** One soft material for every person and animal: skin glows a little, hair and eyes shine. */
let soft: THREE.MeshLambertMaterial | null = null;
export function softMaterial() {
  if (soft) return soft;
  soft = new THREE.MeshLambertMaterial({ vertexColors: true, name: "champ" });
  soft.onBeforeCompile = (s) => {
    s.vertexShader = `attribute float kind; varying float vKind;\n${s.vertexShader.replace("#include <color_vertex>", "#include <color_vertex>\n vColor.rgb *= vColor.rgb; vKind = kind;")}`;
    s.fragmentShader = `varying float vKind;\n${s.fragmentShader.replace("#include <opaque_fragment>", `
      vec3 nn = normalize(vNormal), vv = normalize(vViewPosition); float rim = pow(1. - clamp(dot(nn, vv), 0., 1.), 3.); vec3 lit = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse; vec3 lamp = lit / max(diffuseColor.rgb, vec3(.03));
      float up = nn.y * .5 + .5;
      if (vKind < .5) outgoingLight += diffuseColor.rgb * lamp * rim * .5;
      else if (vKind < 1.5) outgoingLight += lamp * (diffuseColor.rgb * vec3(1.2, .72, .6) * rim * .8 + vec3(.03, .024, .02) * (1. - rim)) + lamp * pow(max(dot(nn, normalize(vv + vec3(-.3, .9, .3))), 0.), 22.) * .07;
      else if (vKind < 2.5) outgoingLight += lamp * (pow(max(dot(nn, normalize(vv + vec3(-.2, 1.1, .2))), 0.), 16.) * .16 + rim * .1);
      else if (vKind < 3.5) outgoingLight += lamp * (pow(max(dot(nn, normalize(vv + vec3(-.4, .8, .2))), 0.), 70.) * .5 + rim * up * .12);
      else if (vKind < 4.5) outgoingLight = vec3(1.6);
      else outgoingLight = diffuseColor.rgb * 1.7;
      #include <opaque_fragment>`)}`;
  };
  soft.customProgramCacheKey = () => "champ-soft";
  return soft;
}
export const KIND: Record<string, number> = { solid: 0, outfit: 0, skin: 1, hair: 2, eye: 3, glint: 4 };

const HIP = 0.5, HEAD = [0, 0.865, 0.005] as const, EYE = [0.079, 0.187, 0.121] as const, ELBOW = -0.165, KNEE = -0.235;
/** bone: [parent, where it sits in the rest pose] */
const BONES: Record<string, [string | null, number, number, number]> = {
  hips: [null, 0, HIP, 0], torso: ["hips", 0, HIP, 0], head: ["torso", ...HEAD],
  arm_l: ["torso", -0.112, 0.782, 0], fore_l: ["arm_l", -0.112, 0.782 + ELBOW, 0], arm_r: ["torso", 0.112, 0.782, 0], fore_r: ["arm_r", 0.112, 0.782 + ELBOW, 0],
  leg_l: ["hips", -0.066, HIP, 0], shin_l: ["leg_l", -0.066, HIP + KNEE, 0], leg_r: ["hips", 0.066, HIP, 0], shin_r: ["leg_r", 0.066, HIP + KNEE, 0],
  eye_l: ["head", -EYE[0], HEAD[1] + EYE[1], HEAD[2] + EYE[2]], eye_r: ["head", EYE[0], HEAD[1] + EYE[1], HEAD[2] + EYE[2]], lid_l: ["head", -EYE[0], HEAD[1] + EYE[1], HEAD[2] + EYE[2]], lid_r: ["head", EYE[0], HEAD[1] + EYE[1], HEAD[2] + EYE[2]],
  brow: ["head", 0, HEAD[1] + EYE[1], HEAD[2]], smile: ["head", 0, HEAD[1] + 0.105, HEAD[2] + 0.15], mouth: ["head", 0, 0, 0], cape: ["torso", 0, 0.83, -0.08],
};
const NAMES = Object.keys(BONES), ORDER = new Map(NAMES.map((n, i) => [n, i]));
/** Where a group was modelled around, and the bone that carries it. */
const homeOf = (g: string): [bone: string, x: number, y: number, z: number] => {
  if (g === "smile" || g.startsWith("hair") || g === "x_crown" || g === "x_headband") return [g === "smile" ? "smile" : "head", ...HEAD];
  if (g === "x_medal") return ["torso", 0, HIP, 0]; if (g === "x_cape") return ["cape", 0, HIP, 0];
  const b = BONES[g]!; return [g, b[1], b[2], b[3]];
};
const LOOKS: Record<string, string> = { bisi: "#7A4A28", okoro: "#5A3520", femi: "#8D5524", musa: "#6B4226", ada: "#A86A3A", teju: "#4A2C1A", noah: "#9A6440", nwife: "#8D5A36", daniel: "#A9714A", darius: "#8D5A36", moses: "#8A5633", miriam: "#9A6440" };
/** People in the Bible stories, out of cast.glb. */
export type Cast = "noah" | "nwife" | "daniel" | "darius" | "moses" | "miriam";
export type Neighbour = "bisi" | "okoro" | "femi" | "musa" | "ada" | "teju";

/** Everything one person wears, joined into a single skinned mesh. */
function dress(parts: Parts, who: AvatarConfig | Neighbour | Cast): { geo: THREE.BufferGeometry; mouth: THREE.Vector3 } {
  const adult = typeof who === "string", base = ["head", "torso", "arm_l", "arm_r", "leg_l", "leg_r", "eye_l", "eye_r", "lid_l", "lid_r", "brow", "smile", "mouth"];
  const groups = adult ? [...base, "hair"] : [...base, `hair_${who.hair}`, ...(who.extra === "none" ? [] : [`x_${who.extra}`])];
  const tint: Record<string, THREE.Color> = adult ? { skin: new THREE.Color(LOOKS[who]), hair: new THREE.Color("#1B1512") } : { skin: new THREE.Color(SKINS[who.skin]), outfit: new THREE.Color(OUTFITS[who.outfit]), hair: new THREE.Color(HAIR_COLORS[who.hairColor]) };
  const mouth = new THREE.Vector3(0, 0.098, 0.163);
  const list = groups.flatMap((g) => (parts.get(adult ? `${who}${g}` : g) ?? []).map((p) => ({ g, ...p })));
  const nv = list.reduce((n, p) => n + p.geo.getAttribute("position").count, 0), ni = list.reduce((n, p) => n + p.geo.getIndex()!.count, 0);
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), K = new Float32Array(nv), I = new Uint32Array(ni), SI = new Uint8Array(nv * 4), SW = new Float32Array(nv * 4); let v = 0, f = 0;
  for (const { g, mat, geo } of list) {
    const [bone, x, y, z] = g === "mouth" ? (["mouth", mouth.x, HEAD[1] + mouth.y, HEAD[2] + mouth.z] as const) : homeOf(g), p = geo.getAttribute("position"), n = geo.getAttribute("normal"), c = geo.getAttribute("color"), t = tint[mat], b = ORDER.get(bone)!, limb = /^(arm|leg)_/.test(g), at = g.startsWith("arm") ? ELBOW : KNEE;
    for (let i = 0; i < p.count; i++) {
      const o = v + i; P[o * 3] = p.getX(i) + x; P[o * 3 + 1] = p.getY(i) + y; P[o * 3 + 2] = p.getZ(i) + z; N[o * 3] = n.getX(i); N[o * 3 + 1] = n.getY(i); N[o * 3 + 2] = n.getZ(i);
      // colours are stored as square roots, so tint with square roots too
      C[o * 3] = c.getX(i) * Math.sqrt(t ? t.r : 1); C[o * 3 + 1] = c.getY(i) * Math.sqrt(t ? t.g : 1); C[o * 3 + 2] = c.getZ(i) * Math.sqrt(t ? t.b : 1); K[o] = KIND[mat] ?? 0;
      const low = limb ? THREE.MathUtils.smoothstep(at - p.getY(i), -0.045, 0.045) : 0; SI[o * 4] = b; SI[o * 4 + 1] = limb ? b + 1 : 0; SW[o * 4] = 1 - low; SW[o * 4 + 1] = low;
    }
    const idx = geo.getIndex()!; for (let i = 0; i < idx.count; i++) I[f + i] = idx.getX(i) + v; v += p.count; f += idx.count;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(P, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(N, 3)); geo.setAttribute("color", new THREE.BufferAttribute(C, 3)); geo.setAttribute("kind", new THREE.BufferAttribute(K, 1)); geo.setAttribute("skinIndex", new THREE.BufferAttribute(SI, 4)); geo.setAttribute("skinWeight", new THREE.BufferAttribute(SW, 4)); geo.setIndex(new THREE.BufferAttribute(I, 1));
  return { geo, mouth };
}

type Aim = Partial<Record<"torso" | "head" | "arm_l" | "arm_r" | "fore_l" | "fore_r" | "leg_l" | "leg_r" | "shin_l" | "shin_r", [number, number?, number?]>>;
export class Champ {
  readonly root = new THREE.Group();
  readonly body = new THREE.Group();
  /** Things held in the right hand go in here. */
  readonly hand = new THREE.Group();
  pose: Pose = "stand";
  /** Seconds of talking left; the mouth moves while it is above zero. */
  talking = 0;
  /** A world position to look at, or null to glance about. */
  watch: THREE.Vector3 | null = null;
  joy = 0;
  /** Something the arms do on top of sitting or standing. */
  gesture: "wave" | "clap" | "hand" | null = null;
  private b: Record<string, THREE.Bone> = {};
  private rest: Record<string, THREE.Vector3> = {};
  private mesh: THREE.SkinnedMesh;
  private t = Math.random() * 10; private stride = 0; private blink = 2; private lid = -0.8; private gaze = new THREE.Vector2(); private glance = new THREE.Vector2(); private glanceT = 0;

  private near: THREE.BufferGeometry; private far: THREE.BufferGeometry | null;

  /** far: the same person with a fifth of the triangles, worn when nobody is close enough to tell. */
  constructor(parts: Parts, who: AvatarConfig | Neighbour | Cast, far: Parts | null = null) {
    const { geo, mouth } = dress(parts, who); this.near = geo; this.far = far && far !== parts ? dress(far, who).geo : null;
    for (const n of NAMES) { const [par, x, y, z] = BONES[n]!, b = new THREE.Bone(), w = n === "mouth" ? new THREE.Vector3(mouth.x, HEAD[1] + mouth.y, HEAD[2] + mouth.z) : new THREE.Vector3(x, y, z); this.b[n] = b; this.rest[n] = w; if (par) { b.position.copy(w).sub(this.rest[par]!); this.b[par]!.add(b); } else b.position.copy(w); }
    this.mesh = new THREE.SkinnedMesh(geo, softMaterial()); this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.7, 0), 1.5); this.body.add(this.b.hips!, this.mesh); this.root.add(this.body); this.root.updateMatrixWorld(true); this.mesh.bind(new THREE.Skeleton(NAMES.map((n) => this.b[n]!)), new THREE.Matrix4());
    this.hand.position.set(0, -0.19, 0.02); this.b.fore_r!.add(this.hand);
    if (typeof who === "string") { this.body.scale.setScalar(1.42); this.b.head!.scale.setScalar(0.8); }
  }
  /** How far away the camera is, in metres. */
  seen(d: number) { if (this.far) this.mesh.geometry = d > (this.mesh.geometry === this.near ? 9 : 8) ? this.far : this.near; }
  dispose() { this.root.removeFromParent(); this.near.dispose(); this.far?.dispose(); this.mesh.skeleton.dispose(); }
  setPose(p: Pose) { this.pose = p; }
  say(seconds: number) { this.talking = Math.max(this.talking, seconds); }
  /** speed in metres a second, air = off the ground. */
  update(dt: number, speed: number, air: boolean) {
    this.t += dt; this.talking = Math.max(0, this.talking - dt); this.joy = Math.max(0, this.joy - dt);
    const t = this.t, w = Math.min(1, speed / 1.6), run = THREE.MathUtils.smoothstep(speed, 2.2, 4); this.stride += dt * (4.4 + speed * 2.1) * (speed > 0.1 ? 1 : 0);
    const s = Math.sin(this.stride), c = Math.cos(this.stride), br = Math.sin(t * 1.9), a: Aim = {}; let y = 0, tilt = 0, roll = 0, turn = 0, fast = 11;
    const legs = (l: number, r: number, kl = 0, kr = 0) => { a.leg_l = [l]; a.leg_r = [r]; a.shin_l = [kl]; a.shin_r = [kr]; };
    const seated = () => { legs(-1.5, -1.5, 1.35 + Math.sin(t * 1.3) * 0.08, 1.35 - Math.sin(t * 1.3) * 0.08); y = 0.1 - HIP; };
    const p = w > 0.1 && !/sit|slide|sleep|eat|swing/.test(this.pose) ? (this.pose === "carry" ? "carry" : "stand") : this.pose;
    if (air) { legs(-0.9, 0.3, 1.1, 0.7); a.arm_l = [-0.4, 0, -1.9]; a.arm_r = [-0.4, 0, 1.9]; a.fore_l = [-0.4]; a.fore_r = [-0.4]; a.head = [-0.1]; }
    else if (p === "sleep") { tilt = -Math.PI / 2; legs(0.02, -0.12, 0.04, 0.3); a.arm_l = [-0.3, 0, -0.12]; a.arm_r = [-0.5, 0, 0.1]; a.fore_l = [-0.9]; a.fore_r = [-1.2]; a.head = [0.12, 0.3]; a.torso = [br * 0.02]; }
    else if (p === "sit" || p === "eat" || p === "slide" || p === "swing") {
      seated(); a.torso = [0.03 + br * 0.012]; a.arm_l = [-0.55, 0, -0.06]; a.arm_r = [-0.55, 0, 0.06]; a.fore_l = [-0.5]; a.fore_r = [-0.5];
      if (p === "slide") { tilt = -0.38; a.arm_l = [-2.7, 0, -0.35]; a.arm_r = [-2.7, 0, 0.35]; a.fore_l = a.fore_r = [-0.1]; a.shin_l = a.shin_r = [0.35]; this.joy = 0.3; }
      if (p === "swing") { a.arm_l = [-1.1, 0, -0.3]; a.arm_r = [-1.1, 0, 0.3]; a.fore_l = a.fore_r = [-1.2]; this.joy = 0.3; }
      if (p === "eat") { const bite = Math.sin(t * 5) * 0.5 + 0.5; a.arm_r = [-0.95 - bite * 0.35, 0, -0.1]; a.fore_r = [-1.35 - bite * 0.45, 0, -0.35]; a.head = [0.08 - bite * 0.06]; }
    } else if (p === "kneel" || p === "dig") { const d = Math.sin(t * 6); y = -0.2; legs(-1.45, 0.35, 1.75, 1.35); a.torso = [0.42 + (p === "dig" ? d * 0.08 : 0)]; a.arm_l = [-1.05 + d * 0.22, 0, 0.1]; a.arm_r = [-1.05 - d * 0.22, 0, -0.1]; a.fore_l = [-0.5]; a.fore_r = [-0.5]; a.head = [0.15]; }
    else if (p === "stir") { const q = t * 5.5; a.torso = [0.1]; a.arm_r = [-0.95 + Math.sin(q) * 0.14, 0, -0.18 + Math.cos(q) * 0.14]; a.fore_r = [-0.75 + Math.cos(q) * 0.16]; a.arm_l = [-0.75, 0, 0.12]; a.fore_l = [-1.05]; a.head = [0.2]; legs(0, 0); }
    else if (p === "fish") { a.arm_l = [-0.8, 0, 0.32]; a.arm_r = [-0.85, 0, -0.28]; a.fore_l = [-0.75]; a.fore_r = [-0.7 + br * 0.04]; a.torso = [-0.02]; a.head = [0.14]; legs(0.04, -0.06, 0.04, 0.06); }
    else if (p === "carry") { a.arm_l = [-0.75, 0, 0.12]; a.arm_r = [-0.75, 0, -0.12]; a.fore_l = a.fore_r = [-1.05]; this.walk(a, s, c, w, run, true); y = this.bob(c, w); tilt = w * 0.03; }
    else if (p === "dance") { const q = t * 7.5; y = -Math.abs(Math.sin(q)) * 0.05; roll = Math.sin(q) * 0.09; turn = Math.sin(q / 2) * 0.35; legs(-0.3 - Math.sin(q) * 0.3, -0.3 + Math.sin(q) * 0.3, 0.6 + Math.sin(q) * 0.45, 0.6 - Math.sin(q) * 0.45); a.arm_l = [-1.4 + Math.sin(q) * 0.9, 0, -0.5]; a.arm_r = [-1.4 - Math.sin(q) * 0.9, 0, 0.5]; a.fore_l = a.fore_r = [-1.3]; a.head = [0, 0, Math.sin(q) * 0.16]; this.joy = 0.3; }
    else if (p === "cheer") { const q = Math.abs(Math.sin(t * 6.5)); y = q * 0.18; a.arm_l = [-2.75, 0, -0.3 - q * 0.25]; a.arm_r = [-2.75, 0, 0.3 + q * 0.25]; a.fore_l = a.fore_r = [-0.25]; legs(-0.1 - q * 0.25, -0.1 - q * 0.25, 0.15 + q * 0.5, 0.15 + q * 0.5); a.head = [-0.2]; this.joy = 0.3; }
    else if (p === "raise") { a.arm_l = [-2.5 + br * 0.03, 0, -0.42]; a.arm_r = [-2.5 - br * 0.03, 0, 0.42]; a.fore_l = a.fore_r = [-0.2]; a.head = [-0.28]; a.torso = [-0.05]; legs(0.05, -0.08, 0.04, 0.06); }
    else if (p === "hold") { a.arm_l = [-1.15, 0, 0.18]; a.arm_r = [-1.15, 0, -0.18]; a.fore_l = a.fore_r = [-0.75 + br * 0.04]; a.head = [0.05]; legs(0.03, -0.04, 0.04, 0.05); }
    else if (p === "hammer") { const q = Math.max(0, Math.sin(t * 9)); a.arm_r = [-0.9 - q * 1.0, 0, -0.05]; a.fore_r = [-1.1 + q * 0.2]; a.arm_l = [-1.0, 0, 0.2]; a.fore_l = [-0.6]; a.torso = [0.08 + (1 - q) * 0.06]; legs(0.1, -0.12, 0.05, 0.1); }
    else if (p === "wave" || p === "point") { a.arm_r = p === "wave" ? [-0.35, 0, 2.35 + Math.sin(t * 9) * 0.1] : [-1.5, 0, 0.15]; a.fore_r = p === "wave" ? [0, 0, 0.35 + Math.sin(t * 9) * 0.45] : [-0.05]; a.arm_l = [0.03, 0, -0.12]; a.fore_l = [-0.18]; a.torso = [0, 0, -0.04]; a.head = [0, 0, 0.1]; legs(0, 0); if (p === "wave") this.joy = 0.2; }
    else {
      const shift = Math.sin(t * 0.55); a.arm_l = [-s * (0.55 + run * 0.35) * w + 0.02, 0, -0.13 - br * 0.012]; a.arm_r = [s * (0.55 + run * 0.35) * w + 0.02, 0, 0.13 + br * 0.012]; a.fore_l = [-0.16 - w * 0.2 - run * 1.05]; a.fore_r = [-0.16 - w * 0.2 - run * 1.05]; a.torso = [br * 0.012 + run * 0.06, s * 0.1 * w, 0]; a.head = [-run * 0.08, -s * 0.07 * w];
      if (w > 0.05) this.walk(a, s, c, w, run, false); else legs(-0.03 * shift, 0.03 * shift, 0.05 + 0.05 * Math.max(0, shift), 0.05 + 0.05 * Math.max(0, -shift)); y = this.bob(c, w); tilt = w * 0.04 + run * 0.1; roll = w > 0.05 ? s * 0.025 * w : shift * 0.018; if (this.talking > 0 && w < 0.1) { a.arm_r = [-0.5 + Math.sin(t * 3.1) * 0.16, 0, 0.18]; a.fore_r = [-0.95 + Math.sin(t * 4.3) * 0.22, 0, 0]; }
    }
    if (this.gesture && w < 0.1 && !air && p !== "sleep") {
      if (this.gesture === "hand") { a.arm_r = [-2.95, 0, 0.1 + br * 0.03]; a.fore_r = [-0.05]; a.torso = [0, 0, -0.05]; }
      else if (this.gesture === "wave") { a.arm_r = [-0.35, 0, 2.35 + Math.sin(t * 9) * 0.1]; a.fore_r = [0, 0, 0.35 + Math.sin(t * 9) * 0.45]; this.joy = Math.max(this.joy, 0.2); }
      else { const q = Math.abs(Math.sin(t * 9)) * 0.3; a.arm_l = [-1.25, 0, 0.3 - q]; a.arm_r = [-1.25, 0, -0.3 + q]; a.fore_l = a.fore_r = [-0.75]; this.joy = Math.max(this.joy, 0.2); }
    }
    if (p === "sleep") fast = 6;
    const k = 1 - Math.exp(-dt * fast), b = this.b;
    for (const n of ["torso", "arm_l", "arm_r", "fore_l", "fore_r", "leg_l", "leg_r", "shin_l", "shin_r"] as const) { const v = a[n] ?? [0], r = b[n]!.rotation; r.x += (v[0] - r.x) * k; r.y += ((v[1] ?? 0) - r.y) * k; r.z += ((v[2] ?? 0) - r.z) * k; }
    const sc = this.body.scale.x; this.body.position.y += (y * sc - this.body.position.y) * Math.min(1, k * 1.3); this.body.rotation.x += (tilt - this.body.rotation.x) * k; this.body.rotation.z += (roll - this.body.rotation.z) * k; b.hips!.rotation.y += (turn - b.hips!.rotation.y) * k; b.torso!.scale.set(1 + br * 0.006, 1 + br * 0.008, 1 + br * 0.012);
    // eyes lead, the head follows
    this.glanceT -= dt; if (this.glanceT < 0) { this.glanceT = 1.4 + Math.random() * 3; this.glance.set((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.3); }
    let gx = w > 0.1 ? 0 : this.glance.x, gy = w > 0.1 ? 0 : this.glance.y; if (this.watch && p !== "sleep") { const v = b.head!.getWorldPosition(V), dx = this.watch.x - v.x, dz = this.watch.z - v.z, f = Math.atan2(dx, dz) - this.root.rotation.y; gx = THREE.MathUtils.clamp(Math.atan2(Math.sin(f), Math.cos(f)), -1.05, 1.05); gy = THREE.MathUtils.clamp(-Math.atan2(this.watch.y - v.y - 0.15, Math.hypot(dx, dz)), -0.5, 0.5); }
    this.gaze.x += (gx - this.gaze.x) * Math.min(1, dt * 9); this.gaze.y += (gy - this.gaze.y) * Math.min(1, dt * 9); const hd = a.head ?? [0], h = b.head!.rotation, kh = 1 - Math.exp(-dt * 5), nod = this.talking > 0 ? Math.sin(t * 5.3) * 0.045 : 0;
    h.x += (hd[0] + this.gaze.y * 0.7 + br * 0.012 + nod - h.x) * kh; h.y += ((hd[1] ?? 0) + this.gaze.x * 0.72 - h.y) * kh; h.z += ((hd[2] ?? 0) + (w < 0.1 ? Math.sin(t * 0.7) * 0.03 : 0) - h.z) * kh;
    const ex = THREE.MathUtils.clamp(this.gaze.x - h.y, -0.42, 0.42), ey = THREE.MathUtils.clamp(this.gaze.y - h.x, -0.25, 0.25); for (const e of [b.eye_l!, b.eye_r!]) e.rotation.set(ey, ex, 0);
    // face
    this.blink -= dt; if (this.blink < 0) this.blink = 1.8 + Math.random() * 3.6; const happy = this.joy > 0 || this.pose === "cheer", open = p === "sleep" ? 0.55 : this.blink < 0.13 ? 0.5 : happy ? -0.55 : -0.82; this.lid += (open - this.lid) * Math.min(1, dt * 34); b.lid_l!.rotation.x = b.lid_r!.rotation.x = this.lid;
    const talk = this.talking > 0 ? 0.25 + 0.6 * Math.abs(Math.sin(t * 11) * Math.sin(t * 6.7 + 1)) : happy ? 0.95 : p === "eat" ? 0.12 + 0.4 * Math.abs(Math.sin(t * 9)) : 0, m = b.mouth!.scale, on = talk > 0.05; m.y += ((on ? talk : 0.001) - m.y) * Math.min(1, dt * 24); m.x = m.z = on ? 0.82 + 0.18 * (1 - talk) + (happy ? 0.12 : 0) : 0.001; b.smile!.scale.setScalar(on ? 0.001 : 1); b.brow!.position.y += ((happy ? 0.012 : this.talking > 0 ? 0.006 : 0) + EYE[1] - b.brow!.position.y) * Math.min(1, dt * 10);
    b.cape!.rotation.x = 0.04 + w * 0.35 + run * 0.4 + Math.sin(t * 5.5) * 0.04 * (0.3 + w) + (air ? 0.6 : 0);
  }
  private bob(c: number, w: number) { return (Math.abs(c) * 0.03 - 0.015) * w; }
  private walk(a: Aim, s: number, c: number, w: number, run: number, hold: boolean) {
    const st = (0.5 + run * 0.35) * w, up = (0.55 + run * 0.75) * w; a.leg_l = [s * st - run * 0.12]; a.leg_r = [-s * st - run * 0.12]; a.shin_l = [0.08 + Math.max(0, -c) * up + run * 0.15]; a.shin_r = [0.08 + Math.max(0, c) * up + run * 0.15]; if (hold) a.torso = [0, s * 0.05 * w];
  }
}
const V = new THREE.Vector3();

export type PupMood = "follow" | "sit" | "sleep" | "eat" | "roll" | "beg" | "spin" | "shake";
export class Puppy {
  readonly root = new THREE.Group();
  mood: PupMood = "follow"; joy = 0;
  private body = new THREE.Group(); private legs: THREE.Group[] = []; private head = new THREE.Group(); private tail = new THREE.Group(); private ears: THREE.Group[] = []; private t = 0; private c = 0;
  constructor(parts: Parts) {
    const m = softMaterial(), add = (n: string, g: THREE.Object3D) => { for (const p of parts.get(n) ?? []) { if (!p.geo.getAttribute("kind")) p.geo.setAttribute("kind", new THREE.BufferAttribute(new Float32Array(p.geo.getAttribute("position").count).fill(KIND[p.mat] ?? 0), 1)); g.add(new THREE.Mesh(p.geo, m)); } };
    this.root.add(this.body); add("dog_body", this.body); this.head.position.set(0, 0.345, 0.155); add("dog_head", this.head); this.tail.position.set(0, 0.275, -0.15); add("dog_tail", this.tail); this.body.add(this.head, this.tail);
    for (const [n, x] of [["l", -0.095], ["r", 0.095]] as const) { const e = new THREE.Group(); e.position.set(x, 0.125, 0.015); add(`dog_ear_${n}`, e); this.head.add(e); this.ears.push(e); }
    for (const [x, z] of [[-0.058, 0.1], [0.058, 0.1], [-0.058, -0.1], [0.058, -0.1]] as const) { const g = new THREE.Group(); g.position.set(x, 0.18, z); add("dog_leg", g); this.legs.push(g); this.body.add(g); }
  }
  update(dt: number, speed: number) {
    this.c += dt; this.joy = Math.max(0, this.joy - dt); this.t += dt * (speed > 0.15 ? 6 + speed * 4 : 1); const w = Math.min(1, speed / 1.8), k = 1 - Math.exp(-dt * 9), c = this.c, m = speed > 0.2 ? "follow" : this.mood; let rx = 0, rz = 0, ry = 0, y = Math.abs(Math.sin(this.t * 1.0)) * 0.035 * w, hx = -0.05 + Math.sin(c * 0.9) * 0.06, hz = Math.sin(c * 0.6) * 0.16 * (1 - w); const l = [0, 0, 0, 0];
    if (m === "sit") { rx = -0.5; y = -0.045; l[0] = l[1] = 0.5; l[2] = l[3] = -0.95; hx = 0.42; } else if (m === "sleep") { y = -0.12; l[0] = l[1] = -1.35; l[2] = l[3] = -1.35; hx = 0.45; hz = 0.35; } else if (m === "eat") { hx = 0.95 + Math.sin(c * 11) * 0.09; } else if (m === "roll") { rz = Math.PI + Math.sin(c * 5) * 0.35; y = 0.4; for (let i = 0; i < 4; i++) l[i] = Math.sin(c * 9 + i) * 0.5; } else if (m === "beg") { rx = -1.15; y = 0.06; l[0] = l[1] = -0.7 + Math.sin(c * 10) * 0.25; l[2] = l[3] = 0.9; hx = 0.9; } else if (m === "spin") ry = c * 9; else if (m === "shake") { rx = -0.42; y = -0.04; l[0] = -1.3 + Math.sin(c * 8) * 0.25; l[1] = 0.42; l[2] = l[3] = -0.85; hx = 0.35; }
    this.legs.forEach((g, i) => { const swing = Math.sin(this.t + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.75 * w; g.rotation.x += (swing + l[i]! - g.rotation.x) * (w > 0.1 ? 1 : k); }); const B = this.body; B.rotation.x += (rx - B.rotation.x) * k; B.rotation.z += (rz - B.rotation.z) * k; B.rotation.y = m === "spin" ? ry : B.rotation.y * (1 - k); B.position.y += (y - B.position.y) * k; this.head.rotation.x += (hx - this.head.rotation.x) * k; this.head.rotation.z += (hz - this.head.rotation.z) * k;
    this.tail.rotation.z = m === "sleep" ? 0.4 : Math.sin(c * (this.joy > 0 ? 22 : 13)) * (this.joy > 0 ? 0.85 : 0.5); this.ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (0.12 + w * 0.35 * Math.abs(Math.sin(this.t))); });
  }
}
