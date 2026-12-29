import type { SeaDef } from "../world/coast";
import { BEACH_FOLK } from "./beachCast";
import type { Outskirts } from "./outskirts";
import { withShops } from "./venueLooks";

/**
 * Caleta Pilpilén: el mar al norte, la arena, la costanera con su plaza y, al
 * sur, la caleta de pescadores y las dunas. Al oriente, el faro y sus pozas.
 */
export const BEACH_SEA: SeaDef = { z: -17.6, sand: 2.6 };
type Piece = Outskirts["pieces"][number];
const lamp = (x: number, z: number, i: number): Piece => ["streetlamp", x, z, 0.4, 0.4, 3, { variant: i % 3 }];
export const BEACH_OUT: Outskirts = withShops<Outskirts>({
  w: 112, d: 80, centerZ: 6, seed: 0x5ea0,
  bare: [{ x: 0, z: 13, w: 17, d: 11 }, { x: -15, z: 8, w: 82, d: 4.4 }, { x: 0, z: 35.4, w: 15, d: 9 }],
  map: {
    kind: "trail", sea: BEACH_SEA,
    streams: [{ width: 1.7, points: [[41, 47], [38, 37], [35.4, 27], [37.8, 19], [36.6, 13], [34.4, 5], [35.4, -4], [34, -12], [34.6, -21]] }],
    lake: { x: -38, z: 33, r: 5.2 },
    ponds: [{ x: 43.4, z: -9.6, r: 2.2 }, { x: 47.4, z: -12.6, r: 1.7 }],
    paths: [
      // La costanera y la playa.
      [[-50, 8], [-36, 8], [-20, 8], [0, 8], [14, 8], [26, 9.4], [36.6, 13], [44, 12], [48, 8]],
      [[0, 8], [0, 2], [-2, -5], [-14, -9.4], [-28, -8.4], [-40, -9.4], [-49, -5], [-50, 8]],
      [[-2, -5], [12, -8.4], [24, -7.4], [35.4, -4], [41, -4], [45, 1], [48, 8]], [[45, 1], [49.6, -4]],
      // La caleta y las dunas.
      [[0, 18.4], [0, 24], [-4, 28], [-8.6, 30]], [[0, 24], [8.8, 29.4], [18, 31], [25, 27], [27, 18], [26, 9.4]],
      [[-4, 28], [-18, 26.4], [-28, 24.6], [-29.4, 16], [-36, 8]], [[-18, 26.4], [-24, 38], [-36, 41.4], [-48, 37], [-50, 24], [-50, 8]],
      [[8.8, 29.4], [10.4, 40], [-2, 42.4], [-14, 40], [-18, 26.4]],
      // El otro lado del estero.
      [[48, 8], [50, 22], [47, 34], [46, 42]],
    ],
  },
  bridges: [{ stream: 0, z: 13 }, { stream: 0, z: -4 }],
  pieces: [
    // --- En la arena
    ["guardtower", -5.4, -10, 2.4, 2.4, 3.2], ["flagpost", -9.6, -12, 0.5, 0.5, 3], ["volleynet", 6.4, -3, 6, 0.4, 1.9, { play: "volley" }], ["digsite", 17, -3.4, 4.4, 3, 0.4, { play: "dig" }], ["surfrack", -14, -3.4, 2.8, 0.8, 2],
    ...[[-18.6, -5, 0], [-22.6, -12.4, 1], [2.6, -12.4, 2], [8.4, -12.6, 3], [20, -12, 4], [27.4, -11.4, 5], [-44.4, -12, 2]].map(([x, z, v]): Piece => ["beachspot", x, z, 1.9, 1.8, 2, { variant: v }]),
    ["sandcastle", -12.4, -13.2, 1.7, 1.6, 1.3], ["sandcastle", 15, -12.6, 1.7, 1.6, 1.3, { variant: 2 }], ["sandcastle", 40, -7.8, 1.7, 1.6, 1.3, { variant: 4 }],
    ["rowboat", -34.4, -4, 3.6, 1.7, 0.9, { fire: "A", name: "bote con estopa aceitosa" }], ["rowboat", -40, -4.6, 3.6, 1.7, 0.9, { variant: 1 }], ["rowboat", -34, -13, 3.6, 1.7, 0.9, { variant: 2 }], ["netpost", -44.6, -5.4, 1.4, 0.5, 1.2],
    ["driftwood", -24.4, -4.4, 2.2, 0.8, 0.5, { fire: "A", name: "fogata mal apagada" }], ["driftwood", 29.4, -3.6, 2.2, 0.8, 0.5], ["driftwood", 22.6, -0.6, 2.2, 0.8, 0.5, { variant: 1 }], ["driftwood", 50, -12.6, 2.2, 0.8, 0.5],
    ...[[-46, 1], [-26, 1.4], [-10, 2.6], [10.4, 2.4], [30, 2.4], [-37.4, 2.4], [20, 3.6]].map(([x, z], i): Piece => ["palm", x, z, 0.6, 0.6, 4.4 + (i % 3) * 0.4, { variant: i }]),
    // --- El faro y las pozas
    ["lighthouse", 52, -8, 2.8, 2.8, 8.4], ["lookout", 53, 3, 1.8, 0.7, 0.9, { rot: -Math.PI / 2 }], ["genset", 53, 13, 3.4, 1.5, 1.7, { fire: "B", name: "generador del faro" }],
    // --- La caleta
    ["home", -14.6, 34.4, 5, 4, 3.4, { variant: 0 }], ["home", 17.6, 36, 5, 4, 3.4, { variant: 2 }],
    ["market", 4.4, 33, 3, 1.4, 2.2, { variant: 1, fire: "K", name: "freidora de empanadas" }], ["picnic", -3.4, 34, 2.1, 1.5, 0.74], ["picnic", 0.6, 37.6, 2.1, 1.5, 0.74], ["bunting", 0, 39.4, 7, 0.3, 2.8, { variant: 1 }], ["netpost", -6.6, 37.4, 1.4, 0.5, 1.2],
    ["compost", 14.4, 41, 2.1, 1.1, 1.1], ["crate", 22.6, 33, 1, 0.9, 0.8, { fire: "A", name: "cajas de pescado" }], ["drums", 30, 32, 1.3, 0.9, 1, { variant: 1, fire: "B", name: "bencina de los botes" }], ["panel", 21.8, 24.4, 1, 0.5, 1.6, { fire: "C", name: "tablero de la caleta" }], ["rowboat", 30.4, 38, 3.6, 1.7, 0.9, { variant: 1 }],
    // --- Las dunas: pasarela, laguna y pájaros
    ["birdhouse", -31.4, 38.6, 0.5, 0.5, 2.2], ["fishing", -31.4, 33.6, 0.5, 1.2, 1.1, { rot: Math.PI / 2 }], ["blanket", -44, 28, 2.2, 1.9, 0.1, { variant: 1 }], ["windmill", -53, 15, 1, 1, 6.8, { variant: 1 }], ["log", -22, 32, 2.2, 0.62, 0.5, { variant: 1, fire: "A", name: "pasto seco de la duna" }], ["solar", -44, 14.4, 2.8, 1.3, 1],
    ...[[-43.4, 37.4], [-32, 28], [-44.6, 32], [40.6, 30], [33, 22.6], [40.4, 5]].map(([x, z], i): Piece => ["reeds", x, z, 1.4, 1.4, 1.5, { variant: i }]),
    lamp(-44, 5, 0), lamp(-31, 11, 1), lamp(-20, 5, 2), lamp(8.6, 5.2, 3), lamp(22, 5.4, 4), lamp(51, 13, 5),
  ],
  fires: [[-44, 22]],
  marks: [
    { name: "Plaza de la Costanera", x: 0, z: 13 }, { name: "Playa Pilpilén", x: 0, z: -9 }, { name: "Caleta", x: 0, z: 35 }, { name: "Dunas", x: -40, z: 22 },
    { name: "Laguna de las Dunas", x: -38, z: 33 }, { name: "Pozas de marea", x: 45, z: -11 }, { name: "Faro", x: 52, z: -8 }, { name: "Excavación", x: 17, z: -3.4 },
  ],
  grow: { tree: 74, rock: 30, undergrowth: 460, flower: 620 },
  folk: BEACH_FOLK,
  care: [
    { id: "pl-limpia", title: "Playa sin plástico", scene: "La arena, sin nada que no sea arena.", giver: "Marejada", label: "Recoger la basura", name: "Recoger", work: 0.8, before: "trash", clears: true, token: "perla", pay: 5,
      ask: "El fin de semana dejó nueve recuerdos en mi arena. Ninguno bonito. ¿Los juntamos antes de que suba la marea?",
      done: "Nueve de nueve. Una botella tarda quinientos años en irse. Tú tardaste diez minutos.",
      spots: [[-46, -9], [-37, -11.4], [-26, -11.6], [-17.6, -11.6], [-2, -13.4], [11.6, -11], [24, -10.6], [31, -8.4], [37.6, -9.4]],
      lessons: ["Lo que llevas a la playa vuelve contigo. Y si puedes, vuelve con algo más.", "Una bolsa en el agua se parece a una medusa. A la tortuga nadie le avisó.", "Las colillas son lo que más se recoge en las playas. Y una mal apagada enciende la duna."] },
    { id: "pl-duna", title: "La duna se sujeta sola", scene: "Docas y pasto de duna donde antes pasaban motos.", giver: "Duna", label: "Plantar en la duna", name: "Plantar", work: 1.5, before: "hole", after: "sprout", token: "perla", pay: 5,
      ask: "Pasaron motos y la duna se está yendo de viaje. Tengo siete plantas de aquí, de las que aguantan sal. ¿Pones las patas?",
      done: "Mira cómo agarran. En unos años esto será una muralla verde. Con conejos adentro, seguramente.",
      spots: [[-54, 21], [-46.6, 18.6], [-38, 14.4], [-34.6, 20.6], [-24.4, 20.8], [-40, 24.4], [-53.6, 31]],
      lessons: ["Planta nativa, poca agua y mucha paciencia. Las traídas de lejos secan la duna.", "Por la pasarela: un solo pie sobre la planta le cuesta un año.", "La duna sana frena marejadas. La casa de atrás lo agradece."] },
    { id: "pl-nidos", title: "Cuidado: huevos", scene: "Seis nidos, seis letreros y ni una pisada.", giver: "Don Cochayuyo", label: "Proteger el nido", name: "Proteger", work: 1.2, before: "nestbox", after: "nest", token: "perla", pay: 5,
      ask: "El pilpilén pone los huevos en plena arena. Son iguales a una piedra. Pongamos seis marcas, que mis patas ya no distinguen.",
      done: "Seis familias tranquilas. Uno me miró feo todo el rato. Es su manera de dar las gracias.",
      spots: [[-48.6, -1.6], [-29.4, -0.6], [-16.4, 0.4], [26, -2.4], [43, 5], [48.6, -6.2]],
      lessons: ["Perro con correa cerca de los nidos. No es malo: es curioso, y pesa cien veces más.", "Si un ave grita y se hace la herida, hay nido cerca. Da media vuelta por donde viniste.", "Entre septiembre y febrero la arena está habitada. Mira antes de extender la toalla."] },
    { id: "pl-redes", title: "Redes que no pescan más", scene: "Las redes fantasma, convertidas en hamacas.", giver: "Burbujín", label: "Sacar la red", name: "Sacar", work: 1.3, before: "boom", token: "perla", pay: 5,
      ask: "¡Hay cinco redes perdidas en las pozas y el estero! Un cangrejo se quedó a vivir en una, pero no por gusto. ¿Me ayudas?",
      done: "¡Cinco! El cangrejo ya se mudó. Dice que el barrio nuevo tiene mejor vista.",
      spots: [[40.6, -11.4], [45.6, -8], [37.8, 1.8], [32.6, 9.6], [38.8, 24]],
      lessons: ["Una red perdida sigue atrapando durante años. Se llama pesca fantasma, y da menos risa de lo que suena.", "Un animal enredado se avisa a quien sabe: tirar del hilo lo lastima.", "Con redes viejas se hacen bolsos, arcos y hamacas. Basura es solo lo que se rinde."] },
  ],
  secrets: [
    { id: "pl-piedras", who: "Burbujín", x: -31.4, z: 33.6, game: "skip", label: "Lanzar piedras con Burbujín", found: "¡Juego secreto! La laguna de las dunas es la mejor pista de rebotes.", hint: "la caña de la laguna" },
    { id: "pl-volantin", who: "Duna", x: -44, z: 30, game: "kite", label: "Encumbrar volantines con Duna", found: "¡Juego secreto! Detrás de la duna siempre hay viento.", hint: "la manta de las dunas" },
    { id: "pl-estrellas", who: "Doctora Vasija", x: 53, z: 3, game: "stars", label: "Leer las estrellas con la doctora Vasija", found: "¡Juego secreto! Así volvían a casa los pescadores antiguos.", hint: "el mirador del faro" },
  ],
  finale: { who: "Don Cochayuyo", hero: "marejada", scene: "El mar presta. Hoy, la caleta devolvió.", text: "Siéntate en el bote. La arena está limpia, la duna agarra, los pilpilenes duermen y las redes ya no pescan solas. Marejada quiere entrar a la brigada: nada mejor que nadie y ya tiene casco. Le queda grande, como el mar." },
}, "playa");
