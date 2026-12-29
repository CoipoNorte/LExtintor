import { barsOf, close, dice, FOLK_BOOK, second, songOf, type Bar, type Chart, type Hit, type PartName, type Section, type Voice } from "./bandSongs";
import { CALM_SONGS } from "./calmSongs";
import type { Recorded } from "./samples";
import type { Song } from "./songs";

/**
 * El conjunto de la casa: cinco personas en una sala, no una orquesta. Toda la
 * música de fondo la toca este grupo y así suena siempre a los mismos autores.
 *
 * 1. Las cuatro patitas: cuatro notas (quinta, tónica, segunda, quinta) que
 *    asoman en la entrada y despiden cada pieza, en vibráfono.
 * 2. Guitarra punteada que no para, piano que canta, bajo y escobillas suaves.
 * 3. En el estribillo entra el ritmo y el vibráfono canta una segunda voz.
 * 4. Una sola voz invitada por canción (casi siempre la flauta) hace la vuelta.
 * 5. Nadie grita: ni cuerdas de orquesta, ni metales, ni platillos. Solo en el Basural
 *    sopla un metal grave, viejo y desafinado: ahí lo bonito también está gastado.
 */
/** Las cuatro patitas, en semitonos desde la tónica, y cuándo cae cada una. */
export const PAWS = [[0, 7], [0.5, 12], [1, 14], [1.75, 19]] as const;
/** La misma banda con otro ánimo: al paso, en la plaza, puertas adentro, con pena o con fuego cerca. */
export type Manner = "paseo" | "plaza" | "casa" | "drama" | "foco" | "escombro";
interface Mood { slow: number; top: number; /** Fuerza del ritmo. */ drums: number; comp: Recorded; guest: Recorded; low: boolean }
const MOODS: Record<Manner, Mood> = {
  paseo: { slow: 0.94, top: 96, drums: 0.7, comp: "nylon", guest: "flute", low: true },
  plaza: { slow: 1, top: 102, drums: 1, comp: "nylon", guest: "flute", low: true },
  casa: { slow: 0.84, top: 82, drums: 0, comp: "nylon", guest: "vibes", low: false },
  drama: { slow: 1, top: 92, drums: 0.8, comp: "epiano", guest: "nylon", low: true },
  escombro: { slow: 1, top: 60, drums: 0.7, comp: "epiano", guest: "trumpet", low: true },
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

export function calmChart(id: string, manner: Manner): Chart {
  const folk = FOLK_BOOK(id), found: Song | undefined = CALM_SONGS.find((s) => s.id === id) ?? (folk ? undefined : songOf(id));
  if (!folk && !found) throw new Error(`Canción sin conjunto: ${id}`);
  const raw = folk ? folk.bars : barsOf(found!);
  // La anacrusa no trae acorde: se apoya en el del compás siguiente.
  const all = raw.map((b, n) => { const from = b.chords[0].length ? b : raw.slice(n).find((o) => o.chords[0].length) ?? raw.find((o) => o.chords[0].length)!; return from === b ? b : { ...b, chords: from.chords, low: from.low }; }), bar = folk ? folk.bar : found!.bar, half = Math.floor(all.length / 2);
  const verse = all.slice(0, half), chorus = all.slice(half);
  const mood = MOODS[manner], guest = manner === "paseo" || manner === "plaza" ? GUEST[id] ?? mood.guest : mood.guest;
  // Nunca más rápido que un paseo.
  const beat = 60 / Math.min((folk ? folk.bpm : found!.bpm) * mood.slow * (REST[id] ?? 1), mood.top);
  const hits: Hit[] = [], sections: Section[] = [];
  let now = 0;
  const put = (at: number, voice: Voice, midi: number, length: number, loud: number, pan = 0, wet = 0.35) => {
    const n = hits.length;
    // Cada soplido cae un poco al lado de la nota, y nunca al mismo lado.
    if (voice === "trumpet") midi += (dice(n * 7 + 3) - 0.5) * 0.7;
    hits.push({ at: Math.max(0, now + at + (dice(n) - 0.5) * 0.03), length, midi, voice, loud: loud * (0.9 + dice(n * 3 + 1) * 0.18), pan, wet });
  };
  /** La melodía respira: crece hacia el centro de cada frase y se apaga al cerrarla. */
  const sing = (voice: Recorded, bars: readonly Bar[], loud: number, pan: number, way: "plain" | "under" = "plain", up = 0) => {
    const move = shift(voice, bars) + up;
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
  const tonic = (id === "cima" ? verse[0] : chorus[chorus.length - 1] ?? verse[0]).low[0] % 12;
  const paws = (at: number, loud: number) => PAWS.forEach(([k, up]) => put(at + k, "vibes", 60 + (tonic > 6 ? tonic - 12 : tonic) + up, 2.4, loud, 0.3, 0.7));
  const tight = bar === 3 || manner === "casa" ? 1 : 0.5, rust = manner === "escombro", drama = manner === "drama" || rust, fire = manner === "foco";
  /** Escobillas: pie suave, aro en el contratiempo y semillas entre medio. En el Edificio X, un latido. */
  const pulse = (bars: readonly Bar[], loud: number) => { if (mood.drums) for (let n = 0; n < bars.length; n++) {
    const v = loud * mood.drums, at = n * bar;
    if (drama) { put(at, "bombo", 0, 0.3, v, 0, 0.5); put(at + 0.45, "bombo", 0, 0.3, v * 0.6, 0, 0.5); continue; }
    put(at, "kick", 0, 0.2, v, 0, 0.12);
    if (bar === 4) put(at + (n % 2 ? 2.5 : 2), "kick", 0, 0.2, v * 0.75, 0, 0.12);
    for (const k of bar === 3 ? [1, 2] : [1, 3]) put(at + k, "rim", 0, 0.1, v * 0.55, 0.12, 0.3);
    for (let k = fire ? 0 : 0.5; k < bar; k += fire ? 0.5 : 1) put(at + k, "shaker", 0, 0.1, v * (k % 1 ? 0.7 : 0.45), -0.3, 0.12);
  } };
  const intro = verse.slice(0, 4);
  part("intro", intro, () => { ripple(intro, 0.3, tight, true); if (drama || fire) pulse(intro, 0.26); paws(2 * bar + (bar === 3 ? 0 : 1), 0.24); });
  part("verse", verse, () => { ripple(verse, 0.24, tight, true); root(verse, drama || fire ? 0.44 : 0.34); sing(rust ? "trumpet" : "piano", verse, rust ? 0.34 : 0.56, -0.08, "plain", rust ? -12 : 0); pulse(verse, drama || fire ? 0.32 : 0.12); });
  part("chorus", chorus, () => { ripple(chorus, 0.25, tight); root(chorus, 0.46); hold(chorus, 0.1); sing("piano", chorus, 0.6, -0.08); sing("vibes", chorus, 0.17, 0.3, "under"); pulse(chorus, 0.32); });
  part("verse2", verse, () => { ripple(verse, 0.24, tight); root(verse, 0.42); hold(verse, 0.09, "piano"); sing(guest, verse, guest === "accordion" ? 0.3 : rust ? 0.36 : 0.42, 0.12, "plain", rust ? -12 : 0); pulse(verse, 0.24); });
  // Un claro antes del final: la guitarra canta sola y luego vuelve todo el mundo.
  if (half <= 8) part("bridge", verse.slice(-4), () => { const four = verse.slice(-4); hold(four, 0.16); sing("nylon", four, 0.5, 0); root(four, 0.26); });
  part("last", chorus, () => {
    ripple(chorus, 0.26, tight); root(chorus, 0.5); hold(chorus, 0.13); sing("piano", chorus, 0.62, -0.12); sing(guest, chorus, rust ? 0.28 : 0.2, 0.28, "under", rust ? -12 : 0); pulse(chorus, 0.38);
    // Unas voces que tararean bajito: la gente que falta.
    if (drama) hold(chorus, 0.16, "oohs");
  });
  part("outro", intro, () => {
    // Se despide con el principio, cada vez más despacio, y se queda en casa.
    const end = verse.slice(0, 2), first = verse[0], home = close((id === "cima" ? chorus[chorus.length - 1] : first).chords[0], 48);
    ripple(end, 0.2, 1); sing("piano", end, 0.4, -0.08);
    [...home, home[0] + 12, home[1] + 12].forEach((midi, i) => put(2 * bar + i * 0.3, mood.comp, midi, bar * 1.8 - i * 0.3, 0.28, 0.15, 0.6));
    paws(3 * bar - 0.5, 0.2);
    let low = home[0]; while (low > 43) low -= 12; put(2 * bar, mood.low ? "bass" : mood.comp, mood.low ? low : low + 12, bar * 1.8, 0.4, 0, 0.3);
  });
  hits.sort((a, b) => a.at - b.at);
  const beats = now, drums = new Set<Voice>(["bombo", "shaker", "kick", "rim"]);
  return { id: `${id}~${manner}`, title: folk?.title ?? found!.title, beat, beats, sections, hits, voices: [...new Set(hits.map((h) => h.voice))].filter((v): v is Recorded => !drums.has(v)) };
}
