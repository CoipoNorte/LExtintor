import { SampleBank } from "./samples";
import { babble } from "./babble";
import { call, type Voice } from "./natureVoices";
import { PianoVoice } from "./pianoVoice";
import { FireSound } from "./fireSound";
import type { Surface } from "../world/surfaces";
import type { NatureSfx } from "../actors/wildlife";
import { MusicTransport, type MusicScene } from "./music";
import type { Cue } from "./musicPlan";

// Synthesised sound effects and original music, with no external audio assets.
type Sfx = "click" | "sizzle" | "spread" | "clear" | "gameover" | "pow" | "step" | "pickup" | "rescue" | "rubble" | "thud" | "rabbit-chatter" | "eat" | "cheese" | "bow" | "hit" | "splash" | "boom" | "honk";

export type ActionSfx = "laser" | "blast" | "squirt" | "jet" | "shot" | "heavy" | "boom" | "far" | "whistle" | "alarm";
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
  private cue: Cue | null = null;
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
    this.bank = new SampleBank(ctx);
    this.music = new MusicTransport(ctx, master, this.bank);
    if (this.cue) this.music.setCue(this.cue);
    this.music.setScene(this.scene);
    this.music.setForeground(this.foreground);
    this.music.configure(this.musicEnabled && !this.muted && !this.hushed, this.musicVolume);
    if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    this.music?.configure(this.musicEnabled && !muted && !this.hushed, this.musicVolume);
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.55, this.ctx.currentTime, 0.05);
    }
  }

  setMusic(enabled: boolean, volume: number) {
    this.musicEnabled = enabled;
    this.musicVolume = volume;
    this.music?.configure(enabled && !this.muted && !this.hushed, volume);
  }

  private hushed = false;
  /** Calla la banda del lugar mientras alguien toca de verdad. */
  hush(on: boolean) {
    this.hushed = on;
    this.music?.configure(this.musicEnabled && !this.muted && !on, this.musicVolume);
  }
  /** Sala con un eco corto, compartida por el piano y las voces. */
  private room: AudioNode | null = null;
  private get hall(): AudioNode {
    if (this.room) return this.room;
    const ctx = this.ctx!, seconds = 1.7, size = Math.floor(ctx.sampleRate * seconds);
    const tail = ctx.createBuffer(2, size, ctx.sampleRate);
    for (let side = 0; side < 2; side++) { const data = tail.getChannelData(side); let soft = 0; for (let i = 0; i < size; i++) { soft += ((Math.random() * 2 - 1) - soft) * 0.35; data[i] = soft * (1 - i / size) ** 3; } }
    const input = ctx.createGain(), wet = ctx.createGain(), echo = ctx.createConvolver();
    echo.buffer = tail; wet.gain.value = 0.32;
    input.connect(this.master!); input.connect(echo).connect(wet).connect(this.master!);
    return this.room = input;
  }
  private bank: SampleBank | null = null;
  private piano: PianoVoice | null = null;
  /** Una tecla del piano. */
  pianoNote(midi: number, seconds: number, loud = 1, pan = 0) {
    if (!this.ctx || !this.master || this.muted) return;
    (this.piano ??= new PianoVoice(this.ctx, this.hall, this.bank!)).play(midi, seconds, loud, pan);
  }
  /** Afina de antemano las notas que va a pedir una canción. */
  pianoWarm(midis: Iterable<number>) { if (this.ctx && this.master) (this.piano ??= new PianoVoice(this.ctx, this.hall, this.bank!)).warm(midis); }
  /** Alguien canta una vocal: garganta, dos resonancias y un vibrato que llega tarde. */
  singNote(midi: number, seconds: number, who = 0, loud = 1) {
    const { ctx } = this;
    if (!ctx || !this.master || this.muted || this.voiceVolume <= 0) return;
    const t = ctx.currentTime + who * 0.018, end = t + Math.max(0.25, seconds * 0.92), hz = 440 * 2 ** ((midi - 69) / 12);
    const throat = ctx.createOscillator(), wobble = ctx.createOscillator(), depth = ctx.createGain(), gain = ctx.createGain(), side = ctx.createStereoPanner();
    throat.type = "sawtooth"; throat.frequency.setValueAtTime(hz * 0.975, t); throat.frequency.exponentialRampToValueAtTime(hz, t + 0.09); throat.detune.value = [0, 7, -8, 4][who % 4];
    wobble.frequency.value = 5 + who * 0.3; depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(16, t + 0.45); wobble.connect(depth).connect(throat.detune);
    const peak = 0.085 * loud * Math.min(1.4, this.voiceVolume * 2);
    gain.gain.setValueAtTime(0.0001, t); gain.gain.linearRampToValueAtTime(peak, t + 0.07); gain.gain.setValueAtTime(peak, Math.max(t + 0.08, end - 0.08)); gain.gain.linearRampToValueAtTime(0.0001, end + 0.1);
    const mouths = ([[760, 5, 1], [1180 + who * 90, 7, 0.55], [2700, 9, 0.12]] as const).map(([freq, q, level]) => { const band = ctx.createBiquadFilter(), much = ctx.createGain(); band.type = "bandpass"; band.frequency.value = freq; band.Q.value = q; much.gain.value = level * 2.4; throat.connect(band).connect(much).connect(gain); return [band, much]; }).flat();
    side.pan.value = [0.35, -0.35, 0.6, -0.6][who % 4]; gain.connect(side).connect(this.hall);
    for (const osc of [throat, wobble]) { osc.start(t); osc.stop(end + 0.12); }
    throat.onended = () => { for (const node of [throat, wobble, depth, gain, side, ...mouths]) node.disconnect(); };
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

  /** Una letra del diálogo dicha en voz inventada. `pitch`: la voz de cada cual; `tune`: la entonación. */
  voiceBlip(ch: string, pitch = 1, tune = 1) {
    if (!this.ctx || !this.master || this.muted || this.voiceVolume <= 0) return;
    if (this.ctx.state === "suspended") void this.ctx.resume().catch(() => undefined);
    babble(this.ctx, this.hall, this.noise, ch, 285 * pitch * tune * (0.96 + Math.random() * 0.08), 0.2 * this.voiceVolume);
  }

  // Campanillas: escala pentatónica, así dos notas cualesquiera suenan bien juntas.
  private rung = { at: -9, step: 0 };
  chime(step: number, loud = 1, delay = 0) {
    if (!this.ctx || !this.master || this.muted) return;
    const { ctx } = this, t = ctx.currentTime + delay, hz = 523.25 * 2 ** (Math.floor(step / 5) + [0, 2, 4, 7, 9][((step % 5) + 5) % 5] / 12);
    // Tubo de metal: sus parciales no son múltiplos exactos.
    for (const [ratio, level, ring] of [[1, 1, 1.5], [2.76, 0.32, 0.7], [5.4, 0.12, 0.28]] as const) {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.value = hz * ratio;
      gain.gain.setValueAtTime(0.0001, t); gain.gain.linearRampToValueAtTime(0.075 * loud * level, t + 0.004); gain.gain.exponentialRampToValueAtTime(0.0001, t + ring);
      osc.connect(gain).connect(this.hall); osc.start(t); osc.stop(t + ring + 0.05);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    }
  }
  /** Recoger algo: cada hallazgo seguido suena un peldaño más arriba. */
  private find() {
    const now = this.ctx?.currentTime ?? 0;
    this.rung.step = now - this.rung.at < 2.5 ? Math.min(9, this.rung.step + 1) : 0; this.rung.at = now;
    this.chime(this.rung.step + 2, 0.9); this.chime(this.rung.step + 4, 0.7, 0.07);
  }

  // Cama del lugar: brisa grave de día, grillos de noche y, a veces, un móvil de viento.
  private bed: { gain: GainNode; tone: BiquadFilterNode } | null = null;
  private lull = { chime: 12, cricket: 2, time: 0 };
  cozy(dt: number, place: { rain?: number; wind?: number; outdoors: boolean; night: boolean; calm: boolean; wild?: boolean }) {
    const { ctx, noise, lull } = this;
    if (!ctx || !this.master || !noise) return;
    if (!this.bed) {
      const src = ctx.createBufferSource(), tone = ctx.createBiquadFilter(), gain = ctx.createGain();
      src.buffer = noise; src.loop = true; tone.type = "lowpass"; tone.frequency.value = 320; gain.gain.value = 0;
      src.connect(tone).connect(gain).connect(this.master); src.start();
      this.bed = { gain, tone };
    }
    lull.time += dt;
    // Dos ondas lentas que nunca coinciden: el viento no se repite.
    const puff = 0.5 + 0.3 * Math.sin(lull.time * 0.21) + 0.2 * Math.sin(lull.time * 0.083 + 1);
    this.bed.gain.gain.setTargetAtTime(place.outdoors ? (place.night ? 0.016 : 0.024) * (0.4 + puff) * (1 + (place.wind ?? 0) * 1.6) + (place.rain ?? 0) * 0.05 : 0.005, ctx.currentTime, 0.8);
    this.bed.tone.frequency.setTargetAtTime(240 + puff * 260 + (place.rain ?? 0) * 2600 + (place.wind ?? 0) * 240, ctx.currentTime, 0.8);
    if (!place.outdoors || !place.calm) return;
    if (place.night && !place.rain && (lull.cricket -= dt) < 0) { lull.cricket = 1.6 + Math.random() * 4; this.nature("cricket", 0.5 + Math.random() * 0.4); }
    // El móvil de viento es cosa de casas: en el monte no cuelga nada.
    if (!place.wild && (lull.chime -= dt) < 0) {
      lull.chime = 26 + Math.random() * 40;
      let step = Math.floor(Math.random() * 5);
      for (let i = 0, at = 0; i < 3 + Math.floor(Math.random() * 4); i++) { this.chime(step, 0.16 + Math.random() * 0.14, at); at += 0.12 + Math.random() * 0.4; step = Math.max(0, Math.min(9, step + Math.floor(Math.random() * 5) - 2)); }
    }
  }

  /** Pruebas: una canción elegida a mano manda sobre el lugar hasta que se suelte. */
  private pinned: string | null = null;
  get pinnedSong() { return this.pinned; }
  get nowPlaying(): string | null { return this.music?.playing ?? null; }
  pinSong(key: string | null) { this.pinCue(key, key ? [key] : []); }
  /** Un programa entero mandando sobre el lugar; sin canciones, silencio. */
  pinCue(name: string | null, songs: readonly string[]) {
    this.pinned = null;
    if (name) this.setCue({ scene: `prueba:${name}`, theme: `prueba:${name}`, program: { songs, base: "main" } });
    this.pinned = name;
  }

  setCue(cue: Cue) {
    if (this.pinned) return;
    this.cue = cue;
    this.music?.setCue(cue);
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

  /** Playful gibberish: one short blip per character, no real words. */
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

  private burst(dur: number, frequency: number, type: BiquadFilterType, vol: number, sweep = 0, delay = 0) {
    if (!this.ctx || !this.master || !this.noise) return;
    const t = this.ctx.currentTime + delay;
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

  /** Acción de los minijuegos. Todo es sintetizado: agua que se va pareciendo a la artillería. */
  action(name: ActionSfx, volume = 1) {
    if (!this.ctx || volume < 0.02) return;
    const v = volume;
    const vary = 0.92 + Math.random() * 0.16;
    switch (name) {
      case "laser": this.tone(1250 * vary, 0, 0.05, "triangle", 0.045 * v); this.burst(0.05, 4200, "highpass", 0.03 * v); break;
      case "blast": this.burst(0.32, 900 * vary, "lowpass", 0.34 * v, -780); this.tone(92 * vary, 0, 0.22, "sine", 0.2 * v); break;
      case "squirt": this.burst(0.07, 1700 * vary, "bandpass", 0.12 * v, 900); this.tone(520 * vary, 0, 0.05, "sine", 0.05 * v); break;
      case "jet": this.burst(0.1, 1100 * vary, "bandpass", 0.26 * v, 1500); this.tone(190 * vary, 0, 0.06, "triangle", 0.1 * v); break;
      case "shot": this.burst(0.05, 3200 * vary, "highpass", 0.2 * v); this.burst(0.13, 760 * vary, "lowpass", 0.42 * v, -600); this.tone(128 * vary, 0, 0.07, "square", 0.09 * v); break;
      case "heavy": this.burst(0.06, 2600, "highpass", 0.3 * v); this.burst(0.42, 620 * vary, "lowpass", 0.55 * v, -520); this.tone(74, 0, 0.26, "sine", 0.3 * v); this.burst(0.5, 380, "bandpass", 0.09 * v, -200, 0.16); break;
      case "boom": this.burst(0.75, 420 * vary, "lowpass", 0.6 * v, -340); this.tone(54 * vary, 0, 0.5, "sine", 0.34 * v); this.burst(0.4, 1500, "bandpass", 0.12 * v, 1200, 0.07); break;
      case "far": this.burst(0.9, 170 * vary, "lowpass", 0.32 * v, -85); this.tone(44 * vary, 0.02, 0.6, "sine", 0.13 * v); break;
      case "whistle": for (let i = 0; i < 9; i++) this.tone(1500 - i * 95, i * 0.055, 0.075, "sine", 0.035 * v); break;
      case "alarm": for (let i = 0; i < 3; i++) { this.tone(440, i * 0.34, 0.16, "sawtooth", 0.05 * v); this.tone(587, i * 0.34 + 0.17, 0.16, "sawtooth", 0.05 * v); } break;
    }
  }

  /** Sonidos suaves de la oficina en calma y de la interfaz. */
  private hearth: FireSound | null = null;
  /** Hoguera continua: el motor dice lo cerca que está el fuego, de 0 a 1. */
  fire(level: number) {
    if (!this.ctx || !this.master || (level <= 0 && !this.hearth)) return;
    this.hearth ??= new FireSound(this.ctx, this.master);
    this.hearth.set(level * this.fireVolume);
  }

  /** Una pisada. La hierba y toda superficie desconocida suena a tierra: nunca se queda muda. */
  private foot = false;
  footstep(surface: Surface, volume = 1) {
    if (surface === "interior") { this.sfx("step", volume); return; }
    const v = this.stepVolume * volume;
    if (v < 0.01) return;
    // Capas: un pie pesa más que el otro, la tela roza y el equipo tintinea de vez en cuando.
    this.foot = !this.foot;
    const vary = (this.foot ? 1.04 : 0.95) * (0.93 + Math.random() * 0.14);
    this.burst(0.05, 3900 * vary, "bandpass", 0.02 * v, -900, 0.03);
    if (Math.random() < 0.22) this.tone(3100 + Math.random() * 900, 0.02, 0.03, "sine", 0.012 * v);
    switch (surface) {
      case "wood":
        this.tone(168 * vary, 0, 0.09, "triangle", 0.13 * v);
        this.tone(252 * vary, 0, 0.05, "sine", 0.07 * v);
        this.burst(0.04, 900, "bandpass", 0.06 * v);
        break;
      case "stone":
        this.burst(0.035, 2300 * vary, "bandpass", 0.13 * v);
        this.tone(410 * vary, 0, 0.03, "triangle", 0.045 * v);
        this.tone(130 * vary, 0, 0.05, "sine", 0.06 * v);
        break;
      case "wet":
        this.burst(0.12, 760 * vary, "bandpass", 0.13 * v, 1500);
        if (this.ctx) this.droplet(this.ctx.currentTime + 0.05, 330 + Math.random() * 160, 0.055 * v, 0);
        break;
      default:
        this.burst(0.09, 620 * vary, "lowpass", 0.17 * v, -360);
        this.burst(0.05, 1700 * vary, "bandpass", 0.035 * v);
        this.tone(88 * vary, 0, 0.06, "sine", 0.07 * v);
    }
  }

  /** Hojas que se rozan al pasar entre la maleza. */
  rustle(volume = 1) {
    const v = this.stepVolume * volume;
    if (v < 0.01) return;
    this.burst(0.09, 1500 + Math.random() * 500, "bandpass", 0.03 * v, -700);
  }

  /** Un canto o un crujido del bosque, desde un lado y a una distancia. */
  voice(name: Voice, pan = 0, far = 0.5) { if (this.ctx && this.master && this.noise && !this.muted) call(this.ctx, this.master, this.hall, this.noise, name, pan, far); }
  nature(name: NatureSfx, v = 1) {
    if (!this.ctx || v < 0.02) return;
    const now = this.ctx.currentTime;
    if (name === "chirp") {
      const base = 2100 + Math.random() * 1100;
      const notes = 2 + Math.floor(Math.random() * 4);
      for (let i = 0; i < notes; i++) this.tone(base * [1, 1.19, 0.94, 1.33, 1.12][(i + notes) % 5], i * (0.1 + Math.random() * 0.04), 0.075, "sine", 0.045 * v);
    } else if (name === "cricket") for (let i = 0; i < 5; i++) this.tone(4100 + (i % 2) * 60, i * 0.065, 0.035, "sine", 0.016 * v);
    // «¡Hey!»: un cascabel que sube.
    else if (name === "fairy") for (const [f, at] of [[1175, 0], [1568, 0.07], [2093, 0.13], [1568, 0.34], [2349, 0.4]]) this.tone(f, at, 0.16, "sine", 0.05 * v);
    else if (name === "croak") for (let i = 0; i < 6; i++) this.tone(150 + (i % 3) * 16, i * 0.035 + (i > 2 ? 0.09 : 0), 0.045, "triangle", 0.085 * v);
    else if (name === "buzz") for (let i = 0; i < 7; i++) this.tone(205 + (i % 2) * 34, i * 0.06, 0.07, "sawtooth", 0.028 * v);
    else if (name === "plop") { this.droplet(now, 260, 0.13 * v, 0); this.burst(0.12, 900, "bandpass", 0.07 * v, 600); }
    else if (name === "flutter") for (let i = 0; i < 5; i++) this.burst(0.05, 1300 + i * 160, "bandpass", 0.05 * v, 0, i * 0.065);
    else this.swell(4.4, 0.075 * v);
  }

  /** Racha de viento: ruido que crece, se abre y se va. */
  private swell(seconds: number, vol: number) {
    if (!this.ctx || !this.master || !this.noise) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 0.6;
    filter.frequency.setValueAtTime(260, t);
    filter.frequency.linearRampToValueAtTime(720, t + seconds * 0.45);
    filter.frequency.linearRampToValueAtTime(300, t + seconds);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + seconds * 0.4);
    gain.gain.linearRampToValueAtTime(vol * 0.6, t + seconds * 0.6);
    gain.gain.linearRampToValueAtTime(0.0001, t + seconds);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
    src.stop(t + seconds + 0.05);
  }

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
      case "honk":
        for (const at of [0, 0.17]) for (const f of [415, 523]) this.tone(f, at, at ? 0.26 : 0.1, "square", 0.045 * (volume ?? 1));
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
        this.find();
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
      case "rabbit-chatter":
        // Rabbits only make soft footstep sounds like the main character
        // (no chatter sound, just steps)
        break;
    }
  }
}

export const audio = new AudioEngine();
