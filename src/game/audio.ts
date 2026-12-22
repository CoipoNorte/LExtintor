import { MusicTransport, type MusicScene, type MusicTheme } from "./music";

// Synthesised sound effects and original music, with no external audio assets.
type Sfx = "click" | "sizzle" | "spread" | "clear" | "gameover" | "pow" | "step" | "pickup" | "rescue" | "rubble" | "thud" | "fire-ambient" | "rabbit-chatter" | "eat" | "cheese" | "bow" | "hit" | "splash" | "boom";
export type OfficeSfx = "page" | "flip" | "bubbles" | "bowl" | "disco" | "boo" | "pop" | "peel";
export type ExtinguisherSfx = "water" | "foam" | "powder" | "co2" | "metal-dust" | "wet-chemical";

export const EXTINGUISHER_SOUND_OPTS: Record<ExtinguisherSfx, { freq: number; vol: number }> = {
  water: { freq: 392, vol: 0.0001 },  // base note for water droplets
  foam: { freq: 294, vol: 0.0001 },   // softer, lower for foam
  powder: { freq: 523, vol: 0.0001 }, // higher pitch for powder/chemico
  co2: { freq: 262, vol: 0.0001 },    // lowest, airy for CO2
  "metal-dust": { freq: 440, vol: 0.0001 }, // metallic click
  "wet-chemical": { freq: 330, vol: 0.0001 }, // warm for wet chemical
};

export const FIRE_SOUND_OPTS = {
  freqLow: 80,
  freqHigh: 200,
  vol: 0.03,
  intervalMin: 0.5,
  intervalMax: 1.5,
};

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sprayGain: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  /** Soft water bed + a little droplet sequencer (the "cute" spray voice). */
  private dropTimer: number | null = null;
  private dropNext = 0;
  private dropStep = 0;
  private dropActive = false;
  private music: MusicTransport | null = null;
  private musicEnabled = true;
  private musicVolume = 0.4;
  private stepVolume = 1;
  private fireVolume = 1;
  private voiceVolume = 0.5;
  private scene: MusicScene = "menu";
  private theme: MusicTheme = "main";
  private foreground = true;
  muted = false;
  private currentSfx: ExtinguisherSfx = "water";

  init() {
    if (this.ctx) {
      // «interrupted» es el estado de iOS al volver de otra app o de una llamada.
      if (this.ctx.state !== "running") void this.ctx.resume().catch(() => undefined);
      return;
    }
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;
    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.55;
    master.connect(ctx.destination);
    this.master = master;

    const length = ctx.sampleRate * 1.2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    this.noise = buffer;

    // Water bus: NO noise source. The spray voice is made only of soft
    // bubble chirps, rounded by a lowpass and a short, warm echo.
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const soften = ctx.createBiquadFilter();
    soften.type = "lowpass";
    soften.frequency.value = 2200;
    soften.Q.value = 0.5;
    const echo = ctx.createDelay(0.3);
    echo.delayTime.value = 0.11;
    const echoGain = ctx.createGain();
    echoGain.gain.value = 0.22;
    gain.connect(soften).connect(master);
    soften.connect(echo).connect(echoGain).connect(master);
    this.sprayGain = gain;
    this.music = new MusicTransport(ctx, master);
    this.music.setTheme(this.theme);
    this.music.setScene(this.scene);
    this.music.setForeground(this.foreground);
    this.music.configure(this.musicEnabled && !this.muted, this.musicVolume);
    if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    this.music?.configure(this.musicEnabled && !muted, this.musicVolume);
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.55, this.ctx.currentTime, 0.05);
    }
  }

  setMusic(enabled: boolean, volume: number) {
    this.musicEnabled = enabled;
    this.musicVolume = volume;
    this.music?.configure(enabled && !this.muted, volume);
  }

  setStepVolume(volume: number) {
    // Curva continua: el 75 % de fábrica es el volumen nominal, con margen por encima.
    this.stepVolume = Math.max(0, Math.min(1, volume)) / 0.75;
  }

  setFireVolume(volume: number) {
    this.fireVolume = Math.max(0, Math.min(1, volume));
  }

  setVoiceVolume(volume: number) {
    this.voiceVolume = Math.max(0, Math.min(1, volume));
  }

  /** Blip de voz para una letra del diálogo, al ritmo del texto que aparece. */
  /** `pitch` da a cada personaje su propia voz. */
  voiceBlip(ch: string, pitch = 1) {
    if (!this.ctx || !this.master || this.voiceVolume <= 0) return;
    if (this.ctx.state === "suspended") void this.ctx.resume().catch(() => undefined);
    const base = (520 + Math.random() * 260) * pitch;
    const vol = 0.12 * this.voiceVolume;
    if (/[.,!?;:¡¿]/.test(ch)) {
      this.tone(base * 0.88, 0, 0.06, "sine", vol * 0.6);
      return;
    }
    const long = Math.random() < 0.25;
    this.tone(base, 0, long ? 0.075 : 0.05, Math.random() < 0.35 ? "triangle" : "sine", vol);
    if (long) this.tone(base * (1.15 + Math.random() * 0.25), 0.042, 0.045, "sine", vol * 0.58);
  }

  setTheme(theme: MusicTheme) {
    this.theme = theme;
    this.music?.setTheme(theme);
  }

  setScene(scene: MusicScene) {
    this.scene = scene;
    this.music?.setScene(scene);
  }

  setForeground(visible: boolean) {
    this.foreground = visible;
    this.music?.setForeground(visible);
    if (!visible) this.spray(false);
  }

  setIntensity(value: number) {
    this.music?.setIntensity(value);
  }

  spray(on: boolean) {
    if (!this.ctx || !this.sprayGain) return;
    const now = this.ctx.currentTime;
    this.sprayGain.gain.setTargetAtTime(on ? 1 : 0, now, on ? 0.04 : 0.18);
    if (on && this.ctx.state === "suspended") void this.ctx.resume().catch(() => undefined);
    if (on) this.startDroplets();
    else this.stopDroplets();
  }

  setExtinguisherSfx(sfx: ExtinguisherSfx) {
    this.currentSfx = sfx;
  }

  /** Bubble voice. A real bubble is a short sine whose pitch rises quickly as
   * it closes (Minnaert resonance), so that is exactly what we synthesise:
   * gentle "blup" chirps, a few per second, never a hiss.
   */
  private startDroplets() {
    if (this.dropActive || !this.ctx) return;
    this.dropActive = true;
    this.dropNext = this.ctx.currentTime + 0.03;
    this.dropStep = 0;
    this.scheduleDroplets();
    this.dropTimer = window.setInterval(this.scheduleDroplets, 40);
  }

  private stopDroplets() {
    this.dropActive = false;
    if (this.dropTimer !== null) window.clearInterval(this.dropTimer);
    this.dropTimer = null;
  }

  private scheduleDroplets = () => {
    if (!this.ctx || !this.dropActive) return;
    if (this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    if (this.dropNext < now - 0.12) this.dropNext = now + 0.02;
    while (this.dropNext < now + 0.12) {
      this.playDroplets(this.dropNext, this.dropStep);
      this.dropStep += 1;
      const gap = this.currentSfx === "powder" ? 0.06 : this.currentSfx === "co2" ? 0.14 : this.currentSfx === "foam" ? 0.18 : 0.11;
      this.dropNext += gap + Math.random() * 0.12;
    }
  };

  private playDroplets(time: number, step: number) {
    const opts = EXTINGUISHER_SOUND_OPTS[this.currentSfx];
    // Different characters per agent:
    // water = bubbly chirps, foam = soft low blups, powder = hissy puffs,
    // co2 = airy low whoosh chirps, metal dust = dry ticks, wet chemical = warm thick blups.
    const ratios: Record<ExtinguisherSfx, number[]> = {
      water: [1, 1.12, 1.33, 1.5, 1.68],
      foam: [1, 1.12, 1.26],
      powder: [1, 1.5, 2],
      co2: [1, 1.19, 1.5],
      "metal-dust": [1, 1.5],
      "wet-chemical": [1, 1.12, 1.33],
    };
    const seq = ratios[this.currentSfx];
    const base = opts.freq * seq[(step + Math.floor(Math.random() * seq.length)) % seq.length];
    const vol = this.currentSfx === "powder" || this.currentSfx === "co2" ? 0.06 : 0.09;
    this.droplet(time, base * (0.94 + Math.random() * 0.12), vol, (Math.random() - 0.5) * 0.9);
    if (this.currentSfx === "metal-dust") {
      // dry tick
      this.droplet(time + 0.02, base * 2.2, 0.03, (Math.random() - 0.5) * 1.2);
    } else if (Math.random() > 0.72) {
      this.droplet(time + 0.045 + Math.random() * 0.03, base * 1.5, 0.04, (Math.random() - 0.5) * 1.1);
    }
    if (this.currentSfx === "powder" || this.currentSfx === "co2") {
      this.burstAt(time, 0.06, this.currentSfx === "powder" ? 2600 : 1200, this.currentSfx === "powder" ? 0.05 : 0.04);
    }
  }

  private burstAt(time: number, dur: number, frequency: number, vol: number) {
    if (!this.ctx || !this.sprayGain || !this.noise) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    filter.Q.value = 0.8;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(filter).connect(gain).connect(this.sprayGain);
    src.onended = () => { src.disconnect(); filter.disconnect(); gain.disconnect(); };
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  /** Animal Crossing-style gibberish: one short blip per character, no real words. */
  speech(text: string) {
    if (!this.ctx || !this.master || this.voiceVolume <= 0) return;
    if (this.ctx.state === "suspended") void this.ctx.resume().catch(() => undefined);
    let t = 0;
    const vol = 0.12 * this.voiceVolume;
    for (const ch of text) {
      if (t > 2.4) break;
      if (/\s/.test(ch)) {
        t += 0.06;
        continue;
      }
      if (/[.,!?;:¡¿]/.test(ch)) {
        t += 0.15;
        continue;
      }
      const base = 520 + Math.random() * 260;
      const long = Math.random() < 0.25;
      this.tone(base, t, long ? 0.075 : 0.05, Math.random() < 0.35 ? "triangle" : "sine", vol);
      if (long) this.tone(base * (1.15 + Math.random() * 0.25), t + 0.042, 0.045, "sine", vol * 0.58);
      t += 0.05 + Math.random() * 0.032;
    }
  }

  /** Short metallic click for extinguisher change. */
  playSwitch() {
    if (!this.ctx || !this.master) return;
    this.tone(740, 0, 0.07, "triangle", 0.14);
    this.tone(1100, 0.06, 0.09, "square", 0.06);
  }

  private droplet(time: number, freq: number, vol: number, pan: number) {
    if (!this.ctx || !this.sprayGain) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const stereo = ctx.createStereoPanner();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.7, time + 0.06);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(vol, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);
    stereo.pan.value = pan;
    osc.connect(gain).connect(stereo).connect(this.sprayGain);
    osc.start(time);
    osc.stop(time + 0.15);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); stereo.disconnect(); };
  }

  private tone(freq: number, start: number, dur: number, type: OscillatorType, vol: number) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + start;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private burst(dur: number, frequency: number, type: BiquadFilterType, vol: number, sweep = 0) {
    if (!this.ctx || !this.master || !this.noise) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(frequency, t);
    if (sweep) filter.frequency.exponentialRampToValueAtTime(Math.max(80, frequency + sweep), t + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.onended = () => { src.disconnect(); filter.disconnect(); gain.disconnect(); };
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  /** Sonidos suaves de la oficina en calma y de la interfaz. */
  office(name: OfficeSfx, volume = 1) {
    if (!this.ctx || volume < 0.02) return;
    const v = volume;
    if (name === "page") this.burst(0.13, 2600, "bandpass", 0.1 * v, 1400);
    else if (name === "flip") {
      this.burst(0.2, 900, "bandpass", 0.1 * v, 900);
      this.droplet(this.ctx.currentTime + 0.12, 520, 0.05 * v, 0);
    } else if (name === "bubbles") for (let i = 0; i < 7; i++) this.droplet(this.ctx.currentTime + i * 0.17 + Math.random() * 0.07, 190 + Math.random() * 230, 0.13 * v, (Math.random() - 0.5) * 0.5);
    else if (name === "bowl") for (const [f, g] of [[262, 0.1], [524, 0.05], [787, 0.022]]) this.tone(f, 0, 3.4, "sine", g * v);
    else if (name === "disco") for (let i = 0; i < 24; i++) {
      this.tone([131, 131, 196, 156][i % 4], i * 0.24, 0.18, "triangle", 0.09 * v);
      if (i % 2) this.tone([523, 622, 784, 932][(i >> 1) % 4], i * 0.24, 0.12, "triangle", 0.045 * v);
    }
    else if (name === "boo") for (const [f, at] of [[330, 0], [294, 0.16], [247, 0.34]]) this.tone(f, at, 0.42, "sine", 0.09 * v);
    // Papelito que se pega y se despega.
    else if (name === "pop") { this.tone(440, 0, 0.07, "sine", 0.05 * v); this.tone(660, 0.045, 0.09, "sine", 0.045 * v); }
    else { this.burst(0.09, 1900, "bandpass", 0.05 * v, 1500); this.tone(560, 0.02, 0.08, "sine", 0.045 * v); this.tone(390, 0.07, 0.1, "sine", 0.035 * v); }
  }

  sfx(name: Sfx, volume?: number) {
    if (!this.ctx) return;
    const vol = volume ?? 0.5;
    switch (name) {
      case "click":
        this.tone(620, 0, 0.06, "triangle", 0.12 * vol);
        break;
      case "sizzle": {
        this.tone(196, 0, 0.26, "sine", 0.1);
        this.tone(130.8, 0.04, 0.3, "sine", 0.08);
        if (this.ctx && this.sprayGain) {
          const t = this.ctx.currentTime;
          const bus = this.sprayGain.gain;
          bus.cancelScheduledValues(t);
          bus.setValueAtTime(Math.max(bus.value, 0.0001), t);
          bus.linearRampToValueAtTime(1, t + 0.02);
          bus.setTargetAtTime(this.dropActive ? 1 : 0, t + 0.5, 0.2);
          [523.25, 659.25, 783.99].forEach((f, i) => this.droplet(t + 0.06 + i * 0.09, f, 0.08, (i - 1) * 0.5));
        }
        break;
      }
      case "spread":
        this.burst(0.5, 500, "lowpass", 0.4, 1800);
        this.tone(110, 0, 0.35, "sawtooth", 0.14);
        this.tone(146, 0.12, 0.35, "sawtooth", 0.1);
        break;
      case "clear":
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, i * 0.09, 0.32, "triangle", 0.15));
        break;
      case "gameover":
        [392, 330, 262, 196].forEach((f, i) => this.tone(f, i * 0.16, 0.5, "sine", 0.17));
        this.burst(0.7, 700, "lowpass", 0.22, -400);
        break;
      case "pow":
        this.tone(880, 0, 0.08, "square", 0.08);
        this.tone(1180, 0.05, 0.1, "triangle", 0.07);
        break;
      case "step":
        // Footstep sound: soft thud with impact and slight noise
        if (vol <= 0.01) break;
        const stepVol = 0.1 * this.stepVolume * vol;
        this.tone(120 + Math.random() * 30, 0, 0.06, "triangle", stepVol);
        this.tone(80 + Math.random() * 20, 0, 0.08, "sine", stepVol * 0.75);
        if (this.ctx && this.master && this.noise) {
          const t = this.ctx.currentTime;
          const src = this.ctx.createBufferSource();
          src.buffer = this.noise;
          const filter = this.ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.value = 400;
          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime(0.05 * this.stepVolume * vol, t);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
          src.connect(filter).connect(gain).connect(this.master);
          src.start(t);
          src.stop(t + 0.05);
          src.onended = () => { src.disconnect(); filter.disconnect(); gain.disconnect(); };
        }
        break;
      case "rubble":
        this.burst(0.3, 420, "lowpass", 0.3, -200);
        this.tone(95, 0, 0.22, "sine", 0.18);
        this.tone(150, 0.04, 0.18, "triangle", 0.08);
        break;
      case "thud":
        this.tone(85 + Math.random() * 20, 0, 0.09, "sine", 0.1);
        break;
      case "rescue":
        this.tone(660, 0, 0.09, "sine", 0.13);
        this.tone(880, 0.07, 0.14, "triangle", 0.11);
        this.tone(1320, 0.16, 0.16, "sine", 0.08);
        break;
      case "pickup":
        this.tone(740, 0, 0.12, "triangle", 0.12);
        this.tone(988, 0.08, 0.18, "triangle", 0.1);
        break;
      case "eat":
        // Mordisco de ratón: chasquido agudo y un pequeño chirrido.
        this.burst(0.045, 2400, "highpass", 0.16 * vol);
        this.tone(980 + Math.random() * 420, 0, 0.035, "triangle", 0.09 * vol);
        if (Math.random() < 0.3) this.tone(1500 + Math.random() * 350, 0.03, 0.05, "sine", 0.06 * vol);
        break;
      case "cheese":
        // ¡Queso conseguido! Campanita alegre y un par de mordiscos.
        [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, i * 0.07, 0.22, "triangle", 0.13));
        this.burst(0.05, 2400, "highpass", 0.14);
        break;
      case "bow":
        this.tone(190, 0, 0.12, "triangle", 0.14 * vol);
        this.tone(320, 0, 0.05, "sine", 0.1 * vol);
        this.burst(0.12, 1500, "highpass", 0.1 * vol, 900);
        break;
      case "hit":
        this.tone(170, 0, 0.1, "triangle", 0.2 * vol);
        this.burst(0.06, 900, "lowpass", 0.24 * vol);
        this.tone(880, 0.06, 0.16, "sine", 0.08 * vol);
        break;
      case "splash":
        this.burst(0.28, 900, "lowpass", 0.34 * vol, 1500);
        this.droplet(this.ctx.currentTime + 0.05, 620, 0.09 * vol, 0);
        this.droplet(this.ctx.currentTime + 0.14, 880, 0.07 * vol, 0.2);
        break;
      case "boom":
        this.tone(130, 0, 0.22, "sine", 0.24);
        this.burst(0.3, 600, "lowpass", 0.3, 900);
        this.tone(1046, 0.03, 0.12, "triangle", 0.09);
        break;
      case "fire-ambient":
        // Chisporroteo de hoguera; el motor decide cuándo y a qué distancia.
        if (vol > 0.01) {
          const sparkVol = 0.12 * this.fireVolume * vol;
          // High-frequency spark/crack sound
          this.tone(800 + Math.random() * 400, 0, 0.04, "triangle", sparkVol);
          this.tone(1200 + Math.random() * 300, 0.02, 0.03, "square", sparkVol * 0.5);
          // A tiny burst of noise for the "pop"
          if (this.ctx && this.master && this.noise) {
            const t = this.ctx.currentTime;
            const src = this.ctx.createBufferSource();
            src.buffer = this.noise;
            const filter = this.ctx.createBiquadFilter();
            filter.type = "highpass";
            filter.frequency.value = 2000;
            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.06 * this.fireVolume * vol, t);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
            src.connect(filter).connect(gain).connect(this.master);
            src.start(t);
            src.stop(t + 0.04);
            src.onended = () => { src.disconnect(); filter.disconnect(); gain.disconnect(); };
          }
        }
        break;
      case "rabbit-chatter":
        // Rabbits only make soft footstep sounds like the main character
        // (no chatter sound, just steps)
        break;
    }
  }
}

export const audio = new AudioEngine();
