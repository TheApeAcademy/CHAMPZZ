// Small synthesised sounds, so the town needs no audio files. Nothing plays
// until the kid has touched the screen, and the mute choice is remembered.

export type SoundName = "step" | "pop" | "door" | "splash" | "boing" | "ding" | "cheer" | "quack" | "bark" | "whoosh" | "eat" | "kick" | "sizzle" | "gong" | "snore" | "drum";
const SCALE = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25];

export class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private birds = 0;
  muted: boolean;
  constructor(muted: boolean) { this.muted = muted; }
  unlock() {
    if (this.ctx || typeof AudioContext === "undefined") { void this.ctx?.resume(); return; }
    try { this.ctx = new AudioContext(); this.out = this.ctx.createGain(); this.out.gain.value = this.muted ? 0 : 0.5; this.out.connect(this.ctx.destination); } catch { this.ctx = null; }
  }
  setMuted(m: boolean) { this.muted = m; if (this.out && this.ctx) this.out.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.03); }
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
      case "drum": T(130, 0.22, { to: 55, g: 0.5 }); return N(0.06, 300, 0.25);
    }
  }
  /** Birds by day, crickets by night. */
  ambient(dt: number, outside: boolean, night: number) {
    if (!outside) return;
    this.birds -= dt; if (this.birds > 0) return;
    if (night > 0.6) { this.birds = 1.2 + Math.random(); for (let i = 0; i < 3; i++) this.tone(4300, 0.05, { at: i * 0.075, g: 0.012 }); }
    else { this.birds = 2.5 + Math.random() * 5; const f = 2100 + Math.random() * 1300; for (let i = 0; i < 2 + Math.random() * 3; i++) this.tone(f, 0.09, { at: i * 0.13, to: f * (1.1 + Math.random() * 0.3), g: 0.02 }); }
  }
  dispose() { void this.ctx?.close().catch(() => undefined); this.ctx = null; }
}
