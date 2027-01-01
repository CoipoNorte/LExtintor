import { DRUMS, type Chart, type DrumName, type Hit } from "./bandSongs";
import { drumHit } from "./drums";
import { SampleBank, type Recorded } from "./samples";
import { PACE, scoreOf, type Cue } from "./musicPlan";
import { ZONE_SCORES, type Band, type ToneShape, type ZoneScore } from "./zoneMusic";

export type MusicScene = "menu" | "playing" | "paused" | "floorclear" | "gameover";
/** Lo que suena de fondo sin grabaciones: se escribió para sintetizador. */
type Classic = "main" | "forest" | keyof typeof ZONE_SCORES;
const SILENCE: Cue = { scene: "", theme: "", program: { songs: [], base: "main" } };
/** Fuerza de cada instrumento grabado en la mezcla. */
const LEVEL: Partial<Record<Recorded, number>> = { bass: 1.15, ebass: 1, strings: 0.8, choir: 0.9, oohs: 0.95, trumpet: 0.72, accordion: 0.7, marimba: 1.05, steel: 0.95 };
/** Los que se apagan solos: se dejan sonar un poco más allá de su nota. */
const RINGS: ReadonlySet<Recorded> = new Set<Recorded>(["piano", "nylon", "steel", "bass", "ebass", "epiano", "vibes", "marimba"]);
type Instrument = "mallet" | "bass" | "chord" | "hat" | "snare" | "kick";

const MELODY = [
  [76, -1, 79, 81, 79, 76, 74, -1],
  [72, 76, -1, 79, 76, 74, 72, -1],
  [72, -1, 76, 79, 81, 79, 76, -1],
  [74, 72, -1, 71, 72, -1, 76, -1],
  [77, -1, 81, 79, 77, 76, 74, -1],
  [72, 74, 77, -1, 76, 74, 72, -1],
  [74, -1, 79, 77, 74, 71, 69, -1],
  [71, 74, 79, -1, 76, 74, 72, -1],
];
const CHORDS = [[60, 64, 67, 69], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 64]];
const ROOTS = [36, 33, 29, 31];
const SIXTEENTH = 60 / 112 / 4;

/**
 * "Claro escondido", el tema del bosque. Lento y abierto, en re lidio: primero
 * solo arpa y colchón, luego una flauta que se asoma y, al final, el acorde
 * prestado (sib - do - re) que abre el paisaje de golpe.
 */
const EIGHTH = 60 / 69 / 2;
type ForestChord = { root: number; notes: [number, number, number, number] };
const F: Record<string, ForestChord> = {
  D: { root: 38, notes: [57, 61, 64, 66] },
  E: { root: 38, notes: [56, 59, 64, 68] },
  Bm: { root: 35, notes: [57, 61, 62, 66] },
  G: { root: 43, notes: [59, 62, 66, 69] },
  Dfs: { root: 42, notes: [57, 62, 66, 69] },
  Fsm: { root: 42, notes: [57, 61, 64, 69] },
  Em: { root: 40, notes: [59, 62, 66, 67] },
  A: { root: 45, notes: [57, 61, 64, 69] },
  As: { root: 45, notes: [57, 62, 64, 69] },
  Bb: { root: 34, notes: [57, 62, 65, 70] },
  C: { root: 36, notes: [60, 64, 67, 74] },
};
const FOREST_CHORDS: ForestChord[] = [
  F.D, F.D, F.E, F.E, F.Bm, F.G, F.D, F.As,
  F.D, F.D, F.E, F.E, F.Bm, F.G, F.D, F.As,
  F.G, F.A, F.Fsm, F.Bm, F.G, F.Dfs, F.Em, F.As,
  F.Bb, F.C, F.D, F.D, F.Bb, F.C, F.G, F.As,
];
/** Melodía desde el compás 9: [corchea, nota, duración en corcheas]. */
const FOREST_MELODY: Array<Array<[number, number, number]>> = [
  [[0, 69, 2], [2, 74, 6]], [[2, 76, 2], [4, 78, 4]], [[0, 80, 3], [3, 78, 1], [4, 76, 4]], [[0, 71, 4], [4, 76, 4]],
  [[0, 78, 2], [2, 81, 6]], [[0, 83, 3], [3, 81, 1], [4, 78, 4]], [[0, 76, 2], [2, 74, 6]], [[4, 76, 4]],
  [[0, 83, 4], [4, 81, 2], [6, 79, 2]], [[0, 81, 3], [3, 76, 5]], [[0, 78, 2], [2, 81, 2], [4, 85, 4]], [[0, 83, 7]],
  [[0, 86, 4], [4, 83, 4]], [[0, 81, 6], [6, 78, 2]], [[0, 79, 3], [3, 78, 1], [4, 76, 4]], [[0, 74, 2], [2, 76, 5]],
  [[0, 77, 2], [2, 82, 6]], [[0, 84, 3], [3, 79, 5]], [[0, 81, 2], [2, 86, 6]], [[4, 90, 4]],
  [[0, 89, 2], [2, 86, 2], [4, 82, 4]], [[0, 84, 4], [4, 88, 4]], [[0, 86, 4], [4, 83, 4]], [[0, 81, 7]],
];
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Original "Turno de Momo": a lightly swung mallet-and-bass arcade loop. */
export class MusicTransport {
  private output: GainNode;
  private filter: BiquadFilterNode;
  private samples = new Map<string, AudioBuffer>();
  private voices = new Set<AudioScheduledSourceNode>();
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  private enabled = true;
  private foreground = true;
  private volume = 0.4;
  private scene: MusicScene = "menu";
  private intensity = 0;
  private cue: Cue = SILENCE;
  /** Sector en que se está ahora: manda cuando la canción termine. */
  private wish: Cue | null = null;
  /** Canal de la escena: al cambiar, el viejo se va apagando mientras entra el nuevo. */
  private lane!: { dry: GainNode; wet: GainNode };
  /** Última canción que sonó, para no repetirla seguida. */
  private last = "";
  /** Hasta cuándo se calla: entre canciones y al cambiar de escena. */
  private restUntil = 0;
  /** Lo que quedó a medias en cada escena, para seguirlo al volver. */
  private kept = new Map<string, { cue: Cue; chart: Chart; beat: number; at: number }>();
  /** Canción en curso, por dónde va, en qué pulso entró y desde cuándo se la espera. */
  private chart: Chart | null = null;
  private cursor = 0;
  private started = 0;
  private entry = 0;
  private waiting = 0;
  /** Por qué número del programa va cada lugar: al volver, sigue la siguiente. */
  private turn = new Map<string, number>();
  private picked = false;
  /** Canción que aún se está bajando mientras suena el sintetizador. */
  private late: Chart | null = null;
  private drums = new Map<DrumName, AudioBuffer>();
  private readonly band: Band;
  /** Eco amplio del bosque; se crea la primera vez que suena. */
  private hall: AudioNode | null = null;

  constructor(private context: AudioContext, destination: AudioNode, private bank = new SampleBank(context)) {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const music = this;
    this.band = {
      tone: (type, frequency, at, shape) => this.tone(type, frequency, at, shape),
      hit: (instrument, time, volume, pan) => this.play(instrument, 0, time, volume, pan),
      get intensity() { return music.scene === "playing" ? music.intensity : 0; },
      get calm() { return music.scene === "menu" || music.scene === "paused"; },
    };
    this.output = context.createGain();
    this.output.gain.value = 0;
    this.filter = context.createBiquadFilter();
    this.filter.type = "lowpass";
    this.filter.frequency.value = 5200;
    this.filter.connect(this.output).connect(destination);
    this.lane = this.openLane();
  }
  private openLane() {
    const dry = this.context.createGain(), wet = this.context.createGain();
    dry.connect(this.filter);
    return { dry, wet };
  }
  private get send(): AudioNode { const hall = this.getHall(); if (this.wired !== this.lane) { this.wired = this.lane; this.lane.wet.connect(hall); } return this.lane.wet; }
  private wired: unknown = null;

  configure(enabled: boolean, volume: number) {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
    this.sync();
  }

  setScene(scene: MusicScene) {
    this.scene = scene;
    this.sync();
  }

  /** Dónde se está. Otro sector espera a que acabe la canción; otra escena entra cruzándose con lo que suena. */
  setCue(cue: Cue) {
    const now = this.context.currentTime;
    if (cue.scene === this.cue.scene) { this.wish = cue.theme === this.cue.theme ? null : cue; return; }
    if (this.chart && this.started) this.kept.set(this.cue.scene, { cue: this.cue, chart: this.chart, beat: (now - this.started) / this.chart.beat, at: now });
    const was = this.cue.scene !== "", back = this.kept.get(cue.scene), pace = cue.scene === "foco" ? PACE.alarm : PACE;
    this.cue = cue; this.wish = null; this.picked = false; this.chart = this.late = null;
    this.step = this.cursor = this.started = this.entry = this.waiting = 0;
    if (back && now - back.at < PACE.recall && back.beat < back.chart.beats * 0.85) {
      // Se retoma desde el comienzo de la parte en que iba.
      const part = [...back.chart.sections].reverse().find((s) => s.from <= back.beat);
      this.cue = back.cue; this.picked = true; this.chart = back.chart; this.entry = part?.from ?? 0;
      if (back.cue.theme !== cue.theme) this.wish = cue;
      for (const voice of back.chart.voices) void this.bank.load(voice);
    }
    if (!was) { this.sync(); return; }
    const old = this.lane;
    for (const { gain } of [old.dry, old.wet]) { gain.cancelScheduledValues(now); gain.setTargetAtTime(0, now, pace.fade / 4); }
    for (const voice of this.voices) try { voice.stop(now + pace.fade); } catch { /* ya terminó */ }
    this.voices.clear();
    globalThis.setTimeout?.(() => { old.dry.disconnect(); old.wet.disconnect(); }, (pace.fade + 1) * 1000);
    this.lane = this.openLane();
    this.restUntil = now + pace.enter;
    for (const { gain } of [this.lane.dry, this.lane.wet]) { gain.setValueAtTime(0.0001, now); gain.setValueAtTime(0.0001, this.restUntil); gain.linearRampToValueAtTime(1, this.restUntil + pace.rise); }
    this.sync();
  }

  setForeground(visible: boolean) {
    this.foreground = visible;
    this.sync();
  }

  setIntensity(value: number) {
    this.intensity = Math.max(0, Math.min(1, value));
  }

  private get classic(): Classic { return this.cue.program.base; }
  private get score(): ZoneScore | null { const { classic } = this; return classic === "main" || classic === "forest" ? null : ZONE_SCORES[classic]; }
  /** Nombre de lo que suena, para enseñarlo. */
  get playing(): string | null { return this.chart?.title ?? null; }
  /** Pasa al número siguiente del programa y va bajando lo que necesita. */
  private next() {
    const { theme, program: { songs } } = this.cue;
    let n = this.turn.get(theme) ?? 0;
    // Dos sectores pueden compartir canción: no se oye dos veces seguidas.
    if (songs.length > 1 && songs[n % songs.length] === this.last) n++;
    this.turn.set(theme, n + 1); this.last = songs[n % songs.length] ?? "";
    this.picked = true;
    this.late = null;
    this.step = this.cursor = this.started = this.entry = this.waiting = 0;
    this.chart = songs.length ? scoreOf(songs[n % songs.length]) : null;
    for (const voice of this.chart?.voices ?? []) void this.bank.load(voice);
  }
  /** Acabó la canción: tras un silencio viene otra, ya del sector en que se esté. */
  private turnPage(now: number) {
    if (this.wish) { this.cue = this.wish; this.wish = null; }
    this.picked = false; this.chart = this.late = null; this.started = 0; this.step = 0;
    const [a, b] = PACE.rest;
    this.restUntil = now + a + Math.random() * (b - a);
  }
  private get mix() { return this.chart ? 0.92 : this.score?.mix ?? (this.classic === "forest" ? 0.62 : 0.85); }
  private get cutoff() { return this.chart ? 15000 : this.score?.cutoff ?? (this.classic === "forest" ? 7500 : 5200); }
  /** Toca la canción. Si las grabaciones tardan, suena el sintetizador hasta que lleguen. */
  private playChart(chart: Chart, now: number) {
    if (!this.started) {
      if (!this.bank.ready(chart.voices)) {
        this.waiting ||= now;
        if (this.bank.failed(chart.voices) || now - this.waiting > 4) { this.late = chart; this.chart = null; this.nextTime = now + 0.05; this.sync(); }
        return;
      }
      this.started = now + 0.12 - this.entry * chart.beat;
      this.cursor = chart.hits.findIndex((h) => h.at >= this.entry - 0.05);
    }
    const coming = chart.hits[this.cursor];
    // Tras una pausa larga del navegador se sigue desde donde iba, sin ráfaga.
    const behind = coming ? now - this.started - coming.at * chart.beat : 0;
    if (behind > 0.25) this.started += behind + 0.05;
    while (this.cursor < chart.hits.length) {
      const hit = chart.hits[this.cursor], at = this.started + hit.at * chart.beat;
      if (at > now + 0.2) break;
      this.cursor++;
      this.sound(hit, at, chart.beat);
      // Con fuego cerca, el bombo dobla los golpes del bajo.
      if (hit.voice === "bass" || hit.voice === "ebass") if (this.intensity > 0.15 && this.scene === "playing") this.sound({ ...hit, voice: "bombo", loud: 0.2 + this.intensity * 0.35, pan: 0 }, at, chart.beat);
    }
    if (now > this.started + chart.beats * chart.beat + 2.6) this.turnPage(now);
  }
  private sound(hit: Hit, at: number, beat: number) {
    const ctx = this.context, source = ctx.createBufferSource(), gain = ctx.createGain(), side = ctx.createStereoPanner(), send = ctx.createGain(), time = Math.max(at, ctx.currentTime);
    let level = hit.loud * 0.6, end = time + 2.5;
    if (DRUMS.has(hit.voice as DrumName)) {
      const name = hit.voice as DrumName;
      let buffer = this.drums.get(name);
      if (!buffer) { const wave = drumHit(name, 32000); buffer = ctx.createBuffer(1, wave.length, 32000); buffer.copyToChannel(wave, 0); this.drums.set(name, buffer); }
      source.buffer = buffer;
      source.playbackRate.value = 0.98 + (Math.sin(hit.at * 91.7) + 1) * 0.02;
      gain.gain.value = level;
    } else {
      const voice = hit.voice as Recorded, take = this.bank.take(voice, hit.midi);
      if (!take) return;
      source.buffer = take.buffer; source.playbackRate.value = take.rate;
      level *= take.gain * (LEVEL[voice] ?? 1);
      const long = hit.length * beat, rings = RINGS.has(voice), soft = voice === "strings" || voice === "choir" || voice === "oohs", rise = soft ? Math.min(0.12, long * 0.3) : voice === "cello" ? 0.05 : 0.004;
      const off = time + Math.max(rise + 0.02, long), fall = rings ? 0.16 : soft ? 0.14 : 0.06;
      gain.gain.setValueAtTime(0.0001, time); gain.gain.linearRampToValueAtTime(level, time + rise);
      gain.gain.setValueAtTime(level, off); gain.gain.setTargetAtTime(0, off, fall);
      end = off + fall * 6;
    }
    side.pan.value = hit.pan; send.gain.value = hit.wet;
    source.connect(gain).connect(side).connect(this.lane.dry);
    side.connect(send).connect(this.send);
    this.voices.add(source);
    source.onended = () => { this.voices.delete(source); for (const node of [source, gain, side, send]) node.disconnect(); };
    source.start(time); source.stop(end);
  }

  private sync() {
    const active = this.enabled && this.foreground && this.volume > 0 && this.scene !== "gameover";
    const t = this.context.currentTime;
    const mix = this.scene === "paused" ? 0.27 : this.scene === "menu" ? (this.chart ? 0.8 : 0.58) : this.mix;
    this.output.gain.setTargetAtTime(active ? this.volume * mix : 0, t, 0.12);
    this.filter.frequency.setTargetAtTime(this.scene === "paused" ? 1200 : this.cutoff, t, 0.2);
    if (active && this.timer === null) {
      this.nextTime = t + 0.06;
      this.schedule();
      this.timer = window.setInterval(this.schedule, 25);
    } else if (!active) {
      // Se apaga bajando, no de golpe.
      this.stop(0.5);
    }
  }

  private stop(fade = 0.02) {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    this.waiting = 0;
    for (const voice of this.voices) {
      try { voice.stop(this.context.currentTime + fade); } catch { /* already ended */ }
    }
    this.voices.clear();
  }

  private schedule = () => {
    if (this.context.state !== "running") return;
    const now = this.context.currentTime;
    if (now < this.restUntil) return;
    if (!this.picked) { this.next(); this.nextTime = now + 0.06; this.sync(); }
    // Lugares sin música: solo se espera a que se pida otra cosa.
    if (!this.cue.program.songs.length) { if (this.wish) this.turnPage(now); return; }
    // Skip stale beats instead of emitting a burst after a busy frame or tab restore.
    if (this.nextTime < now - 0.15) this.nextTime = now + 0.025;
    if (this.chart) { this.playChart(this.chart, now); return; }
    // Llegó lo que faltaba: la canción entra al empezar una frase.
    if (this.late && this.step % 16 === 0 && this.bank.ready(this.late.voices)) {
      this.chart = this.late; this.late = null;
      this.cursor = this.started = this.waiting = 0;
      this.sync();
      return;
    }
    while (this.nextTime < now + 0.14) {
      const { score } = this;
      if (score) {
        score.play(this.band, this.step, this.nextTime);
        this.nextTime += score.step;
      } else if (this.classic === "forest") {
        this.playForestStep(this.step, this.nextTime);
        this.nextTime += EIGHTH;
      } else {
        this.playStep(this.step, this.nextTime);
        this.nextTime += SIXTEENTH;
      }
      this.step = (this.step + 1) % (score?.loop ?? 256);
      // Acabada la vuelta, un respiro y otra vez a buscar la canción.
      if (!this.step) { this.turnPage(now); return; }
    }
  };

  private playStep(step: number, time: number) {
    const bar = Math.floor(step / 16);
    const beat = step % 16;
    const chordIndex = Math.floor((bar % 8) / 2);
    const chord = CHORDS[chordIndex];
    const calm = this.scene === "menu" || this.scene === "paused";
    const swingTime = time + (beat % 4 === 2 ? 0.018 : 0);

    if (beat % 2 === 0) {
      const note = MELODY[bar % 8][beat / 2];
      if (note > 0 && !(calm && beat % 4 === 2)) {
        const variation = bar >= 8 && beat === 12 ? 12 : 0;
        this.play("mallet", note + variation, swingTime, 0.29, -0.13);
      }
    }
    if (beat === 0 || beat === 6 || beat === 8 || beat === 14) {
      const interval = beat === 6 ? 7 : beat === 14 ? 12 : 0;
      this.play("bass", ROOTS[chordIndex] + interval, time, 0.48, 0);
    }
    if (beat === 2 || beat === 10) {
      chord.slice(0, 3).forEach((note, i) => this.play("chord", note, swingTime + i * 0.009, 0.09, 0.2));
    }
    if (!calm) {
      if (beat === 0 || beat === 8) this.play("kick", 0, time, 0.46, 0);
      if (beat === 4 || beat === 12) this.play("snare", 0, time, 0.2, -0.1);
      if (beat % 2 === 0 || (this.intensity > 0.55 && beat % 4 === 3)) {
        this.play("hat", 0, swingTime, beat % 4 === 2 ? 0.12 : 0.06, 0.3);
      }
    }
  }

  private playForestStep(step: number, time: number) {
    const bar = Math.floor(step / 8);
    const beat = step % 8;
    const section = Math.floor(bar / 8); // 0 amanecer, 1 flauta, 2 camino, 3 el claro
    const chord = FOREST_CHORDS[bar];
    const open = section === 3;

    if (beat === 0) {
      // Colchón de cuerdas que respira; en el claro se abre una octava más.
      chord.notes.forEach((note, i) => this.tone("sawtooth", hz(note), time, {
        attack: 1.1, hold: 1.6, release: 1.9, gain: open ? 0.03 : 0.022, pan: (i - 1.5) * 0.4, wet: 0.7, cutoff: open ? 1500 : 850, spread: 7,
      }));
      if (open) this.tone("sawtooth", hz(chord.notes[2] + 12), time, { attack: 1.3, hold: 1.4, release: 1.8, gain: 0.014, pan: 0.2, wet: 0.9, cutoff: 2200, spread: 9 });
      this.tone("sine", hz(chord.root), time, { attack: 0.25, hold: 2.2, release: 1.2, gain: section ? 0.2 : 0.14, pan: 0, wet: 0.1 });
    }

    // Arpa: sube y baja por el acorde, con un pulso humano.
    if (section > 0 || beat % 2 === 0) {
      const index = [0, 1, 2, 3, 4, 3, 2, 1][beat];
      const note = index === 4 ? chord.notes[0] + 12 : chord.notes[index];
      const late = ((step * 7) % 5) * 0.004;
      this.tone("triangle", hz(note + (section === 2 ? 0 : 12)), time + late, {
        attack: 0.006, hold: 0, release: 1.5, gain: beat === 0 ? 0.1 : 0.066, pan: Math.sin(step * 0.8) * 0.45, wet: 0.5,
      });
    }

    // Flauta con vibrato que llega tarde, como al soplar de verdad.
    if (section > 0) {
      for (const [at, note, length] of FOREST_MELODY[bar - 8]) {
        if (at !== beat) continue;
        const long = length * EIGHTH;
        this.tone("sine", hz(note), time, { attack: 0.09, hold: long * 0.7, release: 0.45, gain: 0.105, pan: -0.12, wet: 0.65, vibrato: true });
        this.tone("triangle", hz(note), time, { attack: 0.13, hold: long * 0.65, release: 0.4, gain: 0.022, pan: -0.12, wet: 0.65, vibrato: true });
        if (open) this.tone("sine", hz(note - 12), time, { attack: 0.2, hold: long * 0.7, release: 0.6, gain: 0.05, pan: 0.25, wet: 0.8, vibrato: true });
      }
    }

    // Destellos y pájaros: puntuales, para que el bosque parezca vivo.
    if ((open && beat % 4 === 2) || (section === 0 && bar % 4 === 3 && beat === 6)) {
      const note = chord.notes[(bar + beat) % 4] + 24;
      this.tone("sine", hz(note), time, { attack: 0.004, hold: 0, release: 2.2, gain: 0.032, pan: beat === 2 ? 0.55 : -0.55, wet: 0.9 });
    }
    if ((bar % 8 === 1 && beat === 3) || (bar % 8 === 5 && beat === 5)) {
      const side = bar % 16 < 8 ? 0.7 : -0.7;
      [0, 0.11, 0.2].forEach((offset, i) => this.tone("sine", 2350 + i * 260 + (bar % 3) * 140, time + offset, {
        attack: 0.012, hold: 0.015, release: 0.07, gain: 0.014, pan: side, wet: 0.8, slide: 1.22,
      }));
    }
    // Durante las oleadas, un latido grave da urgencia sin romper la calma.
    if (this.intensity > 0.15 && this.scene === "playing" && (beat === 0 || beat === 3 || beat === 4)) {
      this.tone("sine", beat === 3 ? 62 : 74, time, { attack: 0.005, hold: 0.02, release: 0.32, gain: 0.12 + this.intensity * 0.14, pan: 0, wet: 0.25, slide: 0.6 });
    }
  }

  /**
   * Eco con cuatro retardos en anillo que pierden brillo en cada vuelta. Suena
   * a espacio abierto y cuesta una fracción de una convolución en el móvil.
   */
  private getHall(): AudioNode {
    if (this.hall) return this.hall;
    const ctx = this.context;
    const input = ctx.createGain();
    input.gain.value = 0.34;
    const lines = [0.113, 0.173, 0.241, 0.317].map((seconds, i) => {
      const delay = ctx.createDelay(0.5);
      delay.delayTime.value = seconds;
      const damp = ctx.createBiquadFilter();
      damp.type = "lowpass";
      damp.frequency.value = 3200;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.76;
      const side = ctx.createStereoPanner();
      side.pan.value = i % 2 ? 0.75 : -0.75;
      input.connect(delay);
      delay.connect(damp).connect(feedback);
      damp.connect(side).connect(this.filter);
      return { delay, feedback };
    });
    lines.forEach((line, i) => line.feedback.connect(lines[(i + 1) % lines.length].delay));
    this.hall = input;
    return input;
  }

  private tone(type: OscillatorType, frequency: number, at: number, o: ToneShape) {
    const ctx = this.context;
    const time = Math.max(at, ctx.currentTime);
    const end = time + o.attack + o.hold + o.release;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(o.gain, time + o.attack);
    gain.gain.setValueAtTime(o.gain, time + o.attack + o.hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = o.pan;
    const send = ctx.createGain();
    send.gain.value = o.wet;
    const nodes: AudioNode[] = [gain, stereo, send];
    let input: AudioNode = gain;
    if (o.cutoff) {
      const tone = ctx.createBiquadFilter();
      tone.type = "lowpass";
      tone.frequency.setValueAtTime(o.cutoff * 0.55, time);
      tone.frequency.linearRampToValueAtTime(o.cutoff, time + o.attack + o.hold * 0.5);
      tone.connect(gain);
      nodes.push(tone);
      input = tone;
    }
    gain.connect(stereo).connect(this.lane.dry);
    stereo.connect(send).connect(this.send);
    const sources: OscillatorNode[] = [];
    for (const cents of o.spread ? [-o.spread, o.spread] : [0]) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, time);
      if (o.slide) osc.frequency.exponentialRampToValueAtTime(frequency * o.slide, end);
      osc.detune.value = cents;
      osc.connect(input);
      sources.push(osc);
    }
    if (o.vibrato) {
      const wobble = ctx.createOscillator();
      const depth = ctx.createGain();
      wobble.frequency.value = 5.1;
      depth.gain.setValueAtTime(0, time);
      depth.gain.linearRampToValueAtTime(11, time + 0.7);
      wobble.connect(depth);
      for (const osc of sources) depth.connect(osc.detune);
      nodes.push(depth);
      sources.push(wobble);
    }
    let left = sources.length;
    for (const source of sources) {
      this.voices.add(source);
      source.onended = () => {
        this.voices.delete(source);
        source.disconnect();
        if (--left === 0) nodes.forEach((node) => node.disconnect());
      };
      source.start(time);
      source.stop(end + 0.02);
    }
  }

  private sample(instrument: Instrument, midi: number) {
    const key = `${instrument}:${midi}`;
    const cached = this.samples.get(key);
    if (cached) return cached;
    const rate = 22050;
    const duration = instrument === "mallet" ? 0.85 : instrument === "bass" ? 0.38 : 0.24;
    const buffer = this.context.createBuffer(1, Math.floor(rate * duration), rate);
    const data = buffer.getChannelData(0);
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    let lowNoise = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      const phase = t * frequency * Math.PI * 2;
      const attack = Math.min(1, t / 0.004);
      let value = 0;
      if (instrument === "mallet") {
        value = (Math.sin(phase) * Math.exp(-t * 7) + 0.28 * Math.sin(phase * 3) * Math.exp(-t * 23) + 0.1 * Math.sin(phase * 6) * Math.exp(-t * 40)) * 0.55;
      } else if (instrument === "bass") {
        value = (Math.sin(phase) + Math.sin(phase * 2) * 0.16) * Math.exp(-t * 8) * 0.65;
      } else if (instrument === "chord") {
        value = (Math.sin(phase) + 0.2 * Math.sin(phase * 2) + 0.13 * Math.sin(phase * 3)) * Math.exp(-t * 19) * 0.6;
      } else if (instrument === "kick") {
        value = Math.sin(2 * Math.PI * (47 * t + 0.9 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 22) * 0.75;
      } else {
        const noise = Math.random() * 2 - 1;
        lowNoise += (noise - lowNoise) * 0.2;
        value = (noise - lowNoise) * Math.exp(-t * (instrument === "hat" ? 65 : 30)) * 0.55;
        if (instrument === "snare") value += Math.sin(t * 2 * Math.PI * 175) * Math.exp(-t * 32) * 0.15;
      }
      data[i] = value * attack * Math.min(1, (duration - t) / 0.025);
    }
    this.samples.set(key, buffer);
    return buffer;
  }

  private play(instrument: Instrument, midi: number, time: number, volume: number, pan: number) {
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    const stereo = this.context.createStereoPanner();
    source.buffer = this.sample(instrument, midi);
    gain.gain.value = volume;
    stereo.pan.value = pan;
    source.connect(gain).connect(stereo).connect(this.lane.dry);
    this.voices.add(source);
    source.onended = () => {
      this.voices.delete(source);
      source.disconnect();
      gain.disconnect();
      stereo.disconnect();
    };
    source.start(Math.max(time, this.context.currentTime));
  }
}