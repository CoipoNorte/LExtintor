import { FOLK_SCORES } from "./folkMusic";

/**
 * Temas propios de cada zona. Todos duran 256 pasos y vuelven a empezar; las
 * notas se escriben como [paso dentro del compás, nota MIDI, duración en pasos].
 */
export interface ToneShape {
  attack: number; hold: number; release: number; gain: number; pan: number;
  /** Parte que va al eco (0 a 1). */
  wet: number;
  cutoff?: number;
  /** Desafinado entre dos osciladores, en cents. */
  spread?: number;
  vibrato?: boolean;
  /** Multiplicador de frecuencia al final de la nota. */
  slide?: number;
}
export interface Band {
  tone(type: OscillatorType, frequency: number, at: number, shape: ToneShape): void;
  hit(instrument: "hat" | "snare" | "kick", time: number, volume: number, pan: number): void;
  /** De 0 a 1: cuánto aprieta la partida. */
  intensity: number;
  /** En pausa o en un menú, sin percusión. */
  calm: boolean;
}
export interface ZoneScore { /** Segundos por paso. */ step: number; /** Pasos de la vuelta entera, si no son 256. */ loop?: number; mix: number; cutoff: number; play(band: Band, step: number, time: number): void }
type Note = readonly [at: number, midi: number, length: number];
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
/** Azar fijo: la misma vuelta suena igual siempre. */
const dice = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

// ------------------------------------------------------------------ praderas
/**
 * «Viento del altiplano». Trote nortino en la menor pentatónica: charango
 * rasgueado, bombo, quena y, al final, zampoñas que se reparten la melodía.
 */
const TROTE = 60 / 98 / 4;
const AM = [57, 64, 69, 72], C = [60, 64, 67, 72], G = [55, 62, 67, 71], F = [53, 60, 65, 69], EM = [52, 59, 64, 67];
const TROTE_A = [AM, AM, C, C, G, EM, AM, AM], TROTE_B = [F, F, C, C, G, EM, AM, AM];
const QUENA_A: Note[][] = [
  [[0, 76, 2], [2, 79, 2], [4, 81, 4]], [[0, 79, 2], [2, 76, 2], [4, 74, 2], [6, 76, 2]], [[0, 79, 3], [3, 76, 1], [4, 72, 4]], [[0, 74, 2], [2, 76, 2], [4, 79, 4]],
  [[0, 74, 2], [2, 76, 2], [4, 74, 2], [6, 71, 2]], [[0, 71, 2], [2, 74, 2], [4, 76, 4]], [[0, 74, 2], [2, 72, 2], [4, 69, 4]], [[0, 69, 6]],
];
const QUENA_B: Note[][] = [
  [[0, 81, 4], [4, 84, 2], [6, 81, 2]], [[0, 81, 2], [2, 79, 2], [4, 76, 4]], [[0, 79, 4], [4, 76, 2], [6, 79, 2]], [[0, 76, 2], [2, 74, 2], [4, 72, 4]],
  [[0, 74, 2], [2, 76, 2], [4, 79, 2], [6, 74, 2]], [[0, 76, 3], [3, 74, 1], [4, 71, 4]], [[0, 72, 2], [2, 74, 1], [3, 72, 1], [4, 69, 4]], [[0, 69, 6]],
];
const meadow: ZoneScore = {
  step: TROTE, mix: 0.76, cutoff: 7200,
  play(band, step, time) {
    const bar = Math.floor(step / 8);
    const beat = step % 8;
    const part = Math.floor(bar / 8); // 0 charango solo, 1 quena, 2 estribillo, 3 todos
    const chord = (part === 2 ? TROTE_B : TROTE_A)[bar % 8];
    // Rasgueo: baja en el uno y repica en el «y», como el trote.
    if (beat === 0 || beat === 3 || beat === 4 || beat === 6 || beat === 7 && bar % 2 === 1) {
      const down = beat === 0 || beat === 4;
      const strings = down ? chord : [...chord].reverse();
      const loud = beat === 0 ? 0.05 : beat === 4 ? 0.042 : 0.027;
      strings.forEach((note, i) => band.tone("triangle", hz(note + 12), time + i * 0.011, { attack: 0.003, hold: 0, release: down ? 0.5 : 0.26, gain: loud, pan: 0.28 - i * 0.05, wet: 0.24, spread: 5 }));
    }
    if (beat === 0 || beat === 4) band.tone("triangle", hz(chord[0] - 12 + (beat === 4 ? 7 : 0)), time, { attack: 0.008, hold: 0.08, release: 0.3, gain: 0.12, pan: 0, wet: 0.08 });
    if (!band.calm) {
      // Bombo legüero: parche grave y golpe de aro; chajchas al contratiempo.
      if (beat === 0) band.tone("sine", 96, time, { attack: 0.004, hold: 0.03, release: 0.34, gain: 0.26, pan: 0, wet: 0.22, slide: 0.5 });
      if (beat === 4 || beat === 6) band.tone("triangle", beat === 4 ? 210 : 190, time, { attack: 0.002, hold: 0, release: 0.07, gain: 0.05, pan: -0.15, wet: 0.2, slide: 0.8 });
      if (part > 0 && (beat === 2 || beat === 6)) for (let i = 0; i < 2; i++) band.hit("hat", time + i * 0.03, 0.06, 0.4);
    }
    const tune = part === 1 || part === 3 ? QUENA_A[bar % 8] : part === 2 ? QUENA_B[bar % 8] : [];
    for (const [at, note, length] of tune) {
      if (at !== beat) continue;
      const long = length * TROTE;
      band.tone("sine", hz(note), time, { attack: 0.045, hold: long * 0.72, release: 0.2, gain: 0.115, pan: -0.14, wet: 0.5, vibrato: length > 3 });
      band.tone("triangle", hz(note), time, { attack: 0.06, hold: long * 0.6, release: 0.16, gain: 0.026, pan: -0.14, wet: 0.5 });
      // El soplo que se oye antes que la nota.
      band.hit("hat", time, 0.022, -0.14);
      if (part === 3) band.tone("triangle", hz(note - 5), time, { attack: 0.03, hold: long * 0.4, release: 0.24, gain: 0.05, pan: at % 4 ? 0.6 : -0.6, wet: 0.55 });
    }
    // Zampoñas a solas en la entrada: una pregunta por un lado y la otra contesta.
    if (part === 0 && bar % 2 === 1 && (beat === 0 || beat === 2 || beat === 4)) {
      const note = chord[beat === 4 ? 2 : beat === 2 ? 3 : 2] + 12;
      band.tone("triangle", hz(note), time, { attack: 0.025, hold: 0.1, release: 0.4, gain: 0.06, pan: beat === 2 ? 0.6 : -0.6, wet: 0.6 });
    }
  },
};

// ------------------------------------------------------------ bosque profundo
/** «Mil cien anillos». Casi quieto: un pedal, voces largas, cuencos y gotas que no llevan compás. */
const HUSH = 60 / 50 / 2;
const DEEP: ReadonlyArray<readonly [root: number, ...notes: number[]]> = [
  [38, 57, 62, 64, 69], [38, 57, 60, 64, 69], [36, 55, 60, 64, 67], [43, 55, 59, 62, 69], [41, 57, 60, 64, 67], [38, 57, 62, 65, 69], [45, 57, 59, 64, 67], [38, 57, 62, 64, 69],
];
const DEW = [74, 76, 79, 81, 83, 86, 88];
const VOICE: Note[][] = [[[0, 74, 6]], [[2, 76, 5]], [[0, 79, 4], [4, 76, 4]], [[0, 74, 7]], [[0, 72, 4], [4, 76, 4]], [[0, 77, 3], [3, 76, 5]], [[0, 71, 4], [4, 69, 4]], [[0, 74, 7]]];
const ancient: ZoneScore = {
  step: HUSH, mix: 0.72, cutoff: 6000,
  play(band, step, time) {
    const bar = Math.floor(step / 8);
    const beat = step % 8;
    const phrase = Math.floor(bar / 8);
    const [root, ...notes] = DEEP[Math.floor(bar / 2) % 8];
    if (bar % 2 === 0 && beat === 0) {
      notes.forEach((note, i) => band.tone("sine", hz(note), time + i * 0.18, { attack: 2.8, hold: 3.6, release: 4.2, gain: 0.034, pan: (i - 1.5) * 0.45, wet: 0.85, spread: 4 }));
      band.tone("triangle", hz(notes[1] - 12), time, { attack: 3.2, hold: 3, release: 4, gain: 0.03, pan: 0, wet: 0.8, cutoff: 520, spread: 6 });
      band.tone("sine", hz(root), time, { attack: 1.6, hold: 5, release: 3.6, gain: 0.15, pan: 0, wet: 0.2 });
    }
    // Cuenco: abre cada frase y tarda en apagarse.
    if (bar % 4 === 0 && beat === 0) for (const [ratio, gain] of [[1, 0.075], [2.76, 0.022], [5.4, 0.008]]) band.tone("sine", hz(62) * ratio, time, { attack: 0.01, hold: 0, release: 6 / Math.sqrt(ratio), gain, pan: 0.2, wet: 0.9 });
    // Gotas: caen cuando quieren.
    const luck = dice(step);
    if (luck < 0.34) band.tone("sine", hz(DEW[Math.floor(dice(step + 500) * DEW.length)]), time + dice(step + 90) * HUSH * 0.6, { attack: 0.004, hold: 0, release: 2.4, gain: 0.02 + luck * 0.05, pan: dice(step + 31) * 1.6 - 0.8, wet: 0.95 });
    // Una voz sin palabras, una frase sí y otra no.
    if (phrase % 2 === 1) for (const [at, note, length] of VOICE[bar % 8]) {
      if (at !== beat) continue;
      const long = length * HUSH;
      band.tone("sine", hz(note), time, { attack: 0.5, hold: long * 0.55, release: 1.5, gain: 0.062, pan: -0.1, wet: 0.9, vibrato: true });
      band.tone("triangle", hz(note - 12), time, { attack: 0.7, hold: long * 0.5, release: 1.4, gain: 0.02, pan: 0.15, wet: 0.9, cutoff: 900 });
    }
    // Muy al fondo, algo grande respira.
    if (bar % 8 === 5 && beat === 2) band.tone("sine", hz(50), time, { attack: 1.2, hold: 0.6, release: 2.6, gain: 0.05, pan: -0.5, wet: 1, slide: 1.18 });
  },
};

// ------------------------------------------------------------- pisos 11 al 20
/**
 * «Horas extra». El reloj va en cuatro y el bajo en siete: nunca coinciden.
 * Un teléfono que nadie coge, una melodía que solo sabe bajar y un corazón.
 */
const CLOCK = 60 / 92 / 4;
const WORRY = [36, 37, 36, 42, 36, 37, 39];
const TIRED: Note[][] = [[[0, 75, 6], [8, 74, 8]], [[0, 73, 6], [8, 72, 8]], [[0, 71, 10]], [[4, 70, 4], [8, 69, 8]]];
const corporate: ZoneScore = {
  step: CLOCK, mix: 1.1, cutoff: 4200,
  play(band, step, time) {
    const bar = Math.floor(step / 16);
    const beat = step % 16;
    const part = Math.floor(bar / 4);
    // Fluorescente: dos notas casi iguales que baten entre sí.
    if (beat === 0 && bar % 2 === 0) {
      band.tone("sawtooth", hz(48), time, { attack: 1, hold: 2.6, release: 2, gain: 0.03, pan: -0.3, wet: 0.4, cutoff: 420, spread: 16 });
      band.tone("sine", hz(part % 2 ? 78 : 77), time, { attack: 1.6, hold: 1.8, release: 1.9, gain: 0.011, pan: 0.6, wet: 0.7, spread: 12 });
    }
    const note = WORRY[step % 7];
    if (step % 7 !== 5) band.tone("triangle", hz(note), time, { attack: 0.005, hold: 0.04, release: 0.14, gain: step % 7 === 0 ? 0.17 : 0.105, pan: 0, wet: 0.08, cutoff: 700 + band.intensity * 900 });
    if (!band.calm) {
      if (beat % 4 === 0) band.hit("hat", time, beat % 8 ? 0.1 : 0.16, beat % 8 ? 0.45 : -0.45);
      // Corazón: se acelera cuando la planta arde.
      if (beat === 0 || beat === 3 || band.intensity > 0.4 && (beat === 8 || beat === 11)) band.tone("sine", beat % 8 ? 58 : 68, time, { attack: 0.005, hold: 0.02, release: 0.24, gain: 0.2, pan: 0, wet: 0.1, slide: 0.6 });
      // Fotocopiadora.
      if (part === 1 || part === 3) if (beat === 6 || beat === 7 || beat === 14) band.hit("snare", time, 0.06, 0.55);
    }
    if (part > 0) for (const [at, tune, length] of TIRED[bar % 4]) {
      if (at !== beat) continue;
      const long = length * CLOCK;
      band.tone("triangle", hz(tune), time, { attack: 0.06, hold: long * 0.5, release: 0.5, gain: 0.07, pan: -0.15, wet: 0.5, spread: 11, slide: 0.985 });
      if (part === 3) band.tone("sine", hz(tune - 6), time + 0.09, { attack: 0.08, hold: long * 0.45, release: 0.5, gain: 0.04, pan: 0.35, wet: 0.6 });
    }
    // Teléfono lejano, en tritono.
    if (bar % 8 === 3 && beat >= 8 && beat < 14) band.tone("sine", hz(beat % 2 ? 90 : 84), time, { attack: 0.004, hold: 0.03, release: 0.06, gain: 0.022, pan: 0.75, wet: 0.6 });
    // Notas que suben sin llegar a ninguna parte.
    if (part === 2 && beat % 2 === 0) band.tone("triangle", hz(60 + (step / 2) % 13), time, { attack: 0.004, hold: 0, release: 0.12, gain: 0.03, pan: Math.sin(step) * 0.6, wet: 0.35 });
  },
};

// ------------------------------------------------------------- pisos 21 al 30
/**
 * «El imperio por caer». Marcha en do menor: tambores de guerra, trompetas que
 * mandan y, en la última vuelta, la misma fanfarria torcida y cuesta abajo.
 */
const MARCH = 60 / 84 / 4;
const CM = [48, 55, 60, 63], AB = [44, 56, 60, 63], FM = [41, 56, 60, 65], GM = [43, 55, 59, 65], DB = [49, 56, 61, 65], BB = [46, 53, 58, 62];
const REIGN = [CM, CM, AB, GM, CM, BB, AB, GM, FM, CM, DB, GM, CM, DB, FM, GM];
const FANFARE: Note[][] = [
  [[0, 67, 3], [3, 67, 1], [4, 72, 6], [12, 67, 2], [14, 72, 2]], [[0, 75, 6], [6, 74, 1], [7, 72, 1], [8, 67, 8]], [[0, 68, 3], [3, 68, 1], [4, 72, 4], [8, 75, 8]], [[0, 74, 8], [8, 71, 4], [12, 67, 4]],
  [[0, 72, 3], [3, 72, 1], [4, 79, 8], [12, 77, 2], [14, 75, 2]], [[0, 77, 6], [6, 75, 2], [8, 74, 8]], [[0, 75, 4], [4, 72, 4], [8, 80, 8]], [[0, 79, 12]],
  [[0, 77, 3], [3, 77, 1], [4, 80, 4], [8, 77, 8]], [[0, 75, 3], [3, 75, 1], [4, 79, 4], [8, 75, 8]], [[0, 77, 4], [4, 73, 4], [8, 80, 8]], [[0, 79, 6], [6, 77, 2], [8, 74, 8]],
  // La caída: cada frase empieza más abajo que la anterior.
  [[0, 79, 4], [4, 75, 4], [8, 72, 8]], [[0, 77, 4], [4, 73, 4], [8, 68, 8]], [[0, 72, 4], [4, 68, 4], [8, 65, 8]], [[0, 67, 4], [4, 65, 4], [8, 62, 6]],
];
const executive: ZoneScore = {
  step: MARCH, mix: 0.84, cutoff: 6400,
  play(band, step, time) {
    const bar = Math.floor(step / 16);
    const beat = step % 16;
    const falling = bar >= 12;
    const chord = REIGN[bar];
    if (!band.calm) {
      // Tambores de guerra: dos manos y un redoble que anuncia cada orden.
      const drum = beat === 0 || beat === 8 ? 1 : beat === 6 || beat === 7 ? 0.62 : beat === 3 || beat === 11 ? 0.45 : beat >= 13 && bar % 2 === 1 ? 0.5 : 0;
      if (drum) {
        band.tone("sine", beat % 8 === 0 ? 82 : 104, time, { attack: 0.004, hold: 0.04, release: 0.46, gain: 0.34 * drum, pan: beat % 2 ? 0.25 : -0.1, wet: 0.45, slide: 0.46 });
        band.hit("kick", time, 0.4 * drum, 0);
      }
      if (beat === 4 || beat === 12) band.hit("snare", time, 0.2, 0.1);
      if (bar % 4 === 3 && beat >= 8) for (let i = 0; i < 2; i++) band.hit("snare", time + i * MARCH / 2, 0.05 + (beat - 8) * 0.017, -0.1);
      if (band.intensity > 0.4 && beat % 2 === 0) band.hit("snare", time, 0.05, 0.3);
    }
    // Metales graves: pisan el acorde.
    if (beat === 0 || beat === 8) {
      const long = MARCH * (beat ? 6 : 7);
      chord.forEach((note, i) => band.tone("sawtooth", hz(note - (i ? 0 : 12)), time, { attack: 0.04, hold: long * 0.7, release: 0.3, gain: i ? 0.03 : 0.06, pan: (i - 1.5) * 0.4, wet: 0.4, cutoff: i ? 1100 : 520, spread: falling ? 15 : 6 }));
    }
    // Trompetas, con la quinta de abajo desde la segunda frase.
    for (const [at, note, length] of FANFARE[bar]) {
      if (at !== beat) continue;
      const long = length * MARCH;
      band.tone("sawtooth", hz(note), time, { attack: 0.022, hold: long * 0.72, release: 0.16, gain: 0.07, pan: -0.2, wet: 0.45, cutoff: 3000, spread: falling ? 14 : 5, slide: falling && length > 6 ? 0.955 : undefined });
      if (bar >= 4) band.tone("sawtooth", hz(note - (falling ? 6 : 5)), time, { attack: 0.03, hold: long * 0.66, release: 0.16, gain: 0.038, pan: 0.35, wet: 0.45, cutoff: 2200, spread: 6 });
    }
    // Campana al empezar cada mandato. En la caída, dobla en todos los compases.
    if (beat === 0 && (bar % 8 === 0 || falling)) for (const [ratio, gain] of [[1, 0.09], [2.4, 0.035], [3.9, 0.014]]) band.tone("sine", hz(48) * ratio, time, { attack: 0.005, hold: 0, release: 3.4 / Math.sqrt(ratio), gain, pan: 0, wet: 0.8 });
  },
};

// -------------------------------------------------------------- gasolinera
/**
 * «Último surtidor». Carretera al atardecer: bajo que camina, guitarra con eco
 * largo y una armónica que solo contesta. En la oleada entra la batería entera.
 */
const ROAD = 60 / 104 / 4;
const ROAD_CHORDS = [[52, 59, 64, 67], [52, 59, 64, 67], [55, 62, 67, 71], [50, 57, 62, 66], [52, 59, 64, 67], [48, 55, 60, 64], [50, 57, 62, 66], [52, 59, 64, 67]];
const TWANG: Note[][] = [[[0, 76, 4], [6, 79, 2], [8, 76, 6]], [[2, 74, 2], [4, 71, 8]], [[0, 74, 4], [6, 79, 2], [8, 78, 6]], [[4, 74, 3], [8, 69, 6]], [[0, 76, 4], [6, 79, 2], [8, 83, 6]], [[2, 81, 2], [4, 79, 8]], [[0, 78, 4], [6, 74, 2], [8, 76, 2], [10, 78, 4]], [[0, 76, 10]]];
const HARP: Note[][] = [[], [[10, 83, 6]], [], [[10, 81, 6]], [], [[8, 79, 3], [12, 76, 4]], [], [[8, 83, 2], [10, 81, 2], [12, 79, 4]]];
const road: ZoneScore = {
  step: ROAD, mix: 0.8, cutoff: 6200,
  play(band, step, time) {
    const bar = Math.floor(step / 16) % 8;
    const beat = step % 16;
    const part = Math.floor(step / 128); // 0 guitarra, 1 con armónica
    const chord = ROAD_CHORDS[bar];
    if (beat % 4 === 0) band.tone("triangle", hz(chord[0] - 12 + [0, 7, 12, 7][beat / 4]), time, { attack: 0.006, hold: 0.1, release: 0.2, gain: 0.13, pan: 0, wet: 0.06, cutoff: 900 });
    if (beat === 4 || beat === 12) chord.slice(1).forEach((note, i) => band.tone("triangle", hz(note + 12), time + i * 0.012, { attack: 0.003, hold: 0, release: 0.32, gain: 0.032, pan: 0.35 - i * 0.1, wet: 0.35, spread: 6 }));
    for (const [at, note, length] of TWANG[bar]) if (at === beat) band.tone("triangle", hz(note), time, { attack: 0.004, hold: length * ROAD * 0.35, release: 0.7, gain: 0.075, pan: -0.25, wet: 0.6, spread: 4, vibrato: length > 5 });
    if (part) for (const [at, note, length] of HARP[bar]) if (at === beat) band.tone("sawtooth", hz(note - 12), time, { attack: 0.05, hold: length * ROAD * 0.7, release: 0.25, gain: 0.03, pan: 0.4, wet: 0.5, cutoff: 1900, vibrato: true });
    if (band.calm) return;
    if (beat % 4 === 2 || band.intensity > 0.3 && beat % 2 === 0) band.hit("hat", time, 0.08, 0.35);
    if (beat === 0 || beat === 10) band.hit("kick", time, 0.4, 0);
    if (beat === 4 || beat === 12) band.hit("snare", time, 0.14 + band.intensity * 0.12, -0.1);
  },
};

// -------------------------------------------------------------- cocina
/** «Lomito al paso». Bajo a saltitos, piano de restaurante y platillo con escobillas. */
const DINER = 60 / 126 / 4;
const DINER_CHORDS = [[48, 60, 64, 69], [45, 57, 61, 67], [50, 60, 65, 69], [43, 59, 65, 69], [48, 60, 64, 69], [45, 57, 61, 67], [50, 60, 65, 69], [43, 59, 62, 67]];
const DINER_TUNE: Note[][] = [[[0, 76, 2], [3, 79, 2], [6, 81, 4]], [[0, 79, 2], [3, 76, 2], [6, 73, 5]], [[0, 74, 2], [3, 77, 2], [6, 81, 4], [12, 79, 3]], [[2, 77, 3], [6, 74, 6]], [[0, 76, 2], [3, 79, 2], [6, 84, 5]], [[0, 82, 2], [3, 79, 2], [6, 76, 5]], [[0, 77, 3], [4, 76, 3], [8, 74, 4]], [[0, 71, 3], [6, 72, 8]]];
const diner: ZoneScore = {
  step: DINER, mix: 0.78, cutoff: 6400,
  play(band, step, time) {
    const bar = Math.floor(step / 16) % 8;
    const beat = step % 16;
    const chord = DINER_CHORDS[bar];
    if (beat % 4 === 0) band.tone("triangle", hz(chord[0] - 12 + [0, 7, 9, 7][beat / 4]), time, { attack: 0.005, hold: 0.06, release: 0.16, gain: 0.14, pan: 0, wet: 0.05, cutoff: 850 });
    if (beat === 3 || beat === 11) chord.slice(1).forEach((note, i) => band.tone("triangle", hz(note + 12), time + i * 0.006, { attack: 0.003, hold: 0.02, release: 0.18, gain: 0.034, pan: 0.3 - i * 0.1, wet: 0.2, spread: 3 }));
    // La melodía descansa una vuelta de cada dos.
    if (Math.floor(step / 128) || bar >= 4) for (const [at, note, length] of DINER_TUNE[bar]) if (at === beat) band.tone("triangle", hz(note), time, { attack: 0.004, hold: length * DINER * 0.4, release: 0.3, gain: 0.07, pan: -0.2, wet: 0.35, spread: 3 });
    if (beat % 4 === 0 || beat % 8 === 7) band.hit("hat", time, 0.045, 0.3);
    if (band.calm) return;
    if (beat % 2 === 0) band.hit("hat", time, 0.07, 0.35);
    if (beat === 0 || beat === 8) band.hit("kick", time, 0.38, 0);
    if (beat === 4 || beat === 12) band.hit("snare", time, 0.13 + band.intensity * 0.12, -0.1);
  },
};

// -------------------------------------------------------------- centro de datos
/** «Fila siete». Arpegio frío que no descansa, bajo largo y un pitido de máquina lejana. */
const SERVERS = 60 / 112 / 4;
const SERVERS_CHORDS = [[45, 57, 64, 71], [45, 57, 64, 72], [41, 57, 65, 72], [43, 59, 62, 74], [45, 57, 64, 71], [48, 60, 64, 71], [41, 57, 65, 69], [40, 56, 64, 71]];
const servers: ZoneScore = {
  step: SERVERS, mix: 0.76, cutoff: 5200,
  play(band, step, time) {
    const bar = Math.floor(step / 16) % 8;
    const beat = step % 16;
    const chord = SERVERS_CHORDS[bar];
    if (beat === 0) band.tone("sawtooth", hz(chord[0] - 12), time, { attack: 0.05, hold: SERVERS * 11, release: 0.5, gain: 0.05, pan: 0, wet: 0.2, cutoff: 420, spread: 8 });
    if (beat % 2 === 0) band.tone("triangle", hz(chord[1 + [0, 1, 2, 1, 2, 0, 2, 1][beat / 2]] + (bar % 2 && beat > 8 ? 12 : 0)), time, { attack: 0.003, hold: 0.02, release: 0.2, gain: 0.052, pan: beat % 4 ? 0.35 : -0.35, wet: 0.5 });
    if (Math.floor(step / 128) && (beat === 6 || beat === 7) && bar % 2) band.tone("sine", hz(88), time, { attack: 0.002, hold: 0.03, release: 0.06, gain: 0.02, pan: 0.6, wet: 0.7 });
    if (band.calm) return;
    if (beat % 4 === 0) band.hit("kick", time, 0.36, 0);
    if (beat % 4 === 2) band.hit("hat", time, 0.08, 0.3);
    if (beat === 4 || beat === 12) band.hit("snare", time, 0.1 + band.intensity * 0.12, -0.1);
  },
};

// -------------------------------------------------------------- fundidora
/** «Turno de noche». Bajo pesado, yunque a contratiempo y un canto grave de trabajo. */
const FOUNDRY = 60 / 88 / 4;
const FOUNDRY_ROOTS = [38, 38, 41, 36, 38, 38, 43, 45];
const FOUNDRY_TUNE: Note[][] = [[[0, 62, 5], [6, 65, 2], [8, 69, 6]], [[0, 67, 3], [4, 65, 3], [8, 62, 6]], [[0, 65, 5], [6, 69, 2], [8, 72, 6]], [[0, 67, 6], [8, 64, 6]], [[0, 62, 5], [6, 65, 2], [8, 69, 6]], [[0, 70, 3], [4, 69, 3], [8, 65, 6]], [[0, 67, 5], [6, 70, 2], [8, 74, 6]], [[0, 73, 6], [8, 69, 6]]];
const foundry: ZoneScore = {
  step: FOUNDRY, mix: 0.76, cutoff: 5000,
  play(band, step, time) {
    const bar = Math.floor(step / 16) % 8;
    const beat = step % 16;
    const root = FOUNDRY_ROOTS[bar];
    if (beat === 0 || beat === 6 || beat === 8) band.tone("sawtooth", hz(root), time, { attack: 0.01, hold: FOUNDRY * (beat === 6 ? 1 : 3), release: 0.25, gain: 0.055, pan: 0, wet: 0.12, cutoff: 480, spread: 7 });
    // El yunque: dos parciales que no casan, como el hierro de verdad.
    if (beat === 4 || beat === 12 || beat === 14 && bar % 2) for (const [note, gain] of [[86, 0.03], [93.4, 0.018]]) band.tone("triangle", hz(note), time, { attack: 0.001, hold: 0.01, release: 0.5, gain: gain * (beat === 14 ? 0.5 : 1), pan: beat === 4 ? -0.4 : 0.4, wet: 0.6 });
    if (Math.floor(step / 128)) for (const [at, note, length] of FOUNDRY_TUNE[bar]) if (at === beat) for (const low of [0, -12]) band.tone("triangle", hz(note + low), time, { attack: 0.05, hold: length * FOUNDRY * 0.7, release: 0.4, gain: 0.042, pan: low ? 0.2 : -0.2, wet: 0.5, cutoff: 1700, spread: 5 });
    if (band.calm) return;
    if (beat === 0 || beat === 8 || beat === 10) band.hit("kick", time, 0.42, 0);
    if (beat === 4 || beat === 12) band.hit("snare", time, 0.13 + band.intensity * 0.12, -0.1);
    if (beat % 4 === 2) band.hit("hat", time, 0.06 + band.intensity * 0.04, 0.3);
  },
};

export const ZONE_SCORES = { meadow, ancient, corporate, executive, road, diner, servers, foundry, ...FOLK_SCORES };
