import * as THREE from "three";
import { Beast, Parade, send, type Pivots } from "./beasts3d";
import { readParts, softMaterial } from "./champ3d";
import { EVENTS, eventOf, placesFor, seasonOf, weatherOf, type EventId, type Season, type TownEvent, type Weather } from "./calendar";
import { PLANKS_A_DAY, type Build, type Letter, type Post } from "./link";
import type { Obj, Play } from "./play";
import { CROPS } from "./story";
import { localDay } from "./save";
import { Flurry, Rain } from "./weather";
import type { Spot } from "./world";

// The part of town that changes: weather, seasons, this week's event, the thing
// everybody is building together, the news board and the letterbox.

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PARTY = ["#FF5A3C", "#F2B33D", "#2F5BFF", "#7EDDB4", "#FF7AB6"], CORD = Math.PI / 2;
const BOARD = { x: -1.5, z: 0.5, ry: 0.08 }, BOX = { x: -10.5, z: 34.4, ry: 0.12 }, DECK = 2.35, TREE = { x: 10, z: 7, ry: -CORD }, RIDE = { x: 0, z: -6 };
const PROJECT = [{ name: "treehouse", parts: ["th1", "th2", "th3", "th4", "th5"], ...TREE, wood: [5.4, 3.7, 0.5] }, { name: "carousel", parts: ["ca1", "ca2", "ca3", "ca4", "ca5"], ...RIDE, ry: 0, wood: [-4, -8, -0.4] }] as const;
const FLOCK = [[8.6, 1.6], [9.8, 0.4], [10.6, 2.2], [7.6, 3.2], [11.6, 1.0]] as const;

export class Yard {
  season: Season; weather: Weather; week: string; event: TownEvent; build: Build | null = null; post: Post | null = null; /** The teacher has opened the classroom. */ classOpen = false;
  /** How grey the sky is, 0 to 1. */ wet = 0; up = false;
  private rain: Rain; private flurry: Flurry; private ready = false; private pieces: { of: number; i: number; o: Obj; ghost: THREE.Mesh | null }[] = []; private timber: Obj | null = null; private spin: Obj[] = []; private items: { i: number; o: THREE.Object3D; x: number; z: number; beast?: Beast }[] = [];
  private parade = new Parade(); private grazing: { b: Beast; x: number; z: number }[] = []; private kites: { o: Obj; a: number }[] = []; private flag: Obj | null = null; private paper: { ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture } | null = null; private solids: Set<unknown> = new Set(); private spots: Set<Spot> = new Set(); private mat: Spot | null = null; private slot = 0; private busy = false; private rideAt = 0;

  constructor(public p: Play) { const now = new Date(); this.season = seasonOf(now); this.weather = weatherOf(now); const e = eventOf(now); this.week = e.week; this.event = e.event; const lite = p.t.q.lite; this.rain = new Rain(lite ? 420 : 1300); this.flurry = new Flurry(lite ? 320 : 1100); }

  // ---------------------------------------------------------------- setting up
  /** Fetched once the town is open, so nobody waits for it at the gate. */
  async start() {
    const { p } = this, t = p.t; t.outside.scene.add(this.rain.mesh, this.flurry.mesh); void this.collect(); void this.count(false);
    try { await Promise.all([p.pack("extras", p.things), p.pack("props", p.things)]); } catch { return; } if (t.dead) return;
    this.ready = true; this.setBoard(); this.setBox(); this.dress(); this.raise(); await this.setEvent(); this.draw();
  }
  private add(n: string, x: number, z: number, ry = 0, s = 1, y = 0): Obj { const o = this.p.thing(n); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); this.p.t.outside.scene.add(o); return o; }
  private solid(x: number, z: number, hx: number, hz: number, ry = 0, top = 9) { const s = [x, z, hx, hz, ry, top] as [number, number, number, number, number, number]; this.p.t.outside.solids.push(s); this.solids.add(s); return s; }
  private spot(id: string, x: number, z: number, r: number, label?: string, y = 1, ry = 0): Spot { const s: Spot = { id, x, y, z, ry, r, label }; this.p.t.outside.spots.push(s); this.spots.add(s); return s; }
  private unspot(id: string) { const o = this.p.t.outside; for (const s of o.spots.filter((q) => q.id === id && this.spots.has(q))) { o.spots.splice(o.spots.indexOf(s), 1); this.spots.delete(s); } }
  private clearSolids() { const o = this.p.t.outside; o.solids = o.solids.filter((s) => !this.solids.has(s)); this.solids.clear(); this.solid(BOARD.x, BOARD.z, 1.2, 0.15, BOARD.ry, 2.4); this.solid(BOX.x, BOX.z, 0.15, 0.2, BOX.ry, 1.3); if (o === this.p.t.here) return; if (!this.p.t.place && !this.up) this.p.t.here = o; }

  // ---------------------------------------------------------------- the news board
  private setBoard() {
    this.add("newsboard", BOARD.x, BOARD.z, BOARD.ry); const cv = document.createElement("canvas"); cv.width = 960; cv.height = 560; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 1.1), new THREE.MeshBasicMaterial({ map: tex })), a = BOARD.ry; m.position.set(BOARD.x + Math.sin(a) * 0.04, 1.4, BOARD.z + Math.cos(a) * 0.04); m.rotation.y = a; m.renderOrder = 1; this.p.t.outside.scene.add(m); this.paper = { ctx: cv.getContext("2d")!, tex }; this.papers = m;
    this.spot("news", BOARD.x + Math.sin(a) * 1.1, BOARD.z + Math.cos(a) * 1.1, 1.5, "Read the news");
  }
  private papers: THREE.Mesh | null = null;
  /** Paper notices: the teacher's news, this week in town, and how the building is going. */
  private draw() {
    if (!this.paper) return; const { ctx: c, tex } = this.paper, font = getComputedStyle(document.documentElement).getPropertyValue("--font-archivo") || "sans-serif", b = this.build, news = this.post?.news ?? [];
    c.clearRect(0, 0, 960, 560); c.fillStyle = "#C99B62"; c.fillRect(0, 0, 960, 560); c.fillStyle = "rgba(90,58,30,.16)"; for (let i = 0; i < 420; i++) c.fillRect((i * 197) % 960, (i * 89) % 560, 3, 3);
    const sheet = (x: number, y: number, w: number, h: number, tilt: number, paper: string, pin: string, head: string, body: string, big: number) => {
      c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(tilt); c.shadowColor = "rgba(40,22,8,.35)"; c.shadowBlur = 14; c.shadowOffsetY = 6; c.fillStyle = paper; c.fillRect(-w / 2, -h / 2, w, h); c.shadowColor = "transparent"; c.fillStyle = "#0B1026"; c.textBaseline = "top"; let ty = -h / 2 + 34;
      const wrap = (t: string, f: string, lh: number, lines: number) => { c.font = f; let line = "", n = 0; for (const word of t.split(/\s+/)) { const q = line ? `${line} ${word}` : word; if (c.measureText(q).width > w - 52 && line) { if (++n >= lines) { c.fillText(`${line}…`, -w / 2 + 26, ty); ty += lh; return; } c.fillText(line, -w / 2 + 26, ty); ty += lh; line = word; } else line = q; } if (line) { c.fillText(line, -w / 2 + 26, ty); ty += lh; } };
      wrap(head, `900 ${big}px ${font}`, big * 1.08, 2); ty += 8; wrap(body, `700 ${Math.round(big * 0.66)}px ${font}`, big * 0.82, Math.max(1, Math.floor((h / 2 - ty - 8) / (big * 0.82)))); c.fillStyle = pin; c.beginPath(); c.arc(0, -h / 2 + 16, 11, 0, 7); c.fill(); c.restore();
    };
    const got = this.got().length, done = got >= this.event.n;
    if (news[0]) sheet(34, 36, 520, news[1] ? 300 : 480, -0.018, "#FFFDF7", "#D9603F", news[0].title, news[0].body, 50); else sheet(34, 36, 520, 480, -0.018, "#FFFDF7", "#D9603F", "Welcome to Champ Town", "Help a neighbour, look after your garden and say hello to a friend today.", 54);
    if (news[1]) sheet(58, 356, 470, 178, 0.016, "#FFE9A8", "#2E7C83", news[1].title, news[1].body, 36);
    sheet(588, 30, 340, 262, 0.022, "#C3DAFF", "#F2B33D", this.event.title, done ? `All ${this.event.n} ${this.event.count}!` : `${got} of ${this.event.n} ${this.event.count}`, 40);
    sheet(596, 312, 330, 220, -0.02, "#D9F5E6", "#C6607A", b ? `Our ${PROJECT[b.project]!.name}` : "Building together", b ? (b.done ? "Finished! Come and play." : `${b.planks} of ${b.goal} planks`) : "Bring a hammer.", 38); tex.needsUpdate = true;
  }

  // ---------------------------------------------------------------- letters
  private setBox() { this.add("letterbox", BOX.x, BOX.z, BOX.ry); this.flag = this.add("flag", BOX.x + 0.2, BOX.z - 0.05, BOX.ry, 1, 1.12); this.spot("letter", BOX.x + 0.1, BOX.z + 0.9, 1.3); this.showMail(); }
  private async collect() { this.post = await this.p.t.o.link.post().catch(() => null); if (this.p.t.dead) return; this.showMail(); this.draw(); this.p.refresh(); const n = this.unread().length; if (n && this.p.save.intro >= 4) this.p.t.after(6, () => this.p.active || this.p.t.place === "class" || this.p.t.o.onToast(n > 1 ? `Femi left ${n} letters for you.` : "Femi left a letter for you.")); }
  unread(): Letter[] { return (this.post?.letters ?? []).filter((l) => !this.p.save.letters.includes(l.id)); }
  private showMail() { const n = this.unread().length > 0; if (this.flag) this.flag.rotation.x = n ? 0 : CORD; if (this.mat) this.mat.label = undefined; const o = this.envelope; if (o) o.visible = n; }
  private envelope: Obj | null = null;
  /** The post is waiting on the doormat too. */
  private lay() { const h = this.p.t.here; if (!this.ready || this.p.t.place !== "home" || this.envelope?.parent === h.scene) return this.showMail(); const o = this.p.thing("letter"); o.scale.setScalar(1.5); o.rotation.set(0, 0.5, 0); o.position.set(0.62, 0.02, h.bounds![1] - 1.3); h.scene.add(o); this.envelope = o; this.mat = { id: "letter", x: 0.62, y: 0.3, z: h.bounds![1] - 1.3, ry: 0, r: 0.95 }; h.spots.push(this.mat); this.showMail(); }
  private async read() {
    const l = this.unread()[0], { p } = this; if (!l) { p.t.o.onToast("No letters today. Femi will be back tomorrow."); return; }
    p.t.sound.play("pop"); p.say({ kind: "letter", title: l.title, body: l.body }); const k = await p.pressed("now", "later"); p.save.letters = [...p.save.letters, l.id].slice(-30); p.keep(); this.showMail(); p.refresh(); if (k === "now") p.t.o.onRoute(l.path);
  }

  // ---------------------------------------------------------------- building together
  private async count(help: boolean): Promise<Build | null> { const b = await this.p.t.o.link.build(help).catch(() => null); if (this.p.t.dead || !b) return b; this.build = b; this.raise(); this.draw(); this.p.refresh(); return b; }
  /** Pieces standing so far. The next one shows as a pale outline. */
  private raise() {
    if (!this.ready) return; const { p } = this, b = this.build ?? { project: 0, planks: 0, goal: 1, done: false }; for (const q of this.pieces) { q.o.removeFromParent(); } this.pieces = []; this.spin = []; this.clearSolids(); for (const id of ["wood", "climb", "roundabout"]) this.unspot(id); this.timber?.removeFromParent(); this.timber = null;
    PROJECT.forEach((P, k) => {
      if (k > b.project) return; const whole = k < b.project || b.done, up = whole ? 4 : Math.min(3, Math.floor((b.planks / b.goal) * 4));
      P.parts.forEach((n, i) => { if (i > up + 1) return; const o = this.add(n, P.x, P.z, P.ry); if (i > up) { const g = o.children[0] as THREE.Mesh; g.material = GHOST; } else if (n === "ca3" || n === "ca4") this.spin.push(o); this.pieces.push({ of: k, i, o, ghost: null }); });
      if (k === 0) { this.solid(P.x, P.z, 0.85, 0.85, 0, up >= 1 ? DECK - 0.4 : 9); if (up >= 1) this.solid(P.x - 2.75, P.z, 0.25, 0.3, 0, 1.6); if (up >= 3) { this.solid(P.x, P.z + 3.9, 0.35, 0.9, 0, 1); } if (whole) this.spot("climb", P.x - 3.5, P.z, 1.15, "Climb up"); }
      else { this.solid(P.x, P.z, 2.7, 1.2, 0, 0.28); this.solid(P.x, P.z, 1.2, 2.7, 0, 0.28); this.solid(P.x, P.z, 1.95, 1.95, 0, 0.28); if (up >= 1) this.solid(P.x, P.z, 0.55, 0.55, 0, 9); if (whole) this.spot("roundabout", P.x + 1.75, P.z + 1.75, 1.5, "Ride the carousel"); }
      if (!whole) { const [x, z, a] = P.wood; this.timber = this.add("timber", x, z, a); this.solid(x, z, 1, 0.6, a, 0.45); this.spot("wood", x + Math.sin(a) * 1.1, z + Math.cos(a) * 1.1, 1.7, `Help build the ${P.name}`); }
    });
  }
  private async hammer() {
    const { p } = this, t = p.t, b = this.build ?? (await this.count(false)); if (!b) { t.o.onToast("The builders are resting. Check your internet and try again."); return; } const P = PROJECT[b.project]!; if (b.mine >= PLANKS_A_DAY) { t.o.onToast(`You put up ${PLANKS_A_DAY} planks today. Rest those arms and come back tomorrow.`); return; }
    const [x, z, a] = P.wood, d = V(Math.sin(a), 0, Math.cos(a)), side = V(d.z, 0, -d.x), at = V(x, 0, z).addScaledVector(d, 1.25); p.place(at.x, at.z, a + Math.PI); const plank = p.put("board", x + d.x * 0.35, 0.5, z + d.z * 0.35, 1), h = p.thing("hammer"); plank.rotation.y = a; h.rotation.x = CORD; h.position.set(0, -0.02, 0.05); t.me.hand.add(h); p.junk.push(h); t.me.setPose("hold"); t.me.watch = V(x, 0.5, z);
    p.look(at.clone().addScaledVector(side, 1.9).addScaledVector(d, 0.5).setY(1.75), at.clone().addScaledVector(d, -0.5).setY(0.65), 46);
    for (let hits = 0; hits < 3;) {
      const lo = 0.3 + Math.random() * 0.25; let ph = Math.random() * 6, live = true; p.meter = { v: 0, a: lo, b: lo + 0.24, p: 0 }; p.say({ kind: "game", title: `Build the ${P.name}`, hint: hits ? "Again! Wait for the gold." : "Hit when the marker is in the gold.", bar: "needle", score: `${b.planks} of ${b.goal} planks so far`, buttons: [{ id: "hit", label: "Hit", main: true }] });
      p.each.push((dt) => { ph += dt * (1.9 + hits * 0.2); p.meter.v = 0.5 + Math.sin(ph) * 0.48; return live; }); await p.pressed("hit"); live = false; const good = p.meter.v > lo - 0.02 && p.meter.v < lo + 0.26; t.me.setPose("hammer"); await p.sleep(0.22); t.sound.play("drum"); t.puff(V(x + d.x * 0.35, 0.65, z + d.z * 0.35), ["#F2C14E", "#D9A45C"], good ? 14 : 5, 1.6, 5); if (good) hits++; await p.sleep(0.25); t.me.setPose("hold");
    }
    p.on.hud(null); h.removeFromParent(); t.me.setPose("cheer"); const r = await this.count(true); if (!r) { t.o.onToast("That plank did not reach the builders. Try again in a minute."); return; }
    p.look(V(P.x - 6.5, 4.2, P.z + 7.5), V(P.x, 2.4, P.z), 48); plank.visible = false; t.puff(V(P.x, 2.5, P.z), PARTY, 40, 4, 6); await p.sleep(0.6); p.earn("build", 4);
    await p.prize("hammer", r.done ? `The ${P.name} is finished!` : "Your plank is up", r.later ? "Good hammering! It will count for the town once a grown-up says yes to your account." : r.done ? "Everybody built it together. Come and play!" : `${r.planks} of ${r.goal} planks. Everybody in town is building this together.`);
  }
  /** Up on the treehouse the floor, the walls and the things to do are all different. */
  private climb() {
    const t = this.p.t, foot = V(TREE.x - 3.35, 0, TREE.z), top = V(TREE.x - 1.75, DECK, TREE.z); let k = 0; t.route = []; t.face = CORD; t.sound.play("pop"); t.o.onDid("play");
    t.ride = { step: (dt) => {
      k = Math.min(1, k + dt / 1.9); t.pos.lerpVectors(foot, top, k); t.pos.y = Math.min(DECK, k * 2.7); t.face = CORD; if (Math.random() < dt * 4) t.sound.play("step"); if (k < 1) return true; const s = (x: number, z: number, hx: number, hz: number, h = 9) => [TREE.x - z, TREE.z + x, hz, hx, 0, h] as [number, number, number, number, number, number];
      this.up = true; t.here = { ...t.outside, solids: [s(0, 0, 2.3, 2.3, DECK), s(-2.35, 0, 0.3, 2.4, DECK + 0.8), s(2.35, 0, 0.3, 2.4, DECK + 0.8), s(0, 2.35, 2.4, 0.3, DECK + 0.8), s(0, -2.35, 2.4, 0.3, DECK + 0.8), s(-1.25, -0.55, 0.06, 1, 4), s(1.25, -0.55, 0.06, 1, 4), s(0, -1.55, 1.3, 0.06, 4), s(-0.85, 0.45, 0.4, 0.05, 4), s(0.85, 0.45, 0.4, 0.05, 4)], spots: [{ id: "down", x: TREE.x - 1.9, y: DECK + 1, z: TREE.z, ry: 0, r: 0.75, label: "Climb down" }, { id: "whee", x: TREE.x, y: DECK + 1, z: TREE.z + 1.9, ry: 0, r: 0.85, label: "Slide down" }, { id: "den", x: TREE.x + 0.75, y: DECK + 1, z: TREE.z, ry: 0, r: 0.9, label: "Look out of the window" }] };
      t.set({ seated: false }); t.o.onToast("You can see the whole town from up here."); return false;
    } };
  }
  private land() { this.up = false; const t = this.p.t; if (!t.place) t.here = t.outside; }
  private whee() { const t = this.p.t, P = [[0, 2.05, DECK], [0, 2.4, DECK - 0.05], [0, 3.05, 1.6], [0, 3.75, 0.76], [0, 4.35, 0.32], [0, 4.95, 0.24], [0, 5.6, 0]].map(([x, z, y]) => V(TREE.x + x!, y, TREE.z + z!)), T = [0.4, 0.35, 0.4, 0.35, 0.28, 0.3, 0.3]; let i = 0, k = 0, from = t.pos.clone(); t.route = []; this.land(); t.sound.play("whoosh"); t.ride = { step: (dt) => { k += dt / T[i]!; t.pos.lerpVectors(from, P[i]!, Math.min(1, k)); t.face = 0; t.me.setPose(i > 0 && i < 6 ? "slide" : "stand"); if (k < 1) return true; from = P[i]!.clone(); k = 0; if (++i < P.length) return true; t.me.setPose("stand"); t.sound.play("cheer"); return false; } }; }
  private carousel() {
    const t = this.p.t, from = t.pos.clone(); let s = 0; t.hopOff = false; t.set({ seated: true }); t.me.setPose("sit"); t.me.joy = 20; t.o.onDid("play"); t.sound.play("ding"); this.rideAt = 1; this.p.look(V(1.6, 2.5, -0.9), V(0, 1.45, -6), 52);
    t.ride = { step: (dt) => { s += dt; const a = this.spin[0]?.rotation.y ?? 0, out = t.hopOff || s > 26 || (s > 1 && (t.stick.lengthSq() > 0.2 || t.keys.size > 0)); t.pos.set(RIDE.x + Math.sin(a) * 1.72 - Math.cos(a) * 0.2, 1.02 + Math.sin(s * 1.8) * 0.03, RIDE.z + Math.cos(a) * 1.72 + Math.sin(a) * 0.2); t.face = a + CORD; t.me.root.rotation.set(0, t.face, 0); if (Math.floor(s / 1.2) !== Math.floor((s - dt) / 1.2)) t.sound.note([0, 2, 4, 7, 4, 2][Math.floor(s / 1.2) % 6]!, "xylo"); if (!out) return true; this.rideAt = 0; this.p.cam = null; t.pos.copy(from); t.me.setPose("stand"); t.set({ seated: false }); return false; } };
  }

  // ---------------------------------------------------------------- this week's event
  got(): number[] { return this.p.save.event.week === this.week ? this.p.save.event.got : []; }
  private async setEvent() {
    const { p } = this, t = p.t, e = this.event, got = new Set(this.got()), places = placesFor(this.week, e.n); for (const q of this.items) { q.o.removeFromParent(); } for (const g of this.grazing) g.b.root.removeFromParent(); for (const k of this.kites) k.o.removeFromParent(); for (const s of [...this.spots]) if (s.id.startsWith("event:")) this.unspot(s.id); this.items = []; this.grazing = []; this.kites = []; this.parade.line.length = 0; this.basket?.removeFromParent(); this.basket = null;
    const sheep = e.id === "lambs" ? await Promise.all([t.loader.loadAsync(`/town/beasts${t.q.lite ? "-lite" : ""}.glb`).then((g) => readParts(g.scene)), fetch("/town/tales.json").then((r) => r.json() as Promise<{ pivots: Pivots }>)]).catch(() => null) : null; if (t.dead || (e.id === "lambs" && !sheep)) return;
    this.beasts = sheep?.[0] ?? null; if (e.id === "harvest") { this.basket = this.add("harvest", BOARD.x + 1.75, BOARD.z + 0.35, 0, 1.3); for (const i of got) this.fill(i); }
    places.forEach(([px, pz], i) => {
      if (got.has(i) && e.id !== "lanterns") { if (e.id === "kites") this.fly(i); if (sheep) { const b = new Beast(sheep[0], sheep[1].pivots, "sheep", 0.62), [x, z] = FLOCK[i % 5]!; b.root.position.set(x, 0, z); t.outside.scene.add(b.root); this.grazing.push({ b, x, z }); } return; }
      const g = t.openGround(px, pz, t.outside), x = g.x, z = g.y; let o: THREE.Object3D, beast: Beast | undefined;
      if (sheep) { beast = new Beast(sheep[0], sheep[1].pivots, "sheep", 0.62); beast.mood = "eat"; o = beast.root; o.position.set(x, 0, z); o.rotation.y = i * 1.9; t.outside.scene.add(o); }
      else if (e.id === "lanterns") { o = this.add("lantern", x, z, i); if (got.has(i)) o.add(p.thing("flame")); } else if (e.id === "stars") o = this.add("star", x, z, 0, 1.5, 0.75); else if (e.id === "kites") { o = this.add("kite", x, z, i, 1, 1.1); o.rotation.set(-0.5, i * 1.3, 0.5); } else o = this.add(`fruit${i % 3}`, x, z, i, 1.5);
      this.items.push({ i, o, x, z, beast }); if (!got.has(i)) this.spot(`event:${i}`, x, z, 1.5, e.use);
    });
  }
  private basket: Obj | null = null; /** Used by tools/town/art3d.mjs. */ beasts: ReturnType<typeof readParts> | null = null;
  private fill(i: number) { if (!this.basket) return; const f = this.p.thing(`fruit${i % 3}`); f.scale.setScalar(0.75); f.position.set(Math.sin(i * 1.9) * 0.13, 0.22 + Math.floor(i / 3) * 0.12, Math.cos(i * 1.9) * 0.13); f.rotation.y = i; this.basket.add(f); }
  private fly(i: number) { const o = this.add("kite", 0, 0, 0, 1.7, 8); this.kites.push({ o, a: i * 1.26 }); }
  private async find(i: number) {
    const { p } = this, t = p.t, e = this.event, it = this.items.find((q) => q.i === i); if (!it) return; if (p.save.event.week !== this.week) p.save.event = { week: this.week, got: [] }; if (p.save.event.got.includes(i)) return; p.save.event.got.push(i); this.unspot(`event:${i}`); t.sound.play("ding"); const at = V(it.x, 0.9, it.z);
    if (e.id === "lanterns") { it.o.add(p.thing("flame")); t.puff(at, ["#FFE9A8", "#FFD45E"], 16, 1.4, -0.5); }
    else if (it.beast) { it.beast.joy = 1.5; it.beast.mood = "stand"; this.parade.join(it.beast); t.puff(at, ["#ffffff", "#FF7AB6"], 10, 1.4, -0.4); }
    else { this.items.splice(this.items.indexOf(it), 1); const o = it.o; if (e.id === "stars") { t.me.setPose("cheer"); t.after(1, () => t.me.setPose("stand")); t.sound.play("whoosh"); let v = 3; t.fx.push((dt) => { v += dt * 9; o.position.y += v * dt; o.rotation.y += dt * 9; if (o.position.y < 34) return true; o.removeFromParent(); return false; }); } else { t.puff(at, PARTY, 14, 1.8, 5); o.removeFromParent(); if (e.id === "kites") this.fly(i); else this.fill(i); } }
    const n = p.save.event.got.length; p.keep(); this.draw(); p.refresh(); if (n < e.n) { t.o.onToast(`${n} of ${e.n} ${e.count}.`); return; }
    await p.run(async () => { p.give(25); await p.prize({ lanterns: "lantern", lambs: "heart", harvest: "harvest", kites: "kite", stars: "star" }[e.id], `${e.title}: all done!`, `${t.o.faith && e.faith ? e.faith : e.done} 25 coins for you.`); }); this.parade.line.splice(0).forEach((b, k) => { const [x, z] = FLOCK[k % 5]!; this.grazing.push({ b, x, z }); });
  }

  // ---------------------------------------------------------------- the season
  private dressed: THREE.Object3D[] = [];
  private dress() {
    const t = this.p.t, S = this.season, put = (n: string, x: number, z: number, ry = 0, s = 1, y = 0) => { const o = this.add(n, x, z, ry, s, y); this.dressed.push(o); return o; }; for (const o of this.dressed) o.removeFromParent(); this.dressed = [];
    if (S === "christmas") {
      put("xtree", 9, -6.3); this.fixed.push([9, -6.3, 0.9, 0.9, 0, 5]); [[8, -4.9, 0, 0.4], [9.4, -4.7, 1, 1.1], [10.3, -5.2, 2, 0.2], [7.5, -5.8, 1, 0.8]].forEach(([x, z, k, r]) => { put(`gift${k}`, x!, z!, r); });
      for (const d of t.outside.spots.filter((s) => s.id.startsWith("door:"))) put("wreath", d.x - Math.sin(d.ry) * 0.1, d.z - Math.cos(d.ry) * 0.1, d.ry, 0.9, 1.75);
      const lamps = t.data.town!.inst!.lamp!.map((l) => [l[0]!, l[2]!] as const), runs: [number, number, number, number][] = []; lamps.forEach(([x, z], i) => lamps.forEach(([u, v], j) => { if (j > i && Math.hypot(x - u, z - v) < 10.6) runs.push([x, z, u, v]); }));
      const geo = this.p.things.get("bulbs"), parts = runs.flatMap(([x, z, u, v]) => { const d = Math.hypot(u - x, v - z), n = Math.max(1, Math.round(d / 2)); return Array.from({ length: n }, (_, k) => ({ x: x + ((u - x) * (k + 0.5)) / n, z: z + ((v - z) * (k + 0.5)) / n, a: -Math.atan2(v - z, u - x), s: d / n / 2 })); });
      if (geo && parts.length) { const m = new THREE.InstancedMesh(geo, softMaterial(), parts.length), q = new THREE.Object3D(); parts.forEach((b, i) => { q.position.set(b.x, 2.75, b.z); q.rotation.y = b.a; q.scale.set(b.s, 1, 1); q.updateMatrix(); m.setMatrixAt(i, q.matrix); }); m.computeBoundingSphere(); t.outside.scene.add(m); this.dressed.push(m); }
    } else if (S === "easter") [[2, 0.4], [8.5, 0.6], [4.4, -4.5], [6.6, -4.4], [6.4, 2.2], [1.9, -2.2], [-1.4, 1.9]].forEach(([x, z], i) => { put("lilies", x!, z!, i, 1.1); });
    else if (S === "harvest") { put("haystack", 9, -6, -0.5, 1.15); this.fixed.push([9, -6, 1.5, 1, -0.5, 1]); put("haystack", 7, 19, 0.7); this.fixed.push([7, 19, 1.3, 0.9, 0.7, 1]); }
    t.outside.solids.push(...this.fixed);
  }
  private fixed: [number, number, number, number, number, number][] = [];

  // ---------------------------------------------------------------- every frame
  /** Rain takes the shine off the sky. */
  sky<T extends { top: THREE.Color; low: THREE.Color; sun: THREE.Color; sunI: number; hemi: number; night: number }>(s: T): T { const w = this.wet * (1 - s.night * 0.7); if (w > 0.01) { const g = this.weather === "snow" ? SNOW : GREY; s.top.lerp(g, w * 0.88); s.low.lerp(g, w * 0.85); s.sunI *= 1 - w * 0.78; s.hemi *= 1 - w * 0.12; } return s; }
  tick(dt: number) {
    const t = this.p.t, out = !t.place, cam = t.camera.position; this.slot += dt; if (this.slot > 20) { this.slot = 0; if (!this.fixedWeather) this.weather = weatherOf(); }
    const falling = this.weather === "rain" || this.weather === "snow", to = falling ? 1 : 0; this.wet += (to - this.wet) * Math.min(1, dt * 0.35); const story = t.mood !== null, rain = this.weather === "rain" ? this.wet : this.weather === "snow" ? 0 : this.wet;
    if (!story) { this.rain.set(out ? rain : 0, cam); t.sound.weather("rain", rain * (out ? 0.55 : 0.16)); t.sound.weather("wind", out && this.weather === "breeze" ? 0.16 : 0); }
    const drift = this.weather === "snow" ? "snow" : this.season === "harvest" ? "leaves" : this.season === "easter" ? "petals" : this.weather === "breeze" ? "petals" : null; if (drift !== this.drift) { this.drift = drift; if (drift) this.flurry.dress(drift); } this.flurry.set(out && drift && !(rain > 0.2) ? (drift === "snow" ? this.wet : this.weather === "breeze" ? 0.75 : 0.4) * (t.o.calm ? 0.4 : 1) : 0, cam);
    if (rain > 0.6 && this.p.save.intro >= 4) this.waterAll(); if (!out) return; if (this.up && (Math.hypot(t.pos.x - TREE.x, t.pos.z - TREE.z) > 4.5 || t.here === t.outside || (t.grounded && t.pos.y < 1))) this.land();
    this.rideV += ((this.rideAt ? 0.75 : 0.16) - this.rideV) * Math.min(1, dt); for (const o of this.spin) o.rotation.y += this.rideV * dt;
    for (const q of this.items) if (!q.beast) { if (this.event.id === "stars") { q.o.rotation.y += dt * 1.4; q.o.position.y = 0.75 + Math.sin(t.clock * 2 + q.i) * 0.09; } } else if (!this.parade.line.includes(q.beast)) q.beast.update(dt);
    this.parade.update(dt, t.pos, (x, z, y) => t.support(x, z, y)); for (const b of this.parade.line) b.update(dt); for (const g of this.grazing) { if (send(g.b, g.x, g.z, dt)) g.b.mood = "eat"; g.b.update(dt); }
    const [px, pz] = t.marks.pitch; for (const k of this.kites) { k.a += dt * 0.12; const w = t.clock * 0.7 + k.a * 5; k.o.position.set(px + Math.cos(k.a) * 7 + Math.sin(w), 9 + Math.sin(w * 1.3) * 1.1, pz + Math.sin(k.a) * 5); k.o.rotation.set(-0.35, k.a + 1, Math.sin(w * 1.7) * 0.25); }
  }
  private rideV = 0.16; private drift: string | null = null; private fixedWeather = false; private watered = "";
  /** A shower does the watering for you. */
  private waterAll() { const s = this.p.save, d = localDay(); if (this.watered === d) return; this.watered = d; let n = 0; for (const g of s.garden) if (g && g.d !== d && g.n < CROPS[g.s].days) { g.n++; g.d = d; n++; } if (n) { this.p.keep(); this.p.drawPlots(); this.p.t.o.onToast("It is raining, and your garden loves it. No watering today!"); } }

  // ---------------------------------------------------------------- what the kid can do here
  label(s: Spot): string | null { return s.id === "letter" ? (this.unread().length ? "Open my letter" : "Look in the letterbox") : null; }
  use(s: Spot): boolean {
    const id = s.id, { p } = this; if (id.startsWith("event:")) { void this.find(+id.slice(6)); return true; }
    switch (id) {
      case "letter": void p.run(() => this.read()); return true; case "wood": void p.run(() => this.hammer()); return true; case "climb": this.climb(); return true; case "whee": this.whee(); return true; case "roundabout": this.carousel(); return true;
      case "down": { const t = p.t, a = t.pos.clone(), b = V(TREE.x - 3.6, 0, TREE.z); let k = 0; this.land(); t.ride = { step: (dt) => { k = Math.min(1, k + dt / 1.5); t.pos.lerpVectors(a, b, k); t.face = CORD; return k < 1; } }; return true; }
      case "den": p.t.sound.play("whoosh"); p.t.me.setPose("wave"); p.t.after(1.8, () => p.t.me.setPose("stand")); p.t.o.onToast(["Look, there is your house!", "You can see right over the pond.", "Somebody down there is waving back.", "You could stay up here all day."][Math.floor(Math.random() * 4)]!); return true;
      case "news": p.t.sound.play("pop"); if (this.post?.news.length) p.t.o.onOverlay("notices"); else p.t.o.onToast(`${this.event.title}: ${this.event.about}`); return true;
    }
    return false;
  }
  arrive() { this.busy = false; this.lay(); if (!this.p.t.place && !this.p.t.o.tour) void this.count(false); }
  /** Where the gold arrow should lead. want: something picked from My day. */
  target(want: string | null): { x: number; z: number; text: string; count?: string; spot?: string } | null {
    const t = this.p.t, s = (id: string, text: string, count?: string) => { const q = t.outside.spots.find((k) => k.id === id); return q ? { x: q.x, z: q.z, text, count, spot: id } : null; }, got = this.got().length;
    const event = () => { if (got >= this.event.n) return null; const l = this.items.filter((q) => !this.got().includes(q.i)).sort((a, b) => Math.hypot(a.x - t.pos.x, a.z - t.pos.z) - Math.hypot(b.x - t.pos.x, b.z - t.pos.z))[0]; return l ? { x: l.x, z: l.z, text: this.event.title, count: `${got} of ${this.event.n}`, spot: `event:${l.i}` } : null; };
    if (want === "event") return event(); if (want === "build") return s("wood", "Go to the builders") ?? s(this.build?.project ? "roundabout" : "climb", `Go to the ${PROJECT[this.build?.project ?? 0]!.name}`); if (want === "letter") return this.unread().length ? s("letter", "Open your letter") : null; if (want) return null;
    return this.classOpen && t.place !== "class" ? s("door:class", "Your class is open") : this.unread().length ? s("letter", "Open your letter") : event();
  }
  /** Lines for the My day card. */
  today(): { id: string; title: string; about: string; done: boolean }[] {
    const b = this.build, got = this.got().length, e = this.event, l = this.unread().length; return [
      ...(this.classOpen ? [{ id: "class", title: "Your class is open", about: "Your teacher is waiting in My Class.", done: false }] : []), ...(l ? [{ id: "letter", title: l > 1 ? `${l} letters` : "A letter", about: "Femi left it at your house.", done: false }] : []),
      { id: "event", title: e.title, about: got >= e.n ? e.done : `${e.about} ${got} of ${e.n}.`, done: got >= e.n }, ...(b ? [{ id: "build", title: `Build the ${PROJECT[b.project]!.name}`, about: b.done ? "Finished! Go and play on it." : `${b.planks} of ${b.goal} planks, from everybody in town. You: ${b.mine} of ${PLANKS_A_DAY} today.`, done: b.done || b.mine >= PLANKS_A_DAY }] : []),
    ];
  }
  /** For tests and pictures: pretend it is another day. */
  async pretend(q: { season?: Season; weather?: Weather; event?: EventId; build?: Partial<Build> }) { if (q.weather) { this.weather = q.weather; this.fixedWeather = true; this.wet = /rain|snow/.test(q.weather) ? 1 : 0; } if (q.build) { this.build = { project: 0, planks: 0, goal: 60, done: false, mine: 0, later: false, ...q.build }; this.raise(); } if (q.season) { this.season = q.season; this.p.t.outside.solids = this.p.t.outside.solids.filter((s) => !this.fixed.includes(s)); this.fixed = []; this.dress(); } if (q.event) { this.event = EVENTS[q.event]; await this.setEvent(); } this.draw(); }
}
const GREY = new THREE.Color("#8fa0ae"), SNOW = new THREE.Color("#c3d0dc"), GHOST = new THREE.MeshBasicMaterial({ color: "#dff0ff", transparent: true, opacity: 0.2, depthWrite: false });
