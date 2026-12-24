import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { AvatarConfig } from "@/features/kids/avatar";
import { Champ, Puppy, floatGeometry, nameOf, readParts, type Pose } from "./champ3d";
import { SUN_DIR, makeMaterials, makeSky, skyAt, uniforms, type Materials } from "./look";
import { Sound } from "./sound";
import { QUALITY, learnSlower, type Quality } from "./quality";
import { ACTIONS, DOORS, FRIENDS, WALLS, friendLine, placeLabel, type DayKey, type OverlayKind, type PlaceId } from "./life";

// Champ Town at run time. Geometry comes from Blender (tools/town); this file
// walks a Champ around in it. All of a kid's town life (garden, wall colour,
// today's list) stays on their own device.

type Solid = [x: number, z: number, hx: number, hz: number, ry: number, top: number];
type Spot = { id: string; x: number; y: number; z: number; ry: number; r: number; label?: string; only?: "faith" | "plain" };
type Area = { solids: Solid[]; spots: Spot[]; inst?: Record<string, number[][]>; path?: number[][]; marks?: Record<string, number[]> };
type Data = Record<string, Area>;

export type TownState = { phase: "loading" | "ready" | "failed"; progress: number; place: PlaceId | null; action: string | null; busy: boolean; seated: boolean };
export type TownOptions = {
  name: string; avatar: AvatarConfig; faith: boolean; points: number; level: string; muted: boolean; calm: boolean;
  quality: Quality; onState: (s: TownState) => void; onToast: (text: string) => void; onRoute: (path: string) => void; onOverlay: (k: OverlayKind) => void; onDid: (k: DayKey) => void;
};
type Scene = { scene: THREE.Scene; solids: Solid[]; spots: Spot[]; bounds: [number, number, number] | null; paint?: THREE.MeshBasicMaterial };
type Friend = { champ: Champ; name: string; at: number; dir: number; wait: number; el: HTMLElement; said: number; line: number };

const R = 0.3, EYE = 1.05, store = {
  get<T>(k: string, d: T): T { try { const v = localStorage.getItem(`cz-town-${k}`); return v ? (JSON.parse(v) as T) : d; } catch { return d; } },
  set(k: string, v: unknown) { try { localStorage.setItem(`cz-town-${k}`, JSON.stringify(v)); } catch { /* private mode */ } },
};
const LAST = "cz-town-last";
const day = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 86_400_000);

export class Town {
  private renderer: THREE.WebGLRenderer;
  private camera = new THREE.PerspectiveCamera(58, 1, 0.1, 260);
  private labels: HTMLElement;
  private data!: Data;
  private mats: Materials = makeMaterials();
  private sky = makeSky();
  private hemi = new THREE.HemisphereLight("#dcebff", "#9fbf7a", 1.7);
  private sun = new THREE.DirectionalLight("#fff0d2", 2.3);
  private fog = new THREE.Fog("#cfeaff", 42, 125);
  private outside!: Scene;
  private rooms = new Map<PlaceId, Scene>();
  private here!: Scene;
  private place: PlaceId | null = null;
  private loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private parts!: ReturnType<typeof readParts>;
  private me!: Champ;
  private pup: Puppy | null = null;
  private pupV = 0;
  private friends: Friend[] = [];
  private blobs: { mesh: THREE.Mesh; of: THREE.Object3D }[] = [];
  readonly sound: Sound;

  private pos = new THREE.Vector3(0, 0, 59.6); private vel = new THREE.Vector3(); private vy = 0; private grounded = true; private face = Math.PI;
  private yaw = Math.PI; private pitch = 0.04; private dist = 5.2; private camNow = 5.2; private look = 0;
  private stick = new THREE.Vector2(); private keys = new Set<string>(); private route: THREE.Vector2[] = []; private then: Spot | null = null; private stuck = 0;
  private near: Spot | null = null; private seat: { spot: Spot; from: THREE.Vector3; until?: number } | null = null; private ride: { step: (dt: number) => boolean } | null = null;
  private timers: { at: number; fn: () => void }[] = []; private clock = 0; private raf = 0; private last = 0; private slow = 0; private ratio = 1; private dead = false; private stepT = 0; private busy = false;
  private hourShift = 0; private state: TownState = { phase: "loading", progress: 0, place: null, action: null, busy: false, seated: false };

  private swings: { pivot: THREE.Group; amp: number; t: number }[] = []; private ducks: { o: THREE.Object3D; a: number; r: number; call: number }[] = []; private ball!: THREE.Object3D; private ballV = new THREE.Vector3(); private goals = 0;
  private drift: { o: THREE.Object3D; v: number; bob: number }[] = []; private far: { mesh: THREE.InstancedMesh; reach: number }[] = []; private pools!: THREE.InstancedMesh; private bits!: THREE.InstancedMesh; private bit: { p: THREE.Vector3; v: THREE.Vector3; life: number; s: number; g: number }[] = []; private bitN = 0;
  private marker!: THREE.Mesh; private plant = new THREE.Group(); private spin: { o: THREE.Object3D; v: number }[] = []; private tv: { ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture } | null = null; private prop: THREE.Object3D | null = null;
  private doorEls: { el: HTMLButtonElement; spot: Spot }[] = []; private ro: ResizeObserver; private off: (() => void)[] = []; private hoops = 0; private hopOff = false;

  private q: (typeof QUALITY)[Quality];

  constructor(private host: HTMLElement, private o: TownOptions) {
    this.q = QUALITY[o.quality]; this.fog.near = this.q.fog[0]; this.fog.far = this.q.fog[1];
    this.renderer = new THREE.WebGLRenderer({ antialias: this.q.smooth, powerPreference: "high-performance" });
    this.ratio = Math.min(window.devicePixelRatio || 1, this.q.ratio);
    this.renderer.setPixelRatio(this.ratio);
    const c = this.renderer.domElement; c.setAttribute("aria-label", "Champ Town in 3D. Use the Places button to go anywhere without walking."); c.setAttribute("role", "img"); c.style.cssText = "display:block;width:100%;height:100%;touch-action:none;outline:none";
    host.appendChild(c);
    this.labels = document.createElement("div"); this.labels.className = "pointer-events-none absolute inset-0 overflow-hidden"; host.appendChild(this.labels);
    this.sound = new Sound(o.muted); this.hourShift = 0; uniforms.uWind.value = o.calm ? 0.25 : 1;
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); this.listen(c); this.resize();
    void this.start().catch((e: unknown) => { if (!this.dead) { console.error("town", e); this.set({ phase: "failed" }); } });
  }

  // ---------------------------------------------------------------- loading
  private set(p: Partial<TownState>) { const n = { ...this.state, ...p }; if (JSON.stringify(n) !== JSON.stringify(this.state)) { this.state = n; this.o.onState(n); } }
  private async start() {
    let done = 0; const tick = <T,>(p: Promise<T>) => p.then((v) => { this.set({ progress: ++done / 4 }); return v; });
    const small = window.innerWidth * this.ratio < 1500 || this.q.lite;
    const [data, town, champ, ground] = await Promise.all([
      tick(fetch("/town/town.json").then((r) => { if (!r.ok) throw new Error(`town.json ${r.status}`); return r.json() as Promise<Data>; })),
      tick(this.loader.loadAsync(`/town/town${this.q.lite ? "-lite" : ""}.glb`)), tick(this.loader.loadAsync("/town/champ.glb")),
      tick(new THREE.TextureLoader().loadAsync(`/town/ground${small ? "-small" : ""}.webp`)),
    ]);
    if (this.dead) return;
    this.data = data; this.parts = readParts(champ.scene);
    ground.colorSpace = THREE.SRGBColorSpace; ground.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.buildOutside(town.scene, ground);
    this.me = new Champ(this.parts, this.o.avatar); this.blob(this.me.root, 0.42);
    let back: { place: PlaceId | null; x: number; z: number; yaw: number } | null = null;
    try { back = JSON.parse(sessionStorage.getItem(LAST) ?? "null"); } catch { /* ignore */ }
    this.show(null);
    if (back) { if (back.place) await this.show(back.place); this.pos.set(back.x, 0, back.z); this.yaw = back.yaw; this.face = back.yaw; }
    else if (store.get("seen", false)) { const d = this.outside.spots.find((s) => s.id === "door:home"); if (d) this.standAt(d); }
    store.set("seen", true);
    this.set({ phase: "ready", place: this.place });
    this.last = performance.now(); this.raf = requestAnimationFrame(this.frame);
  }
  private buildOutside(root: THREE.Object3D, ground: THREE.Texture) {
    const scene = new THREE.Scene(), t = this.data.town!, keep = this.o.faith ? "plain" : "faith"; scene.fog = this.fog;
    scene.add(this.sky.mesh, this.hemi, this.sun); this.sun.position.copy(SUN_DIR).multiplyScalar(60);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(72, 120).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: ground })); floor.position.set(0, 0, 2);
    const field = new THREE.Mesh(new THREE.CircleGeometry(190, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#74c454" })); field.position.y = -0.03; scene.add(floor, field);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, h = new THREE.Mesh(new THREE.SphereGeometry(26 + (i % 4) * 6, 18, 10), new THREE.MeshLambertMaterial({ color: ["#6cb84f", "#7cc65c", "#63ad53"][i % 3] })); h.position.set(Math.sin(a) * 108, -14, Math.cos(a) * 122); h.scale.y = 0.75; scene.add(h); }
    root.updateMatrixWorld(true);
    const loose = new Map<string, { mat: string; geo: THREE.BufferGeometry }[]>(), all: THREE.Mesh[] = [];
    root.traverse((m) => { if ((m as THREE.Mesh).isMesh) all.push(m as THREE.Mesh); });
    for (const m of all) {
      const [grp, mat] = nameOf(m).split("__") as [string, keyof Materials];
      if (/^(proto|move)_/.test(grp)) { loose.set(grp, [...(loose.get(grp) ?? []), { mat, geo: floatGeometry(m) }]); continue; }
      if (grp === keep) continue;
      m.material = this.mats[mat] ?? this.mats.solid; const w = m.matrixWorld.clone(); scene.add(m); w.decompose(m.position, m.quaternion, m.scale); m.updateMatrix(); m.matrixAutoUpdate = false;
    }
    this.plantOut(scene, t, loose);
    const one = (n: string) => { const g = new THREE.Group(); for (const p of loose.get(`move_${n}`) ?? []) g.add(new THREE.Mesh(p.geo, this.mats.solid)); return g; };
    for (const s of t.spots.filter((q) => q.id === "swing")) { const g = one("swing"); g.position.set(s.x, 3, s.z); g.rotation.y = s.ry; scene.add(g); this.swings.push({ pivot: g, amp: 0.05, t: Math.random() * 6 }); }
    const [px, pz, prx, prz] = t.marks!.pond as [number, number, number, number];
    for (let i = 0; i < 5; i++) { const d = one("duck"); d.position.set(px, 0.14, pz); scene.add(d); this.ducks.push({ o: d, a: i * 1.3, r: 0.35 + i * 0.12, call: 0 }); }
    this.marks = { pond: [px, pz, prx, prz], pitch: t.marks!.pitch as [number, number, number, number] };
    this.ball = one("ball"); this.ball.position.set(this.marks.pitch[0], 0.24, this.marks.pitch[1]); scene.add(this.ball); this.blob(this.ball, 0.26, scene);
    for (let i = 0; i < 9; i++) { const c = one("cloud"); c.position.set(-90 + ((i * 47) % 180), 30 + (i % 4) * 5, -80 + ((i * 61) % 150)); c.scale.setScalar(1.3 + (i % 3) * 0.6); c.traverse((q) => { if ((q as THREE.Mesh).isMesh) (q as THREE.Mesh).material = CLOUD; }); scene.add(c); this.drift.push({ o: c, v: 0.5 + (i % 3) * 0.3, bob: 0 }); }
    for (const [x, y, z, v] of [[-14, 15, -34, 0.35], [22, 21, 6, -0.28]] as const) { const b = one("balloon"); b.position.set(x, y, z); b.scale.setScalar(0.9); scene.add(b); this.drift.push({ o: b, v, bob: 1.2 }); }
    // pools of lamplight, soft shadows, confetti, tap marker
    const soft = softDisc(), lamps = t.inst!.lamp!;
    this.pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: soft, color: "#ffb45a", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false }), lamps.length); lamps.forEach((l, i) => this.pools.setMatrixAt(i, new THREE.Matrix4().makeTranslation(l[0]!, 0.05, l[2]!))); scene.add(this.pools);
    this.bits = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial(), 120); this.bits.frustumCulled = false; for (let i = 0; i < 120; i++) { this.bits.setMatrixAt(i, ZERO); this.bits.setColorAt(i, new THREE.Color("#fff")); this.bit.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, s: 1, g: 9 }); } scene.add(this.bits);
    this.marker = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.4, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#F2B33D", transparent: true, depthWrite: false })); this.marker.visible = false; scene.add(this.marker);
    this.pup = new Puppy(this.parts); this.pup.root.position.set(this.pos.x + 1.2, 0, this.pos.z + 0.6); scene.add(this.pup.root); this.blob(this.pup.root, 0.3, scene);
    const g = t.spots.find((s) => s.id === "garden"); if (g) { this.plant.position.set(g.x, 0, g.z - 1.15); scene.add(this.plant); this.drawPlant(); }
    const live = t.spots.filter((s) => !s.only || s.only !== keep);
    this.outside = { scene, solids: [...t.solids], spots: live, bounds: null };
    FRIENDS.slice(0, this.q.friends).forEach((f, i, all) => {
      const c = new Champ(this.parts, f.avatar), el = document.createElement("div"); el.className = "absolute left-0 top-0 hidden w-max max-w-[190px] rounded-2xl border-2 border-ink bg-[#FFFDF7] px-3 py-1.5 text-[13px] font-extrabold leading-snug text-ink shadow-[0_3px_0_var(--ink)]"; this.labels.appendChild(el);
      scene.add(c.root); this.blob(c.root, 0.42, scene); this.friends.push({ champ: c, name: f.name, at: Math.floor(((i + 0.5) / all.length) * (t.path!.length - 1)), dir: i % 2 ? 1 : -1, wait: 0, el, said: 0, line: i });
      const p = t.path![this.friends[i]!.at]!; c.root.position.set(p[0]! + 0.9, 0, p[1]!);
    });
    for (const s of live.filter((q) => q.id.startsWith("door:"))) {
      const el = document.createElement("button"); el.type = "button"; el.tabIndex = -1; el.textContent = placeLabel(s.id.slice(5) as PlaceId, this.o.faith); el.className = "pointer-events-auto absolute left-0 top-0 hidden whitespace-nowrap rounded-full border-2 border-ink bg-[#FFFDF7] px-3 py-1 text-[13px] font-black text-ink shadow-[0_3px_0_var(--ink)] active:translate-y-px";
      el.onclick = () => { this.sound.unlock(); this.goTo(s); }; this.labels.appendChild(el); this.doorEls.push({ el, spot: s });
    }
  }
  private marks!: { pond: [number, number, number, number]; pitch: [number, number, number, number] };
  /** Trees, flowers and fences: one draw per kind per patch of town, so what is behind you costs nothing. */
  private plantOut(scene: THREE.Scene, t: Area, loose: Map<string, { mat: string; geo: THREE.BufferGeometry }[]>) {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), CELL = 30;
    for (const [kind, list] of Object.entries(t.inst!)) {
      const parts = loose.get(`proto_${kind}`) ?? [], cells = new Map<string, number[][]>(), light = /flower|grass|rock/.test(kind);
      for (const i of list) { const k = `${Math.floor(i[0]! / CELL)},${Math.floor(i[2]! / CELL)}`; cells.set(k, [...(cells.get(k) ?? []), i]); }
      const body = parts.filter((p) => p.mat !== "glow").map((p) => p.geo), glow = parts.filter((p) => p.mat === "glow").map((p) => p.geo);
      for (const [geos, mat] of [[body, /lamp|rock|fence/.test(kind) ? this.mats.solid : this.mats.leaf], [glow, this.mats.glow]] as const) {
        if (!geos.length) continue; const geo = geos.length > 1 ? mergeGeometries(geos)! : geos[0]!;
        for (const items of cells.values()) {
          const im = new THREE.InstancedMesh(geo, mat, items.length);
          items.forEach((i, n) => im.setMatrixAt(n, m4.compose(new THREE.Vector3(i[0], i[1], i[2]), q.setFromAxisAngle(up, i[3]!), new THREE.Vector3(i[4], i[4], i[4]))));
          im.computeBoundingSphere(); scene.add(im); this.far.push({ mesh: im, reach: light ? this.q.small : this.q.fog[1] });
        }
      }
    }
  }
  private blob(of: THREE.Object3D, r: number, scene?: THREE.Scene) { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.6, r * 2.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDisc(), color: "#0b1a12", transparent: true, opacity: 0.42, depthWrite: false })); m.renderOrder = 1; (scene ?? (of.userData.free = true, null))?.add(m); this.blobs.push({ mesh: m, of }); }
  private async room(id: PlaceId): Promise<Scene> {
    const got = this.rooms.get(id); if (got) return got;
    const gltf = await this.loader.loadAsync(`/town/${id}.glb`), a = this.data[id]!, scene = new THREE.Scene(), hide = this.o.faith ? "plain" : "faith"; let paint: THREE.MeshBasicMaterial | undefined;
    scene.background = new THREE.Color("#0B1026"); scene.add(new THREE.HemisphereLight("#fff6e8", "#d8b48c", 2.3)); const d = new THREE.DirectionalLight("#fff3dc", 1.3); d.position.set(3, 8, 5); scene.add(d);
    const ms: THREE.Mesh[] = []; gltf.scene.traverse((m) => { if ((m as THREE.Mesh).isMesh) ms.push(m as THREE.Mesh); }); gltf.scene.updateMatrixWorld(true);
    for (const m of ms) {
      const [grp, mat] = nameOf(m).split("__") as [string, string]; if (grp === hide) continue;
      m.material = mat === "glow" ? this.mats.roomGlow : this.mats.room;
      if (grp === "paint") { paint = this.mats.room.clone() as THREE.MeshBasicMaterial; paint.onBeforeCompile = this.mats.room.onBeforeCompile; paint.customProgramCacheKey = this.mats.room.customProgramCacheKey; paint.color.set(WALLS[store.get("wall", 0) % WALLS.length]!); m.material = paint; }
      m.matrixWorld.decompose(m.position, m.quaternion, m.scale); scene.add(m);
    }
    const out = a.solids.slice(0, 4), w = -out[2]![0] - out[2]![2], dd = -out[0]![1] - out[0]![3];
    const s: Scene = { scene, solids: a.solids, spots: a.spots.filter((q) => q.only !== hide), bounds: [w, dd, ROOF[id]], paint };
    if (id === "profile") this.fillCard(scene, a.spots.find((q) => q.id === "card")!);
    if (id === "home") { const cv = document.createElement("canvas"); cv.width = 256; cv.height = 146; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const p = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.92), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); p.position.set(7.07, 1.145, 2.2); p.rotation.y = -Math.PI / 2; p.visible = false; scene.add(p); this.tv = { ctx: cv.getContext("2d")!, tex }; p.name = "tv"; }
    this.rooms.set(id, s); return s;
  }
  /** The giant Champ Card in the museum shows the kid's own Champ. */
  private fillCard(scene: THREE.Scene, s: Spot) {
    const cv = document.createElement("canvas"); cv.width = 420; cv.height = 600; const c = cv.getContext("2d")!; const g = c.createLinearGradient(0, 0, 420, 600); g.addColorStop(0, "#2F5BFF"); g.addColorStop(1, "#1A2C80"); c.fillStyle = g; c.fillRect(0, 0, 420, 600);
    c.fillStyle = "rgba(255,255,255,.08)"; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(210, 330); c.arc(210, 330, 520, (i * Math.PI * 2) / 9, (i * Math.PI * 2) / 9 + 0.35); c.fill(); }
    const font = getComputedStyle(document.documentElement).getPropertyValue("--font-archivo") || "sans-serif"; c.textAlign = "center"; c.fillStyle = "#F2B33D"; c.font = `italic 900 30px ${font}`; c.fillText(this.o.level.toUpperCase(), 210, 52);
    c.fillStyle = "#FFF8EC"; let size = 74; do { c.font = `italic 900 ${size}px ${font}`; size -= 4; } while (c.measureText(this.o.name.toUpperCase()).width > 370 && size > 24); c.fillText(this.o.name.toUpperCase(), 210, 122); c.fillStyle = "#F2B33D"; c.font = `900 32px ${font}`; c.fillText(`${this.o.points} CHAMP POINTS`, 210, 568);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 3), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); m.position.set(s.x, s.y, s.z); scene.add(m);
    const star = new Champ(this.parts, this.o.avatar); star.root.position.set(s.x, 0.95, s.z + 0.3); star.root.scale.setScalar(1.25); star.setPose("wave"); scene.add(star.root); this.statues.push({ champ: star, scene });
  }
  private statues: { champ: Champ; scene: THREE.Scene }[] = [];

  // ---------------------------------------------------------------- input
  private listen(c: HTMLCanvasElement) {
    const on = <K extends keyof WindowEventMap>(t: EventTarget, k: K, f: (e: WindowEventMap[K]) => void, o?: AddEventListenerOptions) => { t.addEventListener(k, f as EventListener, o); this.off.push(() => t.removeEventListener(k, f as EventListener)); };
    const ptr = new Map<number, { x: number; y: number; x0: number; y0: number; t: number }>(); let pinch = 0;
    on(c, "pointerdown", (e) => { this.sound.unlock(); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }); c.setPointerCapture(e.pointerId); pinch = 0; });
    on(c, "pointermove", (e) => {
      const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (ptr.size === 2) { const [a, b] = [...ptr.values()] as [typeof p, typeof p], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) this.zoom((pinch - d) * 0.02); pinch = d; return; }
      if (Math.hypot(p.x - p.x0, p.y - p.y0) < 7) return; this.yaw -= dx * 0.0065; this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.004, -0.12, 1.15); this.look = this.clock;
    });
    const up = (e: PointerEvent) => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (p && e.type === "pointerup" && ptr.size === 0 && performance.now() - p.t < 350 && Math.hypot(p.x - p.x0, p.y - p.y0) < 9) this.tap(e.clientX, e.clientY); };
    on(c, "pointerup", up); on(c, "pointercancel", up); on(c, "wheel", (e) => { e.preventDefault(); this.zoom(e.deltaY * 0.004); }, { passive: false });
    on(window, "keydown", (e) => {
      if ((e.target as HTMLElement).closest?.("input,textarea,dialog,[role=dialog]") || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(k)) { this.keys.add(k); e.preventDefault(); this.sound.unlock(); }
      else if (e.target !== document.body && (e.target as HTMLElement).tagName === "BUTTON") return;
      else if (k === " ") { e.preventDefault(); this.jump(); } else if (k === "e" || k === "enter") this.use();
    });
    on(window, "keyup", (e) => this.keys.delete(e.key.toLowerCase())); on(window, "blur", () => this.keys.clear());
    const vis = () => { if (document.hidden) { cancelAnimationFrame(this.raf); this.raf = 0; } else if (!this.raf && this.state.phase === "ready" && !this.dead) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); } }; document.addEventListener("visibilitychange", vis); this.off.push(() => document.removeEventListener("visibilitychange", vis));
    c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (!this.dead) this.set({ phase: "failed" }); });
  }
  private zoom(d: number) { this.dist = THREE.MathUtils.clamp(this.dist + d, 2.2, 9); }
  setStick(x: number, y: number) { this.stick.set(x, y); }
  jump() { this.sound.unlock(); if (this.busy || this.ride) return; if (this.seat) return this.stand(); if (this.grounded) { this.vy = 5.6; this.grounded = false; this.sound.play("pop"); } }
  private tap(cx: number, cy: number) {
    if (this.busy || this.state.phase !== "ready") return; const r = this.renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2), this.camera); const o = ray.ray.origin, d = ray.ray.direction; let hit: THREE.Vector3 | null = null;
    for (let t = 0.6; t < 60; t += 0.12) { const p = o.clone().addScaledVector(d, t); if (p.y <= 0) { hit = p; break; } if (t > this.camNow * 0.8 && this.here.solids.some((s) => p.y < Math.min(s[5], 4) && s[5] > 0.3 && inside(s, p.x, p.z, 0))) { hit = p; break; } }
    if (!hit) return; const spot = this.here.spots.filter((s) => s.id !== "card").map((s) => ({ s, d: Math.hypot(s.x - hit.x, s.z - hit.z) })).filter((q) => q.d < Math.min(1.5, q.s.r + 0.3)).sort((a, b) => a.d - b.d)[0]?.s;
    if (spot) this.goTo(spot); else this.walkTo(hit.x, hit.z, null);
  }
  /** Walk to something and use it on arrival. */
  private goTo(s: Spot) { if (this.near === s && Math.hypot(s.x - this.pos.x, s.z - this.pos.z) < s.r) { this.near = s; this.use(); return; } this.walkTo(s.x, s.z, s); }
  private walkTo(x: number, z: number, then: Spot | null) {
    if (this.seat) this.stand(); const r = this.findPath(x, z); if (!r.length) return; this.route = r; this.then = then; this.stuck = 0; const e = r[r.length - 1]!; this.marker.position.set(e.x, 0.06, e.y); this.marker.visible = true; if (this.marker.parent !== this.here.scene) this.here.scene.add(this.marker);
  }
  private findPath(gx: number, gz: number): THREE.Vector2[] {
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
    if (this.busy || this.state.phase !== "ready") return; this.sound.unlock();
    if (target in DOORS) return this.enter(target as PlaceId);
    const find = { playground: "slide", pond: "ducks", garden: "garden", square: "fountain" }[target as string], s = find ? this.outside.spots.find((q) => q.id === find) : null, [px, pz] = this.marks.pitch;
    await this.cut(() => { this.show(null); if (s) { const p = this.openGround(s.x, s.z + s.r + 0.8); this.pos.set(p.x, 0, p.y); this.turn(Math.atan2(s.x - p.x, s.z - p.y)); } else if (target === "pitch") { this.pos.set(px - 1.6, 0, pz); this.turn(Math.PI / 2); } else if (target === "campfire") { this.pos.set(23.2, 0, -3.6); this.turn(Math.PI / 2); } else { this.pos.set(0, 0, 59.6); this.turn(Math.PI); this.pitch = 0.04; } });
  }
  private openGround(x: number, z: number) { const keep = this.pos.clone(); this.pos.set(x, 0, z); const p = this.findPath(x, z); this.pos.copy(keep); return p[p.length - 1] ?? new THREE.Vector2(x, z); }
  private turn(a: number) { this.face = a; this.yaw = a; this.pitch = 0.24; }
  private standAt(d: Spot) { this.pos.set(d.x + Math.sin(d.ry) * 2.4, 0, d.z + Math.cos(d.ry) * 2.4); this.turn(d.ry); this.pos.y = this.support(this.pos.x, this.pos.z, 9) ?? 0; }
  private async cut(fn: () => void | Promise<void>) {
    this.busy = true; this.route = []; this.then = null; this.marker.visible = false; if (this.seat) this.stand(); this.dropProp(); this.set({ busy: true, action: null }); await wait(this.o.calm ? 120 : 260); if (this.dead) return;
    try { await fn(); } catch { this.o.onToast("That door is stuck. Check your internet and try again."); }
    if (this.dead) return; this.vel.set(0, 0, 0); this.near = null; this.camNow = this.dist; this.set({ place: this.place }); await wait(80); this.busy = false; this.set({ busy: false }); this.save();
  }
  async enter(id: PlaceId) {
    await this.cut(async () => { this.sound.play("door"); await this.show(id); const b = this.here.bounds!; this.pos.set(0, 0, b[1] - 3.4); this.turn(Math.PI); this.o.onDid(id === "class" ? "class" : "explore"); });
  }
  async leave() { const id = this.place; await this.cut(() => { this.sound.play("door"); this.show(null); const d = this.outside.spots.find((s) => s.id === `door:${id}`); if (d) this.standAt(d); }); }
  private show(id: null): void; private show(id: PlaceId): Promise<void>;
  private show(id: PlaceId | null): Promise<void> | void {
    const put = (s: Scene) => { this.here = s; this.place = id; s.scene.add(this.me.root); for (const b of this.blobs) if (b.of === this.me.root) s.scene.add(b.mesh); s.scene.add(this.bits, this.marker); this.dist = id ? 4.3 : 5.2; };
    if (!id) return put(this.outside); return this.room(id).then((s) => { if (!this.dead) put(s); });
  }
  private save() { try { sessionStorage.setItem(LAST, JSON.stringify({ place: this.place, x: this.pos.x, z: this.pos.z, yaw: this.yaw })); } catch { /* ignore */ } }

  // ---------------------------------------------------------------- doing things
  /** What the big gold button does. */
  use() {
    this.sound.unlock(); if (this.busy) return; if (this.ride) { this.hopOff = true; return; } if (this.seat) return this.stand(); const s = this.near; if (!s) return; this.route = [];
    this.save(); const at = new THREE.Vector3(s.x, s.y, s.z), id = s.id, turn = () => { this.face = Math.atan2(s.x - this.pos.x, s.z - this.pos.z); };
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
      case "act:cook": this.sound.play("sizzle"); this.puff(at, ["#ffffff", "#e9eef5"], 14, 1.2, -1); this.after(1.5, () => { this.sound.play("ding"); this.eat("#F0B45A", "Pancakes! You made breakfast."); }); return;
      case "act:snack": return this.eat("#E23B2E", "Crunch. An apple keeps you going."); case "act:popcorn": return this.eat("#FFF3C4", "Popcorn! Share some with a friend."); case "act:cocoa": return this.eat("#8A5A32", "Mmm, warm cocoa."); case "market:fruit": return this.eat("#F29A2E", "Fresh from the market.");
      case "market:toys": case "act:toys": this.puff(at, CONFETTI, 24, 3.4, 9); this.sound.play("boing"); return say("Toys everywhere! Remember to tidy up."); case "market:books": this.sound.play("ding"); day_("read"); return this.o.onRoute(this.o.faith ? "reading" : "collection");
      case "act:tv": { const p = this.here.scene.getObjectByName("tv"); if (p) { p.visible = !p.visible; this.sound.play("pop"); const sofa = this.here.spots.filter((q) => q.id === "act:sit").sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0]; if (p.visible && sofa) say("Champ TV is on."); } return; }
      case "act:paint": { const n = (store.get("wall", 0) + 1) % WALLS.length; store.set("wall", n); this.here.paint?.color.set(WALLS[n]!); this.puff(at.setY(1.4), [WALLS[n]!], 20, 2.4, 4); this.sound.play("splash"); return say("New wall colour. It stays until you change it."); }
      case "act:globe": this.sound.play("whoosh"); return say(`Spin! You landed on ${pick(["Nigeria", "Ireland", "Brazil", "Japan", "Kenya", "Canada", "India", "Ghana", "Australia", "Peru", "Egypt", "Norway"])}.`);
      case "act:fish": this.puff(at, ["#F29A2E"], 8, 0.8, 2); this.sound.play("splash"); return say("The fish are happy you came.");
      case "act:post": this.sound.play("whoosh"); day_("kind"); return this.o.onOverlay("kind");
      case "act:hockey": this.sound.play("kick"); this.after(0.3, () => this.sound.play("kick")); this.after(0.7, () => { const w = Math.random() > 0.35; this.sound.play(w ? "cheer" : "whoosh"); say(w ? "Goal! What a shot." : "Saved! Try again."); }); return;
      case "act:hoop": return this.shoot(s); case "act:podium": this.hop(new THREE.Vector3(s.x, s.y, s.z - 0.1), s.ry, () => { this.me.setPose("cheer"); this.puff(new THREE.Vector3(s.x, 2.6, s.z), CONFETTI, 60, 4.5, 7); this.sound.play("cheer"); say(`Hooray for ${this.o.name}!`); this.after(3, () => this.me.setPose("stand")); }); return;
      case "act:gong": this.sound.play("gong"); this.puff(at, ["#F2B33D"], 14, 3, 5); return;
      case "fountain": this.sound.play("splash"); this.puff(at.setY(1.6), ["#8FD3F2", "#ffffff", "#F2B33D"], 26, 3.4, 9); return say("Plop. Make a wish.");
      case "ducks": this.puff(new THREE.Vector3(s.x - 1.8, 0.6, s.z), ["#E9C98A"], 14, 2.2, 7); this.ducks.forEach((d) => { d.call = this.clock + 7; }); this.sound.play("quack"); this.after(1.6, () => this.sound.play("quack")); day_("play"); return say("Here they come!");
      case "slide": return this.slide(s); case "swing": return this.swing(s);
      case "trampoline": day_("play"); this.hop(new THREE.Vector3(s.x, 0.55, s.z), this.face, () => { let n = 0; const go = () => { if (n++ > 6 || this.route.length || this.stick.lengthSq() > 0.05) return; this.vy = 8.2; this.grounded = false; this.sound.play("boing"); this.after(1.35, go); }; go(); }); return;
      case "sandpit": this.me.setPose("kneel"); this.puff(at.setY(0.3), ["#DDBB78", "#F2DCA6"], 18, 1.8, 7); day_("play"); this.after(2.2, () => { this.me.setPose("stand"); this.castle(s); this.sound.play("ding"); say("A sandcastle!"); }); return;
      case "garden": return this.garden(s);
    }
  }
  private after(t: number, fn: () => void) { this.timers.push({ at: this.clock + t, fn }); }
  private sit(s: Spot, pose: Pose) { this.seat = { spot: s, from: this.pos.clone() }; this.pos.set(s.x, s.y, s.z); this.face = s.ry; this.vel.set(0, 0, 0); this.me.setPose(pose); this.route = []; this.set({ seated: true }); }
  private stand() { const s = this.seat; if (!s) return; this.seat = null; const p = s.from; this.pos.copy(p); this.me.setPose("stand"); this.set({ seated: false }); }
  private dropProp() { this.prop?.removeFromParent(); this.prop = null; }
  private eat(c: string, text: string) {
    this.dropProp(); const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshLambertMaterial({ color: c })); m.scale.y = c === "#F0B45A" ? 0.4 : 1; this.me.body.children.find((q) => q.position.x > 0.2)?.add(m); m.position.set(0.04, -0.36, 0.05); this.prop = m;
    if (!this.seat) this.me.setPose("stand"); this.sound.play("eat"); this.after(0.7, () => this.sound.play("eat")); this.after(1.6, () => { this.dropProp(); this.o.onToast(text); this.o.onDid("eat"); });
  }
  /** Leap to a point, then do something there. */
  private hop(to: THREE.Vector3, face: number, then: () => void) { const a = this.pos.clone(); let t = 0; this.face = face; this.ride = { step: (dt) => { t = Math.min(1, t + dt / 0.55); this.pos.lerpVectors(a, to, t); this.pos.y += Math.sin(t * Math.PI) * 0.9; if (t < 1) return true; this.vy = 0; then(); return false; } }; this.sound.play("pop"); }
  private slide(s: Spot) {
    this.o.onDid("play"); const P = [[-0.55, 0, 1.55], [-0.55, 1.87, 0.75], [0, 1.87, 0], [0.5, 1.9, 0.6], [0.5, 1.72, 1.5], [0.5, 0.8, 3.1], [0.5, 0.44, 3.7], [0.5, 0.38, 4.4], [0.5, 0, 5.2]].map((p) => new THREE.Vector3(s.x + 0.55 + p[0]!, p[1]!, s.z - 1.7 + p[2]!)), T = [0.4, 1.1, 0.5, 0.45, 0.3, 0.5, 0.25, 0.3, 0.25]; let i = 0, t = 0, from = this.pos.clone();
    this.ride = { step: (dt) => { t += dt / T[i]!; const to = P[i]!; this.pos.lerpVectors(from, to, Math.min(1, t)); if (i === 1) { this.face = Math.PI; this.me.setPose("stand"); } if (i >= 3) this.face = 0; this.me.setPose(i >= 4 && i < 8 ? "slide" : "stand"); if (t < 1) return true; from = to.clone(); t = 0; i++; if (i === 4) this.sound.play("whoosh"); if (i < P.length) return true; this.me.setPose("stand"); this.sound.play("cheer"); return false; } };
  }
  private swing(s: Spot) {
    this.o.onDid("play"); const w = this.swings.reduce((a, b) => (Math.hypot(b.pivot.position.x - s.x, b.pivot.position.z - s.z) < Math.hypot(a.pivot.position.x - s.x, a.pivot.position.z - s.z) ? b : a)), from = this.pos.clone(); let t = 0; this.hopOff = false; this.me.setPose("sit"); this.face = s.ry; w.t = 0; this.set({ seated: true });
    this.ride = { step: (dt) => { t += dt; const moving = this.hopOff || this.stick.lengthSq() > 0.2 || this.keys.size > 0 || this.route.length > 0; w.amp = Math.min(this.o.calm ? 0.35 : 0.85, 0.15 + t * 0.12); const a = w.pivot.rotation.x, q = new THREE.Vector3(0, -2.38, 0).applyAxisAngle(X, a).applyAxisAngle(Y, s.ry); this.pos.copy(w.pivot.position).add(q); this.me.root.rotation.set(a, s.ry, 0, "YXZ"); if (t > 1 && moving) { this.pos.copy(from); this.me.root.rotation.set(0, s.ry, 0); this.me.setPose("stand"); this.set({ seated: false }); return false; } return true; } };
  }
  private shoot(s: Spot) {
    const b = this.ball.clone(); this.here.scene.add(b); b.traverse((m) => { if ((m as THREE.Mesh).isMesh) (m as THREE.Mesh).material = ORANGE; }); const a = this.pos.clone().setY(1.2), sx = Math.sin(s.ry), sz = Math.cos(s.ry), hoop = new THREE.Vector3(s.x - sx * 2.52, 2.38, s.z - sz * 2.52), hit = Math.random() < 0.7, end = hit ? hoop : hoop.clone().add(new THREE.Vector3(0.45, 0.2, 0)); let t = 0; this.sound.play("whoosh"); this.me.setPose("cheer");
    this.fx.push((dt) => { t += dt / 0.85; if (t < 1) { b.position.lerpVectors(a, end, t); b.position.y += Math.sin(t * Math.PI) * 1.3; b.rotation.x -= dt * 9; return true; } b.position.y -= dt * (3 + t * 3); if (t - dt / 0.85 < 1) { this.me.setPose("stand"); if (hit) { this.hoops++; this.sound.play("cheer"); this.puff(hoop, CONFETTI, 24, 2.6, 7); this.o.onToast(`Swish! ${this.hoops} in.`); } else { this.sound.play("kick"); this.o.onToast("So close! Have another go."); } } if (b.position.y > 0.2) return true; b.removeFromParent(); return false; });
  }
  private fx: ((dt: number) => boolean)[] = [];
  private castle(s: Spot) { const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: "#E3C07C" }); for (const [x, z, r, h] of [[0, 0, 0.3, 0.42], [-0.32, 0.12, 0.17, 0.52], [0.3, 0.14, 0.17, 0.48]] as const) { const t = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, h, 10), m); t.position.set(x, h / 2, z); const c = new THREE.Mesh(new THREE.ConeGeometry(r * 0.9, 0.2, 10), m); c.position.set(x, h + 0.1, z); g.add(t, c); } const a = this.castles++ * 1.7; g.position.set(s.x - 0.3 + Math.cos(a) * 0.75, 0.12, s.z + Math.sin(a) * 0.6); this.outside.scene.add(g); if (this.castles > 5) this.castles = 0; }
  private castles = 0;
  /** One plant, one stage a day. It never dies: missing a day costs nothing. */
  private garden(s: Spot) {
    const g = store.get("garden", { stage: 0, day: -1, picked: 0 }); this.me.setPose("kneel"); this.after(1.7, () => this.me.setPose("stand")); this.o.onDid("garden"); this.puff(new THREE.Vector3(s.x, 1.1, s.z - 1.1), ["#8FD3F2"], 20, 1.2, 9); this.sound.play("splash");
    if (g.stage >= 5) { store.set("garden", { stage: 1, day: day(), picked: g.picked + 1 }); this.after(1.7, () => { this.drawPlant(); this.sound.play("cheer"); this.puff(new THREE.Vector3(s.x, 1.4, s.z - 1.1), CONFETTI, 30, 3, 6); this.o.onToast("You picked your sunflower and planted a new seed."); }); return; }
    if (g.day === day()) { this.after(1.7, () => this.o.onToast("Watered. It will be taller tomorrow.")); return; }
    store.set("garden", { stage: g.stage + 1, day: day(), picked: g.picked }); this.after(1.7, () => { this.drawPlant(); this.sound.play("ding"); this.o.onToast(g.stage === 0 ? "You planted a seed. Water it each day you visit." : "Look, it grew!"); });
  }
  private drawPlant() {
    const n = store.get("garden", { stage: 0, day: -1, picked: 0 }).stage, L = (c: string) => new THREE.MeshLambertMaterial({ color: c }); this.plant.clear(); const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.25, 0.42, 18), L("#FF5A3C")); pot.position.y = 0.21; const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 18), L("#5A3B26")); soil.position.y = 0.42; this.plant.add(pot, soil); if (!n) return;
    const h = 0.18 + n * 0.24, stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, h, 8), L("#4FA03C")); stem.position.y = 0.42 + h / 2; this.plant.add(stem); for (let i = 0; i < n; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 6), L("#66B84A")); l.scale.set(1, 0.18, 0.5); l.position.set(i % 2 ? 0.12 : -0.12, 0.5 + i * 0.2, 0); l.rotation.z = i % 2 ? 0.5 : -0.5; this.plant.add(l); }
    if (n >= 4) { const f = new THREE.Group(), k = n === 5 ? 1.25 : 0.6; for (let i = 0; i < 12; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), L("#F2B33D")), a = (i / 12) * Math.PI * 2; p.scale.set(1.3, 0.55, 0.3); p.position.set(Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0); p.rotation.z = a; f.add(p); } const c = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), L("#6B4226")); c.scale.z = 0.4; f.add(c); f.scale.setScalar(k); f.position.set(0, 0.46 + h, 0.05); this.plant.add(f); }
  }
  puff(p: THREE.Vector3, cols: string[], n: number, v: number, g: number) { if (this.o.calm) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const k = this.bitN++ % 120, b = this.bit[k]!, a = Math.random() * 6.28, e = Math.random(); b.p.copy(p); b.v.set(Math.cos(a) * v * 0.45 * e, v * (0.5 + Math.random() * 0.6), Math.sin(a) * v * 0.45 * e); b.life = 1 + Math.random() * 0.7; b.s = 0.6 + Math.random() * 0.8; b.g = g; this.bits.setColorAt(k, new THREE.Color(pick(cols))); } this.bits.instanceColor!.needsUpdate = true; }

  // ---------------------------------------------------------------- every frame
  hour() { const d = new Date(); return (d.getHours() + d.getMinutes() / 60 + this.hourShift) % 24; }
  /** Highest thing under the feet that can be stepped onto from height y. */
  private support(x: number, z: number, y: number): number { let top = 0; for (const s of this.here.solids) if (s[5] <= y + 0.32 && s[5] > top && inside(s, x, z, 0.1)) top = s[5]; return top; }
  /** Slide a town friend round anything solid, always the same way so they do not dither. */
  private shove(p: THREE.Vector3, d: number) { for (const s of this.outside.solids) { if (s[5] < 0.4 || !inside(s, p.x, p.z, 0.4)) continue; const dx = p.x - s[0], dz = p.z - s[1], l = Math.hypot(dx, dz) || 1; p.x += ((dx / l) * 0.05 - (dz / l) * 0.03); p.z += ((dz / l) * 0.05 + (dx / l) * 0.03); if (d < 1.4) p.x += 0.001; } }
  private push() {
    for (let k = 0; k < 2; k++) for (const s of this.here.solids) {
      if (s[5] <= this.pos.y + 0.32) continue; const c = Math.cos(s[4]), q = Math.sin(s[4]), dx = this.pos.x - s[0], dz = this.pos.z - s[1], lx = dx * c - dz * q, lz = dx * q + dz * c, ex = s[2] + R - Math.abs(lx), ez = s[3] + R - Math.abs(lz); if (ex <= 0 || ez <= 0) continue;
      let ox = 0, oz = 0; if (ex < ez) ox = ex * (lx < 0 ? -1 : 1); else oz = ez * (lz < 0 ? -1 : 1); this.pos.x += ox * c + oz * q; this.pos.z += -ox * q + oz * c;
    }
    const b = this.here.bounds; if (b) { this.pos.x = THREE.MathUtils.clamp(this.pos.x, -b[0] + R, b[0] - R); this.pos.z = THREE.MathUtils.clamp(this.pos.z, -b[1] + R, b[1] - R); } else { this.pos.x = THREE.MathUtils.clamp(this.pos.x, -33, 33); this.pos.z = THREE.MathUtils.clamp(this.pos.z, -53.3, 60.4); }
  }
  private frame = (now: number) => {
    if (this.dead) return; this.raf = requestAnimationFrame(this.frame); const raw = (now - this.last) / 1000; if (raw < this.q.gap) return; this.last = now; this.tick(Math.min(raw, 0.05));
    // Drop resolution, never frames, on a phone that is struggling.
    if (raw < 0.25) this.slow = this.slow * 0.97 + raw * 0.03; if (this.clock > 3 && this.slow > (this.q.gap ? 0.045 : 0.03) && this.ratio > 0.8) { learnSlower(this.o.quality); this.ratio = Math.max(0.8, this.ratio * 0.82); this.renderer.setPixelRatio(this.ratio); this.resize(); this.slow = 0.02; }
  };
  /** One step of town life. Public so tests can run time without waiting for it. */
  tick(dt: number) { this.clock += dt; uniforms.uTime.value = this.clock; for (const t of this.timers.filter((q) => q.at <= this.clock)) { this.timers.splice(this.timers.indexOf(t), 1); t.fn(); } this.move(dt); this.aim(dt); this.life(dt); this.notice(); this.renderer.render(this.here.scene, this.camera); }
  private move(dt: number) {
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
    if (want > 0.3) { const a = Math.atan2(this.vel.x, this.vel.z); this.face += Math.atan2(Math.sin(a - this.face), Math.cos(a - this.face)) * Math.min(1, dt * 11); if (this.me.pose !== "stand") this.me.setPose("stand"); if (this.clock - this.look > 1.4 && v.length() < 0.12) this.yaw += Math.atan2(Math.sin(this.face - this.yaw), Math.cos(this.face - this.yaw)) * Math.min(1, dt * 1.7); else if (this.clock - this.look > 1.4) this.yaw -= v.x * dt * 1.5; }
    if (this.grounded && moved > 0.6) { this.stepT -= dt * moved; if (this.stepT < 0) { this.stepT = 1.15; this.sound.play("step"); } }
    this.pose(dt, Math.min(moved, sp), !this.grounded);
  }
  private pose(dt: number, speed: number, air: boolean) { const r = this.me.root; r.position.copy(this.pos); if (!this.ride) r.rotation.set(0, this.face, 0); if (this.seat?.spot.id === "act:sleep") { r.position.z -= 0.55; r.position.y += 0.12; } this.me.update(dt, speed, air); }
  private aim(dt: number) {
    const b = this.here.bounds, tall = this.camera.aspect < 0.8, d0 = this.dist * (tall ? 1.12 : 1), t = new THREE.Vector3(this.pos.x, this.pos.y + EYE + (this.seat ? -0.25 : 0), this.pos.z), cp = Math.cos(this.pitch), dir = new THREE.Vector3(-Math.sin(this.yaw) * cp, Math.sin(this.pitch) + 0.12, -Math.cos(this.yaw) * cp); let d = d0;
    for (let q = 0.5; q <= d0; q += 0.18) { const x = t.x + dir.x * q, y = t.y + dir.y * q, z = t.z + dir.z * q; if (y < 0.25 || (b && (Math.abs(x) > b[0] - 0.25 || Math.abs(z) > b[1] - 0.25 || y > b[2] - 0.25)) || this.here.solids.some((s) => s[5] > Math.max(1.35, y) && s[2] > 0.45 && inside(s, x, z, 0.22))) { d = Math.max(0.9, q - 0.2); break; } }
    this.camNow += (d - this.camNow) * Math.min(1, dt * (d < this.camNow ? 16 : 3.5)); this.camera.position.copy(t).addScaledVector(dir, this.camNow); this.camera.lookAt(t.x, t.y + 0.12, t.z); this.camera.updateMatrixWorld(); uniforms.uMe.value.set(this.pos.x, this.pos.y + 0.75, this.pos.z).applyMatrix4(this.camera.matrixWorldInverse); this.me.root.visible = this.camNow > 1;
  }
  private life(dt: number) {
    const outside = !this.place, sk = skyAt(this.hour()); this.sound.ambient(dt, outside, sk.night);
    for (const b of this.blobs) { const w = b.of.getWorldPosition(TMP); b.mesh.position.set(w.x, this.support2(w) + 0.03, w.z); const h = Math.max(0, w.y - b.mesh.position.y); b.mesh.visible = b.of.visible && h < 2.5; b.mesh.scale.setScalar(Math.max(0.3, 1 - h * 0.3)); }
    if (this.marker.visible) this.marker.scale.setScalar(1 + Math.sin(this.clock * 6) * 0.12); this.fx = this.fx.filter((f) => f(dt)); this.statues.forEach((s) => { if (s.scene === this.here.scene) { s.champ.root.rotation.y = Math.sin(this.clock * 0.5) * 0.5; s.champ.update(dt, 0, false); } });
    this.bit.forEach((b, i) => { if (b.life <= 0) return; b.life -= dt; b.v.y -= b.g * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < 0.04 && b.g > 0) { b.p.y = 0.04; b.v.set(0, 0, 0); } const s = b.life > 0 ? b.s * Math.min(1, b.life * 3) : 0; this.bits.setMatrixAt(i, M4.makeScale(s, s, s).setPosition(b.p)); }); this.bits.instanceMatrix.needsUpdate = true;
    const tv = this.here.scene.getObjectByName("tv"); if (tv?.visible && this.tv) { drawTv(this.tv.ctx, this.clock); this.tv.tex.needsUpdate = true; }
    this.labels.style.display = outside && !this.busy ? "" : "none"; if (!outside) return;
    uniforms.uNight.value = sk.night; this.sky.set(sk.top, sk.low); this.fog.color.copy(sk.low); this.sun.color.copy(sk.sun); this.sun.intensity = sk.sunI; this.hemi.intensity = sk.hemi; this.hemi.color.copy(sk.top).lerp(WHITE, sk.night > 0.5 ? 0.35 : 0.72); this.sky.mesh.position.copy(this.camera.position); (this.pools.material as THREE.MeshBasicMaterial).opacity = sk.night * 0.55; CLOUD.color.copy(sk.low).lerp(WHITE, 0.75 - sk.night * 0.45);
    for (const { mesh: m, reach } of this.far) m.visible = m.boundingSphere!.center.distanceTo(this.pos) < m.boundingSphere!.radius + reach;
    for (const s of this.swings) { s.t += dt; if (!this.ride) s.amp += (0.05 - s.amp) * dt; s.pivot.rotation.x = Math.sin(s.t * 2.05) * s.amp; }
    for (const c of this.drift) { c.o.position.x += c.v * dt; if (Math.abs(c.o.position.x) > 95) c.o.position.x = -Math.sign(c.v) * 95; if (c.bob) c.o.position.y += Math.sin(this.clock * 0.4 + c.v * 9) * dt * 0.3; }
    const [px, pz, rx, rz] = this.marks.pond; this.ducks.forEach((d, i) => { const near = d.call > this.clock; d.a += dt * (0.12 + i * 0.02); const tx = near ? this.pos.x + (px - this.pos.x) * (0.34 + i * 0.07) : px + Math.cos(d.a) * rx * d.r, tz = near ? this.pos.z + (pz - this.pos.z) * (0.3 + i * 0.07) + (i - 2) * 0.5 : pz + Math.sin(d.a) * rz * d.r, o = d.o, dx = tx - o.position.x, dz = tz - o.position.z, l = Math.hypot(dx, dz), s = Math.min(l, (near ? 1.7 : 0.5) * dt); if (l > 0.05) { o.position.x += (dx / l) * s; o.position.z += (dz / l) * s; o.rotation.y += Math.atan2(Math.sin(Math.atan2(dx, dz) - o.rotation.y), Math.cos(Math.atan2(dx, dz) - o.rotation.y)) * dt * 3; } o.position.y = 0.12 + Math.sin(this.clock * 2 + i) * 0.025; });
    this.football(dt); this.dog(dt); this.walkFriends(dt, sk.night);
    for (const { el, spot } of this.doorEls) this.pin(el, spot.x, spot.y + 2.6, spot.z, 4, 30);
  }
  private support2(p: THREE.Vector3) { let top = 0; for (const s of this.here.solids) if (s[5] <= p.y + 0.1 && s[5] > top && inside(s, p.x, p.z, 0)) top = s[5]; return top; }
  /** Pin a DOM label to a point in the town. */
  private pin(el: HTMLElement, x: number, y: number, z: number, min: number, max: number) {
    const d = Math.hypot(x - this.pos.x, z - this.pos.z), v = TMP.set(x, y, z).project(this.camera), show = d > min && d < max && v.z < 1 && Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.9; if (el.classList.contains("hidden") === show) el.classList.toggle("hidden", !show); if (!show) return; el.style.transform = `translate(-50%,-100%) translate(${(((v.x + 1) / 2) * this.w).toFixed(1)}px,${(((1 - v.y) / 2) * this.h).toFixed(1)}px)`; el.style.opacity = String(THREE.MathUtils.clamp((max - d) / 6, 0, 1));
  }
  private w = 1; private h = 1;
  private football(dt: number) {
    const b = this.ball.position, v = this.ballV, [x, z, a, c] = this.marks.pitch, d = Math.hypot(b.x - this.pos.x, b.z - this.pos.z); if (d < 0.6 && b.y < 1 && Math.hypot(this.vel.x, this.vel.z) > 0.5) { const s = Math.max(6, Math.hypot(this.vel.x, this.vel.z) * 2), dx = this.vel.x * 0.6 + (b.x - this.pos.x) * 3, dz = this.vel.z * 0.6 + (b.z - this.pos.z) * 3, l = Math.hypot(dx, dz) || 1; v.set((dx / l) * s, 2.2, (dz / l) * s); this.sound.play("kick"); this.o.onDid("play"); }
    v.y -= 12 * dt; b.addScaledVector(v, dt); if (b.y < 0.24) { b.y = 0.24; v.y = Math.abs(v.y) > 1 ? -v.y * 0.5 : 0; } const f = Math.exp(-dt * 0.9); v.x *= f; v.z *= f; this.ball.rotation.x += (v.z * dt) / 0.24; this.ball.rotation.z -= (v.x * dt) / 0.24;
    if (Math.abs(b.x - x) > a - 0.4 && Math.abs(b.z - z) < 1.6 && b.y < 1.8) { this.goals++; this.puff(b.clone().setY(1), CONFETTI, 50, 5, 8); this.sound.play("cheer"); this.o.onToast(`Goal! That makes ${this.goals}.`); b.set(x, 0.24, z); v.set(0, 0, 0); }
    if (Math.abs(b.x - x) > a) { b.x = x + Math.sign(b.x - x) * a; v.x *= -0.6; } if (Math.abs(b.z - z) > c) { b.z = z + Math.sign(b.z - z) * c; v.z *= -0.6; }
  }
  private dog(dt: number) {
    const p = this.pup!.root.position, tx = this.pos.x - Math.sin(this.face - 0.8) * 1.3, tz = this.pos.z - Math.cos(this.face - 0.8) * 1.3, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (d > 22) p.set(tx, 0, tz); const want = d > 0.7 ? Math.min(5, d * 1.7) : 0; this.pupV += (want - this.pupV) * Math.min(1, dt * 6); if (d > 0.1) { p.x += (dx / d) * this.pupV * dt; p.z += (dz / d) * this.pupV * dt; const a = this.pupV > 0.3 ? Math.atan2(dx, dz) : Math.atan2(this.pos.x - p.x, this.pos.z - p.z); this.pup!.root.rotation.y += Math.atan2(Math.sin(a - this.pup!.root.rotation.y), Math.cos(a - this.pup!.root.rotation.y)) * Math.min(1, dt * 7); } p.y = this.support2(TMP.set(p.x, p.y + 0.35, p.z)); this.pup!.update(dt, this.pupV);
  }
  private walkFriends(dt: number, night: number) {
    const path = this.data.town!.path!; this.friends.forEach((f, i) => {
      const r = f.champ.root; r.visible = night < 0.85; if (!r.visible) { f.el.classList.add("hidden"); return; } const near = Math.hypot(r.position.x - this.pos.x, r.position.z - this.pos.z), greet = near < 2.6; let sp = 0;
      if (greet) { const a = Math.atan2(this.pos.x - r.position.x, this.pos.z - r.position.z); r.rotation.y += Math.atan2(Math.sin(a - r.rotation.y), Math.cos(a - r.rotation.y)) * Math.min(1, dt * 6); if (f.said < this.clock) { f.said = this.clock + 9; f.line++; f.el.textContent = `${f.name}: ${friendLine(f.line, this.hour(), this.o.name)}`; f.champ.setPose("wave"); this.after(1.8, () => f.champ.setPose("stand")); this.o.onDid("friend"); } }
      else if (f.wait > this.clock) f.champ.setPose("stand"); else {
        const p = path[f.at]!, off = (i % 2 ? 0.8 : -0.8), dx = p[0]! + off - r.position.x, dz = p[1]! - r.position.z, d = Math.hypot(dx, dz); if (d < 0.4 || (d < 3.2 && this.outside.solids.some((s) => s[5] > 0.4 && inside(s, p[0]! + off, p[1]!, 0.45)))) { f.at += f.dir; if (f.at < 1 || f.at > path.length - 2) f.dir *= -1; if (Math.random() < 0.12) f.wait = this.clock + 2 + Math.random() * 4; } else { sp = 1.5; r.position.x += (dx / d) * sp * dt; r.position.z += (dz / d) * sp * dt; this.shove(r.position, d); const a = Math.atan2(dx, dz); r.rotation.y += Math.atan2(Math.sin(a - r.rotation.y), Math.cos(a - r.rotation.y)) * Math.min(1, dt * 5); }
      }
      if (near < 45) f.champ.update(dt, sp, false); this.pin(f.el, r.position.x, 1.55, r.position.z, -1, greet || f.said - 5 > this.clock ? 6 : 0);
    });
  }
  private notice() {
    if (this.busy) return; let best: Spot | null = null, bd = 1e9; if (!this.ride && !this.seat && this.grounded) for (const s of this.here.spots) { if (s.id === "card") continue; const dx = s.x - this.pos.x, dz = s.z - this.pos.z, d = Math.hypot(dx, dz); if (d > s.r) continue; const facing = d > 0.1 ? (dx * Math.sin(this.face) + dz * Math.cos(this.face)) / d : 1, w = d - facing * 0.45; if (w < bd) { bd = w; best = s; } }
    if (!this.route.length || best) this.near = best; const a = this.ride && this.state.seated ? "Hop off" : this.seat ? "Stand up" : this.near ? (this.near.label ?? (this.near.id.startsWith("door:") ? `Go in: ${placeLabel(this.near.id.slice(5) as PlaceId, this.o.faith)}` : ACTIONS[this.near.id] ?? "Look")) : null; this.set({ action: this.seat?.until ? null : a });
  }
  resize() { const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1; this.w = w; this.h = h; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.fov = w / h < 0.8 ? 66 : 56; this.camera.updateProjectionMatrix(); }
  /** For tests and screenshots. */
  debug = { at: () => ({ x: this.pos.x, y: this.pos.y, z: this.pos.z, place: this.place }), put: (x: number, z: number, yaw: number, pitch = 0.24) => { this.pos.set(x, 0, z); this.turn(yaw); this.pitch = pitch; this.camNow = this.dist; this.route = []; }, hour: (h: number) => { this.hourShift = 0; this.hourShift = (h - this.hour() + 24) % 24; }, info: () => ({ ...this.renderer.info.render }), pause: () => { cancelAnimationFrame(this.raf); this.raf = 0; }, spots: () => this.here.spots, dist: (d: number) => { this.dist = d; } };
  dispose() { this.dead = true; if (this.state.phase === "ready") this.save(); cancelAnimationFrame(this.raf); this.ro.disconnect(); this.off.forEach((f) => f()); this.sound.dispose(); for (const s of [this.outside, ...this.rooms.values()]) s?.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); for (const x of [m.material].flat()) { (x as THREE.MeshBasicMaterial).map?.dispose(); x.dispose(); } } }); this.renderer.dispose(); this.renderer.domElement.remove(); this.labels.remove(); }
}

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), TMP = new THREE.Vector3(), M4 = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), WHITE = new THREE.Color("#ffffff"), CONFETTI = ["#FF5A3C", "#F2B33D", "#2F5BFF", "#7EDDB4", "#FF8FB3"];
const CLOUD = new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false }), ORANGE = new THREE.MeshLambertMaterial({ color: "#E07B2C" });
const ROOF: Record<PlaceId, number> = { home: 4.2, class: 4.6, messages: 3.7, ears: 3.9, game: 4.8, profile: 4.8, bible: 4.85, leaderboard: 5.4 };
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
function inside(s: Solid, x: number, z: number, e: number) { const c = Math.cos(s[4]), q = Math.sin(s[4]), dx = x - s[0], dz = z - s[1]; return Math.abs(dx * c - dz * q) < s[2] + e && Math.abs(dx * q + dz * c) < s[3] + e; }
let disc: THREE.CanvasTexture | null = null;
function softDisc() { if (disc) return disc; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!, r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.45, "rgba(255,255,255,.65)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); disc = new THREE.CanvasTexture(c); return disc; }
/** A tiny looping cartoon: a star going for a walk. */
function drawTv(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = "#8FD3F2"; c.fillRect(0, 0, 256, 146); c.fillStyle = "#F2B33D"; c.beginPath(); c.arc(210, 32, 15, 0, 7); c.fill(); for (let k = 0; k < 2; k++) { c.fillStyle = k ? "#5DAE43" : "#8CCB55"; c.beginPath(); c.moveTo(0, 146); for (let x = 0; x <= 256; x += 8) c.lineTo(x, 100 + k * 14 + Math.sin((x + t * (k ? 46 : 22)) / 34) * 11); c.lineTo(256, 146); c.fill(); }
  const y = 88 - Math.abs(Math.sin(t * 4)) * 26; c.save(); c.translate(120, y); c.rotate(Math.sin(t * 4) * 0.18); c.fillStyle = "#FF5A3C"; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 14 : 28, a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.fillStyle = "#0B1026"; c.beginPath(); c.arc(-5, -2, 2.6, 0, 7); c.arc(5, -2, 2.6, 0, 7); c.fill(); c.strokeStyle = "#0B1026"; c.lineWidth = 2; c.beginPath(); c.arc(0, 2, 5, 0.3, 2.8); c.stroke(); c.restore();
}
