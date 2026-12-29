import { close, dice, second, type Bar, type Chart, type DrumName, type Hit, type PartName, type Section, type Voice } from "./bandSongs";
import { PAWS, scoreBook, varied } from "./calmBand";
import type { Recorded } from "./samples";

/**
 * La banda del barrio. Mismas canciones cortas, pero cada lugar tiene su propio
 * ritmo y sus instrumentos: bossa en el restaurante, cajita de ritmos en el Centro
 * de datos, trombones desafinados en la gerencia. Notas cortas, con aire y con
 * algo de humor: el juego divierte también por el oído.
 */
type Beats = readonly number[];
interface Way { /** Pulsos por minuto, entre estos dos. */ bpm: readonly [number, number]; /** Cuánto se atrasa el contratiempo: 0 recto, 0.17 bien balanceado. */ swing: number;
  lead: Recorded; guest: Recorded; comp: Recorded; bass: "bass" | "ebass";
  /** Golpes del acorde; `run`, en cambio, lo reparte nota a nota. */
  stab: Beats; run?: number; hold: number;
  /** Bajo: [pulso, semitonos sobre la fundamental]. */
  low: ReadonlyArray<readonly [number, number]>;
  drums: Partial<Record<DrumName, Beats>>; force: number;
  /** Lo que dura cada nota cantada: 1 ligada, 0.5 picadita. */
  crisp: number;
  /** Cuánto desafina la trompeta grave, en semitonos. */
  off?: number }
const eighths: Beats = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];
export const STYLES = {
  /** La ciudad: plaza con sol, bossa liviana. */
  plaza: { bpm: [92, 112], swing: 0.06, lead: "piano", guest: "flute", comp: "nylon", bass: "bass", stab: [0, 1.5, 3], hold: 0.7, low: [[0, 0], [1.5, 7], [2, 7], [3.5, 0]], drums: { kick: [0, 2], rim: [1, 2.5], shaker: eighths }, force: 0.8, crisp: 0.85 },
  /** Edificio X, abajo: calmada y juguetona. */
  jugueton: { bpm: [92, 102], swing: 0.16, lead: "marimba", guest: "vibes", comp: "nylon", bass: "bass", stab: [1, 3], hold: 0.3, low: [[0, 0], [2, 7]], drums: { rim: [1, 3], shaker: [0.5, 1.5, 2.5, 3.5] }, force: 0.6, crisp: 0.6 },
  /** En medio: todo es para ayer. */
  apurado: { bpm: [138, 150], swing: 0, lead: "piano", guest: "marimba", comp: "epiano", bass: "ebass", stab: [0.5, 1.5, 2.5, 3.5], hold: 0.22, low: [[0, 0], [1, 7], [2, 0], [3, 7]], drums: { kick: [0, 2], rim: [1, 3], hat: eighths }, force: 0.85, crisp: 0.5 },
  /** Arriba: desfile muy importante, con trombones que no ensayaron. */
  trombones: { bpm: [92, 104], swing: 0.1, lead: "trumpet", guest: "accordion", comp: "piano", bass: "bass", stab: [1, 3], hold: 0.3, low: [[0, 0], [2, 7]], drums: { bombo: [0, 2], rim: [1, 1.5, 3, 3.5] }, force: 0.8, crisp: 0.72, off: 0.8 },
  /** Lo tecnológico: cajita de ritmos y teclas que titilan. */
  digital: { bpm: [106, 120], swing: 0, lead: "epiano", guest: "vibes", comp: "epiano", bass: "ebass", stab: [], run: 0.5, hold: 0.45, low: [[0, 0], [0.5, 0], [1.5, 12], [2, 0], [3, 7]], drums: { kick: [0, 1, 2, 3], rim: [1, 3], hat: [0.5, 1.5, 2.5, 3.5] }, force: 0.75, crisp: 0.65 },
  /** La Gasolinera: guitarra de carretera. */
  ruta: { bpm: [98, 110], swing: 0.15, lead: "steel", guest: "accordion", comp: "nylon", bass: "ebass", stab: [1, 1.5, 3, 3.5], hold: 0.35, low: [[0, 0], [1, 4], [2, 7], [3, 9]], drums: { kick: [0, 2], rim: [1, 3], shaker: eighths }, force: 0.85, crisp: 0.85 },
  /** Restaurante fino: piano, contrabajo que camina y escobillas. */
  fino: { bpm: [96, 116], swing: 0.16, lead: "piano", guest: "vibes", comp: "nylon", bass: "bass", stab: [0, 1.5], hold: 0.9, low: [[0, 0], [1, 4], [2, 7], [3, 9]], drums: { shaker: [0, 1, 1.5, 2, 3, 3.5], rim: [3] }, force: 0.5, crisp: 0.95 },
  /** La Fundidora: martillitos en fila. */
  martillo: { bpm: [108, 122], swing: 0, lead: "marimba", guest: "steel", comp: "steel", bass: "ebass", stab: [0, 1.5, 2.5], hold: 0.35, low: [[0, 0], [1.5, 0], [2, 7], [3, 12]], drums: { kick: [0, 2], rim: [0.5, 1, 2.5, 3, 3.5], shaker: [0, 1, 2, 3] }, force: 0.9, crisp: 0.6 },
  /** Científicos: curiosa, de puntillas. */
  ciencia: { bpm: [104, 114], swing: 0.05, lead: "vibes", guest: "marimba", comp: "marimba", bass: "bass", stab: [0.5, 1.5, 2.5, 3.5], hold: 0.2, low: [[0, 0], [1, 7], [2, 12], [3, 7]], drums: { rim: [1, 3], shaker: [0.5, 2.5] }, force: 0.55, crisp: 0.5 },
  /** La Playa: tamborcito, guitarra chica y sol. */
  verano: { bpm: [106, 118], swing: 0.03, lead: "marimba", guest: "flute", comp: "steel", bass: "ebass", stab: [0, 0.5, 1.5, 2, 3, 3.5], hold: 0.3, low: [[0, 0], [1.5, 7], [3, 12]], drums: { kick: [0, 1.5, 3], rim: [1, 2.5], shaker: eighths }, force: 0.85, crisp: 0.75 },
  /** La Represa: de vacaciones, silbando con las manos en los bolsillos. */
  vacaciones: { bpm: [94, 106], swing: 0.14, lead: "flute", guest: "accordion", comp: "nylon", bass: "bass", stab: [0, 1, 1.5, 3], hold: 0.45, low: [[0, 0], [2, 7], [3.5, 12]], drums: { kick: [0, 2], rim: [1, 3], shaker: [0.5, 1.5, 2.5, 3.5] }, force: 0.65, crisp: 0.88 },
  /** El Basural: tarros, bocina y acordeón. Estridente y feliz. */
  estridente: { bpm: [112, 126], swing: 0.08, lead: "trumpet", guest: "accordion", comp: "accordion", bass: "ebass", stab: [1, 3], hold: 0.3, low: [[0, 0], [2, 7]], drums: { bombo: [0, 2], tom: [1.5, 3.5], rim: [0.5, 1, 1.5, 2.5, 3], hat: [1, 3] }, force: 1, crisp: 0.62, off: 0.6 },
} as const satisfies Record<string, Way>;
export type Style = keyof typeof STYLES;
export const isStyle = (name: string): name is Style => name in STYLES;

/** Registro cómodo de cada voz cuando canta. La trompeta baja una octava y hace de trombón. */
const RANGE: Partial<Record<Recorded, readonly [number, number]>> = { flute: [62, 92], vibes: [58, 90], marimba: [55, 90], accordion: [55, 86], steel: [40, 84], epiano: [48, 88], trumpet: [45, 74] };

export function townChart(id: string, style: Style): Chart {
  const way: Way = STYLES[style], { title, bar, bpm, bars, bridge } = scoreBook(id), half = Math.floor(bars.length / 2);
  const verse = bars.slice(0, half), chorus = bars.slice(half), 
    // Un vals corre más con el mismo pulso: se le pone tope.
    beat = 60 / Math.max(Math.min(way.bpm[0], 112), Math.min(bpm, way.bpm[1], bar === 3 ? 112 : 999));
  const hits: Hit[] = [], sections: Section[] = [];
  let now = 0;
  const inBar = (list: Beats) => list.filter((k) => k < bar);
  const put = (at: number, voice: Voice, midi: number, length: number, loud: number, pan = 0, wet = 0.25) => {
    const n = hits.length, off = Math.abs(at % 1 - 0.5) < 0.01 ? way.swing : 0;
    // Quien sopla llega un poco tarde y un poco al lado. Es parte de la gracia.
    if (voice === "trumpet") midi += (dice(n * 7 + 3) - 0.5) * (way.off ?? 0.1);
    hits.push({ at: Math.max(0, now + at + off + (dice(n) - 0.5) * 0.018), length, midi, voice, loud: loud * (0.92 + dice(n * 3 + 1) * 0.16), pan, wet });
  };
  const chordAt = (b: Bar, k: number) => b.chords[Math.min(b.chords.length - 1, Math.floor(k / bar * b.chords.length))];
  const sing = (voice: Recorded, list: readonly Bar[], loud: number, pan: number, under = false) => {
    const all = list.flatMap((b) => b.tune.map(([, m]) => m)), [low, high] = RANGE[voice] ?? [40, 96];
    const move = Math.max(...all) > high ? -12 : Math.min(...all) < low ? 12 : 0;
    list.forEach((b, n) => b.tune.forEach(([at, midi, length]) => {
      if (under) { if (length >= 1) put(n * bar + at, voice, second(midi, chordAt(b, at)) + move, length * way.crisp, loud, pan, 0.4); return; }
      // El tiempo fuerte se apoya y lo demás rebota.
      put(n * bar + at, voice, midi + move, length * way.crisp, loud * (at % 2 === 0 ? 1.08 : 0.92), pan, 0.3);
    }));
  };
  const comp = (list: readonly Bar[], loud: number) => list.forEach((b, n) => {
    const base = way.comp === "marimba" || way.comp === "accordion" ? 57 : 52;
    if (way.run) { for (let k = 0, i = 0; k < bar; k += way.run, i++) { const c = close(chordAt(b, k), base + 5), line = [c[0], c[2], c[1], c[0] + 12]; put(n * bar + k, way.comp, line[i % 4], way.hold, loud * 0.85, i % 2 ? 0.4 : -0.4, 0.35); } return; }
    for (const k of inBar(way.stab)) close(chordAt(b, k), base).slice(-3).forEach((midi, i) => put(n * bar + k, way.comp, midi, way.hold, loud, 0.25 - i * 0.1, 0.2));
  });
  const low = (list: readonly Bar[], loud: number) => list.forEach((b, n) => {
    for (const [k, up] of way.low) if (k < bar) {
      const chord = chordAt(b, k), i = Math.min(b.low.length - 1, Math.floor(k / bar * b.low.length)), minor = (chord[1] - chord[0]) % 12 === 3;
      let note = b.low[i]; while (note > 40) note -= 12; while (note < 28) note += 12;
      // La tercera sigue al acorde y la sexta solo pasa en los mayores; con dos acordes en el compás, cada uno entra por su fundamental.
      const step = b.low.length > 1 && k === bar / b.low.length ? 0 : up === 4 && minor ? 3 : up === 9 && minor ? 7 : up;
      put(n * bar + k, way.bass, note + step > 48 ? note : note + step, 0.75, k ? loud * 0.85 : loud, 0, 0.08);
    }
  });
  const drums = (list: readonly Bar[], loud: number) => list.forEach((_, n) => {
    const fill = n % 8 === 7;
    for (const [name, beats] of Object.entries(way.drums) as Array<[DrumName, Beats]>) for (const k of inBar(beats)) {
      if (fill && k >= bar - 1 && name !== "kick") continue;
      put(n * bar + k, name, 0, 0.15, loud * way.force * (k % 1 ? 0.62 : 0.85), { shaker: -0.35, hat: 0.35, rim: 0.2, tom: -0.2 }[name as string] ?? 0, 0.12);
    }
    // Remate de dos golpecitos al cerrar la frase.
    if (fill) for (const k of [1, 0.5]) put((n + 1) * bar - k, "rim", 0, 0.12, loud * way.force * 0.8, 0.2, 0.2);
  });
  const part = (name: PartName, list: readonly Bar[], build: () => void) => { sections.push({ name, from: now, beats: list.length * bar }); build(); now += list.length * bar; };
  const tonic = bars[bars.length - 1].low[0] % 12, home = tonic > 6 ? tonic - 12 : tonic;
  /** Las cuatro patitas: el sello de la casa. */
  const paws = (at: number, loud: number) => PAWS.forEach(([k, up]) => put(at + k, "vibes", 60 + home + up, 2.4, loud, 0.3, 0.6));
  const brass = way.lead === "trumpet", top = brass ? 0.4 : 0.58, side = way.guest === "accordion" ? 0.36 : 0.5;

  const intro = verse.slice(0, 4);
  part("intro", intro, () => { comp(intro, 0.17); low(intro, 0.4); drums(intro, 0.26); paws(2 * bar + (bar === 3 ? 0 : 1), 0.26); });
  part("verse", verse, () => { comp(verse, 0.16); low(verse, 0.5); drums(verse, 0.3); sing(way.lead, verse, top, -0.08); });
  part("chorus", chorus, () => { comp(chorus, 0.19); low(chorus, 0.55); drums(chorus, 0.38); sing(way.lead, chorus, top * 1.05, -0.08); sing(way.guest, chorus, side * 0.42, 0.3, true); });
  part("verse2", verse, () => { comp(verse, 0.17); low(verse, 0.52); drums(verse, 0.34); sing(way.guest, verse, side, 0.12); });
  // El puente de verdad: otra armonía y la voz invitada al frente, con quien canta por debajo.
  if (bridge.length) part("bridge", bridge, () => { comp(bridge, 0.15); low(bridge, 0.5); drums(bridge, 0.24); sing(way.guest, bridge, side, 0.12); sing(way.lead, bridge, top * 0.3, -0.2, true); });
  // Pregunta uno y contesta el otro, dos compases cada cual y con adornos nuevos.
  if (half <= 8) part("solo", verse, () => {
    const turn = varied(verse); comp(verse, 0.17); low(verse, 0.52); drums(verse, 0.34);
    for (let n = 0; n < half; n += 2) sing(n % 4 ? way.guest : way.lead, turn.map((b, k) => k === n || k === n + 1 ? b : { ...b, tune: [] }), n % 4 ? side : top, n % 4 ? 0.14 : -0.1);
  });
  // Un respiro: se quedan el bajo y quien canta, y la frase se contesta sola.
  part("bridge", chorus, () => { low(chorus, 0.48); sing(way.comp === way.lead ? way.guest : way.comp, chorus, way.comp === "accordion" ? 0.32 : 0.46, 0); drums(chorus.slice(4).length ? chorus : [], 0.16); });
  part("last", chorus, () => { comp(chorus, 0.2); low(chorus, 0.56); drums(chorus, 0.42); sing(way.lead, chorus, top * 1.08, -0.1); sing(way.guest, chorus, side * 0.5, 0.3, true); });
  part("outro", intro, () => {
    const end = chorus.slice(-2), last = close(end[1].chords.at(-1)!, 52);
    comp(end, 0.16); low(end, 0.48); drums(end, 0.24); sing(way.lead, end, top * 0.85, -0.08);
    last.slice(0, 3).forEach((midi, i) => put(2 * bar + i * 0.08, way.comp === "marimba" || way.comp === "accordion" ? "nylon" : way.comp, midi, 2, 0.24, 0.1 * i, 0.4));
    put(2 * bar, way.bass, 36 + home < 28 ? 48 + home : 36 + home, 1.5, 0.45, 0, 0.1);
    paws(3 * bar - 0.5, 0.24);
  });
  hits.sort((a, b) => a.at - b.at);
  const beaten = new Set<Voice>(["kick", "rim", "hat", "shaker", "bombo", "tom"]);
  return { id: `${id}~${style}`, title, beat, beats: now, sections, hits, voices: [...new Set(hits.map((h) => h.voice))].filter((v): v is Recorded => !beaten.has(v)) };
}
