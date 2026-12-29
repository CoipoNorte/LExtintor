import type { Song } from "./songs";

/**
 * Los temas de cada lugar: cortos, con saltitos y silencios, en tono mayor casi
 * siempre. Se tararean a la segunda vuelta. Lo sentimental vive solo en lo
 * silvestre (`calmSongs.ts`). Ocho compases de estrofa y ocho de estribillo.
 */
const song = (id: string, title: string, bpm: number, mood: string, chords: string, ...melody: string[]): Song => ({ id, title, by: "Patitas al Rescate", bpm, bar: 4, mood, chords: chords.split(" "), melody });
export const TOWN_SONGS: readonly Song[] = [
  // --- El Edificio X: de menos a más.
  song("ascensor", "Ascensor con macetero", 98, "Sube despacio y saluda en cada piso.",
    "Cmaj7 A7 Dm7 G7 Em7 A7 Dm7,G7 C Fmaj7 Fm7 Em7 A7 Dm7 G7 C,A7 G7,C",
    "E5:0.5 G5:1 E5:0.5 B4:1 -:1", "C#5:0.5 E5:1 G5:0.5 E5:1 -:1", "F5:0.5 D5:1 A4:0.5 C5:1 D5:1", "B4:1.5 A4:0.5 G4:1 -:1", "E5:0.5 G5:1 E5:0.5 B5:1 -:1", "A5:0.5 G5:0.5 E5:0.5 C#5:0.5 A4:1 -:1", "D5:0.5 F5:0.5 A5:0.5 F5:0.5 D5:0.5 B4:0.5 G4:1", "C5:1 G4:0.5 E4:0.5 C4:1 -:1",
    "A5:1 -:0.5 F5:0.5 C5:0.5 E5:0.5 A4:1", "Ab5:1 -:0.5 F5:0.5 C5:0.5 Eb5:0.5 Ab4:1", "G5:1 E5:0.5 B4:0.5 D5:1 -:1", "C#5:0.5 E5:0.5 G5:0.5 A5:0.5 E5:1 -:1", "F5:0.5 -:0.5 F5:0.5 A5:0.5 F5:1 D5:1", "B4:0.5 D5:0.5 F5:0.5 G5:0.5 D5:1 -:1", "E5:0.5 G5:0.5 E5:0.5 C5:0.5 C#5:1 E5:1", "D5:0.5 B4:0.5 G4:1 C5:1 -:1"),
  song("fotocopias", "Se atascó la impresora", 146, "Era para ayer. Todo era para ayer.",
    "G Em7 Am7 D7 G E7 Am7,D7 G C A7 Bm7 Em7 Am7 D7 Am7,D7 G",
    "D5:0.5 D5:0.5 B4:0.5 D5:0.5 G5:0.5 D5:0.5 B4:1", "E5:0.5 E5:0.5 B4:0.5 E5:0.5 G5:0.5 E5:0.5 B4:1", "C5:0.5 C5:0.5 A4:0.5 C5:0.5 E5:0.5 C5:0.5 A4:1", "D5:0.5 C5:0.5 A4:0.5 F#4:0.5 D4:1 -:1", "D5:0.5 D5:0.5 B4:0.5 D5:0.5 B5:0.5 G5:0.5 D5:1", "E5:0.5 E5:0.5 G#5:0.5 E5:0.5 D5:0.5 B4:0.5 G#4:1", "A4:0.5 C5:0.5 E5:0.5 A5:0.5 F#5:0.5 D5:0.5 C5:0.5 A4:0.5", "G4:1 B4:0.5 D5:0.5 G5:1 -:1",
    "G5:1 E5:0.5 G5:0.5 C6:1 G5:1", "A5:1 G5:0.5 E5:0.5 C#5:1 -:1", "F#5:1 D5:0.5 F#5:0.5 B5:1 F#5:1", "G5:1 E5:0.5 D5:0.5 B4:1 -:1", "E5:0.5 E5:0.5 C5:0.5 E5:0.5 A5:0.5 G5:0.5 E5:1", "F#5:0.5 F#5:0.5 D5:0.5 F#5:0.5 A5:0.5 F#5:0.5 C5:1", "C5:0.5 E5:0.5 A5:0.5 E5:0.5 F#5:0.5 A5:0.5 C6:1", "B5:1 G5:0.5 D5:0.5 G5:1 -:1"),
  song("gerencia", "Desfile de gerentes", 100, "Mucha corbata y ningún extintor.",
    "Bb F7 Bb F7 Gm C7 F7 Bb Eb Bb C7 F7 Eb Bb F7 Bb",
    "Bb4:1 Bb4:0.5 D5:0.5 F5:1 D5:1", "C5:1 A4:1 F4:1 -:1", "D5:1 D5:0.5 F5:0.5 Bb5:1 F5:1", "Eb5:1 C5:1 A4:1 -:1", "G4:1 Bb4:0.5 D5:0.5 G5:1 D5:1", "E5:1.5 D5:0.5 C5:1 Bb4:1", "A4:0.5 C5:0.5 Eb5:0.5 C5:0.5 A4:1 F4:1", "Bb4:1 F4:0.5 F4:0.5 Bb4:1 -:1",
    "G5:1.5 Eb5:0.5 Bb4:1 G4:1", "F5:1.5 D5:0.5 Bb4:1 -:1", "E5:0.5 E5:0.5 G5:0.5 E5:0.5 C5:1 Bb4:1", "A4:1 C5:1 F5:1 -:1", "G5:1 Bb5:0.5 G5:0.5 Eb5:2", "D5:1 F5:0.5 D5:0.5 Bb4:2", "C5:0.5 Eb5:0.5 A5:0.5 Eb5:0.5 C5:1 A4:1", "Bb4:1 D5:0.5 F4:0.5 Bb4:1 -:1"),
  // --- Los barrios.
  song("paquetitos", "Paquetes que van y vienen", 114, "Cada lucecita lleva un recado.",
    "Amaj7 F#m7 Dmaj7 E Amaj7 C#m7 D E F#m7 C#m7 Dmaj7 A Bm7 E7 A,D A",
    "E5:0.5 C#5:0.5 A4:0.5 E5:1 C#5:0.5 G#4:1", "F#5:0.5 C#5:0.5 A4:0.5 E5:1 C#5:0.5 F#4:1", "F#5:0.5 D5:0.5 A4:0.5 C#5:1 D5:0.5 F#5:1", "E5:1 B4:1 G#4:1 -:1", "E5:0.5 C#5:0.5 A4:0.5 E5:1 A5:0.5 G#5:1", "G#5:0.5 E5:0.5 C#5:0.5 B4:1 C#5:0.5 E5:1", "D5:0.5 F#5:0.5 A5:0.5 F#5:1 E5:0.5 D5:1", "E5:1.5 G#5:0.5 B5:1 -:1",
    "A5:1 F#5:0.5 E5:0.5 C#5:1 E5:1", "G#5:1 E5:0.5 C#5:0.5 B4:1 -:1", "F#5:0.5 A5:0.5 F#5:0.5 D5:0.5 C#5:1 D5:1", "C#5:1 E5:1 A5:1 -:1", "B4:0.5 D5:0.5 F#5:0.5 A5:0.5 F#5:1 D5:1", "E5:0.5 G#5:0.5 B5:0.5 G#5:0.5 D5:1 B4:1", "C#5:0.5 E5:0.5 A5:1 F#5:0.5 D5:0.5 B4:1", "A4:1 C#5:0.5 E5:0.5 A5:1 -:1"),
  song("bencina", "Lleno y revisión de aire", 106, "Un brazo por la ventana y cambio justo.",
    "G G7 C G G E7 A7 D7 C G D7 G C G/B A7,D7 G",
    "B4:0.5 D5:0.5 E5:0.5 D5:0.5 B4:1 G4:1", "B4:0.5 D5:0.5 F5:0.5 D5:0.5 B4:1 -:1", "E5:0.5 G5:0.5 A5:0.5 G5:0.5 E5:1 C5:1", "D5:1 B4:0.5 A4:0.5 G4:1 -:1", "B4:0.5 D5:0.5 E5:0.5 D5:0.5 G5:1 D5:1", "E5:0.5 G#5:0.5 B5:0.5 G#5:0.5 E5:1 D5:1", "C#5:0.5 E5:0.5 G5:0.5 E5:0.5 A5:1 G5:1", "F#5:1 D5:1 A4:1 -:1",
    "G5:1.5 E5:0.5 C5:1 E5:1", "D5:1.5 B4:0.5 G4:1 -:1", "A4:0.5 C5:0.5 D5:0.5 F#5:0.5 A5:1 F#5:1", "G5:1 D5:1 B4:1 -:1", "G5:1.5 E5:0.5 C6:1 G5:1", "B5:1 G5:0.5 D5:0.5 B4:1 D5:1", "C#5:0.5 E5:0.5 G5:1 F#5:0.5 D5:0.5 C5:1", "B4:0.5 A4:0.5 G4:1 G4:1 -:1"),
  song("mantel", "Mesa para dos", 104, "Servilleta en el cuello y codos fuera.",
    "Fmaj7 D7 Gm7 C7 Am7 D7 Gm7,C7 Fmaj7 Bbmaj7 Bbm7 Am7 D7 Gm7 C7 F,C7 F",
    "C5:1.5 A4:0.5 E5:1 C5:1", "F#5:1 D5:0.5 C5:0.5 A4:1 -:1", "Bb4:1.5 D5:0.5 F5:1 D5:1", "E5:1 C5:0.5 Bb4:0.5 G4:1 -:1", "C5:1 E5:0.5 G5:0.5 E5:1 C5:1", "D5:0.5 F#5:0.5 A5:1 F#5:0.5 D5:0.5 C5:1", "Bb4:0.5 D5:0.5 G5:1 E5:0.5 C5:0.5 Bb4:1", "A4:1.5 C5:0.5 F4:1 -:1",
    "D5:1 F5:0.5 A5:1.5 F5:1", "Db5:1 F5:0.5 Ab5:1.5 F5:1", "C5:1 E5:0.5 G5:1.5 E5:1", "F#5:1 A5:0.5 F#5:0.5 D5:1 -:1", "Bb5:1 G5:0.5 F5:0.5 D5:1 F5:1", "E5:1 G5:0.5 E5:0.5 C5:1 Bb4:1", "A4:0.5 C5:0.5 F5:1 E5:0.5 C5:0.5 G4:1", "F4:1 A4:0.5 C5:0.5 F5:1 -:1"),
  song("remaches", "Martillo con ritmo", 116, "El yunque marca y el barrio contesta.",
    "D C G D Bm C G A7 G A F#m7 Bm7 G A7 D,G D",
    "D5:0.5 D5:1 F#5:0.5 A5:1 F#5:1", "E5:0.5 E5:1 G5:0.5 C5:1 -:1", "D5:0.5 D5:1 B4:0.5 G4:1 B4:1", "A4:1 D5:0.5 F#5:0.5 D5:1 -:1", "B4:0.5 B4:1 D5:0.5 F#5:1 D5:1", "E5:0.5 E5:1 G5:0.5 E5:1 C5:1", "D5:0.5 G5:0.5 B5:0.5 G5:0.5 D5:1 B4:1", "C#5:1 E5:1 A4:1 -:1",
    "B5:1 G5:0.5 B5:0.5 D5:1 G5:1", "A5:1 E5:0.5 A5:0.5 C#5:1 E5:1", "F#5:1 A5:0.5 F#5:0.5 C#5:1 E5:1", "D5:1 F#5:0.5 D5:0.5 B4:1 -:1", "G5:0.5 G5:1 B5:0.5 G5:1 D5:1", "E5:0.5 E5:1 G5:0.5 E5:1 C#5:1", "F#5:0.5 A5:0.5 F#5:0.5 D5:0.5 B4:1 G4:1", "A4:0.5 A4:0.5 D5:1 D5:1 -:1"),
  song("probeta", "Burbujas en la probeta", 110, "Si cambia de color, anótalo. Si canta, también.",
    "C D/C C D/C Em7 A7 Dm7 G7 F E7 Am7 D7 F G7 C,G7 C",
    "G5:0.5 -:0.5 E5:0.5 -:0.5 C5:0.5 E5:0.5 G5:1", "F#5:0.5 -:0.5 D5:0.5 -:0.5 A4:0.5 D5:0.5 F#5:1", "E5:0.5 -:0.5 C5:0.5 -:0.5 G4:0.5 C5:0.5 E5:1", "D5:1 A4:0.5 F#4:0.5 A4:1 -:1", "G5:0.5 -:0.5 B5:0.5 -:0.5 G5:0.5 E5:0.5 B4:1", "C#5:0.5 -:0.5 E5:0.5 -:0.5 G5:0.5 E5:0.5 C#5:1", "D5:0.5 F5:0.5 A5:0.5 C6:0.5 A5:0.5 F5:0.5 D5:1", "B4:0.5 D5:0.5 G5:1 G4:1 -:1",
    "C6:1 A5:0.5 F5:0.5 C5:1 F5:1", "B5:1 G#5:0.5 E5:0.5 D5:1 -:1", "C5:0.5 E5:0.5 A5:0.5 G5:0.5 E5:1 C5:1", "F#5:0.5 A5:0.5 F#5:0.5 D5:0.5 C5:1 -:1", "A4:0.5 -:0.5 C5:0.5 -:0.5 F5:0.5 A5:0.5 F5:1", "B4:0.5 -:0.5 D5:0.5 -:0.5 F5:0.5 G5:0.5 D5:1", "E5:0.5 G5:0.5 E5:0.5 C5:0.5 D5:1 B4:1", "C5:1 G4:0.5 G4:0.5 C5:1 -:1"),
  // --- Afuera de la ciudad.
  song("chala", "Arena en la chala", 112, "Quitasol torcido y sandía al agua.",
    "D G A7 D D G A7 D G D A7 D G D,Bm7 Em7,A7 D",
    "A4:0.5 D5:1 F#5:0.5 A5:1 F#5:1", "G5:0.5 B5:1 G5:0.5 D5:1 -:1", "E5:0.5 A5:1 E5:0.5 C#5:1 E5:1", "F#5:1.5 E5:0.5 D5:1 -:1", "A4:0.5 D5:1 F#5:0.5 B5:1 A5:1", "B5:0.5 G5:1 B4:0.5 D5:1 G5:1", "E5:0.5 G5:1 E5:0.5 C#5:1 A4:1", "D5:1.5 A4:0.5 D5:1 -:1",
    "B5:1 B5:0.5 A5:1 G5:0.5 D5:1", "A5:1 A5:0.5 F#5:1 D5:0.5 A4:1", "G5:1 G5:0.5 E5:1 C#5:0.5 A4:1", "F#5:1.5 A5:0.5 F#5:1 -:1", "B5:1 B5:0.5 A5:1 G5:0.5 B4:1", "A5:1 F#5:1 D5:0.5 F#5:0.5 B4:1", "E5:0.5 G5:0.5 B5:1 A5:0.5 G5:0.5 E5:1", "D5:1.5 F#5:0.5 D5:1 -:1"),
  song("maletas", "Postal sin apuro", 100, "«Lo estamos pasando bien. No nos esperen».",
    "Gmaj7 Em7 Am7 D7 Bm7 E7 Am7,D7 G Cmaj7 D7 Bm7 Em7 Am7 D7 G,C G",
    "B4:1 D5:0.5 G5:1.5 F#5:1", "G5:1 E5:0.5 D5:0.5 B4:1 -:1", "C5:1 E5:0.5 A5:1.5 G5:1", "F#5:1 D5:0.5 C5:0.5 A4:1 -:1", "D5:1 F#5:0.5 A5:1.5 F#5:1", "G#5:1 E5:0.5 D5:0.5 B4:1 -:1", "C5:0.5 E5:0.5 A5:1 F#5:0.5 D5:0.5 C5:1", "B4:1.5 A4:0.5 G4:1 -:1",
    "E5:0.5 G5:0.5 B5:1.5 G5:0.5 E5:1", "F#5:0.5 A5:0.5 C6:1.5 A5:0.5 F#5:1", "B5:1 F#5:0.5 D5:1.5 -:1", "E5:1 G5:0.5 B5:0.5 G5:1 E5:1", "C5:0.5 E5:0.5 G5:1 E5:0.5 C5:0.5 A4:1", "D5:0.5 F#5:0.5 A5:1 F#5:0.5 D5:0.5 C5:1", "B4:0.5 D5:0.5 G5:1 E5:0.5 C5:0.5 E5:1", "D5:1 B4:0.5 A4:0.5 G4:1 -:1"),
  song("chatarra", "Orquesta de tapas y tarros", 122, "Nada está afinado. Todo está contento.",
    "Dm Dm A7 Dm Gm Dm A7 Dm F C7 F A7 Bb F A7 D",
    "D5:0.5 E5:0.5 F5:0.5 E5:0.5 D5:1 A4:1", "D5:0.5 F5:0.5 A5:0.5 F5:0.5 D5:1 -:1", "C#5:0.5 E5:0.5 G5:0.5 E5:0.5 C#5:1 A4:1", "D5:1 A4:0.5 F4:0.5 D4:1 -:1", "Bb4:0.5 D5:0.5 G5:0.5 D5:0.5 Bb4:1 G4:1", "A4:0.5 D5:0.5 F5:0.5 D5:0.5 A4:1 F4:1", "E5:0.5 E5:0.5 G5:0.5 E5:0.5 C#5:0.5 A4:0.5 C#5:1", "D5:1 D5:1 D5:1 -:1",
    "A5:1 F5:0.5 A5:0.5 C6:1 A5:1", "G5:1 E5:0.5 G5:0.5 Bb5:1 G5:1", "A5:0.5 G5:0.5 F5:0.5 E5:0.5 F5:1 C5:1", "E5:1 C#5:1 A4:1 -:1", "D5:1 F5:0.5 D5:0.5 Bb4:1 D5:1", "C5:1 F5:0.5 C5:0.5 A4:1 C5:1", "C#5:0.5 E5:0.5 G5:0.5 A5:0.5 G5:0.5 E5:0.5 C#5:1", "D5:1 F#5:0.5 A5:0.5 D5:1 -:1"),
];
