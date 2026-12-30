import { barsOf, close, dice, FOLK_BOOK, second, songOf, type Bar, type Chart, type Hit, type PartName, type Section, type Voice } from "./bandSongs";
import { CALM_SONGS } from "./calmSongs";
import { TOWN_SONGS } from "./townSongs";
import { NEW_TOWN_SONGS } from "./newTownSongs";
import { SONG_BRIDGES } from "./bridges";
import type { Recorded } from "./samples";
import type { Song } from "./songs";

/**
 * El conjunto de la casa: cinco personas en una sala, no una orquesta. Toca lo
 * tranquilo: el bosque, las casas y la portada. En los barrios toca `townBand.ts`.
 *
 * 1. Las cuatro patitas: cuatro notas (quinta, tónica, segunda, quinta) que
 *    asoman en la entrada y despiden cada pieza, en vibráfono.
 * 2. Guitarra punteada que no para, piano que canta, bajo y escobillas suaves.
 * 3. En el estribillo entra el ritmo y el vibráfono canta una segunda voz.
 * 4. Una sola voz invitada por canción (casi siempre la flauta) hace la vuelta.
 * 5. Nadie grita: ni cuerdas de orquesta, ni metales, ni platillos.
 */
/** Las cuatro patitas, en semitonos desde la tónica, y cuándo cae cada una. */
export const PAWS = [[0, 7], [0.5, 12], [1, 14], [1.75, 19]] as const;
/** La misma banda con otro ánimo: al paso, puertas adentro o con fuego cerca. */
export type Manner = "paseo" | "casa" | "foco";
interface Mood { slow: number; top: number; /** Fuerza del ritmo. */ drums: number; comp: Recorded; guest: Recorded; low: boolean }
const MOODS: Record<Manner, Mood> = {
  paseo: { slow: 0.94, top: 96, drums: 0.7, comp: "nylon", guest: "flute", low: true },
  casa: { slow: 0.84, top: 82, drums: 0, comp: "nylon", guest: "vibes", low: false },
  foco: { slow: 1, top: 112, drums: 1.5, comp: "nylon", guest: "epiano", low: true },
};
/** Voz invitada de algunas canciones. La zampoña y el acordeón, apenas un toque. */
const GUEST: Record<string, Recorded> = { araucaria: "pan", puelche: "pan", vals: "accordion", marea: "accordion", lucecitas: "epiano", medianoche: "epiano", vagon: "epiano", hojas: "epiano", nave: "epiano" };
/** Las que al piano van a paso de baile, aquí se sosiegan. */
const REST: Record<string, number> = { sofrito: 0.78, conejos: 0.74, engranajes: 0.62, arpillera: 0.82, sendero: 0.76, vals: 0.7, palafito: 0.72, cisnes: 0.86, primavera: 0.8 };
/** Registro cómodo de cada voz. */
const RANGE: Partial<Record<Recorded, readonly [number, number]>> = { cello: [43, 74], pan: [60, 88], flute: [62, 92], vibes: [58, 90], accordion: [55, 86], nylon: [45, 84], epiano: [48, 88] };
const shift = (voice: Recorded, bars: readonly Bar[]) => {
  const all = [72, ...bars.flatMap((b) => b.tune.map(([, m]) => m))], [low, high] = RANGE[voice] ?? [40, 96];
  return Math.max(...all) > high ? -12 : Math.min(...all) < low ? 12 : 0;
};

/** La canción por compases, venga del cancionero o del folclor. */
export function scoreBook(id: string): { title: string; bar: number; bpm: number; bars: Bar[]; /** Puente propio, si lo tiene. */ bridge: Bar[] } {
  const folk = FOLK_BOOK(id), found: Song | undefined = [...CALM_SONGS, ...TOWN_SONGS, ...NEW_TOWN_SONGS].find((s) => s.id === id) ?? (folk ? undefined : songOf(id));
  if (!folk && !found) throw new Error(`Canción sin conjunto: ${id}`);
  const raw = folk ? folk.bars : barsOf(found!);
  // La anacrusa no trae acorde: se apoya en el del compás siguiente.
  const all = raw.map((b, n) => { const from = b.chords[0].length ? b : raw.slice(n).find((o) => o.chords[0].length) ?? raw.find((o) => o.chords[0].length)!; return from === b ? b : { ...b, chords: from.chords, low: from.low }; }), bar = folk ? folk.bar : found!.bar;
  const own = SONG_BRIDGES[id], bridge = own && found ? barsOf({ ...found, chords: own[0].split(" "), melody: own.slice(1) }) : [];
  return { title: folk?.title ?? found!.title, bar, bpm: folk ? folk.bpm : found!.bpm, bars: all, bridge };
}
/** Quién la firma y qué cuenta. Lo del folclor inventado también es de la casa. */
export function songCard(id: string): { by: string; mood: string } {
  const found = [...CALM_SONGS, ...TOWN_SONGS, ...NEW_TOWN_SONGS].find((s) => s.id === id) ?? songOf(id);
  return { by: found?.by ?? "Patitas al Rescate", mood: found?.mood ?? "Folclor inventado para el juego." };
}
/** Una vuelta más, con adornos: las notas largas se parten y la segunda mitad trepa por el acorde. */
export function varied(bars: readonly Bar[]): Bar[] {
  return bars.map((b, n) => n % 4 === 3 ? b : { ...b, tune: b.tune.flatMap(([at, midi, length]) => {
    if (length !== 1 || at % 2 !== 1) return [[at, midi, length] as const];
    const span = b.chords.length, chord = b.chords[Math.min(span - 1, Math.floor(at / 4 * span))];
    let up = midi + 3; while (up < midi + 9 && !chord.some((c) => (up - c) % 12 === 0)) up++;
    return [[at, midi, 0.5] as const, [at + 0.5, up, 0.5] as const];
  }) });
}
export function calmChart(id: string, manner: Manner): Chart {
  const { title, bar, bpm, bars: all, bridge } = scoreBook(id), half = Math.floor(all.length / 2);
  const verse = all.slice(0, half), chorus = all.slice(half);
  const mood = MOODS[manner], guest = manner === "paseo" ? GUEST[id] ?? mood.guest : mood.guest;
  // Nunca más rápido que un paseo.
  const beat = 60 / Math.min(bpm * mood.slow * (REST[id] ?? 1), mood.top);
  const hits: Hit[] = [], sections: Section[] = [];
  let now = 0;
  const put = (at: number, voice: Voice, midi: number, length: number, loud: number, pan = 0, wet = 0.35) => {
    const n = hits.length;
    hits.push({ at: Math.max(0, now + at + (dice(n) - 0.5) * 0.03), length, midi, voice, loud: loud * (0.9 + dice(n * 3 + 1) * 0.18), pan, wet });
  };
  /** La melodía respira: crece hacia el centro de cada frase y se apaga al cerrarla. */
  const sing = (voice: Recorded, bars: readonly Bar[], loud: number, pan: number, way: "plain" | "under" = "plain") => {
    const move = shift(voice, bars);
    bars.forEach((b, n) => b.tune.forEach(([at, midi, length]) => {
      const arch = 0.8 + 0.25 * Math.sin(Math.PI * ((n % 4) + at / bar) / 4), chord = b.chords[Math.min(b.chords.length - 1, Math.floor(at / bar * b.chords.length))];
      if (way === "under") { if (length >= 1.5) put(n * bar + at, voice, second(midi, chord) + move, length * 1.05, loud * arch, pan, 0.5); return; }
      put(n * bar + at, voice, midi + move, length * (voice === "piano" ? 1.25 : 1), loud * arch, pan, 0.38);
    }));
  };
  /** Arpegio que sube y vuelve, como agua. `step`, cada cuánto cae una nota. */
  const ripple = (bars: readonly Bar[], loud: number, step: number, rest = false, voice: Recorded = mood.comp) => bars.forEach((b, n) => {
    for (let k = 0, i = 0; k < bar - 1e-6; k += step, i++) {
      const c = close(b.chords[Math.min(b.chords.length - 1, Math.floor(k / bar * b.chords.length))], 48), way = [c[0], c[1], c[2], c[0] + 12, c[1] + 12, c[0] + 12, c[2], c[1]];
      // Al cerrar la frase se deja un hueco.
      if (rest && n % 4 === 3 && k >= bar / 2) break;
      put(n * bar + k, voice, way[i % 8], step * 2.4, loud * (i ? 0.8 : 1.15), 0.22, 0.4);
    }
  });
  const root = (bars: readonly Bar[], loud: number) => bars.forEach((b, n) => b.low.forEach((note, i) => {
    let low = note; while (low > 43) low -= 12; while (low < 28) low += 12;
    put(n * bar + i * bar / b.low.length, mood.low ? "bass" : mood.comp, mood.low ? low : low + 12, bar / b.low.length, loud, 0, 0.15);
  }));
  const hold = (bars: readonly Bar[], loud: number, voice: Recorded = "epiano") => bars.forEach((b, n) => b.chords.forEach((c, i) => close(c, 55).slice(0, 3).forEach((midi, v) => put(n * bar + i * bar / b.chords.length, voice, midi, bar / b.chords.length * 1.1, loud, (v - 1) * 0.5, 0.55))));
  const part = (name: PartName, bars: readonly Bar[], build: () => void) => { sections.push({ name, from: now, beats: bars.length * bar }); build(); now += bars.length * bar; };
  const tonic = (chorus[chorus.length - 1] ?? verse[0]).low[0] % 12;
  const paws = (at: number, loud: number) => PAWS.forEach(([k, up]) => put(at + k, "vibes", 60 + (tonic > 6 ? tonic - 12 : tonic) + up, 2.4, loud, 0.3, 0.7));
  const tight = bar === 3 || manner === "casa" ? 1 : 0.5, fire = manner === "foco";
  /** Escobillas: pie suave, aro en el contratiempo y semillas entre medio. */
  const pulse = (bars: readonly Bar[], loud: number) => { if (mood.drums) for (let n = 0; n < bars.length; n++) {
    const v = loud * mood.drums, at = n * bar;
    put(at, "kick", 0, 0.2, v, 0, 0.12);
    if (bar === 4) put(at + (n % 2 ? 2.5 : 2), "kick", 0, 0.2, v * 0.75, 0, 0.12);
    for (const k of bar === 3 ? [1, 2] : [1, 3]) put(at + k, "rim", 0, 0.1, v * 0.55, 0.12, 0.3);
    for (let k = fire ? 0 : 0.5; k < bar; k += fire ? 0.5 : 1) put(at + k, "shaker", 0, 0.1, v * (k % 1 ? 0.7 : 0.45), -0.3, 0.12);
  } };
  const intro = verse.slice(0, 4);
  part("intro", intro, () => { ripple(intro, 0.3, tight, true); if (fire) pulse(intro, 0.26); paws(2 * bar + (bar === 3 ? 0 : 1), 0.24); });
  part("verse", verse, () => { ripple(verse, 0.24, tight, true); root(verse, fire ? 0.44 : 0.34); sing("piano", verse, 0.56, -0.08); pulse(verse, fire ? 0.32 : 0.12); });
  part("chorus", chorus, () => { ripple(chorus, 0.25, tight); root(chorus, 0.46); hold(chorus, 0.1); sing("piano", chorus, 0.6, -0.08); sing("vibes", chorus, 0.17, 0.3, "under"); pulse(chorus, 0.32); });
  part("verse2", verse, () => { ripple(verse, 0.24, tight); root(verse, 0.42); hold(verse, 0.09, "piano"); sing(guest, verse, guest === "accordion" ? 0.3 : 0.42, 0.12); pulse(verse, 0.24); });
  // Un claro antes del final: la guitarra canta sola y luego vuelve todo el mundo.
  if (bridge.length) part("bridge", bridge, () => { ripple(bridge, 0.24, tight, true); root(bridge, 0.4); hold(bridge, 0.1); sing("nylon", bridge, 0.5, 0); pulse(bridge, 0.16); });
  else if (half <= 8) part("bridge", verse.slice(-4), () => { const four = verse.slice(-4); hold(four, 0.16); sing("nylon", four, 0.5, 0); root(four, 0.26); });
  // Pregunta el piano y contesta la voz invitada, dos compases cada uno.
  if (half <= 8) part("solo", verse, () => { const turn = varied(verse); ripple(verse, 0.23, tight, true); root(verse, 0.42); pulse(verse, 0.26); for (let n = 0; n < half; n += 2) sing(n % 4 ? guest : "piano", turn.map((b, k) => k === n || k === n + 1 ? b : { ...b, tune: [] }), n % 4 ? guest === "accordion" ? 0.3 : 0.42 : 0.54, n % 4 ? 0.14 : -0.08); });
  part("last", chorus, () => {
    ripple(chorus, 0.26, tight); root(chorus, 0.5); hold(chorus, 0.13); sing("piano", chorus, 0.62, -0.12); sing(guest, chorus, 0.2, 0.28, "under"); pulse(chorus, 0.38);
  });
  part("outro", intro, () => {
    // Se despide con el principio, cada vez más despacio, y se queda en casa.
    const end = verse.slice(0, 2), first = verse[0], home = close(first.chords[0], 48);
    ripple(end, 0.2, 1); sing("piano", end, 0.4, -0.08);
    [...home, home[0] + 12, home[1] + 12].forEach((midi, i) => put(2 * bar + i * 0.3, mood.comp, midi, bar * 1.8 - i * 0.3, 0.28, 0.15, 0.6));
    paws(3 * bar - 0.5, 0.2);
    let low = home[0]; while (low > 43) low -= 12; put(2 * bar, mood.low ? "bass" : mood.comp, mood.low ? low : low + 12, bar * 1.8, 0.4, 0, 0.3);
  });
  hits.sort((a, b) => a.at - b.at);
  const beats = now, drums = new Set<Voice>(["shaker", "kick", "rim"]);
  return { id: `${id}~${manner}`, title, beat, beats, sections, hits, voices: [...new Set(hits.map((h) => h.voice))].filter((v): v is Recorded => !drums.has(v)) };
}
