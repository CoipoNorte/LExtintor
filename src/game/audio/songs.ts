import type { ScenarioId } from "../world/scenarios";

/**
 * Canciones para piano. Cada mapa tiene la suya, compuesta para el juego; el
 * repertorio se completa con clásicos de dominio público. La melodía se escribe
 * por compases, como «nota:pulsos», con «-» para el silencio.
 */
export interface Song {
  id: string; title: string; by: string;
  /** Estante del cancionero. Sin él: la del lugar, o un clásico. */
  shelf?: "Aventuras" | "Raíces";
  /** Mano izquierda: arpegio de siempre, marcha, motor a octavas, solo el bajo, galope andino o cueca. */
  hand?: "march" | "drive" | "still" | "huayno" | "cueca";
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
  { id: "araucaria", zone: "forest", title: "Nana de la araucaria", by: "Campamento Araucana", bpm: 84, bar: 3, mood: "Para mecer un bosque entero.",
    chords: ["F", "C/E", "Dm", "F/C", "Bb", "F/A", "Gm7", "C7", "Bbmaj7", "F/A", "Gm7", "Dm", "Bb", "F/C", "C7", "F"],
    melody: ["C5:1.5 A4:0.5 F4:1", "G4:2 C4:1", "D4:1 F4:1 A4:1", "C5:3", "D5:1.5 C5:0.5 Bb4:1", "C5:1 A4:1 F4:1", "Bb4:1 A4:1 F4:1", "G4:3", "D5:1 F5:1.5 E5:0.5", "C5:2 A4:1", "Bb4:1 D5:1.5 C5:0.5", "A4:3", "F5:1.5 D5:0.5 Bb4:1", "A4:1 C5:1 A4:1", "G4:1.5 A4:0.5 E4:1", "F4:3"],
    words: ["Duerme, araucaria,", "que el viento te mece.", "Mil años de ramas,", "y todavía crece.", "Cuida tu sombra,", "cuida tu nido;", "quien planta un bosque", "no duerme perdido."] },
  { id: "carretera", zone: "gasolinera", title: "Carretera tranquila", by: "Villa Retén", bpm: 84, bar: 4, mood: "Ventana abajo y motor en calma.",
    chords: ["G", "D/F#", "Em7", "Cmaj7", "G", "D/F#", "Am7,D7", "G", "Em", "Cmaj7", "G/B", "Dsus4,D", "Em", "Cmaj7,Cm", "G/D,D7", "G"],
    melody: ["D4:0.5 G4:0.5 B4:1 A4:0.5 G4:0.5 D5:1", "A4:3 -:0.5 A4:0.5", "B4:1 G4:0.5 B4:0.5 E5:1.5 D5:0.5", "B4:3 -:1", "D4:0.5 G4:0.5 B4:1 A4:0.5 G4:0.5 E5:1", "D5:1.5 A4:0.5 F#4:2", "C5:0.5 B4:0.5 A4:1 F#4:0.5 G4:0.5 A4:1", "G4:3 -:1", "E5:0.5 F#5:0.5 G5:1.5 F#5:0.5 E5:1", "E5:0.5 D5:0.5 B4:3", "D5:0.5 E5:0.5 D5:1 B4:0.5 G4:1.5", "G4:1 A4:3", "E5:0.5 F#5:0.5 G5:1 B5:1 A5:0.5 G5:0.5", "G5:1 E5:1 Eb5:1 D5:1", "B4:1 D5:1 C5:0.5 B4:0.5 A4:1", "G4:4"],
    words: ["Apaga el motor un momento,", "que quiere hablar el camino.", "Lleva la noche despacio,", "que el sol ya viene contigo.", "Una estación encendida,", "una mano que saluda;", "nadie se queda en la ruta", "si alguien pregunta: ¿te ayuda?"] },
  { id: "sofrito", zone: "cocina", title: "Vals del sofrito", by: "LomitosAlpaso", bpm: 138, bar: 3, mood: "Se baila con delantal.",
    chords: ["C", "C/E", "F", "F", "Dm7", "G7", "C", "G7", "F", "C/E", "D7", "G7", "C", "A7", "Dm7,G7", "C"],
    melody: ["G4:1 E5:1 D5:1", "C5:2 G4:1", "A4:1 F5:1 E5:1", "D5:2 A4:1", "F5:1 E5:1 D5:1", "B4:1 D5:1 F5:1", "E5:1 D#5:1 E5:1", "G5:3", "A5:1.5 G5:0.5 F5:1", "G5:1.5 E5:0.5 C5:1", "F#5:1 E5:1 D5:1", "F5:1 D5:1 B4:1", "G4:1 E5:1 D5:1", "C#5:1 E5:1 G5:1", "F5:1 D5:1 B4:1", "C5:3"],
    words: ["Un, dos, tres, la cebolla,", "un, dos, tres, y no llores.", "Baja un poquito la llama,", "sube un poquito los olores.", "Tapa la olla, comadre,", "que aquí nadie corre;", "sopa que canta despacio", "no hay prisa que la borre."] },
  { id: "lucecitas", zone: "servidores", title: "Lucecitas", by: "Colonia Antena", bpm: 76, bar: 4, mood: "Mil máquinas y una sola luna.",
    chords: ["Am", "Fmaj7", "C", "G", "Am", "Fmaj7", "Dm7,E7", "Am", "F", "G", "Em7", "Am", "Fmaj7", "C/G", "Dm7,E7", "Am"],
    melody: ["E5:1.5 C5:0.5 B4:0.5 C5:0.5 A4:1", "E5:1.5 C5:0.5 A4:2", "G4:0.5 C5:0.5 E5:1 D5:0.5 C5:0.5 G4:1", "B4:1 D5:3", "E5:1.5 C5:0.5 B4:0.5 C5:0.5 E5:1", "A5:1.5 G5:0.5 E5:2", "F5:1 D5:1 E5:0.5 D5:0.5 B4:1", "C5:1 A4:3", "C5:0.5 F5:0.5 A5:2 G5:1", "G5:0.5 D5:0.5 B4:3", "B4:0.5 E5:0.5 G5:2 D5:1", "E5:1 C5:3", "C5:0.5 F5:0.5 A5:1 C6:1 A5:1", "G5:1.5 E5:0.5 C5:2", "D5:1 F5:1 E5:1 G#4:1", "A4:4"],
    words: ["Verde, verde, parpadea", "una luz en la pared.", "Dice que todo está en calma,", "que descanses tú también.", "Y allá arriba, sin enchufe,", "otra luz empieza a arder:", "esa no gasta corriente,", "esa es solo para ver."] },
  { id: "yunque", zone: "fundidora", title: "Campana y yunque", by: "Barrio Yunque", bpm: 80, bar: 4, mood: "Tres toques, y todo el barrio canta.",
    chords: ["Dm", "Dm/C", "Bbmaj7", "A7", "Dm", "F", "Gm,A7", "Dm", "Bb", "F", "Gm7", "Dm/A", "Bb", "F,C", "Gm,A7", "D"],
    melody: ["D5:1 D5:1 D5:1.5 A4:0.5", "F5:1 E5:1 D5:1.5 A4:0.5", "Bb4:1 D5:1 F5:1.5 D5:0.5", "E5:3 -:1", "D5:1 D5:1 D5:1.5 A4:0.5", "A5:1 G5:1 F5:1.5 C5:0.5", "Bb4:1 G5:1 E5:1 C#5:1", "D5:3 -:1", "F5:1.5 G5:0.5 A5:1 Bb5:1", "A5:2.5 F5:0.5 C5:1", "Bb5:1.5 A5:0.5 G5:1 D5:1", "A5:3 F5:1", "D5:1 F5:1 Bb5:1.5 A5:0.5", "A5:1 F5:1 G5:1 E5:1", "F5:0.5 E5:0.5 D5:1 E5:1 C#5:1", "D5:4"],
    words: ["Tan, tan, tan, dice la torre,", "nadie se queda en el taller.", "Tan, tan, tan, dice el martillo,", "mañana vuelvo a responder.", "Manos de cobre y harina,", "agua del río al volver;", "lo que se forja entre todos", "no lo deshace el ayer."] },
  { id: "treinta", zone: "centro", title: "Treinta pisos", by: "Plaza de la Fuente", bpm: 98, bar: 4, mood: "Con el semáforo de metrónomo.",
    chords: ["Fmaj7", "D7", "Gm7", "C7", "Fmaj7", "Dm7", "Gm7,C7", "F", "Bbmaj7", "Bbm", "Am7", "D7", "Gm7", "C7", "Fmaj7,Bb", "F"],
    melody: ["A4:0.5 C5:0.5 E5:1.5 D5:0.5 C5:1", "C5:0.5 A4:0.5 F#4:1 A4:2", "Bb4:0.5 D5:0.5 F5:1.5 E5:0.5 D5:1", "Bb4:0.5 G4:0.5 E4:3", "A4:0.5 C5:0.5 E5:1.5 G5:0.5 E5:1", "F5:1 D5:0.5 C5:0.5 A4:2", "Bb4:0.5 C5:0.5 D5:1 E5:0.5 D5:0.5 Bb4:1", "A4:3 -:1", "D5:0.5 F5:0.5 A5:2 G5:1", "F5:0.5 Db5:0.5 Bb4:3", "C5:0.5 E5:0.5 G5:2 F5:1", "E5:0.5 C5:0.5 A4:3", "Bb4:0.5 D5:0.5 F5:1 D5:1 Bb4:1", "A4:0.5 Bb4:0.5 D5:1 C5:0.5 G4:1.5", "A4:1.5 G4:0.5 F4:1 D4:1", "F4:4"],
    words: ["Treinta pisos y una plaza,", "una fuente y un café.", "Cada puerta es una historia,", "y yo toco en todas, ¿ve?", "Sube quien trae noticias,", "baja quien quiere pan;", "la ciudad no son las torres:", "son las manos que se dan."] },
  { id: "conejos", zone: "laboratorio", title: "Cuarenta conejos", by: "La Gran Madriguera", bpm: 116, bar: 4, mood: "Imposible contarlos sin sonreír.",
    chords: ["D", "Bm7", "Em7", "A7", "D", "D7", "G,A7", "D", "G", "D/F#", "Em7", "F#", "Bm", "G,Gm", "A7", "D"],
    melody: ["A4:0.5 D5:0.5 F#5:0.5 A5:0.5 F#5:1 D5:1", "B4:0.5 D5:0.5 F#5:1 D5:2", "E5:0.5 G5:0.5 F#5:0.5 E5:0.5 B4:1 E5:1", "C#5:1 E5:0.5 C#5:0.5 A4:2", "A4:0.5 D5:0.5 F#5:0.5 A5:0.5 B5:1 A5:1", "F#5:0.5 A5:0.5 C6:1 A5:1 F#5:1", "B5:0.5 G5:0.5 D5:1 E5:0.5 C#5:0.5 A4:1", "D5:3 -:1", "G5:1.5 B5:0.5 A5:1 G5:1", "F#5:1.5 A5:0.5 F#5:2", "E5:0.5 F#5:0.5 G5:1 F#5:0.5 E5:0.5 B4:1", "C#5:1 A#4:1 F#4:2", "B4:0.5 D5:0.5 F#5:1 B5:1 A5:1", "G5:1 D5:1 Bb4:1 D5:1", "C#5:0.5 D5:0.5 E5:0.5 F#5:0.5 G5:1 C#5:1", "D5:4"],
    words: ["Uno que salta, dos que se asoman,", "tres que se esconden, cuatro que no.", "Cinco preguntan qué hay en el frasco,", "¡agua con menta!, seis contestó.", "Van treinta y nueve, falta uno,", "¿quién apagó la luz?", "Estaba durmiendo en tu gorro:", "cuarenta… ¡y ahora tú!"] },
  { id: "marea", zone: "playa", title: "Marea baja", by: "Caleta Pilpilén", bpm: 88, bar: 3, mood: "Se toca al ritmo de la ola.",
    chords: ["D", "Dmaj7", "G", "D/F#", "Em7", "Bm", "Em7", "A7", "D", "D7", "G", "Gm", "D/A", "Bm7", "Em7,A7", "D"],
    melody: ["F#5:1.5 E5:0.5 D5:1", "C#5:2 A4:1", "B4:1 D5:1 G5:1", "F#5:3", "G5:1.5 F#5:0.5 E5:1", "D5:2 B4:1", "G4:1 B4:1 D5:1", "C#5:3", "F#5:1.5 E5:0.5 D5:1", "C5:2 A4:1", "B4:1 D5:1 B5:1", "Bb5:2 G5:1", "A5:1.5 F#5:0.5 D5:1", "B4:1 D5:1 F#5:1", "E5:1 G4:1 C#5:1", "D5:3"],
    words: ["Baja la marea,", "sube la mañana.", "Deja en la arena", "conchas y campanas.", "Lo que me presta", "lo devuelvo entero:", "limpia la orilla,", "limpio el sendero."] },
  { id: "puelche", zone: "represa", title: "El río baja cantando", by: "Cajón del Puelche", bpm: 104, bar: 3, mood: "Nace en la nieve y termina en el mar.",
    chords: ["G", "D/F#", "Em7", "D", "Cmaj7", "G/B", "Am7", "D7", "C", "G/B", "Am7", "B7", "Em", "Cmaj7", "D7", "G"],
    melody: ["B4:0.5 C5:0.5 D5:1 G5:1", "F#5:1.5 E5:0.5 D5:1", "E5:0.5 D5:0.5 B4:1 G4:1", "A4:3", "G4:0.5 A4:0.5 B4:1 E5:1", "D5:1.5 B4:0.5 G4:1", "A4:0.5 B4:0.5 C5:1 E5:1", "D5:3", "E5:0.5 F#5:0.5 G5:1 C6:1", "B5:1.5 A5:0.5 G5:1", "A5:0.5 G5:0.5 E5:1 C5:1", "D#5:1 F#5:1 B4:1", "G5:0.5 F#5:0.5 E5:1 B4:1", "C5:0.5 D5:0.5 E5:1 G5:1", "F#5:1 E5:0.5 D5:0.5 A4:1", "G4:3"],
    words: ["Nace en la nieve chiquito,", "baja cantando después.", "Riega el maíz y el molino,", "moja a los niños los pies.", "Nadie le puso cerrojo,", "nadie le quiera poner;", "agua que tiene un dueño", "ya no me calma la sed."] },
  { id: "pehuenal", zone: "reserva", title: "Mil inviernos", by: "Reserva de Araucarias", bpm: 72, bar: 3, mood: "Lenta, como crece un árbol.",
    chords: ["Am", "Am/G", "Fmaj7", "E7", "Am", "C/G", "Dm7", "E7", "F", "C/E", "Dm7", "Am", "F", "C/G", "E7", "A"],
    melody: ["E4:1 A4:1 B4:1", "C5:2 B4:1", "A4:1 C5:1 E5:1", "D5:1 B4:2", "E4:1 A4:1 B4:1", "E5:2 D5:1", "C5:1.5 A4:0.5 F4:1", "G#4:3", "A4:1 C5:1 F5:1", "E5:1.5 D5:0.5 C5:1", "D5:1 F5:1 A5:1", "E5:3", "A5:1.5 G5:0.5 F5:1", "E5:1 C5:1 G4:1", "B4:1.5 C5:0.5 G#4:1", "A4:3"],
    words: ["Mil inviernos en la rama,", "mil veranos sin caer.", "Dame un poco de tu calma,", "yo te cuido hasta crecer.", "Un piñón cabe en la mano,", "un bosque cabe en él;", "camina lento, mi hermano,", "que todo tarda en volver."] },
  // Raíces: folclor. Salvo las dos primeras, son piezas propias.
  // Tradición chilena, cotejada con partitura (ver CREDITOS.md); el acompañamiento es propio.
  { id: "pollitos", shelf: "Raíces", title: "Los pollitos dicen", by: "Ismael Parraguez, 1907", bpm: 96, bar: 4, mood: "La escribió un profesor chileno y la canta medio mundo.",
    chords: ["C", "F,C", "G7,C", "G7,C", "C", "F,C", "G7,C", "G7,C", "C", "F,C", "G7,C", "G7,C"],
    melody: ["C5:0.5 D5:0.5 E5:0.5 F5:0.5 G5:1 G5:1", "A5:0.5 C6:0.5 A5:0.5 C6:0.5 G5:1 G5:1", "F5:0.5 F5:0.5 F5:0.5 G5:0.5 E5:1 E5:1", "D5:0.5 D5:0.5 D5:0.5 E5:0.5 C5:1 C5:1", "C5:0.5 D5:0.5 E5:0.5 F5:0.5 G5:1 G5:1", "A5:0.5 C6:0.5 A5:0.5 C6:0.5 G5:1 G5:1", "F5:0.5 F5:0.5 F5:0.5 G5:0.5 E5:1 E5:1", "D5:0.5 D5:0.5 D5:0.5 E5:0.5 C5:1 C5:1", "C5:0.5 D5:0.5 E5:0.5 F5:0.5 G5:1 G5:1", "A5:0.5 C6:0.5 A5:0.5 C6:0.5 G5:1 G5:1", "F5:0.5 F5:0.5 F5:0.5 G5:0.5 E5:1 E5:1", "D5:0.5 D5:0.5 D5:0.5 E5:0.5 C5:1 C5:1"],
    words: ["Los pollitos dicen: pío, pío, pío,", "cuando tienen hambre, cuando tienen frío.", "La gallina busca el maíz y el trigo,", "les da la comida y les presta abrigo.", "Bajo sus dos alas, acurrucaditos,", "duermen los pollitos hasta el otro día."] },
  { id: "donamaria", shelf: "Raíces", title: "Señora Doña María", by: "Tradicional de Chile", bpm: 84, bar: 3, mood: "Villancico de campo: se mece más de lo que se toca.",
    chords: ["N", "D", "D", "A7", "D", "D", "D", "A7", "D", "G", "G", "G", "D", "D", "D", "A7", "D", "D", "D", "A7", "D"],
    melody: ["-:2.5 D4:0.5", "F#4:0.5 F#4:0.75 E4:0.25 F#4:0.5 G4:1", "A4:1 A4:1.5 B4:0.5", "G4:0.5 G4:0.75 F#4:0.25 G4:0.5 A4:1", "F#4:1 F#4:1.5 D4:0.5", "F#4:0.5 F#4:0.75 E4:0.25 F#4:0.5 G4:1", "A4:1 A4:1.5 B4:0.5", "G4:0.5 G4:0.75 F#4:0.25 G4:0.5 A4:1", "F#4:1 F#4:1.5 D4:0.5", "B4:0.5 B4:0.75 A4:0.25 B4:0.5 A4:1", "B4:1 B4:1.5 A4:0.5", "B4:0.5 B4:0.75 A4:0.25 B4:0.5 D5:1", "A4:1 A4:1 F#4:0.5 G4:0.5", "A4:2 F#4:0.5 G4:0.5", "A4:2.5 B4:0.5", "G4:0.5 G4:0.75 F#4:0.25 G4:0.5 A4:1", "F#4:2 F#4:0.5 G4:0.5", "A4:2 F#4:0.5 G4:0.5", "A4:2.5 B4:0.5", "G4:0.5 G4:0.75 F#4:0.25 G4:0.5 A4:1", "F#4:3"] },
  { id: "arpillera", shelf: "Raíces", title: "Carta en arpillera", by: "Patitas al Rescate", bpm: 112, bar: 3, mood: "Tonada bordada con hilo de lana, puntada a puntada.",
    chords: ["Em", "B7/D#", "Em/D", "Cmaj7", "Am7", "D7", "G", "B7", "Em", "E7", "Am", "D7", "G", "C,Am", "B7", "Em"],
    melody: ["B4:1 E5:1 F#5:0.5 G5:0.5", "F#5:1.5 D#5:0.5 B4:1", "G4:1 B4:1 E5:1", "D5:0.5 C5:0.5 B4:2", "A4:1 C5:1 E5:1", "F#5:1.5 E5:0.5 D5:1", "B4:0.5 D5:0.5 G5:2", "F#5:3", "G5:1 F#5:1 E5:1", "G#5:1.5 F#5:0.5 E5:1", "A5:1.5 G5:0.5 E5:1", "F#5:0.5 A5:0.5 C6:1 A5:1", "B5:2 G5:1", "E5:1 G5:0.5 E5:0.5 C5:1", "B4:1 D#5:1 F#5:1", "E5:3"],
    words: ["Con hilo rojo y paciencia", "le bordo al cerro una flor.", "La aguja sabe del frío,", "la lana sabe de sol.", "Que vuelva el agua a su cauce,", "que vuelva el pájaro al nido;", "lo que se cose entre todos", "no lo descose el olvido."] },
  { id: "surco", shelf: "Raíces", title: "Guitarra de surco", by: "Patitas al Rescate", bpm: 88, bar: 4, mood: "Para manos que siembran y manos que apagan.",
    chords: ["Am", "G", "Fmaj7", "E7", "Am", "C/G", "Dm7,E7", "Am", "F", "G", "Em7", "Am", "Dm7", "G,C", "Dm7,E7", "Am"],
    melody: ["A4:0.5 B4:0.5 C5:1.5 D5:0.5 E5:1", "D5:1.5 B4:0.5 G4:2", "A4:0.5 C5:0.5 E5:1.5 D5:0.5 C5:1", "B4:3 -:1", "A4:0.5 B4:0.5 C5:1.5 D5:0.5 E5:1", "G5:1.5 E5:0.5 C5:2", "D5:0.5 F5:0.5 A5:1 G#5:1 E5:1", "A4:3 -:1", "C5:0.5 F5:0.5 A5:1.5 G5:0.5 F5:1", "D5:0.5 G5:0.5 B5:1.5 A5:0.5 G5:1", "G5:1 E5:0.5 D5:0.5 B4:2", "C5:1 A4:3", "F5:1 E5:0.5 D5:0.5 A5:2", "G5:1.5 F5:0.5 E5:1 C5:1", "D5:1 F5:0.5 D5:0.5 B4:1 G#4:1", "A4:4"],
    words: ["Abro la tierra despacio,", "dejo caer una voz.", "Crece si alguien la riega,", "crece mejor entre dos.", "Manos con barro y guitarra,", "surco, semilla y canción;", "nadie se lleva la lluvia,", "nadie le pone patrón."] },
  { id: "quinua", shelf: "Raíces", hand: "huayno", title: "Huayno de la quinua", by: "Patitas al Rescate", bpm: 104, bar: 4, mood: "Del altiplano: se baila zapateando sobre la quinua seca.",
    chords: ["Am", "C", "G", "Am", "Am", "C", "Em7", "Am", "F", "C", "F", "C", "G", "Em7", "Am,Em7", "Am"],
    melody: ["E5:1 G5:0.5 E5:0.5 D5:0.5 C5:0.5 A4:1", "C5:0.5 D5:0.5 E5:1 G5:2", "D5:0.5 E5:0.5 D5:0.5 B4:0.5 G4:1 B4:1", "A4:1 C5:0.5 A4:0.5 A4:2", "E5:1 G5:0.5 E5:0.5 A5:1 G5:1", "G5:0.5 E5:0.5 C5:1 E5:2", "D5:0.5 E5:0.5 D5:0.5 B4:0.5 G4:1 E4:1", "A4:3 -:1", "A5:1 C6:0.5 A5:0.5 G5:0.5 F5:0.5 A5:1", "G5:1 E5:0.5 G5:0.5 C6:2", "A5:1 C6:0.5 A5:0.5 F5:1 A5:1", "G5:1 E5:3", "D5:1 G5:0.5 D5:0.5 B4:1 D5:1", "E5:0.5 G5:0.5 E5:0.5 D5:0.5 B4:2", "A4:0.5 C5:0.5 E5:0.5 D5:0.5 C5:0.5 B4:0.5 G4:1", "A4:3 -:1"] },
  { id: "panuelo", shelf: "Raíces", hand: "cueca", title: "Cueca del pañuelo a lunares", by: "Patitas al Rescate", bpm: 168, bar: 3, mood: "Vuelta, media luna y zapateo. ¡Tiqui tiqui ti!",
    chords: ["D", "D", "A7", "A7", "A7", "A7", "D", "D7", "G", "D/F#", "A7", "D", "G,Gm", "D/A", "A7", "D"],
    melody: ["F#5:0.5 F#5:0.5 F#5:0.5 G5:0.5 A5:1", "A5:0.5 F#5:0.5 D5:1 F#5:1", "E5:0.5 E5:0.5 E5:0.5 F#5:0.5 G5:1", "G5:0.5 E5:0.5 C#5:2", "E5:0.5 E5:0.5 G5:0.5 B5:0.5 A5:1", "G5:0.5 F#5:0.5 E5:0.5 D5:0.5 C#5:1", "D5:0.5 F#5:0.5 A5:1.5 F#5:0.5", "D5:2 -:0.5 D5:0.5", "B5:1 G5:0.5 B5:0.5 A5:0.5 G5:0.5", "A5:1 F#5:0.5 A5:0.5 F#5:0.5 D5:0.5", "G5:0.5 F#5:0.5 E5:0.5 C#5:0.5 A4:1", "D5:1 F#5:2", "B5:1 G5:0.5 Bb5:1 G5:0.5", "A5:0.5 F#5:0.5 D5:0.5 F#5:0.5 A5:1", "C#5:0.5 E5:0.5 G5:0.5 E5:0.5 C#5:1", "D5:3"] },
  { id: "palafito", shelf: "Raíces", title: "Vals del palafito", by: "Patitas al Rescate", bpm: 144, bar: 3, mood: "Chiloé con lluvia: el agua debajo y el acordeón arriba.",
    chords: ["G", "G/B", "Am7", "D7", "Am7", "D7", "G", "E7", "Am", "D7", "G/B", "Em", "C", "Cm", "G/D,D7", "G"],
    melody: ["B4:1.5 C5:0.5 D5:1", "G5:2 D5:1", "C5:1.5 D5:0.5 E5:1", "A5:2 F#5:1", "G5:1 E5:1 C5:1", "D5:1 F#5:1 A5:1", "B5:1.5 A5:0.5 G5:1", "G#5:3", "A5:1.5 B5:0.5 C6:1", "A5:1 F#5:1 D5:1", "G5:1.5 A5:0.5 B5:1", "G5:2 E5:1", "E5:1 G5:1 C6:1", "C6:1 G5:1 Eb5:1", "D5:1.5 E5:0.5 F#5:1", "G5:3"] },
  // Aventuras: piezas propias con el aire de las consolas de los noventa. Ninguna cita una melodía ajena.
  { id: "cristales", shelf: "Aventuras", hand: "still", title: "Preludio de la gruta", by: "Patitas al Rescate", bpm: 84, bar: 4, mood: "Gota a gota, la piedra aprende música.",
    chords: ["Cmaj7", "G/B", "Am7", "Em7", "Fmaj7", "C/E", "Dm7", "G7", "Abmaj7", "Bb", "C/G", "A7", "Dm7", "G7", "Fmaj7,Fm", "C"],
    melody: ["E5:0.5 B4:0.5 G4:0.5 B4:0.5 E5:1 G5:1", "D5:0.5 B4:0.5 G4:0.5 B4:0.5 D5:2", "C5:0.5 G4:0.5 E4:0.5 G4:0.5 C5:1 E5:1", "B4:0.5 G4:0.5 E4:0.5 G4:0.5 B4:2", "A4:0.5 C5:0.5 E5:0.5 C5:0.5 A5:1 G5:1", "E5:0.5 G5:0.5 C6:1.5 G5:0.5 E5:1", "F5:0.5 D5:0.5 A4:0.5 D5:0.5 F5:1 A5:1", "G5:3 F5:1", "Eb5:0.5 C5:0.5 Ab4:0.5 C5:0.5 G5:1 Eb5:1", "F5:0.5 D5:0.5 Bb4:0.5 D5:0.5 Bb5:2", "E5:0.5 C5:0.5 G4:0.5 C5:0.5 C6:1 G5:1", "C#5:0.5 E5:0.5 A5:1 G5:1 E5:1", "F5:1 A5:0.5 F5:0.5 D5:2", "B4:0.5 D5:0.5 G5:1 F5:1 D5:1", "E5:1 A5:1 Ab5:1 F5:1", "E5:4"] },
  { id: "molino", shelf: "Aventuras", title: "Aldea con molino", by: "Patitas al Rescate", bpm: 108, bar: 3, mood: "Pan, gallinas y un consejo que nadie pidió.",
    chords: ["F", "C/E", "Dm7", "Am7", "Bb", "F/A", "Gm7", "C7", "F", "Dm7", "Gm7", "C7", "Am7", "D7", "Gm7,C7", "F"],
    melody: ["C5:0.5 D5:0.5 F5:1 A5:1", "G5:1.5 F5:0.5 E5:1", "F5:0.5 E5:0.5 D5:1 A4:1", "C5:3", "D5:0.5 C5:0.5 Bb4:1 D5:1", "C5:1.5 A4:0.5 F4:1", "G4:1 Bb4:1 A4:1", "G4:2 -:1", "C5:0.5 D5:0.5 F5:1 A5:1", "A5:1.5 G5:0.5 F5:1", "Bb5:1 A5:0.5 G5:0.5 D5:1", "E5:1 G5:1 Bb5:1", "A5:1.5 G5:0.5 E5:1", "F#5:1 A5:1 C6:1", "Bb5:1 G5:0.5 E5:1 C5:0.5", "F5:3"] },
  { id: "nave", shelf: "Aventuras", hand: "march", title: "Nave de papel", by: "Patitas al Rescate", bpm: 118, bar: 4, mood: "Doblada en clase, lanzada en el recreo.",
    chords: ["C", "F/C", "C", "G/B", "Am", "F", "D7", "G", "C", "E7", "Am", "C7", "F", "Fm,C", "Dm7,G7", "C"],
    melody: ["C5:0.5 D5:0.5 E5:1.5 C5:0.5 A5:1", "F5:1 E5:0.5 F5:0.5 A5:2", "G5:1.5 E5:0.5 C5:1 E5:1", "D5:3 G4:1", "A4:0.5 B4:0.5 C5:1.5 A4:0.5 E5:1", "F5:1 A5:1 G5:1 F5:1", "F#5:1.5 E5:0.5 D5:1 A5:1", "G5:3 G4:1", "C5:0.5 D5:0.5 E5:1.5 G5:0.5 C6:1", "G#5:1 B5:1 E5:2", "A5:1 C6:1 B5:0.5 A5:0.5 E5:1", "G5:2 Bb5:2", "A5:1.5 G5:0.5 F5:1 C5:1", "Ab5:1.5 F5:0.5 G5:2", "F5:1 D5:1 B4:1 D5:1", "C5:3 -:1"] },
  { id: "sendero", shelf: "Aventuras", hand: "march", title: "Pasto hasta la rodilla", by: "Patitas al Rescate", bpm: 126, bar: 4, mood: "Merienda en el bolso y ni idea del camino.",
    chords: ["G", "G/B", "C", "D", "Em", "Bm", "Am7", "D7", "G", "B7", "Em", "C", "G/D", "E7", "Am7,D7", "G"],
    melody: ["D5:0.5 G5:0.5 G5:0.5 A5:0.5 B5:1 G5:1", "D5:1.5 E5:0.5 D5:1 B4:1", "C5:0.5 E5:0.5 E5:0.5 F#5:0.5 G5:1 E5:1", "D5:1 F#5:1 A5:2", "G5:0.5 F#5:0.5 E5:1 B4:1 E5:1", "D5:1 F#5:1 B4:2", "C5:0.5 B4:0.5 A4:0.5 C5:0.5 E5:1 G5:1", "F#5:1 A5:1 D5:1 -:1", "D5:0.5 G5:0.5 G5:0.5 A5:0.5 B5:1 G5:1", "D#5:0.5 F#5:0.5 B5:1 A5:1 F#5:1", "G5:1.5 F#5:0.5 E5:2", "C5:0.5 E5:0.5 G5:0.5 E5:0.5 C6:1 A5:1", "B5:1.5 G5:0.5 D5:1 G5:1", "G#5:1 B5:0.5 G#5:0.5 E5:2", "A5:0.5 G5:0.5 E5:1 F#5:1 D5:1", "G5:2 G4:1 -:1"] },
  { id: "pueblito", shelf: "Aventuras", title: "Siesta en la plaza", by: "Patitas al Rescate", bpm: 80, bar: 4, mood: "Ni el perro ladra antes de las cuatro.",
    chords: ["Bbmaj7", "F/A", "Gm7", "Dm", "Ebmaj7", "Bb/D", "Cm7", "F7", "Bbmaj7", "D7", "Gm7", "Bb7", "Ebmaj7", "Ebm", "Cm7,F7", "Bb"],
    melody: ["D5:1.5 C5:0.5 D5:1 F5:1", "C5:3 A4:1", "Bb4:1.5 A4:0.5 Bb4:1 D5:1", "A4:3 F4:1", "G4:0.5 Bb4:0.5 D5:1 C5:1 Bb4:1", "F5:1.5 D5:0.5 Bb4:2", "Eb5:1 D5:1 C5:1 G4:1", "A4:1 C5:3", "D5:1.5 C5:0.5 D5:1 Bb5:1", "A5:1.5 F#5:0.5 D5:2", "G5:1 F5:0.5 D5:0.5 Bb4:1 D5:1", "F5:2 Ab5:2", "G5:1.5 F5:0.5 Eb5:1 D5:1", "F#5:1.5 Eb5:0.5 Bb4:2", "C5:1 Eb5:1 D5:0.5 C5:0.5 A4:1", "Bb4:4"] },
  { id: "colina", shelf: "Aventuras", hand: "drive", title: "Bajada sin frenos", by: "Patitas al Rescate", bpm: 136, bar: 4, mood: "La bici es prestada. El susto, no.",
    chords: ["A", "E/G#", "F#m7", "D", "A", "E/G#", "Bm7", "E7", "D", "E", "C#m7", "F#m", "D", "Dm", "Bm7,E7", "A"],
    melody: ["E5:0.5 A5:1 A5:0.5 G#5:0.5 A5:0.5 B5:1", "G#5:0.5 E5:1 B4:0.5 E5:2", "C#5:0.5 F#5:1 F#5:0.5 E5:0.5 F#5:0.5 A5:1", "F#5:0.5 D5:1 A4:0.5 D5:2", "E5:0.5 A5:1 A5:0.5 G#5:0.5 A5:0.5 B5:1", "G#5:0.5 B5:1 G#5:0.5 E5:2", "D5:0.5 F#5:1 D5:0.5 A5:1 F#5:1", "E5:1.5 G#5:0.5 B5:1 -:1", "F#5:0.5 A5:1 F#5:0.5 D5:1 F#5:1", "G#5:0.5 B5:1 G#5:0.5 E5:1 G#5:1", "E5:0.5 G#5:1 E5:0.5 B5:1 G#5:1", "A5:1 F#5:1 C#5:2", "D5:0.5 F#5:1 A5:0.5 F#5:1 D5:1", "D5:0.5 F5:1 A5:0.5 F5:2", "D5:0.5 F#5:0.5 B5:1 G#5:1 E5:1", "A5:3 -:1"] },
  { id: "medianoche", shelf: "Aventuras", title: "Luces de medianoche", by: "Patitas al Rescate", bpm: 92, bar: 4, mood: "La ciudad de noche, vista desde muy arriba.",
    chords: ["Gmaj7", "F#m7", "Em7", "A7", "Dmaj7", "B7", "Em7,A7", "Dmaj7", "Gmaj7", "Gm", "F#m7", "B7", "Em7", "Gm,A7", "Dmaj7,Gm", "D"],
    melody: ["B4:0.5 D5:0.5 F#5:2 E5:1", "C#5:1.5 A4:0.5 E5:2", "G4:0.5 B4:0.5 D5:2 B4:1", "C#5:3 -:0.5 A4:0.5", "F#5:1.5 E5:0.5 C#5:1 A4:1", "D#5:1.5 F#5:0.5 A5:2", "G5:1 E5:1 C#5:0.5 E5:0.5 G5:1", "F#5:3 -:1", "B4:0.5 D5:0.5 F#5:1 A5:1 B5:1", "Bb5:1.5 G5:0.5 D5:2", "A5:1 E5:1 C#5:1 E5:1", "D#5:1 F#5:1 B5:2", "G5:1.5 F#5:0.5 E5:1 B4:1", "D5:1 Bb4:1 C#5:1 E5:1", "F#5:2 G5:1 Bb5:1", "A5:4"] },
  { id: "engranajes", shelf: "Aventuras", hand: "drive", title: "Turno de los engranajes", by: "Patitas al Rescate", bpm: 150, bar: 4, mood: "Aceite, tuerca y a cantar encima del ruido.",
    chords: ["Em", "Em/D", "Cmaj7", "B7", "Em", "G", "Am7", "B7", "C", "D", "Bm7", "Em", "Am7", "D7", "C,B7", "Em"],
    melody: ["E5:0.5 B4:0.5 E5:0.5 G5:1 F#5:0.5 E5:1", "D5:0.5 B4:0.5 D5:0.5 F#5:1 E5:0.5 B4:1", "C5:0.5 G4:0.5 C5:0.5 E5:1 G5:0.5 E5:1", "D#5:1 F#5:1 B5:2", "E5:0.5 B4:0.5 E5:0.5 G5:1 F#5:0.5 E5:1", "G5:0.5 D5:0.5 G5:0.5 B5:1 A5:0.5 G5:1", "A5:0.5 E5:0.5 A5:0.5 C6:1 B5:0.5 A5:1", "B5:1 A5:0.5 F#5:0.5 D#5:2", "G5:1.5 E5:0.5 C5:1 G5:1", "A5:1.5 F#5:0.5 D5:1 A5:1", "B5:1 A5:0.5 F#5:0.5 D5:1 F#5:1", "G5:1 E5:3", "C5:0.5 E5:0.5 A5:1.5 G5:0.5 E5:1", "F#5:0.5 A5:0.5 C6:1.5 A5:0.5 F#5:1", "G5:1 E5:1 D#5:1 F#5:1", "E5:3 -:1"] },
  { id: "torre", shelf: "Aventuras", hand: "drive", title: "La torre del engranaje", by: "Patitas al Rescate", bpm: 152, bar: 4, mood: "Muchos escalones. Respira, y sube.",
    chords: ["Cm", "Cm", "Abmaj7", "G7", "Cm", "Eb", "Fm", "G7", "Ab", "Bb", "Gm", "Cm", "Fm", "Bb7", "Ab,G7", "C"],
    melody: ["C5:0.5 D5:0.5 Eb5:0.5 G5:1.5 F5:1", "Eb5:0.5 D5:0.5 C5:1 G4:2", "C5:0.5 D5:0.5 Eb5:0.5 Ab5:1.5 G5:1", "F5:1 D5:1 B4:2", "C5:0.5 D5:0.5 Eb5:0.5 G5:1.5 Bb5:1", "G5:1 Eb5:1 Bb4:2", "Ab5:1.5 G5:0.5 F5:1 C5:1", "D5:1 F5:1 G5:2", "C6:2 Ab5:1 Eb5:1", "Bb5:2 F5:1 D5:1", "Bb5:1 G5:1 D5:1 G5:1", "Eb5:3 -:1", "F5:0.5 G5:0.5 Ab5:1 C6:1 Ab5:1", "F5:0.5 G5:0.5 Ab5:1 Bb5:1 D5:1", "Eb5:1 Ab5:1 G5:1 B4:1", "C5:3 -:1"] },
  // Para cualquier piano: clásicos de dominio público.
  { id: "coro", title: "Coro nupcial de «Lohengrin»", by: "Richard Wagner", bpm: 72, bar: 4, mood: "Para entrar despacio, aunque sea a la cocina.",
    chords: ["C", "G,C", "C,F", "G", "C", "G,C", "C", "Dm,C"],
    melody: ["G4:1 C5:0.75 C5:0.25 C5:2", "G4:1 D5:0.75 B4:0.25 C5:2", "G4:1 C5:0.75 F5:0.25 F5:1 E5:0.75 D5:0.25", "C5:1 B4:0.75 C5:0.25 D5:2", "G4:1 C5:0.75 C5:0.25 C5:2", "G4:1 D5:0.75 B4:0.25 C5:2", "G4:1 C5:0.75 E5:0.25 G5:1 E5:0.75 C5:0.25", "A4:1 D5:0.75 E5:0.25 C5:2"] },
  { id: "valquirias", title: "La cabalgata de las valquirias", by: "Richard Wagner", bpm: 88, bar: 3, mood: "Cascos, viento y ninguna intención de frenar.",
    chords: ["Am", "Am", "C", "C", "C", "C", "Em", "E", "Am", "Am", "C", "Am"],
    melody: ["A4:0.5 E4:0.17 A4:0.33 C5:1 A4:1", "C5:0.5 A4:0.17 C5:0.33 E5:1 C5:1", "E5:0.5 C5:0.17 E5:0.33 G5:1 G4:1", "C5:0.5 G4:0.17 C5:0.33 E5:2", "C5:0.5 G4:0.17 C5:0.33 E5:1 C5:1", "E5:0.5 C5:0.17 E5:0.33 G5:1 E5:1", "G5:0.5 E5:0.17 G5:0.33 B5:1 B4:1", "E5:0.5 B4:0.17 E5:0.33 G#5:2", "A4:0.5 E4:0.17 A4:0.33 C5:1 A4:1", "C5:0.5 A4:0.17 C5:0.33 E5:1 C5:1", "E5:0.5 C5:0.17 E5:0.33 G5:1 E5:1", "A5:3"] },
  { id: "canon", title: "Canon en re", by: "Johann Pachelbel", bpm: 66, bar: 4, mood: "Ocho acordes que caben en una vida.",
    chords: ["D,A", "Bm,F#m", "G,D", "G,A", "D,A", "Bm,F#m", "G,D", "G,A", "D,A", "Bm,F#m", "G,D", "G,A", "D"],
    melody: ["F#5:2 E5:2", "D5:2 C#5:2", "B4:2 A4:2", "B4:2 C#5:2", "D5:2 C#5:2", "B4:2 A4:2", "G4:2 F#4:2", "G4:2 E4:2", "D5:1 F#5:1 A5:1 G5:1", "F#5:1 D5:1 F#5:1 E5:1", "D5:1 B4:1 D5:1 A5:1", "G5:1 B5:1 A5:1 G5:1", "F#5:4"] },
  { id: "nanabrahms", title: "Canción de cuna", by: "Johannes Brahms", bpm: 76, bar: 3, mood: "Se toca bajito, como quien cierra una puerta.",
    chords: ["N", "C", "C", "C", "C", "G", "G", "G", "C", "F", "C", "F", "C", "F", "C", "G", "C"],
    melody: ["-:2 E4:0.5 E4:0.5", "G4:1.5 E4:0.5 E4:1", "G4:2 E4:0.5 G4:0.5", "C5:1 B4:1.5 A4:0.5", "A4:1 G4:1 D4:0.5 E4:0.5", "F4:1 D4:1 D4:0.5 E4:0.5", "F4:2 D4:0.5 F4:0.5", "B4:0.5 A4:0.5 G4:1 B4:1", "C5:2 C4:0.5 C4:0.5", "C5:2 A4:0.5 F4:0.5", "G4:2 E4:0.5 C4:0.5", "F4:1 G4:1 A4:1", "G4:2 C4:0.5 C4:0.5", "C5:2 A4:0.5 F4:0.5", "G4:2 E4:0.5 C4:0.5", "F4:1 E4:1 D4:1", "C4:3"] },
  { id: "cisnes", title: "El lago de los cisnes", by: "Piotr Ilich Chaikovski", bpm: 92, bar: 4, mood: "Agua quieta, y algo que se acerca.",
    chords: ["Am", "Am", "Am,F", "Dm,Am", "Am", "Am", "Am,F", "Am"],
    melody: ["E5:2 A4:0.5 B4:0.5 C5:0.5 D5:0.5", "E5:1.5 C5:0.5 E5:1.5 C5:0.5", "E5:1.5 A4:0.5 C5:0.5 A4:0.5 F4:0.5 C5:0.5", "A4:2.5 D5:0.5 C5:0.5 B4:0.5", "E5:2 A4:0.5 B4:0.5 C5:0.5 D5:0.5", "E5:1.5 C5:0.5 E5:1.5 C5:0.5", "E5:1.5 A4:0.5 C5:0.5 A4:0.5 F4:0.5 C5:0.5", "A4:4"] },
  { id: "manana", title: "La mañana, de «Peer Gynt»", by: "Edvard Grieg", bpm: 84, bar: 3, mood: "Sale el sol y nadie le ha dado permiso.",
    chords: ["Bb", "Bb", "Gm", "Bb", "D", "D", "Bm", "D", "Bb", "Bb", "Gm", "Bb"],
    melody: ["F5:0.5 D5:0.5 C5:0.5 Bb4:0.5 C5:0.5 D5:0.5", "F5:0.5 D5:0.5 C5:0.5 Bb4:0.5 C5:0.25 D5:0.25 C5:0.25 D5:0.25", "F5:0.5 D5:0.5 F5:0.5 G5:0.5 D5:0.5 G5:0.5", "F5:0.5 D5:0.5 C5:0.5 Bb4:1.5", "A5:0.5 F#5:0.5 E5:0.5 D5:0.5 E5:0.5 F#5:0.5", "A5:0.5 F#5:0.5 E5:0.5 D5:0.5 E5:0.25 F#5:0.25 E5:0.25 F#5:0.25", "A5:0.5 F#5:0.5 A5:0.5 B5:0.5 F#5:0.5 B5:0.5", "A5:0.5 F#5:0.5 E5:0.5 D5:1.5", "F5:0.5 D5:0.5 C5:0.5 Bb4:0.5 C5:0.5 D5:0.5", "F5:0.5 D5:0.5 C5:0.5 Bb4:0.5 C5:0.25 D5:0.25 C5:0.25 D5:0.25", "F5:0.5 D5:0.5 F5:0.5 G5:0.5 D5:0.5 G5:0.5", "F5:0.5 D5:0.5 C5:0.5 Bb4:1.5"] },
  { id: "montana", hand: "march", title: "En la gruta del rey de la montaña", by: "Edvard Grieg", bpm: 116, bar: 4, mood: "De puntillas. Luego, ya no tanto.",
    chords: ["Am", "B,Bb", "Am", "C", "E", "Am,E", "E", "Am,E", "Am", "B,Bb", "Am", "Am"],
    melody: ["A4:0.5 B4:0.5 C5:0.5 D5:0.5 E5:0.5 C5:0.5 E5:1", "Eb5:0.5 B4:0.5 Eb5:1 D5:0.5 Bb4:0.5 D5:1", "A4:0.5 B4:0.5 C5:0.5 D5:0.5 E5:0.5 C5:0.5 E5:0.5 A5:0.5", "G5:0.5 E5:0.5 C5:0.5 E5:0.5 G5:2", "E5:0.5 F#5:0.5 G#5:0.5 A5:0.5 B5:0.5 G#5:0.5 B5:1", "C6:0.5 G#5:0.5 C6:1 B5:0.5 G#5:0.5 B5:1", "E5:0.5 F#5:0.5 G#5:0.5 A5:0.5 B5:0.5 G#5:0.5 B5:1", "C6:0.5 G#5:0.5 C6:1 B5:2", "A4:0.5 B4:0.5 C5:0.5 D5:0.5 E5:0.5 C5:0.5 E5:1", "Eb5:0.5 B4:0.5 Eb5:1 D5:0.5 Bb4:0.5 D5:1", "A4:0.5 B4:0.5 C5:0.5 D5:0.5 E5:0.5 C5:0.5 E5:0.5 A5:0.5", "A5:1 E5:1 A4:2"] },
  { id: "nuevomundo", hand: "still", title: "Largo de la «Sinfonía del Nuevo Mundo»", by: "Antonín Dvořák", bpm: 60, bar: 4, mood: "Volver a casa, visto desde muy lejos.",
    chords: ["C", "C", "G", "G", "C", "C", "G", "C", "F", "Em,Am", "F,Em", "Am", "C", "C", "G", "C"],
    melody: ["E5:1.5 G5:0.5 G5:2", "E5:1.5 D5:0.5 C5:2", "D5:1.5 E5:0.5 G5:1.5 E5:0.5", "D5:4", "E5:1.5 G5:0.5 G5:2", "E5:1.5 D5:0.5 C5:2", "D5:1.5 E5:0.5 D5:1.5 C5:0.5", "C5:4", "A5:1.5 C6:0.5 C6:2", "B5:1 G5:1 A5:2", "A5:1.5 C6:0.5 B5:1 G5:1", "A5:4", "E5:1.5 G5:0.5 G5:2", "E5:1.5 D5:0.5 C5:2", "D5:1.5 E5:0.5 D5:1.5 C5:0.5", "C5:4"] },
  { id: "minueto", title: "Minueto en sol", by: "Christian Petzold", bpm: 126, bar: 3, mood: "Mucho tiempo se creyó de Bach. Nadie se enojó.",
    chords: ["G", "G", "C", "G", "Am", "G", "D", "D", "G", "G", "C", "G", "Am", "G", "D", "G"],
    melody: ["D5:1 G4:0.5 A4:0.5 B4:0.5 C5:0.5", "D5:1 G4:1 G4:1", "E5:1 C5:0.5 D5:0.5 E5:0.5 F#5:0.5", "G5:1 G4:1 G4:1", "C5:1 D5:0.5 C5:0.5 B4:0.5 A4:0.5", "B4:1 C5:0.5 B4:0.5 A4:0.5 G4:0.5", "F#4:1 G4:0.5 A4:0.5 B4:0.5 G4:0.5", "A4:3", "D5:1 G4:0.5 A4:0.5 B4:0.5 C5:0.5", "D5:1 G4:1 G4:1", "E5:1 C5:0.5 D5:0.5 E5:0.5 F#5:0.5", "G5:1 G4:1 G4:1", "C5:1 D5:0.5 C5:0.5 B4:0.5 A4:0.5", "B4:1 C5:0.5 B4:0.5 A4:0.5 G4:0.5", "A4:1 B4:0.5 A4:0.5 G4:0.5 F#4:0.5", "G4:3"] },
  { id: "primavera", title: "La primavera", by: "Antonio Vivaldi", bpm: 96, bar: 4, mood: "Ventanas abiertas y pájaros opinando.",
    chords: ["C", "C", "C", "C,G", "C", "C", "C,G", "C"],
    melody: ["-:3.5 C5:0.5", "E5:0.5 E5:0.5 E5:0.5 D5:0.25 C5:0.25 G5:1.5 G5:0.25 F5:0.25", "E5:0.5 E5:0.5 E5:0.5 D5:0.25 C5:0.25 G5:1.5 G5:0.25 F5:0.25", "E5:0.5 F5:0.25 G5:0.25 F5:0.5 E5:0.5 D5:0.5 B4:0.5 G4:0.5 C5:0.5", "E5:0.5 E5:0.5 E5:0.5 D5:0.25 C5:0.25 G5:1.5 G5:0.25 F5:0.25", "E5:0.5 E5:0.5 E5:0.5 D5:0.25 C5:0.25 G5:1.5 G5:0.25 F5:0.25", "E5:0.5 F5:0.25 G5:0.25 F5:0.5 E5:0.5 D5:1.5 C5:0.5", "C5:4"] },
  { id: "mangasverdes", title: "Mangas verdes", by: "Tradicional inglesa", bpm: 104, bar: 3, mood: "Cuatro siglos dando vueltas, y sigue de moda.",
    chords: ["N", "Am", "C", "G", "Em", "Am", "F", "E", "E", "Am", "C", "G", "Em", "Am", "E", "Am", "Am", "C", "C", "G", "Em", "Am", "F", "E", "E", "C", "C", "G", "Em", "Am", "E", "Am"],
    melody: ["-:2 A4:1", "C5:2 D5:1", "E5:1.5 F#5:0.5 E5:1", "D5:2 B4:1", "G4:1.5 A4:0.5 B4:1", "C5:2 A4:1", "A4:1.5 G#4:0.5 A4:1", "B4:2 G#4:1", "E4:2 A4:1", "C5:2 D5:1", "E5:1.5 F#5:0.5 E5:1", "D5:2 B4:1", "G4:1.5 A4:0.5 B4:1", "C5:1.5 B4:0.5 A4:1", "G#4:1.5 F#4:0.5 G#4:1", "A4:3", "A4:3", "G5:3", "G5:1.5 F#5:0.5 E5:1", "D5:2 B4:1", "G4:1.5 A4:0.5 B4:1", "C5:2 A4:1", "A4:1.5 G#4:0.5 A4:1", "B4:2 G#4:1", "E4:3", "G5:3", "G5:1.5 F#5:0.5 E5:1", "D5:2 B4:1", "G4:1.5 A4:0.5 B4:1", "C5:1.5 B4:0.5 A4:1", "G#4:1.5 F#4:0.5 G#4:1", "A4:3"] },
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
  const m = /^([A-G])([#b]?)(maj7|m7|sus4|m|7)?(?:\/[A-G][#b]?)?$/.exec(name);
  if (!m) throw new Error(`Acorde desconocido: ${name}`);
  const root = 36 + STEP[m[1]] + lift(m[2]);
  const kind = m[3] ?? "";
  return [0, kind === "sus4" ? 5 : /^m(?!aj)/.test(kind) ? 3 : 4, 7, ...(kind === "maj7" ? [11] : kind.endsWith("7") ? [10] : [])].map((k) => root + k);
}

/** Una nota ya en su sitio. `hand`: melodía, acompañamiento o segundo pianista. */
export interface Tone { at: number; length: number; midi: number; hand: "tune" | "left" | "second"; loud: number }
export interface Sheet { tones: Tone[]; /** Pulsos totales. */ beats: number; /** Segundos por pulso. */ beat: number }
/** La nota del acorde más cercana por debajo de la melodía, a una distancia que suene bien. */
function harmony(midi: number, chord: number[]): number {
  for (let n = midi - 3; n > midi - 10; n--) if (chord.some((c) => (n - c) % 12 === 0)) return n;
  return midi - 12;
}
/** Bajo del acorde («C/E» lleva mi) y tres notas juntas en el centro del teclado, para que la mano no salte. */
function handOf(name: string): { bass: number; five: number; up: number[] } | null {
  const chord = chordOf(name);
  if (!chord.length) return null;
  const slash = name.split("/")[1], low = slash ? 36 + STEP[slash[0]] + lift(slash[1]) : chord[0];
  const up = (chord.length > 3 ? chord.slice(1) : chord).map((n) => { while (n < 53) n += 12; while (n > 64) n -= 12; return n; }).sort((a, b) => a - b);
  return { bass: low, five: slash ? low + 12 : chord[2], up };
}
/** Fuerza de cada momento: la frase crece hacia su centro y la canción, hacia el tercer cuarto. */
export function swell(song: Song, at: number): number {
  const phrase = song.bar * 4, all = song.melody.length * song.bar, k = at / all;
  return 0.74 + 0.16 * Math.sin(Math.PI * ((at % phrase + phrase) % phrase) / phrase) + 0.18 * Math.max(0, 1 - Math.abs(k - 0.66) / 0.3) - (k > 0.93 ? 0.12 : 0);
}
/** Rubato: se respira al cerrar la frase y se llega despacio al final. Lo que se baila va a tempo. */
export function pulse(song: Song, at: number): number {
  if (song.hand && song.hand !== "still") return 1;
  const phrase = song.bar * 4, all = song.melody.length * song.bar, close = ((at % phrase + phrase) % phrase) / phrase;
  return (close > 0.82 ? 0.9 : 1.02) * (at > all - song.bar * 1.5 ? 0.8 : 1);
}
/**
 * Escribe la partitura. A solas: melodía y mano izquierda, con una segunda voz
 * cuando la canción llega arriba. A cuatro patas: además, bajos en octava y
 * respuestas agudas entre frase y frase.
 */
export function arrange(song: Song, duet: boolean): Sheet {
  const tones: Tone[] = [], { bar } = song, bars = song.melody.length;
  song.melody.forEach((line, n) => {
    const from = n * bar, names = song.chords[n].split(","), nameAt = (k: number) => names[Math.min(names.length - 1, Math.floor(k / bar * names.length))];
    const hand = (k: number) => handOf(nameAt(k)), high = bars >= 12 && n >= bars / 2 && n < bars * 0.8;
    let at = from;
    for (const word of line.split(" ")) {
      const [name, size] = word.split(":"), length = Number(size), chord = chordOf(nameAt(at - from));
      if (name !== "-") {
        const midi = midiOf(name);
        tones.push({ at, length, midi, hand: "tune", loud: 1 });
        if ((duet || high) && chord.length && length >= 1) tones.push({ at, length, midi: harmony(midi, chord), hand: duet ? "second" : "left", loud: duet ? 0.5 : 0.36 });
      }
      // Respuesta del segundo piano en las notas largas.
      if (duet && chord.length && length >= 2) for (let k = 1; k < length * 2; k++) tones.push({ at: at + k / 2, length: 0.5, midi: chord[k % chord.length] + 48 + (k % 4 === 3 ? 12 : 0), hand: "second", loud: 0.26 });
      at += length;
    }
    const first = hand(0);
    if (!first) return;
    const put = (k: number, length: number, midis: number[], loud: number) => { for (const midi of midis) tones.push({ at: from + k, length, midi, hand: "left", loud }); };
    // Último compás: un acorde abierto, y a dejarlo sonar.
    if (n === bars - 1) { put(0, bar, [first.bass], 0.55); first.up.forEach((midi, i) => put(0.25 + i * 0.25, bar, [midi], 0.3)); put(1.25, bar, [first.up[0] + 12], 0.24); }
    else if (song.hand === "cueca") { put(0, 0.5, [first.bass], 0.6); put(1, 0.5, first.up.slice(1), 0.26); put(1.5, 0.5, [first.five], 0.42); put(2, 0.5, first.up, 0.22); put(2.5, 0.5, first.up.slice(2), 0.24); }
    else if (song.hand === "huayno") for (let k = 0; k < 4; k++) { const h = hand(k)!; put(k, 0.5, [k % 2 ? h.five : h.bass], 0.5); for (const late of [0.5, 0.75]) put(k + late, 0.22, h.up.slice(1), 0.22); }
    else if (bar === 3) { put(0, names.length > 1 ? 1.5 : 3, [first.bass], 0.58); for (const k of [1, 2]) { const h = hand(k)!; if (k === 2 && names.length > 1) put(1.5, 1.5, [h.bass], 0.42); put(k, 0.95, k === 1 ? h.up : h.up.slice(1), 0.23); } }
    else if (song.hand === "still") for (const k of [0, 2]) { const h = hand(k)!; if (!k || names.length > 1) put(k, names.length > 1 ? 2 : 4, [h.bass], 0.5); put(k + 0.5, 1.5, h.up, 0.24); }
    else if (song.hand === "march") for (let k = 0; k < 4; k++) { const h = hand(k)!; if (k % 2) put(k, 0.6, h.up, 0.26); else put(k, 1, [k && names.length === 1 ? h.five : h.bass], 0.55); }
    else if (song.hand === "drive") for (let k = 0; k < 8; k++) { const h = hand(k / 2)!; put(k / 2, 0.45, [k === 6 ? h.five : k === 7 ? h.up[1] : h.bass + (k % 2 ? 12 : 0)], k % 4 ? 0.3 : 0.5); }
    // Arpegio amplio: el bajo se queda y la mano sube y vuelve.
    else for (let k = 0; k < 8; k++) { const h = hand(k / 2)!, start = !k || k === 4 && names.length > 1; put(k / 2, start ? 4 / names.length : 1, [start ? h.bass : [h.up[0], h.bass + 12, h.up[1], h.up[2], h.up[0] + 12, h.up[2], h.up[1]][k - 1]], start ? 0.55 : 0.24); }
    if (duet) for (const k of [0, bar === 3 ? 1.5 : 2]) { const h = hand(k)!; tones.push({ at: from + k, length: 1.5, midi: Math.max(24, k && names.length === 1 ? h.five - 12 : h.bass - 12), hand: "second", loud: 0.4 }); }
  });
  for (const t of tones) t.loud *= swell(song, t.at);
  tones.sort((a, b) => a.at - b.at);
  return { tones, beats: bars * bar, beat: 60 / song.bpm };
}
/** Lo que se ofrece en un piano: primero la canción del lugar. */
export function songbook(zone: string | null | undefined): Song[] {
  const own = SONGS.filter((s) => s.zone && s.zone === zone);
  return [...own, ...SONGS.filter((s) => !s.zone)];
}
/** Verso que toca en un pulso, o nada si la canción no tiene letra. */
export const verseAt = (song: Song, beat: number): string | null => song.words?.[Math.floor(beat / (song.bar * 2))] ?? null;
