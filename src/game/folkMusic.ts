import type { Band, ZoneScore } from "./zoneMusic";

/**
 * Folclor con pintura fresca: ritmos de Chile y los Andes tocados con charango,
 * guitarra, quena y acordeón, sobre bajo sintetizado y palmas de disco pop.
 * Son piezas propias. Suenan en rincones concretos de cada mapa (ver `NOOKS`).
 */
type Chord = readonly [root: number, ...notes: number[]];
type Note = readonly [at: number, midi: number, length: number];
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export interface Folk {
  /** Segundos por paso, pasos por compás. */
  step: number; bar: number; mix: number;
  chords: readonly Chord[]; tune: readonly (readonly Note[])[]; chorus: readonly (readonly Note[])[];
  /** Rasgueo: paso y fuerza. Los negativos van hacia arriba. */
  strum: ReadonlyArray<readonly [at: number, force: number]>;
  /** Bajo: paso e intervalo desde la fundamental. */
  bass: ReadonlyArray<readonly [at: number, interval: number]>;
  drum: readonly number[]; rim: readonly number[]; clap: readonly number[]; shaker: readonly number[];
  lead: "quena" | "acordeon" | "guitarra";
}

const LEADS: Record<Folk["lead"], (band: Band, note: number, time: number, long: number) => void> = {
  quena(band, note, time, long) {
    band.tone("sine", hz(note), time, { attack: 0.045, hold: long * 0.7, release: 0.2, gain: 0.105, pan: -0.14, wet: 0.5, vibrato: long > 0.45 });
    band.tone("triangle", hz(note), time, { attack: 0.06, hold: long * 0.6, release: 0.16, gain: 0.024, pan: -0.14, wet: 0.5 });
    band.hit("hat", time, 0.02, -0.14);
  },
  acordeon(band, note, time, long) {
    band.tone("sawtooth", hz(note), time, { attack: 0.035, hold: long * 0.75, release: 0.12, gain: 0.034, pan: -0.2, wet: 0.35, cutoff: 2600, spread: 9 });
    band.tone("sawtooth", hz(note - 12), time, { attack: 0.04, hold: long * 0.7, release: 0.12, gain: 0.014, pan: 0.1, wet: 0.35, cutoff: 1500, spread: 7 });
  },
  guitarra(band, note, time, long) {
    band.tone("triangle", hz(note), time, { attack: 0.004, hold: long * 0.3, release: 0.6, gain: 0.085, pan: -0.22, wet: 0.4, spread: 3 });
    // En terceras, como cantan dos hermanas.
    band.tone("triangle", hz(note - 12), time + 0.012, { attack: 0.004, hold: long * 0.2, release: 0.5, gain: 0.03, pan: 0.2, wet: 0.4 });
  },
};

/** Cuatro vueltas: guitarra sola, melodía, estribillo y todo junto con el sintetizador. */
function folk(o: Folk): ZoneScore & { folk: Folk } {
  const bars = o.chords.length;
  return {
    folk: o, step: o.step, mix: o.mix, cutoff: 7000, loop: bars * 4 * o.bar,
    play(band, step, time) {
      const beat = step % o.bar, n = Math.floor(step / o.bar), bar = n % bars, part = Math.floor(n / bars);
      const [root, ...notes] = o.chords[bar];
      const full = part >= 2;
      for (const [at, force] of o.strum) {
        if (at !== beat) continue;
        const strings = force > 0 ? notes : [...notes].reverse(), loud = Math.abs(force);
        strings.forEach((note, i) => band.tone("triangle", hz(note), time + i * 0.011, { attack: 0.003, hold: 0, release: force > 0 ? 0.46 : 0.24, gain: 0.05 * loud, pan: 0.3 - i * 0.06, wet: 0.22, spread: 5 }));
      }
      for (const [at, interval] of o.bass) if (at === beat) {
        band.tone("triangle", hz(root + interval), time, { attack: 0.007, hold: 0.07, release: 0.26, gain: 0.13, pan: 0, wet: 0.06 });
        if (full) band.tone("sawtooth", hz(root + interval), time, { attack: 0.008, hold: 0.06, release: 0.18, gain: 0.04, pan: 0, wet: 0.05, cutoff: 780, spread: 6 });
      }
      // El color pop: un arpegio de sintetizador que solo se enciende en la segunda mitad.
      if (full) band.tone("sawtooth", hz(notes[(step * 2 + bar) % notes.length] + 12), time, { attack: 0.004, hold: 0.01, release: 0.13, gain: 0.013, pan: beat % 2 ? 0.6 : -0.6, wet: 0.5, cutoff: 2900 });
      if (full && beat === 0) notes.slice(0, 3).forEach((note, i) => band.tone("sawtooth", hz(note), time, { attack: 0.3, hold: o.step * o.bar * 0.5, release: 0.5, gain: 0.011, pan: (i - 1) * 0.5, wet: 0.7, cutoff: 1300, spread: 8 }));
      if (part) for (const [at, note, length] of (part === 2 ? o.chorus : o.tune)[bar]) if (at === beat) LEADS[o.lead](band, note, time, length * o.step);
      if (band.calm) return;
      if (o.drum.includes(beat)) { band.tone("sine", beat ? 88 : 98, time, { attack: 0.004, hold: 0.03, release: 0.32, gain: beat ? 0.16 : 0.24, pan: 0, wet: 0.2, slide: 0.5 }); if (full) band.hit("kick", time, 0.26, 0); }
      if (o.rim.includes(beat)) band.tone("triangle", 205, time, { attack: 0.002, hold: 0, release: 0.06, gain: 0.04, pan: -0.2, wet: 0.2, slide: 0.8 });
      if (full && o.clap.includes(beat)) for (const late of [0, 0.014]) band.hit("snare", time + late, 0.08, 0.2);
      if (part && o.shaker.includes(beat)) band.hit("hat", time, 0.055, 0.4);
    },
  };
}

const Am: Chord = [45, 57, 64, 69, 72], C: Chord = [48, 60, 64, 67, 72], G: Chord = [43, 59, 62, 67, 71], F: Chord = [41, 60, 65, 69, 72];
const Em: Chord = [40, 59, 64, 67, 71], D: Chord = [38, 57, 62, 66, 69], A: Chord = [45, 57, 61, 64, 69], E: Chord = [40, 56, 59, 64, 68], Bm: Chord = [47, 59, 62, 66, 71];

/** «Neón en la quebrada»: huayno en pentatónica, con galope de charango. */
const quebrada = folk({
  step: 60 / 104 / 4, bar: 8, mix: 0.76, lead: "quena",
  chords: [Am, C, G, Am, F, C, Em, Am],
  tune: [[[0, 69, 1], [1, 72, 1], [2, 74, 2], [4, 76, 4]], [[0, 79, 2], [2, 76, 2], [4, 74, 1], [5, 72, 1], [6, 74, 2]], [[0, 74, 1], [1, 76, 1], [2, 79, 2], [4, 74, 4]], [[0, 72, 2], [2, 69, 6]], [[0, 81, 3], [3, 79, 1], [4, 76, 4]], [[0, 79, 2], [2, 76, 2], [4, 72, 4]], [[0, 74, 1], [1, 76, 1], [2, 74, 2], [4, 71, 2], [6, 67, 2]], [[0, 69, 6]]],
  chorus: [[[0, 81, 2], [2, 84, 2], [4, 81, 4]], [[0, 79, 2], [2, 81, 1], [3, 79, 1], [4, 76, 4]], [[0, 79, 2], [2, 83, 2], [4, 79, 4]], [[0, 76, 2], [2, 74, 1], [3, 72, 1], [4, 69, 4]], [[0, 77, 2], [2, 81, 2], [4, 84, 4]], [[0, 83, 1], [1, 81, 1], [2, 79, 2], [4, 76, 4]], [[0, 74, 2], [2, 76, 2], [4, 79, 1], [5, 76, 1], [6, 74, 2]], [[0, 69, 6]]],
  strum: [[0, 1], [2, 0.6], [3, -0.5], [4, 0.85], [6, 0.6], [7, -0.5]], bass: [[0, 0], [4, 7]], drum: [0, 4], rim: [3, 6], clap: [4], shaker: [2, 6],
});
/** «Pañuelo de neón»: cueca, seis corcheas que a ratos son dos y a ratos son tres. */
const cueca = folk({
  step: 60 / 216, bar: 6, mix: 0.76, lead: "acordeon",
  chords: [D, D, A, A, A, A, D, D, G, D, A, D, G, D, A, D],
  tune: [[[0, 74, 1], [1, 78, 1], [2, 81, 2], [4, 78, 2]], [[0, 79, 1], [1, 78, 1], [2, 76, 1], [3, 74, 3]], [[0, 73, 1], [1, 76, 1], [2, 79, 2], [4, 76, 2]], [[0, 78, 1], [1, 76, 1], [2, 74, 1], [3, 73, 3]], [[0, 73, 1], [1, 76, 1], [2, 79, 2], [4, 81, 2]], [[0, 79, 2], [2, 76, 2], [4, 73, 2]], [[0, 76, 1], [1, 74, 1], [2, 73, 1], [3, 74, 3]], [[3, 69, 1], [4, 71, 1], [5, 73, 1]],
    [[0, 83, 2], [2, 79, 2], [4, 74, 2]], [[0, 81, 3], [3, 78, 3]], [[0, 76, 1], [1, 79, 1], [2, 78, 1], [3, 76, 3]], [[0, 78, 2], [2, 74, 4]], [[0, 83, 2], [2, 79, 2], [4, 83, 2]], [[0, 81, 3], [3, 78, 1], [4, 76, 1], [5, 74, 1]], [[0, 73, 1], [1, 74, 1], [2, 76, 1], [3, 73, 3]], [[0, 74, 5]]],
  chorus: [[[0, 81, 3], [3, 78, 3]], [[0, 81, 1], [1, 83, 1], [2, 81, 1], [3, 78, 3]], [[0, 79, 3], [3, 76, 3]], [[0, 79, 1], [1, 81, 1], [2, 79, 1], [3, 76, 3]], [[0, 76, 2], [2, 79, 2], [4, 81, 2]], [[0, 79, 2], [2, 78, 2], [4, 76, 2]], [[0, 78, 3], [3, 74, 3]], [[0, 74, 5]],
    [[0, 79, 2], [2, 83, 2], [4, 79, 2]], [[0, 78, 2], [2, 81, 2], [4, 78, 2]], [[0, 76, 2], [2, 79, 2], [4, 76, 2]], [[0, 74, 3], [3, 78, 3]], [[0, 79, 2], [2, 83, 2], [4, 79, 2]], [[0, 78, 2], [2, 81, 2], [4, 78, 2]], [[0, 76, 1], [1, 78, 1], [2, 76, 1], [3, 73, 3]], [[0, 74, 5]]],
  strum: [[0, 1], [2, 0.5], [3, 0.8], [4, -0.5], [5, 0.5]], bass: [[0, 0], [2, 7], [4, 12]], drum: [0, 3], rim: [2, 5], clap: [2, 4], shaker: [1, 3, 5],
});
/** «Tonada del agua libre»: guitarra traspuesta, despacio, con brillo de ciudad. */
const tonada = folk({
  step: 60 / 168, bar: 6, mix: 0.74, lead: "guitarra",
  chords: [Em, Em, Am, Em, C, G, Bm, Em, Am, Em, D, G, C, Am, Bm, Em],
  tune: [[[0, 71, 1], [1, 76, 1], [2, 78, 1], [3, 79, 3]], [[0, 78, 1], [1, 76, 1], [2, 74, 1], [3, 76, 3]], [[0, 76, 1], [1, 81, 1], [2, 79, 1], [3, 76, 3]], [[0, 71, 5]], [[0, 72, 1], [1, 76, 1], [2, 79, 1], [3, 84, 3]], [[0, 83, 2], [2, 79, 1], [3, 74, 3]], [[0, 74, 1], [1, 78, 1], [2, 76, 1], [3, 74, 3]], [[0, 76, 5]],
    [[0, 81, 2], [2, 79, 1], [3, 76, 3]], [[0, 79, 2], [2, 78, 1], [3, 76, 3]], [[0, 78, 2], [2, 76, 1], [3, 74, 3]], [[0, 71, 5]], [[0, 76, 2], [2, 79, 1], [3, 76, 3]], [[0, 76, 1], [1, 72, 1], [2, 69, 1], [3, 72, 3]], [[0, 71, 1], [1, 74, 1], [2, 78, 1], [3, 74, 3]], [[0, 76, 5]]],
  chorus: [[[0, 83, 3], [3, 79, 3]], [[0, 83, 1], [1, 81, 1], [2, 79, 1], [3, 76, 3]], [[0, 84, 3], [3, 81, 3]], [[0, 79, 5]], [[0, 79, 3], [3, 84, 3]], [[0, 83, 3], [3, 79, 3]], [[0, 78, 2], [2, 79, 1], [3, 78, 3]], [[0, 76, 5]],
    [[0, 81, 1], [1, 84, 1], [2, 81, 1], [3, 76, 3]], [[0, 79, 1], [1, 83, 1], [2, 79, 1], [3, 76, 3]], [[0, 78, 1], [1, 81, 1], [2, 78, 1], [3, 74, 3]], [[0, 74, 1], [1, 79, 1], [2, 83, 1], [3, 79, 3]], [[0, 79, 2], [2, 76, 1], [3, 72, 3]], [[0, 76, 2], [2, 72, 1], [3, 69, 3]], [[0, 74, 1], [1, 78, 1], [2, 74, 1], [3, 71, 3]], [[0, 76, 5]]],
  strum: [[1, 0.5], [2, -0.4], [3, 0.8], [4, 0.45], [5, -0.4]], bass: [[0, 0], [3, 7]], drum: [0], rim: [], clap: [3], shaker: [2, 5],
});
/** «Palafitos en technicolor»: vals chilote de acordeón, con lluvia y luces de feria. */
const vals = folk({
  step: 60 / 300, bar: 6, mix: 0.74, lead: "acordeon",
  chords: [G, G, D, D, D, D, G, G, C, G, D, G, C, G, D, G],
  tune: [[[0, 74, 2], [2, 79, 2], [4, 83, 2]], [[0, 81, 2], [2, 79, 4]], [[0, 78, 2], [2, 81, 2], [4, 84, 2]], [[0, 83, 2], [2, 81, 4]], [[0, 81, 2], [2, 78, 2], [4, 74, 2]], [[0, 76, 2], [2, 78, 2], [4, 81, 2]], [[0, 79, 4], [4, 78, 2]], [[0, 79, 5]],
    [[0, 76, 2], [2, 79, 2], [4, 84, 2]], [[0, 83, 4], [4, 79, 2]], [[0, 81, 2], [2, 78, 2], [4, 81, 2]], [[0, 83, 5]], [[0, 84, 2], [2, 79, 2], [4, 76, 2]], [[0, 83, 2], [2, 79, 2], [4, 74, 2]], [[0, 76, 2], [2, 78, 2], [4, 74, 2]], [[0, 79, 5]]],
  chorus: [[[0, 83, 4], [4, 81, 1], [5, 83, 1]], [[0, 79, 2], [2, 74, 4]], [[0, 81, 4], [4, 79, 1], [5, 81, 1]], [[0, 78, 2], [2, 74, 4]], [[0, 84, 2], [2, 81, 2], [4, 78, 2]], [[0, 81, 2], [2, 78, 2], [4, 76, 2]], [[0, 74, 2], [2, 79, 4]], [[0, 83, 5]],
    [[0, 84, 4], [4, 83, 1], [5, 84, 1]], [[0, 83, 2], [2, 79, 4]], [[0, 81, 4], [4, 79, 1], [5, 78, 1]], [[0, 79, 2], [2, 83, 4]], [[0, 84, 2], [2, 83, 2], [4, 81, 2]], [[0, 83, 2], [2, 81, 2], [4, 79, 2]], [[0, 78, 2], [2, 76, 2], [4, 78, 2]], [[0, 79, 5]]],
  strum: [[2, 0.8], [4, 0.65]], bass: [[0, 0]], drum: [0], rim: [2, 4], clap: [4], shaker: [0, 2, 3, 4],
});
/** «Carnaval de barro y brillo»: carnavalito rápido, con zampoña y palmas. */
const carnaval = folk({
  step: 60 / 112 / 4, bar: 8, mix: 0.76, lead: "quena",
  chords: [Em, G, D, Em, C, G, D, E],
  tune: [[[0, 76, 2], [2, 79, 1], [3, 76, 1], [4, 83, 4]], [[0, 83, 1], [1, 81, 1], [2, 79, 2], [4, 74, 4]], [[0, 78, 2], [2, 81, 1], [3, 78, 1], [4, 74, 4]], [[0, 76, 6]], [[0, 79, 2], [2, 76, 1], [3, 79, 1], [4, 84, 4]], [[0, 83, 2], [2, 79, 2], [4, 74, 4]], [[0, 81, 1], [1, 79, 1], [2, 78, 2], [4, 74, 2], [6, 78, 2]], [[0, 76, 6]]],
  chorus: [[[0, 83, 2], [2, 83, 2], [4, 79, 1], [5, 81, 1], [6, 83, 2]], [[0, 79, 2], [2, 79, 2], [4, 74, 4]], [[0, 81, 2], [2, 81, 2], [4, 78, 1], [5, 79, 1], [6, 81, 2]], [[0, 79, 2], [2, 78, 2], [4, 76, 4]], [[0, 84, 2], [2, 83, 2], [4, 79, 4]], [[0, 83, 2], [2, 81, 2], [4, 79, 4]], [[0, 78, 1], [1, 79, 1], [2, 81, 2], [4, 78, 2], [6, 74, 2]], [[0, 76, 6]]],
  strum: [[0, 1], [1, -0.35], [2, 0.6], [4, 0.9], [5, -0.35], [6, 0.6]], bass: [[0, 0], [2, 7], [4, 0], [6, 12]], drum: [0, 2, 4], rim: [6, 7], clap: [2, 6], shaker: [0, 2, 4, 6],
});
export const FOLK_SCORES = { quebrada, cueca, tonada, vals, carnaval };
export type FolkTheme = keyof typeof FOLK_SCORES;

/** Dónde suena cada una: el lugar con nombre del mapa y su alcance en metros. */
export const NOOKS: Record<string, ReadonlyArray<readonly [place: string, radius: number, theme: FolkTheme]>> = {
  forest: [["Viñedo", 11, "tonada"], ["Laguna", 12, "quebrada"]],
  centro: [["Plaza de los Juegos", 11, "cueca"], ["Plaza de la Lectura", 11, "tonada"], ["Parque del Canal", 9, "carnaval"]],
  gasolinera: [["Villa Retén", 12, "cueca"], ["Loma del Viento", 11, "quebrada"]],
  cocina: [["Mercado", 11, "cueca"], ["La Caleta", 11, "vals"], ["Monte de las Castañas", 11, "tonada"]],
  laboratorio: [["Gran Madriguera", 11, "carnaval"], ["Laguna Clara", 10, "tonada"]],
  servidores: [["Colonia Antena", 12, "carnaval"], ["Observatorio", 11, "quebrada"]],
  fundidora: [["Barrio Yunque", 12, "cueca"], ["Lomas de Cobre", 12, "quebrada"]],
  represa: [["Prado Nuevo", 14, "carnaval"], ["Orilla de las Taguas", 12, "tonada"], ["Refugio", 12, "quebrada"], ["Parque Eólico", 11, "quebrada"]],
  reserva: [["Los Mil Años", 13, "quebrada"], ["Claro de los Piñones", 11, "tonada"], ["Laguna Espejo", 11, "carnaval"]],
  playa: [["Caleta", 11, "vals"], ["Dunas", 11, "tonada"]],
};
type Place = { name: string; x: number; z: number };
/** Tema del rincón en que se está, o null. Se sale con margen: la música no baila en el borde. */
export function nookAt(zone: string, places: ReadonlyArray<Place>, at: { x: number; z: number }, now: FolkTheme | null): FolkTheme | null {
  for (const [name, radius, theme] of NOOKS[zone] ?? []) {
    const spot = places.find((p) => p.name === name);
    if (spot && Math.hypot(spot.x - at.x, spot.z - at.z) < radius + (now === theme ? 4 : 0)) return theme;
  }
  return null;
}
