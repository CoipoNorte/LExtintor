import type { ScenarioId } from "./scenarios";

/**
 * Canciones para piano. Cada mapa tiene la suya, compuesta para el juego; el
 * repertorio se completa con clásicos de dominio público. La melodía se escribe
 * por compases, como «nota:pulsos», con «-» para el silencio.
 */
export interface Song {
  id: string; title: string; by: string;
  /** Mapa al que pertenece; sin él, se toca en cualquier piano. */
  zone?: ScenarioId;
  /** Pulsos por minuto y por compás. */
  bpm: number; bar: number;
  chords: readonly string[]; melody: readonly string[];
  /** Un verso cada dos compases: es lo que cantan quienes se suman. */
  words?: readonly string[];
  mood: string;
}
export const SONGS: readonly Song[] = [
  { id: "araucaria", zone: "forest", title: "Nana de la araucaria", by: "Campamento Araucana", bpm: 92, bar: 3, mood: "Para mecer un bosque entero.",
    chords: ["F", "Dm", "Bb", "C", "F", "Dm", "Gm", "C", "Bb", "F", "Gm", "Dm", "Bb", "F", "C", "F"],
    melody: ["A4:2 C5:1", "D5:2 A4:1", "Bb4:1 A4:1 F4:1", "G4:3", "A4:2 C5:1", "F5:2 D5:1", "D5:1 C5:1 Bb4:1", "C5:3", "D5:2 Bb4:1", "C5:2 A4:1", "Bb4:1 A4:1 G4:1", "A4:3", "D5:2 F5:1", "C5:2 A4:1", "G4:1 A4:1 G4:1", "F4:3"],
    words: ["Duerme, araucaria,", "que el viento te mece.", "Mil años de ramas,", "y todavía crece.", "Cuida tu sombra,", "cuida tu nido;", "quien planta un bosque", "no duerme perdido."] },
  { id: "carretera", zone: "gasolinera", title: "Carretera tranquila", by: "Villa Retén", bpm: 88, bar: 4, mood: "Ventana abajo y motor en calma.",
    chords: ["G", "D", "Em", "C", "G", "D", "C", "G", "Em", "C", "G", "D", "Em", "C", "D", "G"],
    melody: ["B4:1 D5:1 D5:1.5 B4:0.5", "A4:3 -:1", "G4:1 B4:1 B4:1.5 A4:0.5", "G4:3 -:1", "B4:1 D5:1 E5:1.5 D5:0.5", "D5:2 A4:2", "C5:1 B4:1 A4:1 G4:1", "G4:3 -:1", "E5:1.5 D5:0.5 B4:2", "C5:1.5 B4:0.5 G4:2", "B4:1.5 A4:0.5 G4:1 B4:1", "A4:3 -:1", "E5:1.5 D5:0.5 B4:2", "C5:1 D5:1 E5:2", "D5:1 C5:1 B4:1 A4:1", "G4:4"],
    words: ["Apaga el motor un momento,", "que quiere hablar el camino.", "Lleva la noche despacio,", "que el sol ya viene contigo.", "Una estación encendida,", "una mano que saluda;", "nadie se queda en la ruta", "si alguien pregunta: ¿te ayuda?"] },
  { id: "sofrito", zone: "cocina", title: "Vals del sofrito", by: "LomitosAlpaso", bpm: 126, bar: 3, mood: "Se baila con delantal.",
    chords: ["C", "Am", "Dm", "G", "C", "Am", "Dm", "G", "F", "C", "G", "C", "F", "C", "G", "C"],
    melody: ["G4:1 C5:1 E5:1", "E5:2 C5:1", "D5:1 F5:1 A4:1", "B4:3", "G4:1 C5:1 E5:1", "A5:2 E5:1", "F5:1 E5:1 D5:1", "D5:3", "A5:2 F5:1", "G5:2 E5:1", "F5:1 D5:1 B4:1", "C5:2 G4:1", "A5:2 F5:1", "G5:1 E5:1 C5:1", "D5:1 E5:1 B4:1", "C5:3"],
    words: ["Un, dos, tres, la cebolla,", "un, dos, tres, y no llores.", "Baja un poquito la llama,", "sube un poquito los olores.", "Tapa la olla, comadre,", "que aquí nadie corre;", "sopa que canta despacio", "no hay prisa que la borre."] },
  { id: "lucecitas", zone: "servidores", title: "Lucecitas", by: "Colonia Antena", bpm: 80, bar: 4, mood: "Mil máquinas y una sola luna.",
    chords: ["Am", "F", "C", "G", "Am", "F", "G", "Am", "F", "G", "C", "Am", "F", "G", "E", "Am"],
    melody: ["E5:0.5 A4:0.5 C5:0.5 E5:0.5 E5:2", "F5:0.5 E5:0.5 C5:0.5 A4:0.5 C5:2", "G4:0.5 C5:0.5 E5:0.5 G5:0.5 E5:2", "D5:3 -:1", "E5:0.5 A4:0.5 C5:0.5 E5:0.5 A5:2", "F5:1 E5:1 C5:2", "D5:1 C5:1 B4:2", "A4:3 -:1", "C5:1 F5:1 A5:2", "G5:1.5 F5:0.5 D5:2", "E5:1.5 D5:0.5 C5:2", "A4:3 -:1", "C5:1 F5:1 A5:2", "B4:1 D5:1 G5:2", "G#5:1 E5:1 B4:2", "A4:4"],
    words: ["Verde, verde, parpadea", "una luz en la pared.", "Dice que todo está en calma,", "que descanses tú también.", "Y allá arriba, sin enchufe,", "otra luz empieza a arder:", "esa no gasta corriente,", "esa es solo para ver."] },
  { id: "yunque", zone: "fundidora", title: "Campana y yunque", by: "Barrio Yunque", bpm: 84, bar: 4, mood: "Tres toques, y todo el barrio canta.",
    chords: ["Dm", "Dm", "Bb", "C", "Dm", "F", "Gm", "A", "F", "C", "Gm", "Dm", "Bb", "F", "A", "Dm"],
    melody: ["D5:1 D5:1 D5:2", "F5:1 E5:1 D5:2", "D5:1 F5:1 G5:1 F5:1", "E5:4", "D5:1 D5:1 D5:2", "A5:1 G5:1 F5:2", "G5:1 F5:1 D5:1 E5:1", "E5:4", "A5:2 F5:1 A5:1", "G5:2 E5:2", "D5:1 G5:1 Bb5:1 G5:1", "F5:3 D5:1", "D5:1 F5:1 Bb5:2", "A5:1 G5:1 F5:2", "E5:1 F5:1 E5:1 C#5:1", "D5:4"],
    words: ["Tan, tan, tan, dice la torre,", "nadie se queda en el taller.", "Tan, tan, tan, dice el martillo,", "mañana vuelvo a responder.", "Manos de cobre y harina,", "agua del río al volver;", "lo que se forja entre todos", "no lo deshace el ayer."] },
  { id: "treinta", zone: "centro", title: "Treinta pisos", by: "Plaza de la Fuente", bpm: 100, bar: 4, mood: "Con el semáforo de metrónomo.",
    chords: ["F", "Dm", "Gm", "C", "F", "Dm", "Gm", "C", "Bb", "Am", "Gm", "F", "Bb", "Am", "C", "F"],
    melody: ["C5:0.5 A4:0.5 C5:0.5 F5:1.5 E5:1", "D5:0.5 C5:0.5 A4:3", "Bb4:0.5 A4:0.5 Bb4:0.5 D5:1.5 G4:1", "C5:3 -:1", "C5:0.5 A4:0.5 C5:0.5 F5:1.5 G5:1", "A5:0.5 G5:0.5 F5:3", "D5:0.5 F5:0.5 G5:1 F5:1 D5:1", "E5:3 -:1", "F5:1.5 D5:0.5 Bb4:2", "E5:1.5 C5:0.5 A4:2", "D5:1 Bb4:1 G4:1 Bb4:1", "A4:3 C5:1", "F5:1.5 D5:0.5 F5:2", "E5:1 G5:1 E5:2", "D5:1 C5:1 G4:1 A4:1", "F4:4"],
    words: ["Treinta pisos y una plaza,", "una fuente y un café.", "Cada puerta es una historia,", "y yo toco en todas, ¿ve?", "Sube quien trae noticias,", "baja quien quiere pan;", "la ciudad no son las torres:", "son las manos que se dan."] },
  { id: "conejos", zone: "laboratorio", title: "Cuarenta conejos", by: "La Gran Madriguera", bpm: 116, bar: 4, mood: "Imposible contarlos sin sonreír.",
    chords: ["D", "G", "A", "D", "D", "G", "A", "D", "G", "D", "A", "Bm", "G", "D", "A", "D"],
    melody: ["D5:0.5 E5:0.5 F#5:1 D5:1 A4:1", "B4:0.5 D5:0.5 G5:1 D5:2", "E5:0.5 F#5:0.5 G5:1 E5:1 C#5:1", "D5:2 A4:2", "D5:0.5 E5:0.5 F#5:1 A5:1 F#5:1", "G5:0.5 F#5:0.5 E5:1 D5:2", "C#5:0.5 D5:0.5 E5:1 G5:1 E5:1", "D5:3 -:1", "G5:1 B5:1 G5:2", "F#5:1 A5:1 F#5:2", "E5:0.5 F#5:0.5 G5:1 F#5:1 E5:1", "F#5:3 -:1", "G5:1 B5:1 G5:2", "F#5:1 D5:1 A4:2", "C#5:0.5 D5:0.5 E5:1 F#5:1 C#5:1", "D5:4"],
    words: ["Uno que salta, dos que se asoman,", "tres que se esconden, cuatro que no.", "Cinco preguntan qué hay en el frasco,", "¡agua con menta!, seis contestó.", "Van treinta y nueve, falta uno,", "¿quién apagó la luz?", "Estaba durmiendo en tu gorro:", "cuarenta… ¡y ahora tú!"] },
  { id: "marea", zone: "playa", title: "Marea baja", by: "Caleta Pilpilén", bpm: 96, bar: 3, mood: "Se toca al ritmo de la ola.",
    chords: ["D", "A", "Bm", "G", "D", "A", "G", "A", "G", "D", "Em", "Bm", "G", "D", "A", "D"],
    melody: ["F#5:2 D5:1", "E5:2 C#5:1", "D5:1 C#5:1 B4:1", "B4:3", "F#5:2 A5:1", "E5:2 C#5:1", "D5:1 B4:1 D5:1", "E5:3", "G5:2 D5:1", "F#5:2 D5:1", "E5:1 F#5:1 G5:1", "F#5:3", "G5:2 B5:1", "A5:1 F#5:1 D5:1", "E5:1 D5:1 C#5:1", "D5:3"],
    words: ["Baja la marea,", "sube la mañana.", "Deja en la arena", "conchas y campanas.", "Lo que me presta", "lo devuelvo entero:", "limpia la orilla,", "limpio el sendero."] },
  // Para cualquier piano: clásicos de dominio público.
  { id: "alegria", title: "Himno a la alegría", by: "Ludwig van Beethoven", bpm: 104, bar: 4, mood: "Cabe en cinco dedos y en cualquier fiesta.",
    chords: ["C", "G", "C", "G", "C", "G", "C", "C", "G", "C", "G", "D", "C", "G", "C", "C"],
    melody: ["E5:1 E5:1 F5:1 G5:1", "G5:1 F5:1 E5:1 D5:1", "C5:1 C5:1 D5:1 E5:1", "E5:1.5 D5:0.5 D5:2", "E5:1 E5:1 F5:1 G5:1", "G5:1 F5:1 E5:1 D5:1", "C5:1 C5:1 D5:1 E5:1", "D5:1.5 C5:0.5 C5:2", "D5:1 D5:1 E5:1 C5:1", "D5:1 E5:0.5 F5:0.5 E5:1 C5:1", "D5:1 E5:0.5 F5:0.5 E5:1 D5:1", "C5:1 D5:1 G4:2", "E5:1 E5:1 F5:1 G5:1", "G5:1 F5:1 E5:1 D5:1", "C5:1 C5:1 D5:1 E5:1", "D5:1.5 C5:0.5 C5:2"] },
  { id: "gymnopedie", title: "Gymnopédie n.º 1", by: "Erik Satie", bpm: 72, bar: 3, mood: "Lenta como una siesta con lluvia.",
    chords: ["Gmaj7", "Dmaj7", "Gmaj7", "Dmaj7", "Gmaj7", "Dmaj7", "Gmaj7", "Dmaj7", "Gmaj7", "Dmaj7", "Gmaj7", "Dmaj7", "Gmaj7", "Dmaj7", "Gmaj7", "Dmaj7"],
    melody: ["-:3", "-:3", "-:3", "-:3", "-:1 F#5:1 A5:1", "G5:1 F#5:1 C#5:1", "B4:1 C#5:1 D5:1", "A4:3", "F#4:3", "-:3", "-:3", "-:3", "-:1 F#5:1 A5:1", "G5:1 F#5:1 C#5:1", "B4:1 C#5:1 D5:1", "A4:3"] },
  { id: "elisa", title: "Para Elisa", by: "Ludwig van Beethoven", bpm: 132, bar: 3, mood: "Todo el mundo sabe cómo empieza.",
    chords: ["N", "Am", "E", "Am", "N", "Am", "E", "Am"],
    melody: ["E5:0.5 D#5:0.5 E5:0.5 B4:0.5 D5:0.5 C5:0.5", "A4:1 -:0.5 C4:0.5 E4:0.5 A4:0.5", "B4:1 -:0.5 E4:0.5 G#4:0.5 B4:0.5", "C5:1 -:0.5 E4:0.5 E5:0.5 D#5:0.5", "E5:0.5 D#5:0.5 E5:0.5 B4:0.5 D5:0.5 C5:0.5", "A4:1 -:0.5 C4:0.5 E4:0.5 A4:0.5", "B4:1 -:0.5 E4:0.5 C5:0.5 B4:0.5", "A4:3"] },
  { id: "estrellita", title: "Estrellita, ¿dónde estás?", by: "Tradicional", bpm: 92, bar: 4, mood: "La primera de casi todo el mundo.",
    chords: ["C", "F", "G", "C", "C", "G", "C", "G", "C", "F", "G", "C"],
    melody: ["C5:1 C5:1 G5:1 G5:1", "A5:1 A5:1 G5:2", "F5:1 F5:1 E5:1 E5:1", "D5:1 D5:1 C5:2", "G5:1 G5:1 F5:1 F5:1", "E5:1 E5:1 D5:2", "G5:1 G5:1 F5:1 F5:1", "E5:1 E5:1 D5:2", "C5:1 C5:1 G5:1 G5:1", "A5:1 A5:1 G5:2", "F5:1 F5:1 E5:1 E5:1", "D5:1 D5:1 C5:2"] },
];

const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const lift = (sign: string | undefined) => (sign === "#" ? 1 : sign === "b" ? -1 : 0);
/** Nota escrita («F#5») a número MIDI. */
export function midiOf(name: string): number {
  const m = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!m) throw new Error(`Nota desconocida: ${name}`);
  return STEP[m[1]] + lift(m[2]) + (Number(m[3]) + 1) * 12;
}
/** Notas de un acorde desde su fundamental, en la octava del bajo; vacío si no suena nada. */
export function chordOf(name: string): number[] {
  if (name === "N") return [];
  const m = /^([A-G])([#b]?)(m|maj7)?$/.exec(name);
  if (!m) throw new Error(`Acorde desconocido: ${name}`);
  const root = 36 + STEP[m[1]] + lift(m[2]);
  return [0, m[3] === "m" ? 3 : 4, 7, ...(m[3] === "maj7" ? [11] : [])].map((k) => root + k);
}

/** Una nota ya en su sitio. `hand`: melodía, acompañamiento o segundo pianista. */
export interface Tone { at: number; length: number; midi: number; hand: "tune" | "left" | "second"; loud: number }
export interface Sheet { tones: Tone[]; /** Pulsos totales. */ beats: number; /** Segundos por pulso. */ beat: number }
/** La nota del acorde más cercana por debajo de la melodía, a una distancia que suene bien. */
function harmony(midi: number, chord: number[]): number {
  for (let n = midi - 3; n > midi - 10; n--) if (chord.some((c) => (n - c) % 12 === 0)) return n;
  return midi - 12;
}
/**
 * Escribe la partitura. A solas: melodía y arpegio de mano izquierda. A cuatro
 * patas: segunda voz, bajos en octava y arpegios agudos entre frase y frase.
 */
export function arrange(song: Song, duet: boolean): Sheet {
  const tones: Tone[] = [], { bar } = song;
  song.melody.forEach((line, n) => {
    const from = n * bar, chord = chordOf(song.chords[n]);
    let at = from;
    for (const word of line.split(" ")) {
      const [name, size] = word.split(":"), length = Number(size);
      if (name !== "-") {
        const midi = midiOf(name);
        tones.push({ at, length, midi, hand: "tune", loud: 1 });
        if (duet && chord.length && length >= 1) tones.push({ at, length, midi: harmony(midi, chord), hand: "second", loud: 0.5 });
      }
      // Respuesta del segundo piano en las notas largas.
      if (duet && chord.length && length >= 2) for (let k = 1; k < length * 2; k++) tones.push({ at: at + k / 2, length: 0.5, midi: chord[k % chord.length] + 48 + (k % 4 === 3 ? 12 : 0), hand: "second", loud: 0.26 });
      at += length;
    }
    if (!chord.length) return;
    const [root, third, fifth, top = root + 12] = chord;
    if (bar === 3) { tones.push({ at: from, length: 3, midi: root, hand: "left", loud: 0.6 }); for (const k of [1, 2]) for (const midi of [third + 12, fifth + 12, top + 12]) tones.push({ at: from + k, length: 0.9, midi, hand: "left", loud: 0.24 }); }
    else [root, fifth, root + 12, third + 12, fifth + 12, third + 12, root + 12, fifth].forEach((midi, k) => tones.push({ at: from + k / 2, length: k ? 0.5 : 2, midi, hand: "left", loud: k ? 0.28 : 0.55 }));
    if (duet) for (const k of [0, bar === 3 ? 1.5 : 2]) tones.push({ at: from + k, length: 1.5, midi: k ? fifth - 12 : root - 12, hand: "second", loud: 0.4 });
  });
  tones.sort((a, b) => a.at - b.at);
  return { tones, beats: song.melody.length * bar, beat: 60 / song.bpm };
}
/** Lo que se ofrece en un piano: primero la canción del lugar. */
export function songbook(zone: string | null | undefined): Song[] {
  const own = SONGS.filter((s) => s.zone && s.zone === zone);
  return [...own, ...SONGS.filter((s) => !s.zone)];
}
/** Verso que toca en un pulso, o nada si la canción no tiene letra. */
export const verseAt = (song: Song, beat: number): string | null => song.words?.[Math.floor(beat / (song.bar * 2))] ?? null;
