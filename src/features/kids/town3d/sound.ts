// Real recordings for steps, doors, splashes and birds, packed in one small
// file, plus chimes made on the spot (which also stand in until it loads).
// Music is streamed and turns down when somebody talks. Nothing plays until the
// kid has touched the screen, and the mute choice is remembered.
import packed from "./sounds.json";

type Clip = keyof typeof packed;
type Tune = "day" | "home" | "night";
const LOUD = 0.5, MUSIC: Record<Tune, number> = { day: 0.16, home: 0.11, night: 0.2 };

export type SoundName = "step" | "pop" | "door" | "splash" | "boing" | "ding" | "cheer" | "quack" | "bark" | "whoosh" | "eat" | "kick" | "sizzle" | "gong" | "snore" | "drum" | "thunder" | "shake" | "purr" | "lion" | "elephant" | "coo";
const SCALE = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25];

export class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private birds = 0; private clips: AudioBuffer | null = null; private hum: { of: Clip; src: AudioBufferSourceNode; g: GainNode } | null = null;
  private tunes: Partial<Record<Tune, HTMLAudioElement>> = {}; private last = "";
  /** Set while somebody is speaking. */
  quiet = false; inside = false;
  muted: boolean;
  constructor(muted: boolean) { this.muted = muted; }
  unlock() {
    if (this.ctx || typeof AudioContext === "undefined") { void this.ctx?.resume(); return; }
    try { this.ctx = new AudioContext(); this.out = this.ctx.createGain(); this.out.gain.value = this.muted ? 0 : LOUD; this.out.connect(this.ctx.destination); void fetch("/town/audio/sounds.mp3").then((q) => q.arrayBuffer()).then((b) => this.ctx?.decodeAudioData(b)).then((b) => { this.clips = b ?? null; }).catch(() => undefined); } catch { this.ctx = null; }
  }
  setMuted(m: boolean) { this.muted = m; if (this.out && this.ctx) this.out.gain.setTargetAtTime(m ? 0 : LOUD, this.ctx.currentTime, 0.03); if (m) for (const a of Object.values(this.tunes)) a.pause(); }
  /** Play one of the recordings of this sound, never the same one twice running. */
  private real(k: Clip, g = 1, rate = 1): boolean {
    if (!this.ctx || !this.out || !this.clips) return false; if (this.muted) return true;
    const all = packed[k] as number[][]; let i = Math.floor(Math.random() * all.length); if (all.length > 1 && this.last === k + i) i = (i + 1) % all.length; this.last = k + i;
    const s = this.ctx.createBufferSource(), v = this.ctx.createGain(); s.buffer = this.clips; s.playbackRate.value = rate * (0.95 + Math.random() * 0.1); v.gain.value = g; s.connect(v).connect(this.out); s.start(0, all[i]![0], all[i]![1]); return true;
  }
  private tone(f: number, d: number, o: { type?: OscillatorType; g?: number; to?: number; at?: number; a?: number } = {}) {
    if (!this.ctx || !this.out || this.muted) return;
    const t = this.ctx.currentTime + (o.at ?? 0), osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = o.type ?? "sine"; osc.frequency.setValueAtTime(f, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.g ?? 0.2, t + (o.a ?? 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(g).connect(this.out); osc.start(t); osc.stop(t + d + 0.05);
  }
  private noise(d: number, f: number, g0: number, q = 1, at = 0) {
    if (!this.ctx || !this.out || this.muted) return;
    const t = this.ctx.currentTime + at, n = Math.floor(this.ctx.sampleRate * d), b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), c = b.getChannelData(0);
    for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = this.ctx.createBufferSource(), fl = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = b; fl.type = "bandpass"; fl.frequency.value = f; fl.Q.value = q; g.gain.value = g0; s.connect(fl).connect(g).connect(this.out); s.start(t);
  }
  note(i: number, kind: "piano" | "xylo" | "guitar" = "piano") {
    const f = SCALE[i % 8]! * (kind === "xylo" ? 2 : kind === "guitar" ? 0.5 : 1);
    this.tone(f, kind === "xylo" ? 0.7 : 1.3, { type: kind === "guitar" ? "triangle" : "sine", g: 0.32 }); this.tone(f * (kind === "xylo" ? 4 : 2), 0.5, { g: 0.09 }); if (kind === "guitar") this.tone(f * 3, 0.4, { g: 0.05, type: "sawtooth" });
  }
  play(n: SoundName) {
    if (n === "step" ? this.real(this.inside ? "floor" : "grass", 0.55) : n === "bark" ? this.real("bark", 0.8, 1.35) : n === "splash" || n === "pop" || n === "eat" || n === "door" ? this.real(n, 0.8) : false) return;
    const T = this.tone.bind(this), N = this.noise.bind(this);
    switch (n) {
      case "step": return N(0.05, 420 + Math.random() * 160, 0.12);
      case "pop": return T(420, 0.12, { to: 900, g: 0.22 });
      case "door": T(330, 0.18, { type: "triangle" }); return T(494, 0.3, { type: "triangle", at: 0.12 });
      case "splash": N(0.4, 1400, 0.4, 0.7); return T(700, 0.2, { to: 250, g: 0.1 });
      case "boing": return T(170, 0.32, { to: 520, g: 0.28, type: "triangle" });
      case "ding": T(1046, 0.6, { g: 0.16 }); return T(1568, 0.8, { g: 0.1, at: 0.08 });
      case "cheer": return [0, 2, 4, 7].forEach((s, i) => T(SCALE[s]! * 1.5, 0.35, { at: i * 0.09, g: 0.2, type: "triangle" }));
      case "quack": T(480, 0.14, { to: 300, type: "sawtooth", g: 0.1 }); return T(460, 0.14, { to: 290, type: "sawtooth", g: 0.08, at: 0.2 });
      case "bark": T(520, 0.1, { to: 260, type: "square", g: 0.07 }); return T(560, 0.1, { to: 280, type: "square", g: 0.07, at: 0.18 });
      case "whoosh": return N(0.45, 700, 0.3, 0.6);
      case "eat": return [0, 0.16, 0.32].forEach((a) => N(0.07, 1900, 0.3, 2, a));
      case "kick": T(150, 0.14, { to: 60, g: 0.4 }); return N(0.05, 900, 0.2);
      case "sizzle": return N(1.4, 4200, 0.12, 0.6);
      case "gong": T(110, 2.6, { g: 0.35 }); T(221, 2, { g: 0.14 }); return T(329, 1.4, { g: 0.08 });
      case "snore": return T(95, 0.8, { to: 70, g: 0.12, type: "triangle", a: 0.3 });
      case "thunder": N(2.6, 90, 0.9, 0.5); return N(1.4, 190, 0.35, 0.6, 0.15);
      case "shake": return [0, 0.045, 0.1].forEach((a, i) => { N(0.09, 7200, 0.22 - i * 0.05, 3, a); T(5200 + i * 700, 0.12, { g: 0.03, at: a }); });
      case "purr": return [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => N(0.1, 130, 0.5, 1.4, i * 0.11));
      case "lion": T(150, 1.1, { to: 78, g: 0.2, type: "sawtooth", a: 0.25 }); return N(1.0, 260, 0.3, 0.8);
      case "elephant": T(290, 0.7, { to: 520, g: 0.09, type: "sawtooth", a: 0.1 }); return T(436, 0.6, { to: 700, g: 0.05, type: "square", a: 0.12 });
      case "coo": T(520, 0.22, { to: 470, g: 0.12, a: 0.05 }); return T(560, 0.4, { to: 450, g: 0.12, at: 0.28, a: 0.08 });
      case "drum": T(130, 0.22, { to: 55, g: 0.5 }); return N(0.06, 300, 0.25);
    }
  }
  private air = new Map<string, GainNode>();
  /** Rain, wind or waves that go on until told otherwise. how: 0 to 1. */
  weather(kind: "rain" | "wind" | "waves", how: number) {
    if (!this.ctx || !this.out) return; let g = this.air.get(kind);
    if (!g) {
      if (how <= 0) return; const c = this.ctx, n = c.sampleRate * 4, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let low = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; low += (w - low) * (kind === "rain" ? 0.7 : 0.06); d[i] = low * (kind === "rain" ? 0.5 : 3); } for (let i = 0; i < 4000; i++) d[i] = d[i]! * (i / 4000) + d[n - 4000 + i]! * (1 - i / 4000);
      const s = c.createBufferSource(), f = c.createBiquadFilter(), lfo = c.createOscillator(), depth = c.createGain(); g = c.createGain(); g.gain.value = 0; s.buffer = b; s.loop = true; s.loopEnd = (n - 4000) / c.sampleRate; f.type = kind === "rain" ? "highpass" : "bandpass"; f.frequency.value = kind === "rain" ? 900 : kind === "wind" ? 420 : 300; f.Q.value = 0.5; lfo.frequency.value = kind === "waves" ? 0.13 : 0.21; depth.gain.value = kind === "rain" ? 60 : 190; lfo.connect(depth).connect(f.frequency); lfo.start(); s.connect(f).connect(g).connect(this.out); s.start(); this.air.set(kind, g);
    }
    g.gain.setTargetAtTime(how * (kind === "rain" ? 0.34 : 0.5), this.ctx.currentTime, 0.5);
  }
  /** Birds by day, crickets by night, and the tune for where the kid is. */
  ambient(dt: number, outside: boolean, night: number) {
    this.inside = !outside; if (!this.ctx || !this.out) return; this.music(dt, night > 0.6 ? "night" : outside ? "day" : "home");
    const want: Clip | null = outside && !this.muted ? (night > 0.6 ? "night" : "birds") : null;
    if (this.clips) {
      if (this.hum && this.hum.of !== want) { const h = this.hum; h.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4); h.src.stop(this.ctx.currentTime + 2); this.hum = null; }
      if (want && !this.hum) { const [at, d] = packed[want][0] as [number, number], src = this.ctx.createBufferSource(), g = this.ctx.createGain(); src.buffer = this.clips; src.loop = true; src.loopStart = at; src.loopEnd = at + d; g.gain.value = 0; g.gain.setTargetAtTime(want === "night" ? 0.16 : 0.3, this.ctx.currentTime, 1.2); src.connect(g).connect(this.out); src.start(0, at); this.hum = { of: want, src, g }; }
      return;
    }
    if (!outside) return; this.birds -= dt; if (this.birds > 0) return;
    if (night > 0.6) { this.birds = 1.2 + Math.random(); for (let i = 0; i < 3; i++) this.tone(4300, 0.05, { at: i * 0.075, g: 0.012 }); }
    else { this.birds = 2.5 + Math.random() * 5; const f = 2100 + Math.random() * 1300; for (let i = 0; i < 2 + Math.random() * 3; i++) this.tone(f, 0.09, { at: i * 0.13, to: f * (1.1 + Math.random() * 0.3), g: 0.02 }); }
  }
  private music(dt: number, want: Tune) {
    if (this.muted) return;
    // people who asked their phone to save data get the sounds without the music
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    let a = this.tunes[want]; if (!a) { a = this.tunes[want] = new Audio(`/town/audio/${want}.mp3`); a.loop = true; a.volume = 0; }
    if (a.paused && a.dataset.no !== "1") { const el = a; el.dataset.no = "1"; void el.play().then(() => { el.dataset.no = ""; }).catch(() => { setTimeout(() => { el.dataset.no = ""; }, 4000); }); }
    for (const [k, t] of Object.entries(this.tunes) as [Tune, HTMLAudioElement][]) { const to = k === want ? MUSIC[k] * (this.quiet ? 0.3 : 1) : 0, v = t.volume + (to - t.volume) * Math.min(1, dt * 1.6); t.volume = v < 0.002 ? 0 : v; if (k !== want && t.volume === 0 && !t.paused) t.pause(); }
  }
  /** Stop for now: the page is hidden. */
  rest() { for (const a of Object.values(this.tunes)) a.pause(); void this.ctx?.suspend().catch(() => undefined); }
  wake() { void this.ctx?.resume().catch(() => undefined); }
  dispose() { for (const a of Object.values(this.tunes)) { a.pause(); a.removeAttribute("src"); } void this.ctx?.close().catch(() => undefined); this.ctx = null; }
}
