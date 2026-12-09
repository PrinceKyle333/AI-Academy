/**
 * Procedural audio: every sound effect and the ambient music are synthesized with WebAudio,
 * so the game ships with no audio files. The context starts on the first user gesture.
 */
export type SfxName = "click" | "hover" | "confirm" | "error" | "blip" | "reward" | "levelup" | "shard" | "open" | "correct" | "wrong";
export type MusicTheme = "menu" | "academy" | "forest" | "lab" | "city" | "valley" | "finale";

const NOTE = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

const THEMES: Record<MusicTheme, number[][]> = {
  // Am – F – C – G (wistful, for the title screen)
  menu: [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]],
  // Fmaj7 – Em7 – Dm7 – Cmaj7 (calm, for exploring the academy)
  academy: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]],
  // Dm9 – Bbmaj7 – C6 – Am7 (green, airy, for the Data Forest)
  forest: [[50, 57, 64, 65], [46, 53, 57, 62], [48, 55, 57, 64], [45, 52, 55, 60]],
  // Em9 – Cmaj7#11 – Gmaj7 – D6 (bright and curious, for the Neural Network Lab)
  lab: [[52, 59, 62, 66], [48, 55, 59, 66], [43, 55, 59, 62], [50, 54, 57, 59]],
  // Cm9 – Abmaj7 – Fm9 – G7sus (neon nights, for Classification City)
  city: [[48, 55, 58, 62], [44, 51, 55, 60], [41, 48, 51, 55], [43, 50, 53, 60]],
  // Gmaj9 – Em7 – Cmaj7 – D (golden fields, for Prediction Valley)
  valley: [[43, 50, 54, 57], [40, 47, 50, 55], [36, 43, 47, 52], [38, 45, 50, 54]],
  // C – G/B – Am – F (bright and triumphant, for ORION's return)
  finale: [[48, 55, 60, 64], [47, 55, 59, 62], [45, 52, 57, 60], [41, 53, 57, 60]],
};

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private theme: MusicTheme = "menu";
  private bar = 0;
  private vol = { music: 0.45, sfx: 0.7, muted: false };

  /** Must be called from a user gesture handler. */
  unlock() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.connect(this.master);
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 1400;
      this.musicBus = this.ctx.createGain();
      this.musicBus.connect(lp).connect(this.master);
      this.applyVolumes();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    if (!this.musicTimer) this.startLoop();
  }

  setVolumes(music: number, sfx: number, muted: boolean) {
    this.vol = { music, sfx, muted };
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.vol.muted ? 0 : 1, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(this.vol.sfx * 0.5, t, 0.05);
    this.musicBus.gain.setTargetAtTime(this.vol.music * 0.22, t, 0.3);
  }

  setTheme(theme: MusicTheme) {
    this.theme = theme;
  }

  private tone(freq: number, dur: number, opts: { type?: OscillatorType; gain?: number; at?: number; slideTo?: number; bus?: GainNode; attack?: number } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + (opts.at ?? 0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = opts.type ?? "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(opts.slideTo, t0 + dur);
    const peak = opts.gain ?? 0.3;
    const atk = opts.attack ?? 0.008;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(opts.bus ?? this.sfxBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  play(name: SfxName) {
    if (!this.ctx || this.vol.muted) return;
    switch (name) {
      case "click": this.tone(880, 0.07, { type: "triangle", slideTo: 620, gain: 0.25 }); break;
      case "hover": this.tone(1320, 0.04, { gain: 0.06 }); break;
      case "open": this.tone(330, 0.16, { type: "sine", slideTo: 660, gain: 0.2 }); break;
      case "confirm": this.tone(523, 0.1, { type: "triangle" }); this.tone(784, 0.18, { type: "triangle", at: 0.08 }); break;
      case "error": this.tone(220, 0.2, { type: "square", slideTo: 150, gain: 0.08 }); break;
      case "blip": this.tone(520 + Math.random() * 180, 0.035, { type: "square", gain: 0.035 }); break;
      case "correct": this.tone(659, 0.09, { type: "triangle" }); this.tone(988, 0.2, { type: "triangle", at: 0.07 }); break;
      case "wrong": this.tone(300, 0.12, { type: "sawtooth", gain: 0.06 }); this.tone(220, 0.22, { type: "sawtooth", gain: 0.06, at: 0.1 }); break;
      case "shard": [1319, 1760, 2093].forEach((f, i) => this.tone(f, 0.25, { at: i * 0.06, gain: 0.15 })); break;
      case "reward": [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.3, { type: "triangle", at: i * 0.08, gain: 0.22 })); break;
      case "levelup":
        [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.35, { type: "triangle", at: i * 0.07, gain: 0.22 }));
        this.tone(2093, 0.8, { at: 0.35, gain: 0.08 });
        break;
    }
  }

  private startLoop() {
    const barMs = 4200;
    const playBar = () => {
      if (!this.ctx || this.ctx.state !== "running") return;
      const chords = THEMES[this.theme];
      const chord = chords[this.bar % chords.length];
      this.bar++;
      const dur = barMs / 1000 + 0.8;
      for (const m of chord) {
        this.tone(NOTE(m), dur, { type: "sine", gain: 0.12, attack: 1.2, bus: this.musicBus });
        this.tone(NOTE(m) * 1.003, dur, { type: "triangle", gain: 0.04, attack: 1.4, bus: this.musicBus });
      }
      // Sparse twinkling arpeggio over the pad
      for (let i = 0; i < 8; i++) {
        if (Math.random() < 0.45) {
          const m = chord[Math.floor(Math.random() * chord.length)] + 12 + (Math.random() < 0.3 ? 12 : 0);
          this.tone(NOTE(m), 0.6, { type: "sine", gain: 0.05, at: (i * barMs) / 8000, bus: this.musicBus });
        }
      }
    };
    playBar();
    this.musicTimer = setInterval(playBar, barMs);
  }
}

export const audio = new AudioEngine();
