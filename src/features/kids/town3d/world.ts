import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { AvatarConfig } from "@/features/kids/avatar";
import { Champ, Puppy, floatGeometry, nameOf, readParts, softMaterial, type Pose } from "./champ3d";
import { Play, type Guide, type Hud } from "./play";
import type { TownSave } from "./save";
import type { ClassRoom, TownLink } from "./link";
import { makeGrass } from "./grass";
import { SUN_DIR, makeGround, makeMaterials, makeSky, skyAt, uniforms, type Materials } from "./look";
import { roomLook, surfaces, type RoomLook } from "./film";
import { Sound } from "./sound";
import { hush } from "./voice";
import { QUALITY, learnSlower, type Quality } from "./quality";
import { ACTIONS, DOORS, FRIENDS, WALLS, STAGES, friendLine, placeLabel, type DayKey, type OverlayKind, type PlaceId, type StageId } from "./life";

// Champ Town at run time. Geometry comes from Blender (tools/town); this file
// walks a Champ around in it. All of a kid's town life (garden, wall colour,
// today's list) stays on their own device.

type Solid = [x: number, z: number, hx: number, hz: number, ry: number, top: number];
export type Spot = { id: string; x: number; y: number; z: number; ry: number; r: number; label?: string; only?: "faith" | "plain"; tv?: number[]; board?: number[]; hoop?: number[]; track?: number[] };
/** How high a street lamp's bulb is. */
const LAMP = 3;
type Area = { solids: Solid[]; spots: Spot[]; inst?: Record<string, number[][]>; path?: number[][]; marks?: Record<string, number[]>; more?: Record<string, number[]>; size?: number[]; light?: [number[], number[]] };
type Data = Record<string, Area>;

export type TownState = { phase: "loading" | "ready" | "failed"; progress: number; place: PlaceId | StageId | null; action: string | null; busy: boolean; seated: boolean; /** An activity from play.ts is in charge. */ playing: boolean; /** Walking about freely inside a story. */ roaming: boolean };
export type TownOptions = {
  /** Whose pictures to look for on this device. */ owner: string; name: string; avatar: AvatarConfig; faith: boolean; /** No church or club. */ home: boolean; /** Not the live site: lessons nobody has checked yet may show. */ preview: boolean; link: TownLink; /** A model to turn in your hand: nobody walks, the camera circles the town. */ model?: boolean; onRoom: (r: ClassRoom | null) => void; tour: boolean; points: number; level: string; muted: boolean; calm: boolean;
  quality: Quality; onState: (s: TownState) => void; onToast: (text: string) => void; onRoute: (path: string) => void; onOverlay: (k: OverlayKind) => void; onDid: (k: DayKey) => void;
  save: TownSave; onSave: (s: TownSave) => void; onHud: (h: Hud | null) => void; onGuide: (g: Guide) => void; onCoins: (n: number) => void;
};
type Scene = { scene: THREE.Scene; look?: RoomLook; solids: Solid[]; spots: Spot[]; bounds: [number, number, number] | null; paint?: THREE.Color; light?: { day: number[]; night: number[]; w: number; d: number; hemi: THREE.HemisphereLight; key: THREE.DirectionalLight } };
type Friend = { champ: Champ; name: string; at: number; dir: number; wait: number; el: HTMLElement; said: number; line: number };

const R = 0.3, EYE = 1.05, store = {
  get<T>(k: string, d: T): T { try { const v = localStorage.getItem(`cz-town-${k}`); return v ? (JSON.parse(v) as T) : d; } catch { return d; } },
  set(k: string, v: unknown) { try { localStorage.setItem(`cz-town-${k}`, JSON.stringify(v)); } catch { /* private mode */ } },
};
const LAST = "cz-town-last";

export class Town {
  renderer: THREE.WebGLRenderer;
  camera = new THREE.PerspectiveCamera(58, 1, 0.55, 260);
  labels: HTMLElement; /** Name tags that show indoors too. */ names: HTMLElement;
  data!: Data;
  mats: Materials = makeMaterials();
  sky = makeSky();
  hemi = new THREE.HemisphereLight("#dcebff", "#9fbf7a", 1.7);
  sun = new THREE.DirectionalLight("#fff0d2", 2.3);
  fog = new THREE.Fog("#cfeaff", 42, 125);
  outside!: Scene;
  rooms = new Map<PlaceId | StageId, Scene>();
  here!: Scene;
  place: PlaceId | StageId | null = null;
  loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  parts!: ReturnType<typeof readParts>; farParts!: ReturnType<typeof readParts>;
  me!: Champ;
  pup: Puppy | null = null;
  pupV = 0;
  friends: Friend[] = [];
  blobs: { mesh: THREE.Mesh; of: THREE.Object3D }[] = [];
  readonly sound: Sound;
  play!: Play;

  pos = new THREE.Vector3(0, 0, 59.6); vel = new THREE.Vector3(); vy = 0; grounded = true; face = Math.PI;
  yaw = Math.PI; pitch = 0.04; dist = 5.2; camNow = 5.2; look = 0;
  stick = new THREE.Vector2(); keys = new Set<string>(); route: THREE.Vector2[] = []; then: Spot | null = null; stuck = 0;
  near: Spot | null = null; seat: { spot: Spot; from: THREE.Vector3; until?: number } | null = null; ride: { step: (dt: number) => boolean } | null = null;
  timers: { at: number; fn: () => void }[] = []; clock = 0; raf = 0; last = 0; slow = 0; ratio = 1; dead = false; stepT = 0; busy = false;
  hourShift = 0; state: TownState = { phase: "loading", progress: 0, place: null, action: null, busy: false, seated: false, playing: false, roaming: false };

  swings: { pivot: THREE.Group; amp: number; t: number }[] = []; ducks: { o: THREE.Object3D; a: number; r: number; call: number }[] = []; ball!: THREE.Object3D; ballV = new THREE.Vector3(); goals = 0;
  drift: { o: THREE.Object3D; v: number; bob: number }[] = []; far: { mesh: THREE.InstancedMesh; reach: number }[] = []; pools!: THREE.InstancedMesh; halo!: THREE.Points; bits!: THREE.InstancedMesh; bit: { p: THREE.Vector3; v: THREE.Vector3; life: number; s: number; g: number }[] = []; bitN = 0;
  marker!: THREE.Mesh; spin: { o: THREE.Object3D; v: number }[] = []; tv: { ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture } | null = null; prop: THREE.Object3D | null = null;
  doorEls: { el: HTMLButtonElement; spot: Spot }[] = []; ro: ResizeObserver; off: (() => void)[] = []; hopOff = false;

  q: (typeof QUALITY)[Quality];
  /** Fewest pixels per point it may drop to. */
  least = 0.8;

  constructor(public host: HTMLElement, public o: TownOptions) {
    this.q = QUALITY[o.quality]; this.fog.near = this.q.fog[0]; this.fog.far = this.q.fog[1];
    this.renderer = new THREE.WebGLRenderer({ antialias: this.q.smooth || !!o.model, powerPreference: "high-performance" });
    // The model is a showpiece seen whole, so it is always drawn sharp and smooth. iPhones report 4 cores and so get the light town, but not a jagged one.
    this.ratio = Math.min(window.devicePixelRatio || 1, o.model ? 2 : this.q.ratio); if (o.model) this.least = Math.min(this.ratio, this.q.lite ? 1 : 1.25);
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.toneMapping = THREE.CustomToneMapping; this.renderer.toneMappingExposure = 1.3;
    const c = this.renderer.domElement; c.setAttribute("aria-label", "Champ Town in 3D. Use the Places button to go anywhere without walking."); c.setAttribute("role", "img"); c.style.cssText = "display:block;width:100%;height:100%;touch-action:none;outline:none";
    if (o.model) { c.style.touchAction = "pan-y"; c.style.cursor = "grab"; c.tabIndex = 0; c.setAttribute("aria-label", "Champ Town in 3D. Drag, or use the arrow keys, to spin it."); }
    host.appendChild(c);
    this.labels = document.createElement("div"); this.labels.className = "pointer-events-none absolute inset-0 overflow-hidden"; host.appendChild(this.labels); this.names = document.createElement("div"); this.names.className = this.labels.className; host.appendChild(this.names);
    this.sound = new Sound(o.muted); this.hourShift = 0; uniforms.uWind.value = o.calm ? 0.25 : 1;
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); this.listen(c); this.resize();
    void this.start().catch((e: unknown) => { if (!this.dead) { console.error("town", e); this.set({ phase: "failed" }); } });
  }

  // ---------------------------------------------------------------- loading
  set(p: Partial<TownState>) { const n = { ...this.state, ...p }; if (JSON.stringify(n) !== JSON.stringify(this.state)) { this.state = n; this.o.onState(n); } }
  async start() {
    let done = 0; const tick = <T,>(p: Promise<T>) => p.then((v) => { this.set({ progress: ++done / 4 }); return v; });
    const small = window.innerWidth * this.ratio < 1500 || this.q.lite;
    const [data, town, champ, ground, skin, few] = await Promise.all([
      tick(fetch("/town/town.json").then((r) => { if (!r.ok) throw new Error(`town.json ${r.status}`); return r.json() as Promise<Data>; })),
      tick(this.loader.loadAsync(`/town/town${this.q.lite ? "-lite" : ""}.glb`)), tick(this.loader.loadAsync(`/town/champ${this.q.lite ? "-lite" : ""}.glb`)),
      tick(new THREE.TextureLoader().loadAsync(`/town/ground${small ? "-small" : ""}.webp`)), surfaces(Math.min(8, this.renderer.capabilities.getMaxAnisotropy()), small),
      this.q.lite ? null : this.loader.loadAsync("/town/champ-lite.glb"),
    ]);
    if (this.dead) return;
    uniforms.uSkin.value = skin; this.data = data; this.parts = readParts(champ.scene); this.farParts = few ? readParts(few.scene) : this.parts;
    ground.colorSpace = THREE.SRGBColorSpace; ground.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.buildOutside(town.scene, ground);
    this.me = new Champ(this.parts, this.o.avatar); this.blob(this.me.root, 0.42);
    let back: { place: PlaceId | null; x: number; z: number; yaw: number } | null = null;
    try { back = JSON.parse(sessionStorage.getItem(LAST) ?? "null"); } catch { /* ignore */ }
    this.play = new Play(this, this.o.save, { hud: this.o.onHud, save: this.o.onSave, guide: this.o.onGuide, coins: this.o.onCoins }); await this.play.start(); if (this.dead) return; if (this.play.save.intro === 0) back = null;
    this.show(null); if (this.o.model) { this.labels.remove(); this.names.remove(); const d = this.outside.spots.find((q) => q.id === "fountain"); if (d) this.standAt(d); }
    if (this.o.model) { /* the camera is already outside */ } else if (back) { if (back.place) await this.show(back.place); this.pos.set(back.x, 0, back.z); this.yaw = back.yaw; this.face = back.yaw; }
    else if (this.play.save.intro > 0) {
      // every visit begins at home, with the puppy; if the house will not load, begin at its door
      try { await this.show("home"); this.pos.set(0, 0, this.here.bounds![1] - 3.4); this.turn(Math.PI); } catch { const d = this.outside.spots.find((s) => s.id === "door:home"); if (d) this.standAt(d); }
      if (this.dead) return;
    }
    this.set({ phase: "ready", place: this.place }); if (!back && this.place === "home") { this.o.onToast(this.play.greeting()); this.play.arrive("home"); }
    this.last = performance.now(); this.raf = requestAnimationFrame(this.frame);
  }
  buildOutside(root: THREE.Object3D, ground: THREE.Texture) {
    const scene = new THREE.Scene(), t = this.data.town!, keep = this.o.faith ? "plain" : "faith"; scene.fog = this.fog;
    scene.add(this.sky.mesh, this.hemi, this.sun); this.sun.position.copy(SUN_DIR).multiplyScalar(60);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(72, 120).rotateX(-Math.PI / 2), makeGround(ground)); floor.position.set(0, 0, 2);
    const field = new THREE.Mesh(new THREE.CircleGeometry(190, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#83b649" })); field.position.y = -0.03; scene.add(floor, field);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, h = new THREE.Mesh(new THREE.SphereGeometry(26 + (i % 4) * 6, 18, 10), new THREE.MeshLambertMaterial({ color: ["#7aae4c", "#8bbb58", "#6fa24f"][i % 3] })); h.position.set(Math.sin(a) * 108, -14, Math.cos(a) * 122); h.scale.y = 0.75; scene.add(h); }
    root.updateMatrixWorld(true);
    const loose = new Map<string, { mat: string; geo: THREE.BufferGeometry }[]>(), all: THREE.Mesh[] = [];
    root.traverse((m) => { if ((m as THREE.Mesh).isMesh) all.push(m as THREE.Mesh); });
    for (const m of all) {
      const [grp, mat] = nameOf(m).split("__") as [string, keyof Materials];
      if (/^(proto|move)_/.test(grp)) { loose.set(grp, [...(loose.get(grp) ?? []), { mat, geo: floatGeometry(m) }]); continue; }
      if (grp === keep) continue;
      m.material = this.mats[mat] ?? this.mats.solid; const w = m.matrixWorld.clone(); scene.add(m); w.decompose(m.position, m.quaternion, m.scale); m.updateMatrix(); m.matrixAutoUpdate = false; if (mat === "solid" || mat === "leaf") m.castShadow = m.receiveShadow = this.q.shade > 0;
    }
    if (this.q.grass) { this.grass = makeGrass(ground, this.q.grass, this.q.grass > 4000 ? 13 : 10, t.marks!.pitch as [number, number, number, number]); scene.add(this.grass.mesh); }
    if (this.q.shade) { const c = this.sun.shadow.camera; this.sun.castShadow = true; this.sun.shadow.mapSize.set(this.q.shade, this.q.shade); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.06; c.left = c.bottom = -30; c.right = c.top = 30; c.near = 10; c.far = 130; scene.add(this.sun.target); this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap; this.renderer.shadowMap.autoUpdate = false; }
    this.plantOut(scene, t, loose);
    const one = (n: string) => { const g = new THREE.Group(); for (const p of loose.get(`move_${n}`) ?? []) g.add(new THREE.Mesh(p.geo, this.mats.solid)); return g; };
    for (const s of t.spots.filter((q) => q.id === "swing")) { const g = one("swing"); g.position.set(s.x, 3, s.z); g.rotation.y = s.ry; scene.add(g); this.swings.push({ pivot: g, amp: 0.05, t: Math.random() * 6 }); }
    const [px, pz, prx, prz] = t.marks!.pond as [number, number, number, number];
    for (let i = 0; i < 5; i++) { const d = one("duck"); d.position.set(px, 0.14, pz); scene.add(d); this.ducks.push({ o: d, a: i * 1.3, r: 0.35 + i * 0.12, call: 0 }); }
    this.marks = { pond: [px, pz, prx, prz], pitch: t.marks!.pitch as [number, number, number, number] };
    this.ball = one("ball"); this.ball.position.set(this.marks.pitch[0], 0.24, this.marks.pitch[1]); scene.add(this.ball); this.blob(this.ball, 0.26, scene);
    for (let i = 0; i < (this.o.model ? 0 : 9); i++) { const c = one("cloud"); c.position.set(-90 + ((i * 47) % 180), 30 + (i % 4) * 5, -80 + ((i * 61) % 150)); c.scale.setScalar(1.3 + (i % 3) * 0.6); c.traverse((q) => { if ((q as THREE.Mesh).isMesh) (q as THREE.Mesh).material = CLOUD; }); scene.add(c); this.drift.push({ o: c, v: 0.5 + (i % 3) * 0.3, bob: 0 }); }
    for (const [x, y, z, v] of [[-14, 15, -34, 0.35], [22, 21, 6, -0.28]] as const) { const b = one("balloon"); b.position.set(x, y, z); b.scale.setScalar(0.9); scene.add(b); this.drift.push({ o: b, v, bob: 1.2 }); }
    // pools of lamplight, soft shadows, confetti, tap marker
    const soft = softDisc(), lamps = t.inst!.lamp!;
    this.pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: soft, color: "#ffb45a", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false }), lamps.length); lamps.forEach((l, i) => this.pools.setMatrixAt(i, new THREE.Matrix4().makeTranslation(l[0]!, 0.05, l[2]!))); scene.add(this.pools);
    const bulbs = new THREE.BufferGeometry(); bulbs.setAttribute("position", new THREE.Float32BufferAttribute(lamps.flatMap((l) => [l[0]!, LAMP * (l[4] ?? 1), l[2]!]), 3)); this.halo = new THREE.Points(bulbs, new THREE.PointsMaterial({ map: soft, color: "#ffb861", size: 4.4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false })); scene.add(this.halo);
    this.bits = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.05, 2), new THREE.MeshBasicMaterial(), 120); this.bits.frustumCulled = false; for (let i = 0; i < 120; i++) { this.bits.setMatrixAt(i, ZERO); this.bits.setColorAt(i, new THREE.Color("#fff")); this.bit.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, s: 1, g: 9 }); } scene.add(this.bits);
    this.marker = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.4, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#F2B33D", transparent: true, depthWrite: false })); this.marker.visible = false; scene.add(this.marker);
    this.pup = new Puppy(this.parts); this.pup.root.position.set(this.pos.x + 1.2, 0, this.pos.z + 0.6); scene.add(this.pup.root); this.blob(this.pup.root, 0.3, scene);
    this.spare = one;
    const live = t.spots.filter((s) => !s.only || s.only !== keep);
    this.outside = { scene, solids: [...t.solids], spots: live, bounds: null };
    FRIENDS.slice(0, this.q.friends).forEach((f, i, all) => {
      const c = new Champ(this.parts, f.avatar, this.farParts), el = document.createElement("div"); el.className = "absolute left-0 top-0 hidden w-max max-w-[190px] rounded-2xl border-2 border-ink bg-[#FFFDF7] px-3 py-1.5 text-[13px] font-extrabold leading-snug text-ink shadow-[0_3px_0_var(--ink)]"; this.labels.appendChild(el);
      scene.add(c.root); this.blob(c.root, 0.42, scene); this.friends.push({ champ: c, name: f.name, at: Math.floor(((i + 0.5) / all.length) * (t.path!.length - 1)), dir: i % 2 ? 1 : -1, wait: 0, el, said: 0, line: i });
      const p = t.path![this.friends[i]!.at]!; c.root.position.set(p[0]! + 0.9, 0, p[1]!);
    });
    for (const s of live.filter((q) => q.id.startsWith("door:"))) {
      const el = document.createElement("button"); el.type = "button"; el.tabIndex = -1; el.textContent = placeLabel(s.id.slice(5) as PlaceId, this.o.faith); el.className = "pointer-events-auto absolute left-0 top-0 hidden whitespace-nowrap rounded-full border-2 border-ink bg-[#FFFDF7] px-3 py-1 text-[13px] font-black text-ink shadow-[0_3px_0_var(--ink)] active:translate-y-px";
      el.onclick = () => { this.sound.unlock(); this.goTo(s); }; this.labels.appendChild(el); this.doorEls.push({ el, spot: s });
    }
  }
  grass: ReturnType<typeof makeGrass> | null = null; shadeAt = new THREE.Vector2(1e9, 0);
  marks!: { pond: [number, number, number, number]; pitch: [number, number, number, number] };
  /** Trees, flowers and fences: one draw per kind per patch of town, so what is behind you costs nothing. */
  plantOut(scene: THREE.Scene, t: Area, loose: Map<string, { mat: string; geo: THREE.BufferGeometry }[]>) {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), CELL = 30;
    for (const [kind, list] of Object.entries(t.inst!)) {
      const parts = loose.get(`proto_${kind}`) ?? [], cells = new Map<string, number[][]>(), light = /flower|grass|rock/.test(kind);
      for (const i of list) { const k = `${Math.floor(i[0]! / CELL)},${Math.floor(i[2]! / CELL)}`; cells.set(k, [...(cells.get(k) ?? []), i]); }
      const body = parts.filter((p) => p.mat !== "glow").map((p) => p.geo), glow = parts.filter((p) => p.mat === "glow").map((p) => p.geo);
      for (const [geos, mat] of [[body, /lamp|rock|fence/.test(kind) ? this.mats.solid : this.mats.leaf], [glow, this.mats.glow]] as const) {
        if (!geos.length) continue; const geo = geos.length > 1 ? mergeGeometries(geos)! : geos[0]!; if (/tree|blossom|bush/.test(kind) && geos === body) roundOff(geo, kind === "bush" ? 0 : 2.1);
        for (const items of cells.values()) {
          const im = new THREE.InstancedMesh(geo, mat, items.length);
          items.forEach((i, n) => im.setMatrixAt(n, m4.compose(new THREE.Vector3(i[0], i[1], i[2]), q.setFromAxisAngle(up, i[3]!), new THREE.Vector3(i[4], i[4], i[4]))));
          im.computeBoundingSphere(); im.castShadow = im.receiveShadow = this.q.shade > 0 && !light; scene.add(im); this.far.push({ mesh: im, reach: light ? this.q.small : this.q.fog[1] });
        }
      }
    }
  }
  blob(of: THREE.Object3D, r: number, scene?: THREE.Scene) { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.6, r * 2.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDisc(), color: "#0b1a12", transparent: true, opacity: 0.42, depthWrite: false })); m.renderOrder = 1; (scene ?? (of.userData.free = true, null))?.add(m); this.blobs.push({ mesh: m, of }); }
  unblob(of: THREE.Object3D) { this.blobs = this.blobs.filter((b) => { if (b.of !== of) return true; b.mesh.removeFromParent(); b.mesh.geometry.dispose(); (b.mesh.material as THREE.Material).dispose(); return false; }); }
  async room(id: PlaceId | StageId): Promise<Scene> {
    const got = this.rooms.get(id); if (got) return got;
    const small = this.q.lite || window.innerWidth * this.ratio < 1100, a = this.data[id]!, scene = new THREE.Scene(), hide = this.o.faith ? "plain" : "faith";
    const [gltf, look] = await Promise.all([this.loader.loadAsync(`/town/${id}.glb`), roomLook(id, this.renderer, small, WALLS[store.get("wall", 0) % WALLS.length]!)]);
    scene.background = new THREE.Color("#0B1026"); const hemi = new THREE.HemisphereLight("#fff6e8", "#c89a70", 1.6), key = new THREE.DirectionalLight("#fff3dc", 1.4); key.position.set(-3, 7, 4); scene.add(hemi, key);
    const ms: THREE.Mesh[] = []; gltf.scene.traverse((m) => { if ((m as THREE.Mesh).isMesh) ms.push(m as THREE.Mesh); }); gltf.scene.updateMatrixWorld(true);
    for (const m of ms) {
      const [grp, mat] = nameOf(m).split("__") as [string, string]; if (grp === hide) continue;
      m.material = grp === "sky" ? look.sky : mat === "glow" ? look.glow : grp === "paint" ? look.paint : look.solid;
      m.matrixWorld.decompose(m.position, m.quaternion, m.scale); m.name = `set:${grp}`; scene.add(m);
    }
    const [w, d, h] = a.size as [number, number, number];
    const s: Scene = { scene, look, solids: [...a.solids], spots: a.spots.filter((q) => q.only !== hide), bounds: [w / 2, d / 2, h], paint: look.paint.uniforms.uTint!.value as THREE.Color, light: { day: a.light![0], night: a.light![1], w, d, hemi, key } };
    if (id === "profile") this.fillCard(scene, a.spots.find((q) => q.id === "card")!);
    const tv = a.spots.find((q) => q.tv);
    if (tv) { const cv = document.createElement("canvas"); cv.width = 256; cv.height = 146; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const [x, y, z, ry, tw] = tv.tv!, p = new THREE.Mesh(new THREE.PlaneGeometry(tw, tw * 0.57), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); p.position.set(x, y, z); p.rotation.y = ry; p.visible = false; scene.add(p); this.tv = { ctx: cv.getContext("2d")!, tex }; p.name = "tv"; }
    if (id === "home") await this.play.dress(s); this.rooms.set(id, s); return s;
  }
  /** Characters stand in the room's own light: sunny by the window, warm by the lamp. */
  lightMe(l: NonNullable<Scene["light"]>, dt: number) {
    const n = Math.round(Math.sqrt(l.day.length / 3)), i = THREE.MathUtils.clamp(Math.floor((this.pos.x / l.w + 0.5) * n), 0, n - 1), j = THREE.MathUtils.clamp(Math.floor((this.pos.z / l.d + 0.5) * n), 0, n - 1), k = (j * n + i) * 3, t = uniforms.uNight.value, f = Math.min(1, dt * 5);
    const v = (c: number) => Math.min(2.6, l.day[k + c]! * (1 - t) + l.night[k + c]! * t); const r = v(0), g = v(1), b = v(2), m = Math.max(r, g, b, 0.05), c = new THREE.Color(r / m, g / m, b / m);
    l.hemi.color.lerp(c, f); l.hemi.groundColor.lerp(c.clone().multiply(new THREE.Color("#d0905c")), f); l.hemi.intensity += (0.7 + m * 1.35 - l.hemi.intensity) * f; l.key.color.lerp(c, f); l.key.intensity += (0.35 + m * 1.3 - l.key.intensity) * f;
  }
  /** The giant Champ Card in the museum shows the kid's own Champ. */
  fillCard(scene: THREE.Scene, s: Spot) {
    const cv = document.createElement("canvas"); cv.width = 420; cv.height = 600; const c = cv.getContext("2d")!; const g = c.createLinearGradient(0, 0, 420, 600); g.addColorStop(0, "#2F5BFF"); g.addColorStop(1, "#1A2C80"); c.fillStyle = g; c.fillRect(0, 0, 420, 600);
    c.fillStyle = "rgba(255,255,255,.08)"; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(210, 330); c.arc(210, 330, 520, (i * Math.PI * 2) / 9, (i * Math.PI * 2) / 9 + 0.35); c.fill(); }
    const font = getComputedStyle(document.documentElement).getPropertyValue("--font-archivo") || "sans-serif"; c.textAlign = "center"; c.fillStyle = "#F2B33D"; c.font = `italic 900 30px ${font}`; c.fillText(this.o.level.toUpperCase(), 210, 52);
    c.fillStyle = "#FFF8EC"; let size = 74; do { c.font = `italic 900 ${size}px ${font}`; size -= 4; } while (c.measureText(this.o.name.toUpperCase()).width > 370 && size > 24); c.fillText(this.o.name.toUpperCase(), 210, 122); c.fillStyle = "#F2B33D"; c.font = `900 32px ${font}`; c.fillText(`${this.o.points} CHAMP POINTS`, 210, 568);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 3), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); m.position.set(s.x, s.y, s.z); scene.add(m);
    const star = new Champ(this.parts, this.o.avatar); star.root.position.set(s.x, 0.55, s.z + 0.3); star.root.scale.setScalar(1.05); star.setPose("wave"); scene.add(star.root); this.statues.push({ champ: star, scene });
  }
  statues: { champ: Champ; scene: THREE.Scene }[] = [];

  // ---------------------------------------------------------------- input
  listen(c: HTMLCanvasElement) {
    const on = <K extends keyof WindowEventMap>(t: EventTarget, k: K, f: (e: WindowEventMap[K]) => void, o?: AddEventListenerOptions) => { t.addEventListener(k, f as EventListener, o); this.off.push(() => t.removeEventListener(k, f as EventListener)); };
    const ptr = new Map<number, { x: number; y: number; x0: number; y0: number; t: number }>(); let pinch = 0;
    on(c, "pointerdown", (e) => { this.sound.unlock(); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }); c.setPointerCapture(e.pointerId); pinch = 0; if (this.play?.locked) this.play.tap(this.rayAt(e.clientX, e.clientY)); });
    on(c, "pointermove", (e) => {
      const p = ptr.get(e.pointerId); if (this.play?.locked) { if (p) { p.x = e.clientX; p.y = e.clientY; this.play.drag(this.rayAt(e.clientX, e.clientY)); } return; } if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (ptr.size === 2) { const [a, b] = [...ptr.values()] as [typeof p, typeof p], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) this.zoom((pinch - d) * 0.02); pinch = d; return; }
      if (Math.hypot(p.x - p.x0, p.y - p.y0) < 7) return; if (this.o.model) return this.turnModel(dx, dy); this.yaw -= dx * 0.0065; this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.004, -0.12, 1.15); this.look = this.clock;
    });
    const up = (e: PointerEvent) => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (p && !this.play?.locked && e.type === "pointerup" && ptr.size === 0 && performance.now() - p.t < 350 && Math.hypot(p.x - p.x0, p.y - p.y0) < 9) this.tap(e.clientX, e.clientY); };
    on(c, "pointerup", up); on(c, "pointercancel", up); on(c, "wheel", (e) => { if (this.o.model && !e.ctrlKey) return; e.preventDefault(); this.zoom(e.deltaY * (this.o.model ? 0.05 : 0.004)); }, { passive: false });
    on(window, "keydown", (e) => {
      if (this.o.model) { const t = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key]; if (t && e.target === c) { this.turnModel(t[0]!, t[1]!); e.preventDefault(); } return; }
      if ((e.target as HTMLElement).closest?.("input,textarea,dialog,[role=dialog]") || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(k)) { this.keys.add(k); e.preventDefault(); this.sound.unlock(); }
      else if (e.target !== document.body && (e.target as HTMLElement).tagName === "BUTTON") return;
      else if (k === " ") { e.preventDefault(); this.jump(); } else if (k === "e" || k === "enter") this.use();
    });
    on(window, "keyup", (e) => this.keys.delete(e.key.toLowerCase())); on(window, "blur", () => this.keys.clear());
    const vis = () => { if (document.hidden) { cancelAnimationFrame(this.raf); this.raf = 0; this.sound.rest(); hush(); } else if (this.sound.wake(), !this.raf && this.state.phase === "ready" && !this.dead) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); } }; document.addEventListener("visibilitychange", vis); this.off.push(() => document.removeEventListener("visibilitychange", vis));
    c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (!this.dead) this.set({ phase: "failed" }); });
  }
  /** The model's camera: where it is round the town, how high, how far, and the spin left over from a flick. */
  orbit = { a: 0.55, h: 0.5, d: 66, spin: 0, rest: 0 };
  circle(dt: number) {
    const o = this.orbit; o.rest = Math.max(0, o.rest - dt); o.a += (o.spin + (o.rest || this.o.calm ? 0 : 0.09)) * dt; o.spin *= Math.exp(-dt * 2.4); const tall = this.camera.aspect < 1 ? Math.min(1.7, 1 / this.camera.aspect) : 1, d = o.d * tall, c = Math.cos(o.h);
    this.camera.position.set(Math.sin(o.a) * c * d, Math.sin(o.h) * d, Math.cos(o.a) * c * d); if (this.camera.view?.enabled) this.camera.clearViewOffset(); this.camera.lookAt(0, 1.5, 2); this.camera.updateMatrixWorld(); this.fog.near = d + 40; this.fog.far = d + 190; if (this.camera.far < d + 260) { this.camera.far = d + 260; this.camera.updateProjectionMatrix(); }
  }
  turnModel(dx: number, dy: number) { const o = this.orbit; o.a -= dx * 0.006; o.spin = THREE.MathUtils.clamp(-dx * 0.09, -2.5, 2.5); o.h = THREE.MathUtils.clamp(o.h + dy * 0.004, 0.16, 1.3); o.rest = 4; }
  zoom(d: number) { if (this.o.model) { this.orbit.d = THREE.MathUtils.clamp(this.orbit.d * (1 + d * 0.06), 24, 96); this.orbit.rest = 4; return; } this.dist = THREE.MathUtils.clamp(this.dist + d, 2.2, 9); }
  setStick(x: number, y: number) { this.stick.set(x, y); }
  jump() { this.sound.unlock(); if (this.busy || this.play.locked || this.ride) return; if (this.seat) return this.stand(); if (this.grounded) { this.vy = 5.6; this.grounded = false; this.sound.play("pop"); } }
  rayAt(cx: number, cy: number) { const r = this.renderer.domElement.getBoundingClientRect(), q = new THREE.Raycaster(); q.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2), this.camera); return q.ray; }
  tap(cx: number, cy: number) {
    if (this.o.model || this.busy || this.state.phase !== "ready") return; const r = this.renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2), this.camera); const o = ray.ray.origin, d = ray.ray.direction; let hit: THREE.Vector3 | null = null;
    for (let t = 0.6; t < 60; t += 0.12) { const p = o.clone().addScaledVector(d, t); if (p.y <= 0) { hit = p; break; } if (t > this.camNow * 0.8 && this.here.solids.some((s) => p.y < Math.min(s[5], 4) && s[5] > 0.3 && inside(s, p.x, p.z, 0))) { hit = p; break; } }
    if (!hit) return; const spot = this.here.spots.filter((s) => s.id !== "card").map((s) => ({ s, d: Math.hypot(s.x - hit.x, s.z - hit.z) })).filter((q) => q.d < Math.min(1.5, q.s.r + 0.3)).sort((a, b) => a.d - b.d)[0]?.s;
    if (spot) this.goTo(spot); else this.walkTo(hit.x, hit.z, null);
  }
  /** Walk to something and use it on arrival. */
  goTo(s: Spot) { if (this.near === s && Math.hypot(s.x - this.pos.x, s.z - this.pos.z) < s.r) { this.near = s; this.use(); return; } this.walkTo(s.x, s.z, s); }
  walkTo(x: number, z: number, then: Spot | null) {
    if (this.seat) this.stand(); const r = this.findPath(x, z); if (!r.length) return; this.route = r; this.then = then; this.stuck = 0; const e = r[r.length - 1]!; this.marker.position.set(e.x, 0.06, e.y); this.marker.visible = true; if (this.marker.parent !== this.here.scene) this.here.scene.add(this.marker);
  }
  findPath(gx: number, gz: number): THREE.Vector2[] {
    const b = this.here.bounds, C = b ? 0.35 : 0.6, x0 = b ? -b[0] : -33, z0 = b ? -b[1] : -53.4, W = Math.ceil((b ? b[0] * 2 : 66) / C), H = Math.ceil((b ? b[1] * 2 : 112) / C), cost = new Uint8Array(W * H).fill(1);
    for (const s of this.here.solids) {
      if (s[5] <= 0.3) continue; const e = R + 0.08, c = Math.abs(Math.cos(s[4])), q = Math.abs(Math.sin(s[4])), ex = s[2] * c + s[3] * q + e, ez = s[2] * q + s[3] * c + e;
      for (let j = Math.max(0, Math.floor((s[1] - ez - z0) / C)); j <= Math.min(H - 1, Math.ceil((s[1] + ez - z0) / C)); j++) for (let i = Math.max(0, Math.floor((s[0] - ex - x0) / C)); i <= Math.min(W - 1, Math.ceil((s[0] + ex - x0) / C)); i++) if (inside(s, x0 + (i + 0.5) * C, z0 + (j + 0.5) * C, e)) { const k = j * W + i; cost[k] = Math.max(cost[k]!, s[5] > 0.95 ? 255 : 9); }
    }
    const cell = (x: number, z: number) => [THREE.MathUtils.clamp(Math.floor((x - x0) / C), 0, W - 1), THREE.MathUtils.clamp(Math.floor((z - z0) / C), 0, H - 1)] as const;
    const free = (i: number, j: number) => { for (let r = 0; r < 14; r++) { let best = -1, bd = 1e9; for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) { if (Math.max(Math.abs(a), Math.abs(c)) !== r) continue; const x = i + a, y = j + c; if (x < 0 || y < 0 || x >= W || y >= H || cost[y * W + x]! > 100) continue; const d = a * a + c * c + cost[y * W + x]!; if (d < bd) { bd = d; best = y * W + x; } } if (best >= 0) return best; } return -1; };
    const S = free(...cell(this.pos.x, this.pos.z)), G = free(...cell(gx, gz)); if (S < 0 || G < 0) return [];
    const dist = new Float32Array(W * H).fill(1e9), from = new Int32Array(W * H).fill(-1), heap: [number, number][] = [[0, S]]; dist[S] = 0; const gi = G % W, gj = Math.floor(G / W);
    const push = (v: [number, number]) => { heap.push(v); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p]![0] <= heap[i]![0]) break; [heap[p], heap[i]] = [heap[i]!, heap[p]!]; i = p; } };
    const pop = () => { const t = heap[0]!, l = heap.pop()!; if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c]![0] < heap[m]![0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i]!, heap[m]!]; i = m; } } return t; };
    while (heap.length) {
      const [, n] = pop(); if (n === G) break; const i = n % W, j = Math.floor(n / W);
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) { const x = i + a, y = j + c, m = y * W + x; if (x < 0 || y < 0 || x >= W || y >= H || cost[m]! > 100 || (a && c && (cost[j * W + x]! > 100 || cost[y * W + i]! > 100))) continue; const d = dist[n]! + cost[m]! * (a && c ? 1.414 : 1); if (d < dist[m]!) { dist[m] = d; from[m] = n; push([d + Math.hypot(x - gi, y - gj), m]); } }
    }
    if (dist[G]! > 1e8) return []; const out: THREE.Vector2[] = []; for (let n = G; n >= 0 && n !== S; n = from[n]!) out.push(new THREE.Vector2(x0 + ((n % W) + 0.5) * C, z0 + (Math.floor(n / W) + 0.5) * C)); out.reverse();
    // cut the corners that do not need cutting round
    const clear = (a: THREE.Vector2, z: THREE.Vector2) => { const n = Math.ceil(a.distanceTo(z) / (C * 0.5)); for (let i = 1; i < n; i++) { const [x, y] = cell(a.x + ((z.x - a.x) * i) / n, a.y + ((z.y - a.y) * i) / n); if (cost[y * W + x]! > 1) return false; } return true; };
    const slim: THREE.Vector2[] = []; let at = new THREE.Vector2(this.pos.x, this.pos.z); for (let i = 0; i < out.length;) { let k = out.length - 1; while (k > i && !clear(at, out[k]!)) k--; slim.push(out[k]!); at = out[k]!; i = k + 1; } return slim;
  }

  // ---------------------------------------------------------------- places
  /** Jump straight to a building or park spot (the Places list). */
  async visit(target: PlaceId | "gate" | "playground" | "pond" | "garden" | "pitch" | "square" | "campfire") {
    if (this.busy || this.play.active || this.state.phase !== "ready") return; this.sound.unlock();
    if (target in DOORS) return this.enter(target as PlaceId);
    const find = { playground: "slide", pond: "ducks", garden: "plot:4", square: "fountain" }[target as string], s = find ? this.outside.spots.find((q) => q.id === find) : null, [px, pz] = this.marks.pitch;
    await this.cut(() => { this.show(null); if (s) { const p = this.openGround(s.x, s.z + s.r + 0.8); this.pos.set(p.x, 0, p.y); this.turn(Math.atan2(s.x - p.x, s.z - p.y)); } else if (target === "pitch") { this.pos.set(px - 1.6, 0, pz); this.turn(Math.PI / 2); } else if (target === "campfire") { this.pos.set(23.2, 0, -3.6); this.turn(Math.PI / 2); } else { this.pos.set(0, 0, 59.6); this.turn(Math.PI); this.pitch = 0.04; } });
  }
/** The nearest place to (x, z) with room to stand. */
  openGround(x: number, z: number, s: Scene = this.here) { const b = s.bounds, ok = (a: number, c: number) => (b ? Math.abs(a) < b[0] - 0.4 && Math.abs(c) < b[1] - 0.4 : Math.abs(a) < 32.4 && c > -52.6 && c < 59.6) && !s.solids.some((q) => q[5] > 0.3 && inside(q, a, c, 0.42)); for (let r = 0; r < 8; r += 0.35) for (let i = 0; i < 16; i++) { const a = x + Math.sin((i / 16) * 6.283) * r, c = z + Math.cos((i / 16) * 6.283) * r; if (ok(a, c)) return new THREE.Vector2(a, c); if (!r) break; } return new THREE.Vector2(x, z); }
  within(s: Solid, x: number, z: number, e: number) { return inside(s, x, z, e); }
  scene() { return this.here.scene; }
  spare!: (n: string) => THREE.Group;
  friend(i: number) { return new Champ(this.parts, FRIENDS[i]!.avatar); }
  placeName(id: PlaceId) { return placeLabel(id, this.o.faith); }
  turnTo(a: number) { this.face = a; this.me.root.rotation.y = a; }
  inputs() { const v = new THREE.Vector2(this.stick.x, this.stick.y), K = this.keys; if (K.has("arrowup") || K.has("w")) v.y += 1; if (K.has("arrowdown") || K.has("s")) v.y -= 1; if (K.has("arrowleft") || K.has("a")) v.x -= 1; if (K.has("arrowright") || K.has("d")) v.x += 1; return v.length() > 1 ? v.normalize() : v; }
  /** Small pictures of things, drawn with the town's own renderer. */
  snap(list: [string, THREE.BufferGeometry][]): [string, string][] {
    const r = this.renderer, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.01, 60), key = new THREE.DirectionalLight("#fff3dc", 2.6), cv = document.createElement("canvas"), g = cv.getContext("2d")!, out: [string, string][] = []; cv.width = cv.height = 176; key.position.set(-2, 4, 3); sc.add(new THREE.HemisphereLight("#fff8ec", "#d9b48c", 2.1), key); sc.background = new THREE.Color("#FFEBC2"); r.setPixelRatio(1); r.setSize(176, 176, false);
    for (const [n, geo] of list) { const m = new THREE.Mesh(geo, softMaterial()), b = geo.boundingBox!, c = b.getCenter(new THREE.Vector3()), k = b.getSize(new THREE.Vector3()).length() * 0.5; m.position.copy(c).negate(); sc.add(m); cam.position.set(k * 1.5, k * 1.4, k * 3.7); cam.lookAt(0, 0, 0); r.render(sc, cam); g.drawImage(r.domElement, 0, 0); out.push([n, cv.toDataURL("image/webp", 0.85)]); sc.remove(m); }
    r.setPixelRatio(this.ratio); this.resize(); if (this.here) r.render(this.here.scene, this.camera); return out;
  }
  turn(a: number) { this.face = a; this.yaw = a; this.pitch = 0.24; }
  standAt(d: Spot) { this.pos.set(d.x + Math.sin(d.ry) * 2.4, 0, d.z + Math.cos(d.ry) * 2.4); this.turn(d.ry); this.pos.y = this.support(this.pos.x, this.pos.z, 9) ?? 0; }
  async cut(fn: () => void | Promise<void>) {
    this.busy = true; this.route = []; this.then = null; this.marker.visible = false; if (this.seat) this.stand(); this.dropProp(); this.set({ busy: true, action: null }); await wait(this.o.calm ? 120 : 260); if (this.dead) return;
    try { await fn(); } catch { this.o.onToast("That door is stuck. Check your internet and try again."); }
    if (this.dead) return; this.vel.set(0, 0, 0); this.near = null; this.camNow = this.dist; this.set({ place: this.place }); await wait(80); this.busy = false; this.set({ busy: false }); this.save();
  }
  async enter(id: PlaceId) {
    await this.cut(async () => { this.sound.play("door"); await this.show(id); const b = this.here.bounds!; this.pos.set(0, 0, b[1] - 3.4); this.turn(Math.PI); this.o.onDid(id === "class" ? "class" : "explore"); }); if (this.place === id) this.play.arrive(id);
  }
  async leave() { const id = this.place; await this.cut(() => { this.sound.play("door"); this.show(null); const d = this.outside.spots.find((s) => s.id === `door:${id}`); if (d) this.standAt(d); }); this.play.arrive(null); }
  show(id: null): void; show(id: PlaceId | StageId): Promise<void>;
  show(id: PlaceId | StageId | null): Promise<void> | void {
    const put = (s: Scene) => { this.here = s; this.place = id; this.camera.near = id ? 0.1 : 0.55; this.camera.updateProjectionMatrix(); s.scene.add(this.me.root); for (const b of this.blobs) if (b.of === this.me.root) s.scene.add(b.mesh); s.scene.add(this.bits, this.marker); if (this.pup) { s.scene.add(this.pup.root); for (const b of this.blobs) if (b.of === this.pup.root) s.scene.add(b.mesh); this.pup.root.position.set(9e3, 0, 0); this.pup.root.visible = this.play.save.intro >= 2 || (id === "home" && this.play.save.intro >= 1); if (id && STAGES.includes(id)) this.pup.root.visible = false; } this.dist = id ? 4.3 : 5.2; };
    if (!id) return put(this.outside); return this.room(id).then((s) => { if (!this.dead) put(s); });
  }
  /** Take a story's set down again, so a phone gets its memory back. */
  strike(id: StageId) { const s = this.rooms.get(id); if (!s || this.here === s) return; this.rooms.delete(id); s.scene.traverse((o) => { if (o.name.startsWith("set:")) (o as THREE.Mesh).geometry.dispose(); }); if (s.look) { s.look.dispose(); for (const m of [s.look.solid, s.look.paint, s.look.glow, s.look.sky]) m.dispose(); } }
  save() { if (this.place && STAGES.includes(this.place)) return; try { sessionStorage.setItem(LAST, JSON.stringify({ place: this.place, x: this.pos.x, z: this.pos.z, yaw: this.yaw })); } catch { /* ignore */ } }

  // ---------------------------------------------------------------- doing things
  /** What the big gold button does. */
  use() {
    this.sound.unlock(); if (this.busy || this.play.locked) return; if (this.ride) { this.hopOff = true; return; } if (this.seat) return this.stand(); const s = this.near; if (!s) return; this.route = []; if (this.play.roam) { this.near = null; return this.play.press(s.id); }
    this.save(); if (this.play.use(s)) return; const at = new THREE.Vector3(s.x, s.y, s.z), id = s.id, turn = () => { this.face = Math.atan2(s.x - this.pos.x, s.z - this.pos.z); };
    if (id.startsWith("door:")) return void this.enter(id.slice(5) as PlaceId); if (id === "exit") return void this.leave();
    if (id.startsWith("go:")) { if (id === "go:reading") this.o.onDid("read"); return this.o.onRoute(id.slice(3)); }
    turn(); const day_ = this.o.onDid, say = this.o.onToast;
    switch (id) {
      case "sit": case "act:sit": return this.sit(s, "sit");
      case "act:desk": day_("class"); return this.sit(s, "sit");
      case "act:sleep": {
        this.sit(s, "sleep"); this.seat!.until = this.clock + 4.6; this.me.root.position.y = s.y; this.sound.play("snore"); this.after(1.6, () => this.sound.play("snore")); this.after(4.5, () => { if (skyAt(this.hour()).night > 0.5) this.hourShift += (8 - this.hour() + 24) % 24; this.sound.play("ding"); say(`Good morning, ${this.o.name}. Time to brush your teeth.`); }); return day_("sleep");
      }
      case "act:lamp": case "act:fire": this.puff(at, ["#FFE07A", "#FF9A3C"], 10, 1.4, -0.5); this.sound.play("pop"); return say(id === "act:lamp" ? "Click. Cosy light." : "Warm toes. That feels good.");
      case "act:tablet": this.sound.play("ding"); return this.o.onOverlay("tablet");
      case "house:desk": case "house:notices": case "house:calendar": case "house:books": this.sound.play("pop"); return this.o.onOverlay(id.slice(6) as OverlayKind);
      case "act:draw": return this.o.onOverlay("draw"); case "act:breathe": return this.o.onOverlay("breathe"); case "act:brush": return this.o.onOverlay("brush");
      case "act:piano": this.sit(s, "sit"); return this.o.onOverlay("piano"); case "act:xylo": return this.o.onOverlay("xylo"); case "act:guitar": return this.o.onOverlay("guitar"); case "act:drums": return this.o.onOverlay("drums");
      case "act:snack": return this.eat("#E23B2E", "Crunch. An apple keeps you going."); case "act:popcorn": return this.eat("#FFF3C4", "Popcorn! Share some with a friend."); case "act:cocoa": return this.eat("#8A5A32", "Mmm, warm cocoa."); case "market:fruit": return this.eat("#F29A2E", "Fresh from the market.");
      case "act:toys": this.puff(at, CONFETTI, 24, 3.4, 9); this.sound.play("boing"); return say("Toys everywhere! Remember to tidy up."); case "market:books": this.sound.play("ding"); day_("read"); return this.o.onRoute(this.o.faith ? "reading" : "collection");
      case "act:tv": { const p = this.here.scene.getObjectByName("tv"); if (p) { p.visible = !p.visible; this.sound.play("pop"); const sofa = this.here.spots.filter((q) => q.id === "act:sit").sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0]; if (p.visible && sofa) say("Champ TV is on."); } return; }
      case "act:paint": { const n = (store.get("wall", 0) + 1) % WALLS.length; store.set("wall", n); this.here.paint?.set(WALLS[n]!); this.puff(at.setY(1.4), [WALLS[n]!], 20, 2.4, 4); this.sound.play("splash"); return say("New wall colour. It stays until you change it."); }
      case "act:globe": this.sound.play("whoosh"); return say(`Spin! You landed on ${pick(["Nigeria", "Ireland", "Brazil", "Japan", "Kenya", "Canada", "India", "Ghana", "Australia", "Peru", "Egypt", "Norway"])}.`);
      case "act:fish": this.puff(at, ["#F29A2E"], 8, 0.8, 2); this.sound.play("splash"); return say("The fish are happy you came.");
      case "act:post": this.sound.play("whoosh"); day_("kind"); return this.o.onOverlay("kind");
      case "act:podium": this.hop(new THREE.Vector3(s.x, s.y, s.z - 0.1), s.ry, () => { this.me.setPose("cheer"); this.puff(new THREE.Vector3(s.x, 2.6, s.z), CONFETTI, 60, 4.5, 7); this.sound.play("cheer"); say(`Hooray for ${this.o.name}!`); this.after(3, () => this.me.setPose("stand")); }); return;
      case "act:gong": this.sound.play("gong"); this.puff(at, ["#F2B33D"], 14, 3, 5); return;
      case "fountain": this.sound.play("splash"); this.puff(at.setY(1.6), ["#8FD3F2", "#ffffff", "#F2B33D"], 26, 3.4, 9); return say("Plop. Make a wish.");
      case "ducks": this.puff(new THREE.Vector3(s.x - 1.8, 0.6, s.z), ["#E9C98A"], 14, 2.2, 7); this.ducks.forEach((d) => { d.call = this.clock + 7; }); this.sound.play("quack"); this.after(1.6, () => this.sound.play("quack")); day_("play"); return say("Here they come!");
      case "slide": return this.slide(s); case "swing": return this.swing(s);
      case "trampoline": day_("play"); this.hop(new THREE.Vector3(s.x, 0.55, s.z), this.face, () => { let n = 0; const go = () => { if (n++ > 6 || this.route.length || this.stick.lengthSq() > 0.05) return; this.vy = 8.2; this.grounded = false; this.sound.play("boing"); this.after(1.35, go); }; go(); }); return;
      case "sandpit": this.me.setPose("kneel"); this.puff(at.setY(0.3), ["#DDBB78", "#F2DCA6"], 18, 1.8, 7); day_("play"); this.after(2.2, () => { this.me.setPose("stand"); this.castle(s); this.sound.play("ding"); say("A sandcastle!"); }); return;
    }
  }
  after(t: number, fn: () => void) { this.timers.push({ at: this.clock + t, fn }); }
  sit(s: Spot, pose: Pose) { this.seat = { spot: s, from: this.pos.clone() }; this.pos.set(s.x, s.y, s.z); this.face = s.ry; this.vel.set(0, 0, 0); this.me.setPose(pose); this.route = []; this.set({ seated: true }); }
  stand() { const s = this.seat; if (!s) return; this.seat = null; const p = s.from; this.pos.copy(p); this.me.setPose("stand"); this.set({ seated: false }); }
  dropProp() { this.prop?.removeFromParent(); this.prop = null; }
  eat(c: string, text: string) {
    this.dropProp(); const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshLambertMaterial({ color: c })); m.scale.y = c === "#F0B45A" ? 0.4 : 1; this.me.hand.add(m); m.position.set(0, 0, 0.03); this.prop = m;
    if (!this.seat) this.me.setPose("stand"); this.sound.play("eat"); this.after(0.7, () => this.sound.play("eat")); this.after(1.6, () => { this.dropProp(); this.o.onToast(text); this.o.onDid("eat"); });
  }
  /** Leap to a point, then do something there. */
  hop(to: THREE.Vector3, face: number, then: () => void) { const a = this.pos.clone(); let t = 0; this.face = face; this.ride = { step: (dt) => { t = Math.min(1, t + dt / 0.55); this.pos.lerpVectors(a, to, t); this.pos.y += Math.sin(t * Math.PI) * 0.9; if (t < 1) return true; this.vy = 0; then(); return false; } }; this.sound.play("pop"); }
  slide(s: Spot) {
    this.o.onDid("play"); const P = [[-0.55, 0, 1.55], [-0.55, 1.87, 0.75], [0, 1.87, 0], [0.5, 1.9, 0.6], [0.5, 1.72, 1.5], [0.5, 0.8, 3.1], [0.5, 0.44, 3.7], [0.5, 0.38, 4.4], [0.5, 0, 5.2]].map((p) => new THREE.Vector3(s.x + 0.55 + p[0]!, p[1]!, s.z - 1.7 + p[2]!)), T = [0.4, 1.1, 0.5, 0.45, 0.3, 0.5, 0.25, 0.3, 0.25]; let i = 0, t = 0, from = this.pos.clone();
    this.ride = { step: (dt) => { t += dt / T[i]!; const to = P[i]!; this.pos.lerpVectors(from, to, Math.min(1, t)); if (i === 1) { this.face = Math.PI; this.me.setPose("stand"); } if (i >= 3) this.face = 0; this.me.setPose(i >= 4 && i < 8 ? "slide" : "stand"); if (t < 1) return true; from = to.clone(); t = 0; i++; if (i === 4) this.sound.play("whoosh"); if (i < P.length) return true; this.me.setPose("stand"); this.sound.play("cheer"); return false; } };
  }
  swing(s: Spot) {
    this.o.onDid("play"); const w = this.swings.reduce((a, b) => (Math.hypot(b.pivot.position.x - s.x, b.pivot.position.z - s.z) < Math.hypot(a.pivot.position.x - s.x, a.pivot.position.z - s.z) ? b : a)), from = this.pos.clone(); let t = 0; this.hopOff = false; this.me.setPose("sit"); this.face = s.ry; w.t = 0; this.set({ seated: true });
    this.ride = { step: (dt) => { t += dt; const moving = this.hopOff || this.stick.lengthSq() > 0.2 || this.keys.size > 0 || this.route.length > 0; w.amp = Math.min(this.o.calm ? 0.35 : 0.85, 0.15 + t * 0.12); const a = w.pivot.rotation.x, q = new THREE.Vector3(0, -2.38, 0).applyAxisAngle(X, a).applyAxisAngle(Y, s.ry); this.pos.copy(w.pivot.position).add(q); this.me.root.rotation.set(a, s.ry, 0, "YXZ"); if (t > 1 && moving) { this.pos.copy(from); this.me.root.rotation.set(0, s.ry, 0); this.me.setPose("stand"); this.set({ seated: false }); return false; } return true; } };
  }
  fx: ((dt: number) => boolean)[] = [];
  castle(s: Spot) { const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: "#E3C07C" }); for (const [x, z, r, h] of [[0, 0, 0.3, 0.42], [-0.32, 0.12, 0.17, 0.52], [0.3, 0.14, 0.17, 0.48]] as const) { const t = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, h, 10), m); t.position.set(x, h / 2, z); const c = new THREE.Mesh(new THREE.ConeGeometry(r * 0.9, 0.2, 10), m); c.position.set(x, h + 0.1, z); g.add(t, c); } const a = this.castles++ * 1.7; g.position.set(s.x - 0.3 + Math.cos(a) * 0.75, 0.12, s.z + Math.sin(a) * 0.6); this.outside.scene.add(g); if (this.castles > 5) this.castles = 0; }
  castles = 0;
  puff(p: THREE.Vector3, cols: string[], n: number, v: number, g: number) { if (this.o.calm) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const k = this.bitN++ % 120, b = this.bit[k]!, a = Math.random() * 6.28, e = Math.random(); b.p.copy(p); b.v.set(Math.cos(a) * v * 0.45 * e, v * (0.5 + Math.random() * 0.6), Math.sin(a) * v * 0.45 * e); b.life = 1 + Math.random() * 0.7; b.s = (0.5 + Math.random() * 0.7) * (this.play?.cam && this.place ? 0.45 : 1); b.g = g; this.bits.setColorAt(k, new THREE.Color(pick(cols))); } this.bits.instanceColor!.needsUpdate = true; }

  // ---------------------------------------------------------------- every frame
  hour() { const d = new Date(); return (d.getHours() + d.getMinutes() / 60 + this.hourShift) % 24; }
  /** Highest thing under the feet that can be stepped onto from height y. */
  support(x: number, z: number, y: number): number { let top = 0; for (const s of this.here.solids) if (s[5] <= y + 0.32 && s[5] > top && inside(s, x, z, 0.1)) top = s[5]; return top; }
  /** Slide a town friend round anything solid, always the same way so they do not dither. */
  shove(p: THREE.Vector3, d: number) { for (const s of this.outside.solids) { if (s[5] < 0.4 || !inside(s, p.x, p.z, 0.4)) continue; const dx = p.x - s[0], dz = p.z - s[1], l = Math.hypot(dx, dz) || 1; p.x += ((dx / l) * 0.05 - (dz / l) * 0.03); p.z += ((dz / l) * 0.05 + (dx / l) * 0.03); if (d < 1.4) p.x += 0.001; } }
  push() {
    for (let k = 0; k < 2; k++) for (const s of this.here.solids) {
      if (s[5] <= this.pos.y + 0.32) continue; const c = Math.cos(s[4]), q = Math.sin(s[4]), dx = this.pos.x - s[0], dz = this.pos.z - s[1], lx = dx * c - dz * q, lz = dx * q + dz * c, ex = s[2] + R - Math.abs(lx), ez = s[3] + R - Math.abs(lz); if (ex <= 0 || ez <= 0) continue;
      let ox = 0, oz = 0; if (ex < ez) ox = ex * (lx < 0 ? -1 : 1); else oz = ez * (lz < 0 ? -1 : 1); this.pos.x += ox * c + oz * q; this.pos.z += -ox * q + oz * c;
    }
    const b = this.here.bounds; if (b) { this.pos.x = THREE.MathUtils.clamp(this.pos.x, -b[0] + R, b[0] - R); this.pos.z = THREE.MathUtils.clamp(this.pos.z, -b[1] + R, b[1] - R); } else { this.pos.x = THREE.MathUtils.clamp(this.pos.x, -33, 33); this.pos.z = THREE.MathUtils.clamp(this.pos.z, -53.3, 60.4); }
  }
  frame = (now: number) => {
    if (this.dead) return; this.raf = requestAnimationFrame(this.frame); const raw = (now - this.last) / 1000; if (raw < this.q.gap) return; this.last = now; this.tick(Math.min(raw, 0.05));
    // Drop resolution, never frames, on a phone that is struggling.
    if (raw < 0.25) this.slow = this.slow * 0.97 + raw * 0.03; if (this.clock > 3 && this.slow > (this.q.gap ? 0.045 : 0.03) && this.ratio > this.least) { if (!this.o.model) learnSlower(this.o.quality); this.ratio = Math.max(this.least, this.ratio * 0.82); this.renderer.setPixelRatio(this.ratio); this.resize(); this.slow = 0.02; }
  };
  /** One step of town life. Public so tests can run time without waiting for it. */
  tick(dt: number) { this.clock += dt; uniforms.uTime.value = this.clock; for (const t of this.timers.filter((q) => q.at <= this.clock)) { this.timers.splice(this.timers.indexOf(t), 1); t.fn(); } this.play.tick(dt); this.move(dt); if (this.o.model) this.circle(dt); else this.aim(dt); this.life(dt); if (!this.o.model) this.notice(); if (this.rock && !this.o.calm) { this.camera.rotateZ(Math.sin(this.clock * 0.8) * 0.022 * this.rock); this.camera.updateMatrixWorld(); } this.play.frame(); this.renderer.render(this.here.scene, this.camera); }
  move(dt: number) {
    if (this.play.locked && !this.ride) return this.pose(dt, this.play.speed, false);
    const v = new THREE.Vector2(this.stick.x, this.stick.y), K = this.keys; if (K.has("arrowup") || K.has("w")) v.y += 1; if (K.has("arrowdown") || K.has("s")) v.y -= 1; if (K.has("arrowleft") || K.has("a")) v.x -= 1; if (K.has("arrowright") || K.has("d")) v.x += 1; if (v.length() > 1) v.normalize();
    if (this.ride) { if (!this.ride.step(dt)) this.ride = null; this.pose(dt, 0, false); return; }
    if (this.seat) { if ((v.length() > 0.3 && !this.seat.until) || (this.seat.until && this.clock > this.seat.until)) this.stand(); else return this.pose(dt, 0, false); }
    let wx = 0, wz = 0; const sp = 4.1;
    if (v.length() > 0.12 && !this.busy) { this.route = []; this.then = null; this.marker.visible = false; const s = Math.sin(this.yaw), c = Math.cos(this.yaw); wx = (v.x * -c + v.y * s) * sp; wz = (v.x * s + v.y * c) * sp; }
    else if (this.route.length && !this.busy) {
      const g = this.route[0]!, dx = g.x - this.pos.x, dz = g.y - this.pos.z, d = Math.hypot(dx, dz), last = this.route.length === 1;
      if (last && this.then && Math.hypot(this.then.x - this.pos.x, this.then.z - this.pos.z) < Math.min(this.then.r * 0.75, 1)) { this.near = this.then; this.then = null; this.route = []; this.marker.visible = false; this.use(); return; }
      if (d < (last ? 0.12 : 0.3)) { this.route.shift(); if (!this.route.length) { this.marker.visible = false; const t = this.then; this.then = null; if (t && Math.hypot(t.x - this.pos.x, t.z - this.pos.z) < t.r + 0.5) { this.near = t; this.use(); return; } } } else { wx = (dx / d) * sp * 0.92; wz = (dz / d) * sp * 0.92; }
    }
    const k = Math.min(1, dt * (this.grounded ? 12 : 4)); this.vel.x += (wx - this.vel.x) * k; this.vel.z += (wz - this.vel.z) * k; const ox = this.pos.x, oz = this.pos.z; this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this.push();
    const moved = Math.hypot(this.pos.x - ox, this.pos.z - oz) / Math.max(dt, 1e-4), want = Math.hypot(wx, wz);
    if (this.route.length && want > 1 && moved < want * 0.25) { this.stuck += dt; if (this.stuck > 0.25 && this.grounded) { this.vy = 5.6; this.grounded = false; } if (this.stuck > 1.6) { this.route = []; this.then = null; this.marker.visible = false; } } else this.stuck = Math.max(0, this.stuck - dt);
    const floor = this.support(this.pos.x, this.pos.z, this.pos.y); if (this.grounded && this.pos.y > floor + 0.34) this.grounded = false; if (this.grounded) this.pos.y += (floor - this.pos.y) * Math.min(1, dt * 16); else { this.vy -= 15 * dt; this.pos.y += this.vy * dt; if (this.vy <= 0 && this.pos.y <= floor) { this.pos.y = floor; this.grounded = true; this.vy = 0; this.sound.play("step"); } }
    if (want > 0.3) { const a = Math.atan2(this.vel.x, this.vel.z); this.face += Math.atan2(Math.sin(a - this.face), Math.cos(a - this.face)) * Math.min(1, dt * 11); const how = this.play.holding ? "carry" : "stand"; if (this.me.pose !== how) this.me.setPose(how); if (this.clock - this.look > 1.4 && v.length() < 0.12) this.yaw += Math.atan2(Math.sin(this.face - this.yaw), Math.cos(this.face - this.yaw)) * Math.min(1, dt * 1.7); else if (this.clock - this.look > 1.4) this.yaw -= v.x * dt * 1.5; }
    if (this.grounded && moved > 0.6) { this.stepT -= dt * moved; if (this.stepT < 0) { this.stepT = 1.15; this.sound.play("step"); } }
    this.pose(dt, Math.min(moved, sp), !this.grounded);
  }
  pose(dt: number, speed: number, air: boolean) { const r = this.me.root; r.position.copy(this.pos); if (!this.ride) r.rotation.set(0, this.face, 0); if (this.seat?.spot.id === "act:sleep") { r.position.z -= 0.55; r.position.y += 0.12; } this.me.update(dt, speed, air); }
  /** Inside a story the night is part of the telling: 0 is day, 1 is dark. null follows the clock. */
  mood: number | null = null; /** How much the floor rolls, as on a boat. */ rock = 0;
  camAt = new THREE.Vector3(); camTo = new THREE.Vector3(); camF = 56; /** Start the next shot at once instead of gliding to it. */ cutTo = false; blend = 0; raise = 0;
  /** The camera follows the kid, unless an activity has set up its own shot. */
  aim(dt: number) {
    this.chase(dt); const c = this.play.cam, cam = this.camera, base = cam.aspect < 0.8 ? 66 : 56; if (!c && this.blend <= 0) { if (cam.view?.enabled) { this.raise = 0; cam.clearViewOffset(); } return; }
    this.raise += ((c ? this.play.lift : 0) - this.raise) * (1 - Math.exp(-dt * 5)); cam.setViewOffset(this.w, this.h, 0, this.h * this.raise * (cam.aspect < 0.8 ? 0.7 : 1), this.w, this.h);
    if (c) { const [far, wide] = this.fit(c), p = TMP.copy(c.p).sub(c.l).multiplyScalar(far).add(c.l), k = this.cutTo ? 1 : this.blend <= 0 ? 0 : 1 - Math.exp(-dt * 4.2); this.cutTo = false; if (this.blend <= 0) { this.camAt.copy(cam.position); this.camTo.set(this.pos.x, this.pos.y + EYE, this.pos.z); this.camF = cam.fov; } this.blend = 1; this.camAt.lerp(p, k); this.camTo.lerp(c.l, k); this.camF += (wide - this.camF) * k; cam.position.copy(this.camAt); }
    else { this.blend = Math.max(0, this.blend - dt * 2); const e = this.blend * this.blend * (3 - 2 * this.blend); cam.position.lerp(this.camAt, e); this.camTo.lerp(TMP.set(this.pos.x, this.pos.y + EYE + 0.12, this.pos.z), 1 - e); this.camF += (base - this.camF) * (1 - e); }
    cam.lookAt(this.camTo); if (Math.abs(cam.fov - this.camF) > 0.01) { cam.fov = this.blend ? this.camF : base; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); uniforms.uMe.value.set(this.pos.x, this.pos.y + 0.75, this.pos.z).applyMatrix4(cam.matrixWorldInverse); this.me.root.visible = true;
  }
  chase(dt: number) {
    const b = this.here.bounds, tall = this.camera.aspect < 0.8, d0 = this.dist * (tall ? 1.12 : 1), t = new THREE.Vector3(this.pos.x, this.pos.y + EYE + (this.seat ? -0.25 : 0), this.pos.z), cp = Math.cos(this.pitch), dir = new THREE.Vector3(-Math.sin(this.yaw) * cp, Math.sin(this.pitch) + 0.12, -Math.cos(this.yaw) * cp); let d = d0;
    for (let q = 0.5; q <= d0; q += 0.18) { const x = t.x + dir.x * q, y = t.y + dir.y * q, z = t.z + dir.z * q; if (y < 0.25 || (b && (Math.abs(x) > b[0] - 0.25 || Math.abs(z) > b[1] - 0.25 || y > b[2] - 0.25)) || this.here.solids.some((s) => s[5] > Math.max(1.2, y) && Math.max(s[2], s[3]) > 0.34 && inside(s, x, z, 0.24))) { d = Math.max(0.9, q - 0.2); break; } }
    this.camNow += (d - this.camNow) * Math.min(1, dt * (d < this.camNow ? 16 : 3.5)); this.camera.position.copy(t).addScaledVector(dir, this.camNow); this.camera.lookAt(t.x, t.y + 0.12, t.z); this.camera.updateMatrixWorld(); uniforms.uMe.value.set(this.pos.x, this.pos.y + 0.75, this.pos.z).applyMatrix4(this.camera.matrixWorldInverse); this.me.root.visible = this.camNow > 1;
  }
  life(dt: number) {
    const outside = !this.place, sk = this.play.yard.sky(skyAt(this.hour())); this.sound.ambient(dt, outside || (this.mood !== null && this.place !== "arkin"), this.mood ?? sk.night);
    for (const b of this.blobs) { const w = b.of.getWorldPosition(TMP); b.mesh.position.set(w.x, this.support2(w) + 0.03, w.z); const h = Math.max(0, w.y - b.mesh.position.y); b.mesh.visible = b.of.visible && h < 2.5; b.mesh.scale.setScalar(Math.max(0.3, 1 - h * 0.3)); }
    if (this.marker.visible) this.marker.scale.setScalar(1 + Math.sin(this.clock * 6) * 0.12); this.fx = this.fx.filter((f) => f(dt)); this.statues.forEach((s) => { if (s.scene === this.here.scene) { s.champ.root.rotation.y = Math.sin(this.clock * 0.5) * 0.5; s.champ.root.visible = s.champ.root.position.distanceTo(this.camera.position) > 2.2; s.champ.update(dt, 0, false); } });
    this.bit.forEach((b, i) => { if (b.life <= 0) return; b.life -= dt; b.v.y -= b.g * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < 0.04 && b.g > 0) { b.p.y = 0.04; b.v.set(0, 0, 0); } const s = b.life > 0 ? b.s * Math.min(1, b.life * 3) * Math.min(1, b.p.distanceTo(this.camera.position) / 3.2) : 0; this.bits.setMatrixAt(i, M4.makeScale(s, s, s).setPosition(b.p)); }); this.bits.instanceMatrix.needsUpdate = true;
    const tv = this.here.scene.getObjectByName("tv"); if (tv?.visible && this.tv) { drawTv(this.tv.ctx, this.clock); this.tv.tex.needsUpdate = true; }
    this.labels.style.display = outside && !this.busy && !this.play.active ? "" : "none"; this.names.style.display = this.busy ? "none" : ""; uniforms.uNight.value = this.mood ?? sk.night; if (this.here.light) this.lightMe(this.here.light, dt); this.dog(dt); if (!outside) return;
    this.sky.set(sk.top, sk.low); this.fog.color.copy(sk.low); this.sun.color.copy(sk.sun); this.sun.intensity = sk.sunI; this.hemi.intensity = sk.hemi; this.hemi.color.copy(sk.top).lerp(WHITE, sk.night > 0.5 ? 0.35 : 0.72); this.sky.mesh.position.copy(this.camera.position); (this.pools.material as THREE.MeshBasicMaterial).opacity = sk.night * 0.55; (this.halo.material as THREE.PointsMaterial).opacity = sk.night * 0.8; this.halo.visible = sk.night > 0.02; CLOUD.color.copy(sk.low).lerp(WHITE, 0.75 - sk.night * 0.45);
    uniforms.uRim.value.copy(sk.low).multiplyScalar(0.5 + sk.sunI * 0.22);
    if (this.grass) { this.grass.at.copy(this.pos); this.grass.light.copy(this.hemi.color).multiplyScalar(sk.hemi / Math.PI).add(TINT.copy(sk.sun).multiplyScalar((sk.sunI * 0.72) / Math.PI)); }
    if (this.q.shade && Math.hypot(this.shadeAt.x - this.pos.x, this.shadeAt.y - this.pos.z) > 4) { this.shadeAt.set(this.pos.x, this.pos.z); this.sun.target.position.set(this.pos.x, 0, this.pos.z); this.sun.position.copy(SUN_DIR).multiplyScalar(60).add(this.sun.target.position); this.sun.target.updateMatrixWorld(); this.renderer.shadowMap.needsUpdate = true; for (const { mesh: m } of this.far) m.visible = true; }
    else for (const { mesh: m, reach } of this.far) m.visible = m.boundingSphere!.center.distanceTo(this.pos) < m.boundingSphere!.radius + reach;
    for (const s of this.swings) { s.t += dt; if (!this.ride) s.amp += (0.05 - s.amp) * dt; s.pivot.rotation.x = Math.sin(s.t * 2.05) * s.amp; }
    for (const c of this.drift) { c.o.position.x += c.v * dt; if (Math.abs(c.o.position.x) > 95) c.o.position.x = -Math.sign(c.v) * 95; if (c.bob) c.o.position.y += Math.sin(this.clock * 0.4 + c.v * 9) * dt * 0.3; }
    const [px, pz, rx, rz] = this.marks.pond; this.ducks.forEach((d, i) => { const near = d.call > this.clock; d.a += dt * (0.12 + i * 0.02); const tx = near ? this.pos.x + (px - this.pos.x) * (0.34 + i * 0.07) : px + Math.cos(d.a) * rx * d.r, tz = near ? this.pos.z + (pz - this.pos.z) * (0.3 + i * 0.07) + (i - 2) * 0.5 : pz + Math.sin(d.a) * rz * d.r, o = d.o, dx = tx - o.position.x, dz = tz - o.position.z, l = Math.hypot(dx, dz), s = Math.min(l, (near ? 1.7 : 0.5) * dt); if (l > 0.05) { o.position.x += (dx / l) * s; o.position.z += (dz / l) * s; o.rotation.y += Math.atan2(Math.sin(Math.atan2(dx, dz) - o.rotation.y), Math.cos(Math.atan2(dx, dz) - o.rotation.y)) * dt * 3; } o.position.y = 0.12 + Math.sin(this.clock * 2 + i) * 0.025; });
    if (!this.play.active) this.football(dt); this.walkFriends(dt, sk.night);
    for (const { el, spot } of this.doorEls) this.pin(el, spot.x, spot.y + 2.6, spot.z, 4, 30);
  }
  support2(p: THREE.Vector3) { let top = 0; for (const s of this.here.solids) if (s[5] <= p.y + 0.1 && s[5] > top && inside(s, p.x, p.z, 0)) top = s[5]; return top; }
  /** Pin a DOM label to a point in the town. */
  pin(el: HTMLElement, x: number, y: number, z: number, min: number, max: number) {
    const d = Math.hypot(x - this.pos.x, z - this.pos.z), v = TMP.set(x, y, z).project(this.camera), show = d > min && d < max && v.z < 1 && Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.9; if (el.classList.contains("hidden") === show) el.classList.toggle("hidden", !show); if (!show) return; el.style.transform = `translate(-50%,-100%) translate(${(((v.x + 1) / 2) * this.w).toFixed(1)}px,${(((1 - v.y) / 2) * this.h).toFixed(1)}px)`; el.style.opacity = String(THREE.MathUtils.clamp((max - d) / 6, 0, 1));
  }
  w = 1; h = 1;
  football(dt: number) {
    const b = this.ball.position, v = this.ballV, [x, z, a, c] = this.marks.pitch, d = Math.hypot(b.x - this.pos.x, b.z - this.pos.z); if (d < 0.6 && b.y < 1 && Math.hypot(this.vel.x, this.vel.z) > 0.5) { const s = Math.max(6, Math.hypot(this.vel.x, this.vel.z) * 2), dx = this.vel.x * 0.6 + (b.x - this.pos.x) * 3, dz = this.vel.z * 0.6 + (b.z - this.pos.z) * 3, l = Math.hypot(dx, dz) || 1; v.set((dx / l) * s, 2.2, (dz / l) * s); this.sound.play("kick"); this.o.onDid("play"); }
    v.y -= 12 * dt; b.addScaledVector(v, dt); if (b.y < 0.24) { b.y = 0.24; v.y = Math.abs(v.y) > 1 ? -v.y * 0.5 : 0; } const f = Math.exp(-dt * 0.9); v.x *= f; v.z *= f; this.ball.rotation.x += (v.z * dt) / 0.24; this.ball.rotation.z -= (v.x * dt) / 0.24;
    if (Math.abs(b.x - x) > a - 0.4 && Math.abs(b.z - z) < 1.6 && b.y < 1.8) { this.goals++; this.puff(b.clone().setY(1), CONFETTI, 50, 5, 8); this.sound.play("cheer"); this.o.onToast(`Goal! That makes ${this.goals}.`); b.set(x, 0.24, z); v.set(0, 0, 0); }
    if (Math.abs(b.x - x) > a) { b.x = x + Math.sign(b.x - x) * a; v.x *= -0.6; } if (Math.abs(b.z - z) > c) { b.z = z + Math.sign(b.z - z) * c; v.z *= -0.6; }
  }
  dog(dt: number) {
    const o = this.pup!, p = o.root.position, now = TMP2.copy(p); if (!o.root.visible) return;
    if (!this.play.active) {
      const tx = this.pos.x - Math.sin(this.face - 0.8) * 1.25, tz = this.pos.z - Math.cos(this.face - 0.8) * 1.25, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (d > 22) { const q = this.openGround(tx, tz); p.set(q.x, 0, q.y); this.pupV = 0; } const want = d > 0.7 ? Math.min(5, d * 1.7) : 0; this.pupV += (want - this.pupV) * Math.min(1, dt * 6);
      if (d > 0.1 && d < 22) { p.x += (dx / d) * this.pupV * dt; p.z += (dz / d) * this.pupV * dt; for (const s of this.here.solids) { if (s[5] < 0.4 || !inside(s, p.x, p.z, 0.2)) continue; const c = Math.cos(s[4]), q = Math.sin(s[4]), ex = p.x - s[0], ez = p.z - s[1], lx = ex * c - ez * q, lz = ex * q + ez * c, a = s[2] + 0.2 - Math.abs(lx), e = s[3] + 0.2 - Math.abs(lz), ox = a < e ? a * (lx < 0 ? -1 : 1) : 0, oz = a < e ? 0 : e * (lz < 0 ? -1 : 1); p.x += ox * c + oz * q; p.z += -ox * q + oz * c; } const a = this.pupV > 0.3 ? Math.atan2(dx, dz) : Math.atan2(this.pos.x - p.x, this.pos.z - p.z); o.root.rotation.y += Math.atan2(Math.sin(a - o.root.rotation.y), Math.cos(a - o.root.rotation.y)) * Math.min(1, dt * 7); }
      p.y = this.support2(TMP.set(p.x, p.y + 0.35, p.z)); if (this.pupV < 0.2) { this.pupRest += dt; o.mood = this.pupRest > 14 ? "sleep" : this.pupRest > 3 ? "sit" : "follow"; } else { this.pupRest = 0; o.mood = "follow"; }
    }
    o.update(dt, this.play.active ? Math.hypot(p.x - this.pupLast.x, p.z - this.pupLast.z) / Math.max(dt, 1e-3) : this.pupV); this.pupLast.copy(now); if (!this.play.active) this.pupLast.copy(p);
  }
  pupRest = 0; pupLast = new THREE.Vector3();
  walkFriends(dt: number, night: number) {
    const path = this.data.town!.path!; this.friends.forEach((f, i) => {
      const r = f.champ.root; r.visible = night < 0.85; if (!r.visible) { f.el.classList.add("hidden"); return; } const near = Math.hypot(r.position.x - this.pos.x, r.position.z - this.pos.z), greet = near < 2.6; let sp = 0;
      if (greet) { const a = Math.atan2(this.pos.x - r.position.x, this.pos.z - r.position.z); r.rotation.y += Math.atan2(Math.sin(a - r.rotation.y), Math.cos(a - r.rotation.y)) * Math.min(1, dt * 6); if (f.said < this.clock) { f.said = this.clock + 9; f.line++; f.el.textContent = `${f.name}: ${friendLine(f.line, this.hour(), this.o.name)}`; f.champ.setPose("wave"); this.after(1.8, () => f.champ.setPose("stand")); this.o.onDid("friend"); } }
      else if (f.wait > this.clock) f.champ.setPose("stand"); else {
        const p = path[f.at]!, off = (i % 2 ? 0.8 : -0.8), dx = p[0]! + off - r.position.x, dz = p[1]! - r.position.z, d = Math.hypot(dx, dz); if (d < 0.4 || (d < 3.2 && this.outside.solids.some((s) => s[5] > 0.4 && inside(s, p[0]! + off, p[1]!, 0.45)))) { f.at += f.dir; if (f.at < 1 || f.at > path.length - 2) f.dir *= -1; if (Math.random() < 0.12) f.wait = this.clock + 2 + Math.random() * 4; } else { sp = 1.5; r.position.x += (dx / d) * sp * dt; r.position.z += (dz / d) * sp * dt; this.shove(r.position, d); const a = Math.atan2(dx, dz); r.rotation.y += Math.atan2(Math.sin(a - r.rotation.y), Math.cos(a - r.rotation.y)) * Math.min(1, dt * 5); }
      }
      f.champ.seen(this.camera.position.distanceTo(r.position)); if (near < 45) f.champ.update(dt, sp, false); this.pin(f.el, r.position.x, 1.55, r.position.z, -1, greet || f.said - 5 > this.clock ? 6 : 0);
    });
  }
  notice() {
    if (this.play.locked) { this.near = null; return this.set({ action: null }); } if (this.busy) return; let best: Spot | null = null, bd = 1e9; if (!this.ride && !this.seat && this.grounded) for (const s of this.here.spots) { if (s.id === "card") continue; const dx = s.x - this.pos.x, dz = s.z - this.pos.z, d = Math.hypot(dx, dz); if (d > s.r) continue; const facing = d > 0.1 ? (dx * Math.sin(this.face) + dz * Math.cos(this.face)) / d : 1, w = d - facing * 0.45; if (w < bd) { bd = w; best = s; } }
    if (!this.route.length || best) this.near = best; const a = this.ride && this.state.seated ? "Hop off" : this.seat ? "Stand up" : this.near ? (this.play.label(this.near) ?? this.near.label ?? (this.near.id.startsWith("door:") ? `Go in: ${placeLabel(this.near.id.slice(5) as PlaceId, this.o.faith)}` : ACTIONS[this.near.id] ?? "Look")) : null; this.set({ action: this.seat?.until ? null : a });
  }
  /** A tall phone sees less from side to side, so a shot backs up, but never through a wall or the floor. What is left is made up by a wider view. */
  private fit(c: { p: THREE.Vector3; l: THREE.Vector3; f: number; back?: number }): [number, number] {
    const a = this.camera.aspect; if (a >= 1.05) return [1, c.f]; const want = Math.min(1.75, 1.12 / a), b = this.here.bounds; let far = Math.min(want, c.back ?? want);
    const d = TMP.copy(c.p).sub(c.l), edge = (l: number, q: number, lo: number, hi: number) => { if (q > 0) far = Math.min(far, Math.max(1, (hi - l) / q)); else if (q < 0) far = Math.min(far, Math.max(1, (lo - l) / q)); };
    edge(c.l.y, d.y, 0.55, b ? b[2] - 0.35 : 99); if (b) { edge(c.l.x, d.x, 0.4 - b[0], b[0] - 0.4); edge(c.l.z, d.z, 0.4 - b[1], b[1] - 0.4); }
    return [far, Math.min(78, Math.max(c.f, (Math.atan(Math.tan((c.f * Math.PI) / 360) * (want / far)) * 360) / Math.PI))];
  }
  resize() { const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1; this.w = w; this.h = h; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.fov = w / h < 0.8 ? 66 : 56; this.camera.updateProjectionMatrix(); }
  /** For tests and screenshots. */
  debug = { at: () => ({ x: this.pos.x, y: this.pos.y, z: this.pos.z, place: this.place }), put: (x: number, z: number, yaw: number, pitch = 0.24) => { this.pos.set(x, 0, z); this.turn(yaw); this.pitch = pitch; this.camNow = this.dist; this.route = []; }, hour: (h: number) => { this.hourShift = 0; this.hourShift = (h - this.hour() + 24) % 24; }, info: () => ({ ...this.renderer.info.render }), pause: () => { cancelAnimationFrame(this.raf); this.raf = 0; }, spots: () => this.here.spots, dist: (d: number) => { this.dist = d; } };
  dispose() { this.play?.dispose(); this.dead = true; if (this.state.phase === "ready") this.save(); cancelAnimationFrame(this.raf); this.ro.disconnect(); this.off.forEach((f) => f()); this.sound.dispose(); for (const s of [this.outside, ...this.rooms.values()]) s?.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); for (const x of [m.material].flat()) { (x as THREE.MeshBasicMaterial).map?.dispose(); x.dispose(); } } }); this.renderer.dispose(); this.renderer.domElement.remove(); this.labels.remove(); }
}

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), TMP = new THREE.Vector3(), M4 = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), WHITE = new THREE.Color("#ffffff"), CONFETTI = ["#FF5A3C", "#F2B33D", "#2F5BFF", "#7EDDB4", "#FF8FB3"];
const CLOUD = new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false });
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
function inside(s: Solid, x: number, z: number, e: number) { const c = Math.cos(s[4]), q = Math.sin(s[4]), dx = x - s[0], dz = z - s[1]; return Math.abs(dx * c - dz * q) < s[2] + e && Math.abs(dx * q + dz * c) < s[3] + e; }
const TINT = new THREE.Color(), TMP2 = new THREE.Vector3();
/** Shade a whole tree like one soft ball instead of leaf by leaf. Trunks (below the leaves) keep their own shading. */
function roundOff(g: THREE.BufferGeometry, from: number) {
  const p = g.getAttribute("position"), n = g.getAttribute("normal"), box = new THREE.Box3(), v = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < p.count; i++) if (p.getY(i) > from) box.expandByPoint(v.fromBufferAttribute(p, i)); box.getCenter(c); c.y -= (box.max.y - box.min.y) * 0.15;
  for (let i = 0; i < p.count; i++) { if (p.getY(i) <= from) continue; const o = v.fromBufferAttribute(p, i).sub(c).normalize(); o.multiplyScalar(0.8).add(new THREE.Vector3().fromBufferAttribute(n, i).multiplyScalar(0.35)).normalize(); n.setXYZ(i, o.x, o.y, o.z); }
}
let disc: THREE.CanvasTexture | null = null;
function softDisc() { if (disc) return disc; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!, r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.45, "rgba(255,255,255,.65)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); disc = new THREE.CanvasTexture(c); return disc; }
/** A tiny looping cartoon: a star going for a walk. */
function drawTv(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = "#8FD3F2"; c.fillRect(0, 0, 256, 146); c.fillStyle = "#F2B33D"; c.beginPath(); c.arc(210, 32, 15, 0, 7); c.fill(); for (let k = 0; k < 2; k++) { c.fillStyle = k ? "#5DAE43" : "#8CCB55"; c.beginPath(); c.moveTo(0, 146); for (let x = 0; x <= 256; x += 8) c.lineTo(x, 100 + k * 14 + Math.sin((x + t * (k ? 46 : 22)) / 34) * 11); c.lineTo(256, 146); c.fill(); }
  const y = 88 - Math.abs(Math.sin(t * 4)) * 26; c.save(); c.translate(120, y); c.rotate(Math.sin(t * 4) * 0.18); c.fillStyle = "#FF5A3C"; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 14 : 28, a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.fillStyle = "#0B1026"; c.beginPath(); c.arc(-5, -2, 2.6, 0, 7); c.arc(5, -2, 2.6, 0, 7); c.fill(); c.strokeStyle = "#0B1026"; c.lineWidth = 2; c.beginPath(); c.arc(0, 2, 5, 0.3, 2.8); c.stroke(); c.restore();
}
