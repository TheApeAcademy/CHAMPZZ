import * as THREE from "three";
import { Champ } from "./champ3d";
import { lessonFor, weekOf, type Lesson } from "./lessons";
import { FRIENDS } from "./life";
import type { Act, ClassRoom, Mate } from "./link";
import type { Play } from "./play";
import { NEIGHBOURS } from "./story";
import type { Spot } from "./world";

// My Class. A child in a club sees their own classmates at their desks, and
// everyone moves together while the teacher has the room open. A child with no
// club gets the weekly Champzz class instead.

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PARTY = ["#FF5A3C", "#F2B33D", "#2F5BFF", "#7EDDB4", "#FF7AB6"];
/** Cushions, once the desks are full: in front of the first row, then behind the last. */
const FLOOR = [...[-4.2, -3.5, -2.8, -2.1, -1.4, -0.7, 0, 0.7, 1.4].map((x) => [x, -2.35] as const), ...[-3.6, -2.7, -1.8, -0.9, 0.9, 1.8, 2.5].map((x) => [x, 2.55] as const), ...[-3.2, -2.3, 1.4, 2.3].map((x) => [x, 3.3] as const)];
type Seat = { x: number; y: number; z: number; ry: number; floor: boolean };
type Kid = { champ: Champ; seat: Seat; el: HTMLElement; mate: Mate; cushion: THREE.Object3D | null; wait: number };

export class School {
  room: ClassRoom | null = null; /** This week's class for children with no club. */ lesson: Lesson | null = null;
  private kids = new Map<number, Kid>(); private here = false; private next = 0; private asking = false; private signal: number | null = null; private paper: { ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; mesh: THREE.Mesh } | null = null; private written = ""; private teacher: Champ | null = null; private spot: Spot | null = null; private calmFor = 0;

  constructor(private p: Play) { this.next = 4; }
  private get solo() { return this.p.t.o.home; }
  /** Desks first, then cushions. n is the child's place in the class list, so nobody ever swaps seats. */
  private seat(n: number): Seat | null { const d = this.p.t.here.spots.filter((s) => s.id === "act:desk"), i = n - 1; if (i < d.length) { const s = d[i]!; return { x: s.x, y: s.y, z: s.z, ry: s.ry, floor: false }; } const f = FLOOR[i - d.length]; return f ? { x: f[0], y: 0.02, z: f[1], ry: Math.PI, floor: true } : null; }

  async arrive() {
    const { p } = this, t = p.t; if (t.place !== "class") return this.go(); this.here = true; if (this.solo) return this.week(); await this.ask();
    if (t.place !== "class") return; const r = this.room; if (!r) { t.o.onToast("When a teacher puts you in a class, your classmates will be here."); return; } if (r.waiting) { t.o.onToast("Your teacher will say hi to you first. Then your classmates will be here."); return; }
    const mates = r.kids.filter((k) => !k.me).length; t.o.onToast(r.open ? "Class is open! Take a seat." : mates ? "Here is your class. Come back when your teacher opens it." : "You are the first one in your class.");
  }
  /** Out of the door: classmates stop seeing this child within a few seconds. */
  private go() { this.here = false; for (const n of [...this.kids.keys()]) this.drop(n); this.teacher?.dispose(); if (this.teacher) this.p.t.unblob(this.teacher.root); this.teacher = null; this.p.cast.clear(); this.p.t.me.gesture = null; this.next = this.p.t.clock + 45; this.p.t.o.onRoom(null); }
  async act(a: Act) { const t = this.p.t; t.me.gesture = a === "down" ? null : a; t.sound.play(a === "clap" ? "drum" : "pop"); if (a === "wave" || a === "clap") t.after(a === "clap" ? 2.2 : 2.6, () => { if (t.me.gesture === a) t.me.gesture = null; }); await this.ask(a); }

  private async ask(a?: Act) {
    if (this.solo || (this.asking && !a)) return; this.asking = true; const t = this.p.t, r = await t.o.link.room(this.here, a).catch(() => undefined); this.asking = false; if (t.dead) return; this.next = t.clock + (r?.open && this.here ? 4.5 : this.here ? 15 : 60); if (r === undefined) return;
    const was = this.p.yard.classOpen; this.room = r; this.p.yard.classOpen = !!r?.open; if (r?.open && !was && !this.here && t.clock > 5) { t.sound.play("ding"); t.o.onToast("Your teacher has opened your classroom!"); } if (was !== this.p.yard.classOpen) this.p.refresh();
    if (!this.here || t.place !== "class") return; t.o.onRoom(r?.open ? r : null); this.fill(r?.kids ?? []); this.write(r?.open ? r.board || "Class is open" : null);
    if (r?.signalAt && r.signal && r.signalAt !== this.signal) { this.signal = r.signalAt; if (r.signal === "cheer") { t.sound.play("cheer"); t.puff(V(-0.6, 2.6, -2.4), PARTY, 70, 4, 5); t.o.onToast("Well done, everyone!"); for (const k of this.kids.values()) if (k.mate.here) { k.champ.joy = 3; k.champ.gesture = "clap"; k.wait = 2.4; } } else { this.calmFor = 5; t.sound.play("gong"); t.o.onToast("Quiet, please. Listen to your teacher."); } }
  }
  private drop(n: number) { const k = this.kids.get(n); if (!k) return; k.champ.dispose(); k.cushion?.removeFromParent(); k.el.remove(); this.kids.delete(n); }
  private fill(list: Mate[]) {
    const { p } = this, t = p.t, scene = t.here.scene, max = t.q.lite ? 18 : 40; for (const n of [...this.kids.keys()]) if (!list.some((k) => k.n === n && !k.me)) this.drop(n);
    for (const m of list) {
      if (m.me || m.n > max) continue; const had = this.kids.get(m.n); if (had && JSON.stringify(had.mate.avatar) === JSON.stringify(m.avatar) && had.mate.name === m.name) { had.mate = m; had.champ.gesture = m.here ? m.act : null; had.el.dataset.here = String(m.here); continue; }
      this.drop(m.n); const s = this.seat(m.n); if (!s) continue; const champ = new Champ(t.parts, m.avatar, t.farParts); champ.root.position.set(s.x, s.y, s.z); champ.root.rotation.y = s.ry; champ.setPose(s.floor ? "kneel" : "sit"); scene.add(champ.root); let cushion: THREE.Object3D | null = null; if (s.floor) { cushion = p.thing("cushion"); cushion.position.set(s.x, 0, s.z); scene.add(cushion); }
      const el = document.createElement("div"); el.textContent = m.name; el.dataset.here = String(m.here); el.className = "absolute left-0 top-0 hidden whitespace-nowrap rounded-full border-2 border-ink bg-[#FFFDF7] px-2 py-0.5 text-[12px] font-black text-ink data-[here=true]:bg-[#7EDDB4]"; t.names.appendChild(el); champ.gesture = m.here ? m.act : null; this.kids.set(m.n, { champ, seat: s, el, mate: m, cushion, wait: 0 }); for (let i = 0; i < 12; i++) champ.update(0.1, 0, false);
    }
  }
  /** The teacher's words in chalk. Null shows the painted board again. */
  private write(text: string | null, small = "") {
    const key = text === null ? "" : `${text}|${small}`; if (key === this.written) return; this.written = key; if (text === null) { if (this.paper) this.paper.mesh.visible = false; return; }
    if (!this.paper) { const cv = document.createElement("canvas"); cv.width = 1230; cv.height = 402; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.12, 1.346), new THREE.MeshBasicMaterial({ map: tex })); mesh.position.set(-0.6, 1.755, -4.4 + 0.075); this.paper = { ctx: cv.getContext("2d")!, tex, mesh }; }
    const { ctx: c, tex, mesh } = this.paper, font = getComputedStyle(document.documentElement).getPropertyValue("--font-archivo") || "sans-serif"; this.p.t.here.scene.add(mesh); mesh.visible = true; c.fillStyle = "#2F5B50"; c.fillRect(0, 0, 1230, 402); c.strokeStyle = "rgba(255,255,255,.05)"; c.lineWidth = 26; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(i * 160 - 60, 400); c.quadraticCurveTo(i * 160 + 60, 160, i * 160 + 190, 10); c.stroke(); }
    let size = 104, lines: string[] = []; const lay = () => { c.font = `800 ${size}px ${font}`; lines = []; let l = ""; for (const w of text.split(/\s+/)) { const q = l ? `${l} ${w}` : w; if (c.measureText(q).width > 1120 && l) { lines.push(l); l = w; } else l = q; } if (l) lines.push(l); }; for (lay(); size > 38 && lines.length * size * 1.12 > (small ? 270 : 345); size -= 6, lay());
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#F6F1E4"; const mid = small ? 170 : 201; lines.forEach((l, i) => c.fillText(l, 615, mid + (i - (lines.length - 1) / 2) * size * 1.12)); if (small) { c.font = `800 40px ${font}`; c.fillStyle = "#F6D78E"; c.fillText(small, 615, 352); } tex.needsUpdate = true;
  }

  // ---------------------------------------------------------------- the weekly class
  private week() {
    const { p } = this, t = p.t, s = t.here; this.lesson = t.o.faith ? lessonFor(weekOf().n, t.o.preview) : null; if (!this.lesson) { this.write("The first class is coming soon"); return; } const l = this.lesson, done = !!p.save.lessons[l.id];
    this.write(l.title, l.ref); this.fill(FRIENDS.map((f, i) => ({ ...f, me: false, here: true, act: null, n: [2, 3, 6, 9, 11][i]! }))); if (!this.teacher) { this.teacher = new Champ(t.parts, l.who, null); this.teacher.root.position.set(1.15, 0, -3.3); this.teacher.root.rotation.y = -0.15; s.scene.add(this.teacher.root); t.blob(this.teacher.root, 0.5, s.scene); } p.cast.set(l.who, this.teacher);
    if (!this.spot) { this.spot = { id: "lesson", x: 0.35, y: 1, z: -2.65, ry: Math.PI, r: 1.5 }; } if (!s.spots.includes(this.spot)) { s.spots.push(this.spot); s.spots = s.spots.filter((q) => q.id !== "go:class"); } this.spot.label = done ? "Hear the class again" : "Start this week's class"; if (!done) t.o.onToast(`${NEIGHBOURS[l.who].name} is taking class this week.`);
  }
  label(s: Spot) { return s.id === "act:desk" && this.kids.size && [...this.kids.values()].some((k) => Math.hypot(k.seat.x - s.x, k.seat.z - s.z) < 0.2) ? "This seat is taken" : null; }
  use(s: Spot): boolean {
    if (s.id === "lesson" && this.lesson) { const l = this.lesson; void this.p.run(() => this.teach(l)); return true; }
    if (s.id === "act:desk" && this.label(s)) { const me = this.room?.kids.find((k) => k.me), mine = me ? this.seat(me.n) : null, free = this.p.t.here.spots.filter((q) => q.id === "act:desk" && !this.label(q)).sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0], to = mine && !mine.floor ? this.p.t.here.spots.find((q) => q.id === "act:desk" && q.x === mine.x && q.z === mine.z) : free; if (to) this.p.t.goTo(to); else this.p.t.o.onToast("Every desk is taken. Sit wherever you like."); return true; }
    return false;
  }
  private async teach(l: Lesson) {
    const { p } = this, t = p.t, T = this.teacher!, desk = t.here.spots.find((s) => s.id === "act:desk" && !this.label(s)); if (desk) { p.place(desk.x, desk.z, desk.ry, desk.y); t.me.setPose("sit"); } T.root.rotation.y = -0.35; T.watch = V(-0.4, 0.9, 0.4); t.me.watch = V(1.15, 1.4, -3.3); for (const k of this.kids.values()) k.champ.watch = V(1.15, 1.4, -3.3); this.write(l.title, l.ref);
    const front = () => { p.look(V(-0.75, 1.75, 1.25), V(-0.25, 1.5, -4), 48); }, wide = () => { p.look(V(-0.4, 2.2, -4.1), V(-0.9, 0.7, 0.7), 60, 1); };
    try {
      front(); await p.talk(l.who, [[`class_${l.id}_0`, `Good to see you, everyone. This week: ${l.title}.`], ...l.story.map((q, i) => [`class_${l.id}_${i + 1}`, q] as [string, string])]);
      this.write(l.verse, l.verseRef); await p.talk(l.who, [[`class_${l.id}_v`, `Say it with me. ${l.verse}`]]);
      for (const [i, q] of l.ask.entries()) {
        front(); for (;;) { const k = +(await p.talk(l.who, [[`class_${l.id}_q${i}`, q.q]], q.a.map((a, j) => ({ id: String(j), label: a })))); if (k === q.right) break; t.sound.play("boing"); await p.talk(l.who, [["class_again", "Good try! Have another think."]]); }
        t.sound.play("cheer"); t.puff(V(-0.6, 2.3, -2.6), PARTY, 26, 2.6, 5); wide(); for (const k of this.kids.values()) k.champ.gesture = "clap"; await p.talk(l.who, [[`class_${l.id}_y${i}`, `Yes! ${q.why}`]]); for (const k of this.kids.values()) k.champ.gesture = null;
      }
      front(); this.write(l.go, "Your turn this week"); await p.talk(l.who, [[`class_${l.id}_go`, l.go]]); const first = !p.save.lessons[l.id]; p.save.lessons[l.id] = Math.min(99, (p.save.lessons[l.id] ?? 0) + 1); if (first) p.give(20); p.keep(); t.o.onDid("class"); await p.prize("heart", "Class is over", `${first ? "20 coins for coming. " : ""}There is a new class every week.`);
    } finally { T.watch = null; for (const k of this.kids.values()) { k.champ.watch = null; k.champ.gesture = null; } if (this.spot) this.spot.label = "Hear the class again"; this.write(l.title, l.ref); }
  }

  tick(dt: number) {
    const t = this.p.t; if (!this.solo && t.clock > this.next && !document.hidden) { this.next = t.clock + 60; void this.ask(); } if (!this.here) return; this.calmFor = Math.max(0, this.calmFor - dt); let i = 0; const cam = t.camera.position, turn = Math.floor(t.clock * 30);
    this.teacher?.update(dt, 0, false);
    for (const k of this.kids.values()) {
      const d = cam.distanceTo(k.champ.root.position); k.champ.root.visible = d > 0.9; if (k.wait > 0 && (k.wait -= dt) <= 0) k.champ.gesture = k.mate.act; // children who are not here sit quietly, and cost almost nothing to draw
      const every = k.mate.here ? 1 : 4; if ((turn + i++) % every === 0) { k.champ.seen(d); k.champ.update(dt * every, 0, false); } t.pin(k.el, k.seat.x, k.seat.y + (k.seat.floor ? 1.1 : 1.02), k.seat.z, -1, this.p.active ? 0 : 9);
    }
  }
}
