import { FOLK_SCORES, type Folk } from "./folkMusic";
import type { Recorded } from "./samples";
import { chordOf, midiOf, SONGS, type Song } from "./songs";

/**
 * La banda del juego. Cada canción se escribe una vez (estrofa, estribillo y
 * puente) y aquí se arregla con forma completa: introducción, estrofas que
 * crecen, estribillos con coro, solo, puente y un último estribillo que sube
 * de tono. Todo es puro: la partitura entera se puede revisar sin sonido.
 */
export type DrumName = "kick" | "snare" | "rim" | "hat" | "open" | "shaker" | "clap" | "bombo" | "tom" | "crash";
export type Voice = Recorded | DrumName;
export interface Hit { /** En pulsos desde el principio. */ at: number; length: number; midi: number; voice: Voice; loud: number; pan: number; wet: number }
export type PartName = "intro" | "verse" | "verse2" | "pre" | "chorus" | "bridge" | "solo" | "last" | "outro";
export interface Section { name: PartName; from: number; beats: number }
export interface Chart { id: string; title: string; beat: number; beats: number; sections: Section[]; hits: Hit[]; voices: Recorded[] }

/** Compás de acompañamiento. Todo en pulsos; el rasgueo negativo va hacia arriba. */
interface Groove {
  strum: ReadonlyArray<readonly [at: number, force: number, length?: number]>;
  /** Arpegio en vez de rasgueo en las partes tranquilas. */
  arp?: number;
  bass: ReadonlyArray<readonly [at: number, interval: 0 | 7 | 12]>;
  drums: Partial<Record<DrumName, readonly number[]>>;
}
const eighths = (n: number, step = 0.5) => Array.from({ length: Math.round(n / step) }, (_, i) => i * step);
const GROOVES = {
  pop: { strum: [[0, 1], [1, 0.6], [1.5, -0.5], [2.5, -0.6], [3, 0.7], [3.5, -0.45]], arp: 0.5, bass: [[0, 0], [1.5, 0], [2, 7], [3, 0], [3.5, 12]], drums: { kick: [0, 2, 2.5], snare: [1, 3], hat: eighths(4) } },
  balada: { strum: [[0, 0.9, 2], [2, 0.6, 2]], arp: 0.5, bass: [[0, 0], [2.5, 0], [3, 7]], drums: { kick: [0, 2.5], rim: [2], shaker: eighths(4) } },
  motor: { strum: [[0, 1, 0.4], [0.75, 0.6, 0.3], [1.5, 0.8, 0.4], [2.5, 0.7, 0.4], [3.5, 0.6, 0.3]], arp: 0.5, bass: [[0, 0], [0.5, 0], [1, 12], [1.5, 0], [2, 0], [2.5, 0], [3, 7], [3.5, 12]], drums: { kick: [0, 1.5, 2], snare: [1, 3], hat: eighths(4) } },
  swing: { strum: [[1, 0.8, 0.3], [2.66, 0.6, 0.3], [3, 0.5, 0.3]], arp: 1, bass: [[0, 0], [1, 7], [2, 12], [3, 7]], drums: { kick: [0, 2], rim: [1, 3], hat: [0, 1, 1.66, 2, 3, 3.66] } },
  marcha: { strum: [[1, 0.8, 0.4], [3, 0.8, 0.4]], arp: 0.5, bass: [[0, 0], [2, 7]], drums: { kick: [0, 2], snare: [1, 1.5, 3, 3.25, 3.5], shaker: [0, 1, 2, 3] } },
  galope: { strum: [[0, 1], [0.5, 0.5], [0.75, -0.5], [1, 0.8], [1.5, 0.5], [1.75, -0.5], [2, 1], [2.5, 0.5], [2.75, -0.5], [3, 0.8], [3.5, 0.5], [3.75, -0.5]], bass: [[0, 0], [1, 7], [2, 0], [3, 7]], drums: { bombo: [0, 2, 3], rim: [1.5, 3.5], shaker: eighths(4) } },
  vals: { strum: [[1, 0.8, 0.7], [2, 0.6, 0.7]], arp: 0.5, bass: [[0, 0]], drums: { kick: [0], shaker: [1, 1.5, 2, 2.5], rim: [2] } },
  mecer: { strum: [[0, 0.7, 3], [1.5, 0.4, 1.4]], arp: 0.5, bass: [[0, 0], [2, 7]], drums: { bombo: [0], shaker: [1, 2] } },
  tonada: { strum: [[0, 1], [0.5, 0.45], [1, -0.5], [1.5, 0.8], [2, 0.5], [2.5, -0.5]], arp: 0.5, bass: [[0, 0], [1.5, 7], [2, 12]], drums: { bombo: [0, 1.5], rim: [1, 2.5], shaker: eighths(3) } },
} satisfies Record<string, Groove>;

/** Quién toca qué. `lead` canta la estrofa; `answer`, la segunda y el solo. */
interface Band { lead: Recorded; answer: Recorded; comp: Recorded; bass: "bass" | "ebass"; pad: Recorded; sparkle?: Recorded }
interface Lines { chords: readonly string[]; melody: readonly string[] }
interface Recipe extends Band { groove: keyof typeof GROOVES; bridge?: Lines; pre?: Lines; /** Más despacio o más rápido que al piano. */ bpm?: number }

const l = (chords: string, ...melody: string[]): Lines => ({ chords: chords.split(" "), melody });
/** «Patitas al Rescate»: el himno. Suena en la portada. */
const HYMN: Song = {
  id: "himno", title: "Patitas al Rescate", by: "Patitas al Rescate", bpm: 116, bar: 4, mood: "Botas puestas, casco torcido y a correr.",
  chords: ["D", "A/C#", "Bm", "G", "D", "A/C#", "G", "A", "D", "A/C#", "Bm", "G", "D", "A/C#", "G,A", "D"],
  melody: [
    "D4:0.5 F#4:0.5 A4:1 A4:0.5 B4:0.5 A4:1", "E4:0.5 A4:0.5 C#5:1 B4:1 A4:1", "B4:0.5 A4:0.5 F#4:1 D4:1 F#4:1", "G4:1.5 A4:0.5 B4:2",
    "D4:0.5 F#4:0.5 A4:1 A4:0.5 B4:0.5 A4:1", "E4:0.5 A4:0.5 C#5:1 E5:1 C#5:1", "D5:1 B4:0.5 A4:0.5 G4:1 B4:1", "A4:3 -:1",
    "F#5:1.5 E5:0.5 D5:1 A4:1", "E5:1.5 D5:0.5 C#5:1 A4:1", "D5:1 F#5:1 B5:1 A5:0.5 F#5:0.5", "G5:2 -:1 G5:0.5 A5:0.5",
    "F#5:1.5 E5:0.5 D5:1 A5:1", "A5:1 G5:0.5 F#5:0.5 E5:2", "D5:1 B4:1 C#5:1 E5:1", "D5:3 -:1",
  ],
};
const BOOK = new Map<string, Song>([HYMN, ...SONGS].map((s) => [s.id, s]));

const RECIPES: Record<string, Recipe> = {
  himno: { groove: "pop", lead: "flute", answer: "trumpet", comp: "steel", bass: "ebass", pad: "strings", sparkle: "marimba",
    pre: l("Em7 F#m7 G A", "G4:0.5 A4:0.5 B4:1 E4:1 G4:1", "A4:0.5 B4:0.5 C#5:1 F#4:1 A4:1", "B4:0.5 C#5:0.5 D5:1 B4:1 D5:1", "E5:2 C#5:0.5 D5:0.5 E5:1"),
    bridge: l("Bm F#m G D Em7 Bm G A", "B4:2 D5:1 F#5:1", "C#5:3 A4:1", "B4:1 D5:1 G5:2", "F#5:3 -:1", "G5:1.5 F#5:0.5 E5:2", "F#5:1.5 E5:0.5 D5:2", "B4:1 D5:1 E5:1 G5:1", "E5:2 A5:2") },
  araucaria: { groove: "mecer", lead: "pan", answer: "cello", comp: "nylon", bass: "bass", pad: "strings", sparkle: "vibes",
    bridge: l("Dm Am Bb F Gm7 Dm Gm7 C7", "F4:1 A4:1 D5:1", "C5:2 E4:1", "D4:1 F4:1 Bb4:1", "A4:3", "Bb4:1 D5:1 F5:1", "D5:2 A4:1", "Bb4:1 A4:1 G4:1", "C5:2 E5:1") },
  carretera: { groove: "pop", bpm: 96, lead: "steel", answer: "flute", comp: "nylon", bass: "ebass", pad: "strings", sparkle: "epiano",
    bridge: l("Em Bm Cmaj7 G Am7 Em Cmaj7 D7", "B4:1 E5:1 G5:1.5 F#5:0.5", "D5:3 B4:1", "C5:1 E5:1 G5:1 E5:1", "D5:4", "C5:1 E5:1 A5:1.5 G5:0.5", "G5:2 E5:2", "E5:1 D5:1 C5:1 B4:1", "A4:2 D5:1 F#5:1") },
  sofrito: { groove: "vals", lead: "accordion", answer: "marimba", comp: "piano", bass: "bass", pad: "strings",
    bridge: l("Am E7 Am F C/E D7 G7 G7", "E5:1 C5:1 A4:1", "G#4:1 B4:1 E5:1", "C5:1 E5:1 A5:1", "A5:2 F5:1", "G5:1 E5:1 C5:1", "F#5:1 D5:1 A4:1", "B4:1 D5:1 G5:1", "F5:2 D5:1") },
  lucecitas: { groove: "balada", lead: "epiano", answer: "flute", comp: "epiano", bass: "ebass", pad: "strings", sparkle: "vibes",
    bridge: l("Dm7 G C Am Dm7 Fmaj7 E7 E7", "F5:1.5 E5:0.5 D5:2", "D5:1 G5:1 B5:2", "E5:1.5 D5:0.5 C5:2", "C5:1 E5:1 A5:2", "A5:1 F5:1 D5:2", "C5:1 F5:1 A5:1 G5:1", "G#5:2 E5:2", "B4:1 D5:1 E5:2") },
  yunque: { groove: "marcha", bpm: 92, lead: "trumpet", answer: "cello", comp: "steel", bass: "bass", pad: "strings",
    bridge: l("Gm Dm C F Bb Gm A7 A7", "Bb4:1 D5:1 G5:2", "F5:1.5 E5:0.5 D5:2", "E5:1 G5:1 C5:2", "A4:1 C5:1 F5:2", "D5:1 F5:1 Bb5:2", "Bb5:1 A5:1 G5:2", "E5:1 C#5:1 A4:1 C#5:1", "E5:3 G5:1") },
  treinta: { groove: "swing", bpm: 112, lead: "vibes", answer: "trumpet", comp: "piano", bass: "bass", pad: "strings",
    bridge: l("Dm7 Am7 Bbmaj7 F Gm7 Am7 Bbmaj7 C7", "D5:1 F5:1 A5:1.5 G5:0.5", "E5:3 C5:1", "D5:1 F5:0.5 D5:0.5 Bb4:2", "A4:1 C5:1 F5:2", "Bb4:0.5 D5:0.5 F5:1 D5:2", "C5:0.5 E5:0.5 G5:1 E5:2", "F5:1 D5:1 A5:2", "G5:2 E5:1 C5:1") },
  conejos: { groove: "pop", lead: "marimba", answer: "flute", comp: "nylon", bass: "ebass", pad: "strings", sparkle: "vibes",
    bridge: l("Bm F#m G D Em7 Bm A7 A7", "B4:0.5 D5:0.5 F#5:1 B5:1 F#5:1", "A5:1 F#5:1 C#5:2", "B4:0.5 D5:0.5 G5:1 B5:1 G5:1", "A5:1 F#5:1 D5:2", "E5:0.5 F#5:0.5 G5:1 E5:1 B4:1", "D5:0.5 E5:0.5 F#5:1 D5:1 B4:1", "C#5:1 E5:1 G5:1 E5:1", "A4:1 C#5:1 E5:2") },
  marea: { groove: "mecer", bpm: 96, lead: "accordion", answer: "flute", comp: "nylon", bass: "bass", pad: "strings", sparkle: "marimba",
    bridge: l("Bm F#m G D Em7 Bm G A7", "D5:1 F#5:1 B5:1", "A5:2 F#5:1", "G5:1 D5:1 B4:1", "A4:1 D5:1 F#5:1", "G5:1.5 F#5:0.5 E5:1", "F#5:2 D5:1", "B4:1 D5:1 G5:1", "E5:3") },
  puelche: { groove: "tonada", lead: "nylon", answer: "pan", comp: "steel", bass: "bass", pad: "strings",
    bridge: l("Em Bm C G Am7 Em C D7", "E5:1 G5:1 B5:1", "F#5:2 D5:1", "E5:1 C5:1 G4:1", "B4:1 D5:1 G5:1", "A5:1.5 G5:0.5 E5:1", "G5:2 E5:1", "E5:1 G5:1 C6:1", "A5:1 F#5:1 D5:1") },
  pehuenal: { groove: "mecer", lead: "cello", answer: "pan", comp: "piano", bass: "bass", pad: "strings",
    bridge: l("F G C Am Dm7 Am E7 E7", "C5:1 F5:1 A5:1", "G5:2 D5:1", "E5:1 G5:1 C5:1", "C5:1 E5:1 A4:1", "D5:1 F5:1 A5:1", "E5:2 C5:1", "B4:1 D5:1 E5:1", "G#4:3") },
  arpillera: { groove: "tonada", lead: "nylon", answer: "flute", comp: "steel", bass: "bass", pad: "strings",
    bridge: l("Am Em D7 G C Am B7 B7", "C5:1 E5:1 A5:1", "G5:2 E5:1", "F#5:1 A5:1 C5:1", "B4:1 D5:1 G5:1", "E5:1 G5:1 C6:1", "A5:2 E5:1", "D#5:1 F#5:1 A5:1", "B5:2 F#5:1") },
  surco: { groove: "balada", lead: "nylon", answer: "cello", comp: "steel", bass: "bass", pad: "strings",
    bridge: l("F G C Am Dm7 Am E7 E7", "A4:1 C5:1 F5:2", "B4:1 D5:1 G5:2", "G5:1 E5:1 C5:2", "E5:1 C5:1 A4:2", "D5:1 F5:1 A5:1.5 G5:0.5", "E5:3 C5:1", "B4:1 D5:1 G#5:1 B5:1", "E5:4") },
  sendero: { groove: "marcha", lead: "flute", answer: "trumpet", comp: "steel", bass: "bass", pad: "strings", sparkle: "marimba",
    bridge: l("Em Bm C G Am7 Em C D7", "B4:1 E5:1 G5:2", "F#5:1.5 E5:0.5 D5:2", "E5:1 G5:1 C6:1 G5:1", "B5:1 G5:1 D5:2", "C5:1 E5:1 A5:1 G5:1", "G5:1 E5:1 B4:2", "E5:1 G5:1 C6:1 A5:1", "F#5:1 A5:1 D5:2") },
  medianoche: { groove: "balada", lead: "epiano", answer: "vibes", comp: "piano", bass: "ebass", pad: "strings",
    bridge: l("Bm F#m7 G D Em7 F#m7 G A7", "D5:1.5 C#5:0.5 B4:2", "A4:1 C#5:1 E5:2", "D5:1 G5:1 B5:2", "A5:1.5 F#5:0.5 D5:2", "E5:1 G5:1 B5:1 G5:1", "A5:1 E5:1 C#5:2", "B4:1 D5:1 G5:1 B5:1", "A5:3 G5:1") },
  nave: { groove: "pop", lead: "flute", answer: "marimba", comp: "nylon", bass: "ebass", pad: "strings", sparkle: "vibes",
    bridge: l("Am7 Em F C Dm7 Am D7 G7", "A4:0.5 C5:0.5 E5:1.5 D5:0.5 C5:1", "B4:1 E5:1 G5:2", "A5:0.5 G5:0.5 F5:1.5 C5:0.5 F5:1", "E5:3 G4:1", "D5:0.5 F5:0.5 A5:1.5 F5:0.5 D5:1", "C5:1 E5:1 A5:2", "F#5:1 A5:1 C6:1 A5:1", "B5:2 G5:1 F5:1") },
  molino: { groove: "vals", lead: "flute", answer: "accordion", comp: "nylon", bass: "bass", pad: "strings", sparkle: "marimba",
    bridge: l("Bb C Am7 D7 Gm7 C7 F C7", "D5:1 F5:1 Bb5:1", "G5:2 E5:1", "C5:1 E5:1 A5:1", "F#5:2 D5:1", "G5:0.5 A5:0.5 Bb5:1 G5:1", "E5:1 G5:1 Bb5:1", "A5:2 F5:1", "G5:1 E5:1 C5:1") },
  colina: { groove: "motor", lead: "marimba", answer: "trumpet", comp: "steel", bass: "ebass", pad: "strings", sparkle: "vibes",
    bridge: l("F#m C#m D A Bm7 F#m B7 E7", "F#5:0.5 A5:1 F#5:0.5 C#5:1 F#5:1", "E5:0.5 G#5:1 E5:0.5 C#5:2", "F#5:0.5 A5:1 D5:0.5 F#5:1 A5:1", "E5:1 C#5:1 A4:2", "D5:0.5 F#5:1 D5:0.5 B5:1 F#5:1", "A5:0.5 F#5:1 C#5:0.5 F#5:2", "D#5:0.5 F#5:1 B5:0.5 A5:1 F#5:1", "G#5:1 B5:1 E5:1 -:1") },
  torre: { groove: "galope", lead: "trumpet", answer: "flute", comp: "steel", bass: "bass", pad: "strings",
    bridge: l("Eb Bb Fm Cm Ab Eb Fm G7", "G5:0.5 Bb5:0.5 Eb5:1 G5:1 Bb5:1", "F5:1.5 D5:0.5 Bb4:2", "Ab5:0.5 F5:0.5 C5:1 F5:1 Ab5:1", "G5:1.5 Eb5:0.5 C5:2", "C5:0.5 Eb5:0.5 Ab5:1 C6:1 Ab5:1", "Bb5:1 G5:1 Eb5:2", "F5:0.5 G5:0.5 Ab5:1 F5:1 C5:1", "D5:1 G5:1 B5:1 -:1") },
  engranajes: { groove: "motor", bpm: 140, lead: "marimba", answer: "epiano", comp: "steel", bass: "ebass", pad: "strings",
    bridge: l("Am7 D G Cmaj7 Am7 Em B7 B7", "A4:1 C5:1 E5:2", "D5:1 F#5:1 A5:2", "B5:1 G5:1 D5:2", "E5:1 G5:1 B5:2", "C5:1 E5:1 A5:1 G5:1", "G5:1 E5:1 B4:2", "D#5:1 F#5:1 A5:1 F#5:1", "B5:3 A5:1") },
};

/** Azar fijo: la misma canción suena igual siempre, con pulso de persona. */
export const dice = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
export interface Bar { chords: number[][]; low: number[]; tune: Array<readonly [at: number, midi: number, length: number]> }
const lowOf = (name: string) => { const slash = name.split("/")[1]; return slash ? chordOf(slash)[0] : chordOf(name)[0]; };
export function barsOf({ chords, melody }: Lines): Bar[] {
  return melody.map((line, n) => {
    const names = chords[n].split(",");
    let at = 0;
    const tune: Array<readonly [number, number, number]> = [];
    for (const word of line.split(" ")) { const [name, size] = word.split(":"); if (name !== "-") tune.push([at, midiOf(name), Number(size)]); at += Number(size); }
    return { chords: names.map(chordOf), low: names.map(lowOf), tune };
  });
}
/** La nota del acorde por debajo de la melodía, para la segunda voz. */
export function second(midi: number, chord: readonly number[]): number {
  for (let n = midi - 3; n > midi - 10; n--) if (chord.some((c) => (n - c) % 12 === 0)) return n;
  return midi - 12;
}
/** Acorde en el centro del teclado, con las notas juntas. */
export const close = (chord: readonly number[], from: number) => chord.map((n) => { while (n < from) n += 12; while (n >= from + 12) n -= 12; return n; }).sort((a, b) => a - b);
/** Cada instrumento, en su registro cómodo. */
const RANGE: Partial<Record<Recorded, readonly [number, number]>> = { cello: [43, 74], trumpet: [55, 84], pan: [60, 91], flute: [62, 96], choir: [53, 81], oohs: [53, 79], vibes: [58, 90], marimba: [55, 91], accordion: [55, 88] };
function fit(voice: Recorded, midis: readonly number[]): number {
  const [low, high] = RANGE[voice] ?? [40, 96], top = Math.max(...midis), bottom = Math.min(...midis);
  if (top > high) return -12;
  return bottom < low ? 12 : 0;
}

interface Written { id: string; title: string; bar: number; beat: number; groove: Groove; band: Band; verse: Bar[]; chorus: Bar[]; pre?: Bar[]; bridge?: Bar[] }

function write(w: Written): Chart {
  const { bar, groove, band } = w, hits: Hit[] = [], sections: Section[] = [];
  let now = 0;
  /** Contraste entre partes: la estrofa se recoge para que el estribillo se abra. */
  let force = 1;
  const FORCE: Record<PartName, number> = { intro: 1.15, verse: 0.84, verse2: 0.92, pre: 0.98, chorus: 1.2, bridge: 0.84, solo: 0.96, last: 1.3, outro: 0.9 };
  const put = (at: number, voice: Voice, midi: number, length: number, loud: number, pan = 0, wet = 0.2) => {
    const n = hits.length;
    hits.push({ at: Math.max(0, now + at + (dice(n) - 0.5) * 0.022), length, midi, voice, loud: loud * force * (0.92 + dice(n * 3 + 1) * 0.16), pan, wet });
  };
  const sing = (voice: Recorded, bars: readonly Bar[], up: number, loud: number, pan: number, wet: number, way: "plain" | "under" | "free" = "plain") => {
    const all = bars.flatMap((b) => b.tune.map(([, m]) => m + up)), shift = all.length ? fit(voice, all) : 0;
    bars.forEach((b, n) => b.tune.forEach(([at, midi, length], i) => {
      const chord = b.chords[Math.min(b.chords.length - 1, Math.floor(at / bar * b.chords.length))], from = n * bar + at;
      // La frase crece hacia su centro y respira al cerrar.
      const arch = 0.86 + 0.2 * Math.sin(Math.PI * ((n % 4) + at / bar) / 4), strong = at === 0 ? 1.08 : 1;
      if (way === "under") { if (length >= 1) put(from, voice, second(midi, chord) + up + shift, length, loud * arch, pan, wet); return; }
      if (way === "free" && length >= 1) {
        // El solo adorna: parte la nota larga y pasa por el acorde.
        const notes = close(chord, midi - 7), alt = notes[(n + i) % notes.length];
        put(from, voice, midi + up + shift, length / 2, loud * arch * strong, pan, wet);
        put(from + length / 2, voice, (dice(n * 7 + i) > 0.35 ? alt : midi) + up + shift, length / 2, loud * arch * 0.85, pan, wet);
        return;
      }
      put(from, voice, midi + up + shift, length * 0.96, loud * arch * strong, pan, wet);
    }));
  };
  /** `heat`: 0 casi solo, 1 tranquilo, 2 con ganas, 3 todo. */
  const back = (bars: readonly Bar[], up: number, heat: 0 | 1 | 2 | 3) => {
    bars.forEach((b, n) => {
      const from = n * bar, chordAt = (k: number) => Math.min(b.chords.length - 1, Math.floor(k / bar * b.chords.length)), last = n === bars.length - 1;
      const calm = heat < 2 && groove.arp;
      if (calm) {
        // Arpegio que sube y vuelve.
        for (let k = 0, i = 0; k < bar; k += groove.arp!, i++) { const c = close(b.chords[chordAt(k)], 52), ladder = [...c, c[0] + 12], way = [...ladder, ...ladder.slice(1, -1).reverse()]; put(from + k, band.comp, way[i % way.length] + up, groove.arp! * 2.6, i ? 0.3 : 0.4, 0.24, 0.22); }
      } else for (const [k, force, length] of groove.strum) {
        const c = close(b.chords[chordAt(k)], 52), notes = force > 0 ? c : [...c].reverse(), pluck = band.comp === "nylon" || band.comp === "steel";
        notes.forEach((midi, i) => put(from + k + (pluck ? i * 0.022 : 0), band.comp, midi + up, length ?? 0.55, Math.abs(force) * (heat > 2 ? 0.27 : 0.23), 0.28 - i * 0.05, 0.15));
      }
      if (heat) for (const [k, interval] of heat === 1 ? groove.bass.filter(([k]) => k === 0 || k === 2) : groove.bass) {
        let low = b.low[chordAt(k)] + up; while (low > 43) low -= 12; while (low < 28) low += 12;
        put(from + k, band.bass, low + interval > 48 ? low : low + interval, k === 0 ? 1.3 : 0.7, k ? 0.62 : 0.74, 0, 0.04);
      }
      // Cambio de acorde a mitad de compás: el bajo lo anuncia.
      if (heat && b.chords.length > 1) { const k = bar / b.chords.length; if (!groove.bass.some(([at]) => at === k)) { let low = b.low[1] + up; while (low > 43) low -= 12; put(from + k, band.bass, low, 0.8, 0.62, 0, 0.04); } }
      if (heat > 1) b.chords.forEach((c, i) => close(c, 55).slice(0, 3).forEach((midi, v) => put(from + i * bar / b.chords.length, band.pad, midi + up, bar / b.chords.length * 1.04, heat > 2 ? 0.2 : 0.14, (v - 1) * 0.45, 0.4)));
      if (heat > 2 && band.sparkle) for (let k = 0.5; k < bar; k += 1) { const c = close(b.chords[chordAt(k)], 72); put(from + k, band.sparkle, c[(n + Math.floor(k)) % c.length] + up, 0.5, 0.17, k % 2 > 1 ? 0.5 : -0.5, 0.4); }
      if (heat) for (const [name, beats] of Object.entries(groove.drums) as Array<[DrumName, readonly number[]]>) {
        if (heat === 1 && (name === "snare" || name === "hat")) continue;
        for (const k of beats) {
          // El último compás deja sitio al redoble.
          if (last && heat > 1 && k >= bar - 1 && name !== "kick") continue;
          put(from + k, name, 0, 0.2, (Number.isInteger(k) ? 0.5 : 0.34) * (heat > 2 ? 1.1 : 0.85), { hat: 0.3, shaker: -0.35, rim: -0.2, clap: 0.15 }[name as string] ?? 0, 0.08);
        }
      }
      if (heat > 2 && groove.drums.snare) for (const k of groove.drums.snare) if (Number.isInteger(k) && !(last && k >= bar - 1)) put(from + k, "clap", 0, 0.2, 0.26, 0.15, 0.2);
      if (last && heat > 1) [0, 0.25, 0.5, 0.75].forEach((k, i) => put(from + bar - 1 + k, i < 2 ? "tom" : groove.drums.bombo ? "bombo" : "snare", 0, 0.2, 0.36 + i * 0.07, i / 4 - 0.4, 0.15));
    });
  };
  const part = (name: PartName, bars: readonly Bar[], build: () => void) => { sections.push({ name, from: now, beats: bars.length * bar }); force = FORCE[name]; build(); now += bars.length * bar; };
  const crash = () => put(0, "crash", 0, 2, 0.4, 0.2, 0.3);
  const { lead, answer } = band, short = w.verse.length * bar <= 32;

  // Introducción: el final del estribillo, insinuado.
  const intro = w.chorus.slice(-4);
  part("intro", intro, () => { back(intro, 0, 0); sing(band.sparkle ?? answer, intro, 0, 0.3, -0.2, 0.5, "under"); });
  part("verse", w.verse, () => { back(w.verse, 0, 1); sing(lead, w.verse, 0, 0.62, -0.1, 0.28); });
  const rise = (up = 0) => { if (w.pre) part("pre", w.pre, () => { back(w.pre!, up, 2); sing(lead, w.pre!, up, 0.64, -0.1, 0.28); sing("oohs", w.pre!, up, 0.26, 0.25, 0.45, "under"); }); };
  const chorus = (name: PartName, up: number, loud: number) => part(name, w.chorus, () => {
    crash(); back(w.chorus, up, 3);
    sing(lead, w.chorus, up, 0.66 * loud, -0.12, 0.25);
    // El coro: unos llevan la melodía y otros la segunda voz.
    sing("choir", w.chorus, up, 0.46 * loud, -0.3, 0.45); sing("choir", w.chorus, up, 0.38 * loud, 0.35, 0.45, "under");
    if (name === "last") sing(answer, w.chorus, up, 0.34, 0.2, 0.35);
  });
  rise(); chorus("chorus", 0, 0.94);
  part("verse2", w.verse, () => { back(w.verse, 0, 2); sing(answer, w.verse, 0, 0.6, 0.1, 0.28); sing("oohs", w.verse, 0, 0.24, -0.3, 0.45, "under"); });
  rise(); chorus("chorus", 0, 1);
  if (w.bridge) part("bridge", w.bridge, () => { back(w.bridge!, 0, 1); sing("oohs", w.bridge!, 0, 0.42, -0.2, 0.5); sing(answer === "cello" ? lead : "strings", w.bridge!, 0, 0.3, 0.25, 0.45, "under"); });
  if (short) part("solo", w.verse, () => { back(w.verse, 0, 2); sing(lead, w.verse, 0, 0.62, 0.05, 0.3, "free"); });
  // Último estribillo, un tono más arriba: es donde se canta a todo pulmón.
  chorus("last", 2, 1.06);
  const end = w.chorus.slice(-4);
  part("outro", end, () => {
    back(end.slice(0, -1), 2, 1); sing(answer, end, 2, 0.46, -0.1, 0.45);
    const b = end[end.length - 1], from = (end.length - 1) * bar, home = close(b.chords[b.chords.length - 1], 52);
    [...home, home[0] + 12].forEach((midi, i) => put(from + i * 0.12, band.comp, midi + 2, bar, 0.34, 0.2, 0.4));
    home.slice(0, 3).forEach((midi, i) => put(from, "choir", midi + 14 > 79 ? midi + 2 : midi + 14, bar * 0.95, 0.2, (i - 1) * 0.5, 0.6));
    let low = b.low[b.low.length - 1] + 2; while (low > 43) low -= 12; put(from, band.bass, low, bar, 0.6, 0, 0.1);
  });
  hits.sort((a, b) => a.at - b.at);
  return { id: w.id, title: w.title, beat: w.beat, beats: now, sections, hits, voices: [...new Set(hits.map((h) => h.voice))].filter((v): v is Recorded => !DRUMS.has(v as DrumName)) };
}
export const DRUMS: ReadonlySet<DrumName> = new Set(["kick", "snare", "rim", "hat", "open", "shaker", "clap", "bombo", "tom", "crash"]);

/** Los del folclor ya estaban escritos por pasos: se leen igual y se tocan con instrumentos de verdad. */
const FOLK_BANDS: Record<keyof typeof FOLK_SCORES, Band> = {
  quebrada: { lead: "pan", answer: "flute", comp: "steel", bass: "bass", pad: "strings" },
  cueca: { lead: "accordion", answer: "nylon", comp: "steel", bass: "bass", pad: "strings" },
  tonada: { lead: "nylon", answer: "flute", comp: "steel", bass: "bass", pad: "strings" },
  vals: { lead: "accordion", answer: "flute", comp: "nylon", bass: "bass", pad: "strings" },
  carnaval: { lead: "pan", answer: "trumpet", comp: "steel", bass: "ebass", pad: "strings" },
};
/** El folclor, de pasos a pulsos: dos pasos son uno. */
const folkBars = (o: Folk, tune: Folk["tune"]): Bar[] => tune.map((notes, n) => { const [root, ...up] = o.chords[n]; return { chords: [up.map((m) => m - 12)], low: [root], tune: notes.map(([at, midi, length]) => [at / 2, midi, length / 2] as const) }; });
function fromFolk(id: keyof typeof FOLK_SCORES, title: string, o: Folk): Chart {
  // Dos pasos son un pulso, salvo en los de cuatro por pulso, que se cuentan a la mitad.
  const k = 0.5, bars = (tune: Folk["tune"]) => folkBars(o, tune);
  const beats = (list: readonly number[]) => list.map((at) => at * k);
  // Los de ocho compases son muy cortos: cada parte se canta dos veces.
  const whole = (tune: Folk["tune"]) => { const once = bars(tune); return once.length > 8 ? once : [...once, ...once]; };
  return write({
    id, title, bar: o.bar * k, beat: o.step / k, band: FOLK_BANDS[id], verse: whole(o.tune), chorus: whole(o.chorus),
    groove: { strum: o.strum.map(([at, force]) => [at * k, force] as const), bass: o.bass.map(([at, interval]) => [at * k, interval as 0 | 7 | 12] as const), drums: { bombo: beats(o.drum), rim: beats(o.rim), clap: beats(o.clap), shaker: beats(o.shaker) } },
  });
}
const FOLK_TITLES: Record<keyof typeof FOLK_SCORES, string> = { quebrada: "Neón en la quebrada", cueca: "Pañuelo de neón", tonada: "Tonada del agua libre", vals: "Palafitos en technicolor", carnaval: "Carnaval de barro y brillo" };

/** Letra pequeña para otros conjuntos: una canción del libro, o una del folclor ya por compases. */
export const songOf = (id: string): Song | undefined => BOOK.get(id);
export function FOLK_BOOK(id: string): { title: string; bar: number; bpm: number; bars: Bar[] } | null {
  if (!(id in FOLK_TITLES)) return null;
  const key = id as keyof typeof FOLK_SCORES, o = FOLK_SCORES[key].folk!;
  return { title: FOLK_TITLES[key], bar: o.bar / 2, bpm: 60 / (o.step * 2), bars: folkBars(o, o.tune.slice(0, 8)).concat(folkBars(o, o.chorus.slice(0, 8))) };
}
export const BAND_SONGS: readonly string[] = [...Object.keys(RECIPES), ...Object.keys(FOLK_TITLES)];
const made = new Map<string, Chart>();
/** Arreglo completo de una canción. Se escribe la primera vez que se pide. */
export function chartOf(id: string): Chart {
  const kept = made.get(id);
  if (kept) return kept;
  let chart: Chart;
  if (id in FOLK_TITLES) { const key = id as keyof typeof FOLK_SCORES; chart = fromFolk(key, FOLK_TITLES[key], FOLK_SCORES[key].folk!); }
  else {
    const song = BOOK.get(id), recipe = RECIPES[id];
    if (!song || !recipe) throw new Error(`Canción sin arreglo: ${id}`);
    const bars = barsOf(song), half = bars.length / 2;
    chart = write({ id, title: song.title, bar: song.bar, beat: 60 / (recipe.bpm ?? song.bpm), groove: GROOVES[recipe.groove], band: recipe, verse: bars.slice(0, half), chorus: bars.slice(half), pre: recipe.pre && barsOf(recipe.pre), bridge: recipe.bridge && barsOf(recipe.bridge) });
  }
  made.set(id, chart);
  return chart;
}
/** Lo escrito solo para la banda, compás a compás: lo revisan las pruebas. */
export const BRIDGES = () => Object.entries(RECIPES).flatMap(([id, r]) => [r.bridge, r.pre].filter((x): x is Lines => !!x).map((lines) => ({ id, bar: BOOK.get(id)!.bar, bars: barsOf(lines) }))).concat([{ id: "himno", bar: 4, bars: barsOf(HYMN) }]);
