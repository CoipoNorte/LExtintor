import type { ScenarioDef } from "../world/scenarios";
import { Stream } from "../world/waterways";
import { brokenRing } from "../furniture/wildFurniture";
import { openWorld, type OutPiece, type Outskirts } from "./outskirts";
import type { Patch } from "./patch";
import { RESERVE_FOLK, RESERVE_HOST } from "./reserveCast";
import { stoneRing } from "../rules/stoneRing";
import { reserveSeason } from "./reserveState";
import type { SitePlan } from "./siteLife";

/**
 * La Reserva de Araucarias, al pie de la cordillera. Senderos delgados entre
 * árboles de mil años, un arroyo y una laguna. Se llega solo en el bus azul.
 * Lugar protegido: ni casas, ni puestos, ni torres. Solo bosque cerrado y quien
 * viene a mirarlo; se entra por un aro de piedra, como al bosque antiguo.
 */
type Spot = [number, number];
export const RESERVE_RING = { x: 0, z: 45.6 };
const PATHS: Spot[][] = [
  [[0, 56], [0, 46], [-4, 37], [-2, 27], [3, 18], [1, 8], [-5, -2], [-3, -13], [4, -23], [2, -34], [-6, -44], [-4, -54]],
  // Vuelta del poniente.
  [[-4, 37], [-15, 34], [-26, 27], [-31, 16], [-40, 7], [-42, -6], [-37, -18], [-28, -26], [-17, -31], [-6, -44]],
  [[-31, 16], [-18, 12], [-5, -2]], [[-37, -18], [-21, -14], [-3, -13]], [[-42, -6], [-51, -15], [-49, -31], [-38, -41], [-28, -26]],
  // Vuelta del oriente, por la laguna.
  [[-2, 27], [10, 31], [22, 30], [33, 24], [38, 13], [35, 1], [30, -11], [32, -23], [22, -33], [2, -34]],
  [[35, 1], [48, -5], [51, -20], [44, -34], [32, -23]], [[33, 24], [46, 32], [50, 18], [38, 13]], [[1, 8], [13, 6], [35, 1]],
];
const LAKE = { x: 17, z: -15, r: 8 };
const STREAMS = [{ width: 1.7, points: [[17, -7], [20, 1], [17.5, 11], [21, 20], [18, 34], [23, 46], [21, 66]] as Spot[] }, { width: 1.5, points: [[14, -66], [12, -50], [15, -38], [14, -23]] as Spot[] }];
/** Donde los senderos cruzan el agua. */
const BRIDGES = [{ stream: 0, z: 4.6 }, { stream: 0, z: 30 }, { stream: 1, z: -33.6 }];

const trash: Spot[] = [[3, 41], [-10, 32.6], [-24, 31], [7, 34], [24.6, 33], [36, 28], [-34, 11], [-6, 20]];
const plant: Spot[] = [[-46, 2], [-46, -12], [-54, -22], [-44, -27], [-40, -36], [-32, -30], [-24, -20], [-22, -36]];
const nests: Spot[] = [[-12, 16], [6, 13], [-9, -8], [40, -2], [47, -13]];
const taps: Spot[] = [[28, -20], [27, -8], [5.6, -27.6], [46, -28], [36, -30], [23, 16]];

const near = (list: ReadonlyArray<readonly [number, number]>, x: number, z: number) => Math.min(...list.map(([a, b]) => Math.hypot(a - x, b - z)));
const trailGap = (x: number, z: number) => {
  let best = 99;
  for (const path of PATHS) for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1], [bx, bz] = path[i], dx = bx - ax, dz = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(ax + dx * k - x, az + dz * k - z));
  }
  return best;
};
const fixed: OutPiece[] = [
  ["ring", RESERVE_RING.x, RESERVE_RING.z, 4.6, 0.7, 4.2, { variant: 1 }], ["lookout", 38, -13.6, 1.8, 0.7, 0.9], ["lookout", -52, -24, 1.8, 0.7, 0.9], ["birdhouse", -30, -12.6, 0.5, 0.5, 2.2], ["birdhouse", 8, 23, 0.5, 0.5, 2.2, { variant: 1 }],
  ["log", -22, 21, 2.4, 0.66, 0.5], ["log", -13.6, 26.6, 2.2, 0.66, 0.5, { variant: 1 }], ["compost", 11, 19.6, 2.1, 1.1, 1.1],
  ["blanket", 29, 20, 2.2, 1.9, 0.1], ["blanket", 27.6, -4, 2.2, 1.9, 0.1, { variant: 1 }], ["telescope", -41, -24, 1.2, 1.2, 1.7], ["fishing", 9.4, -9.4, 0.5, 1.2, 1.1, { rot: Math.PI / 2 }],
  ["bigpine", -56, 30, 1.6, 1.6, 12], ["oak", 54, 40, 1.8, 1.8, 7],
];
const water: Spot[] = [[LAKE.x, LAKE.z], ...STREAMS.flatMap((s) => new Stream(s).samples(1.5).map((p): Spot => [p.x, p.z]))];
const busy: Spot[] = [...trash, ...plant, ...nests, ...taps, ...fixed.map(([, x, z]): Spot => [x, z]), ...[RESERVE_HOST, ...RESERVE_FOLK].map((f): Spot => [f.x, f.z])];
/** Ramas secas junto al sendero: ahí prende todo. */
export const TINDER: Spot[] = (() => {
  const out: Spot[] = [];
  PATHS.forEach((path, n) => {
    let left = 7;
    for (let i = 1; i < path.length; i++) {
      const [ax, az] = path[i - 1], [bx, bz] = path[i], long = Math.hypot(bx - ax, bz - az);
      for (; left < long; left += 9.5) {
        const k = left / long, side = (out.length + n) % 2 ? 1 : -1;
        const x = Math.round((ax + (bx - ax) * k - (bz - az) / long * 2.7 * side) * 10) / 10, z = Math.round((az + (bz - az) * k + (bx - ax) / long * 2.7 * side) * 10) / 10;
        if (z < 41 && trailGap(x, z) > 2.1 && near(busy, x, z) > 3 && near(water, x, z) > 3.4 && Math.hypot(LAKE.x - x, LAKE.z - z) > LAKE.r + 2 && near(out, x, z) > 6) out.push([x, z]);
      }
      left -= long;
    }
  });
  return out;
})();
/** Los gigantes: siempre los mismos, lejos del sendero y del agua. */
export const GIANTS: Spot[] = (() => {
  const out: Spot[] = [];
  for (let row = 0; row < 20; row++) for (let col = 0; col < 20; col++) {
    const jitter = (n: number) => { const v = Math.sin((row * 31 + col * 17 + n) * 12.9898) * 43758.5453; return v - Math.floor(v) - 0.5; };
    const x = Math.round((-57 + col * 6 + jitter(1) * 3.4) * 10) / 10, z = Math.round((-59 + row * 5.4 + jitter(2) * 3) * 10) / 10;
    if (z > 43 || Math.abs(x) > 57 || trailGap(x, z) < 2.5 || near(busy, x, z) < 3 || near(TINDER, x, z) < 2.6 || near(water, x, z) < 2.4 || near(out, x, z) < 4 || Math.hypot(LAKE.x - x, LAKE.z - z) < LAKE.r + 2.4) continue;
    out.push([x, z]);
  }
  return out;
})();

/** Sobre todo araucarias, con coigües y pinos viejos entre medio. */
const SPECIES = ["araucaria", "araucaria", "oak", "araucaria", "bigpine", "araucaria", "oak"] as const;
export const RESERVE_OUT: Outskirts = {
  w: 122, d: 126, centerZ: 0, seed: 0xa7a0,
  bare: [{ x: 0, z: 54, w: 28, d: 14 }],
  map: { kind: "trail", lake: LAKE, streams: STREAMS, paths: PATHS },
  bridges: BRIDGES,
  pieces: [
    ...fixed,
    ...TINDER.map(([x, z], i): OutPiece => i % 3 === 1 ? ["log", x, z, 2.2, 0.62, 0.5, { variant: i % 3, fire: "A", name: "tronco seco" }] : ["driftwood", x, z, 2.2, 0.8, 0.5, { fire: "A", name: "ramas secas" }]),
    ...GIANTS.map(([x, z], i): OutPiece => [SPECIES[i % 7], x, z, 1.3 + (i % 4) * 0.12, 1.3 + (i % 4) * 0.12, 8.6 + (i % 5) * 0.8, { variant: i % 3 }]),
  ],
  fires: [],
  marks: [
    { name: "Paradero Azul", x: 0, z: 54 }, { name: "Los Mil Años", x: -40, z: 7 }, { name: "Laguna Espejo", x: 17, z: -15 }, { name: "Peña del Vigía", x: 38, z: -13 }, { name: "Claro de los Piñones", x: -22, z: 21 }, { name: "Vuelta del Chucao", x: -38, z: -24 }, { name: "Alto del Silencio", x: -4, z: -52 },
  ],
  grow: { tree: 230, rock: 70, undergrowth: 1150, flower: 600 },
  folk: RESERVE_FOLK,
  care: [
    { id: "ra-basura", title: "Nada se queda", scene: "El sendero, como antes de la gente.", giver: "Pehuén", label: "Recoger la basura", name: "Recoger", work: 0.8, before: "trash", clears: true, token: "pinon", pay: 5,
      ask: "Pasó un grupo sin cabeza. Dejó ocho recuerdos. Los recuerdos son para llevárselos.",
      done: "Ocho. Hasta el carpintero dejó de golpear para mirarte.", spots: trash,
      lessons: ["Una botella al sol puede encender el pasto. Se va contigo.", "Una colilla tarda años en deshacerse, y un segundo en prender.", "Las cáscaras de fruta también son basura: no son de este bosque."] },
    { id: "ra-pinones", title: "Para dentro de mil años", scene: "Ocho piñones plantados. Volver en mil años.", giver: "Abuela Piñón", label: "Plantar un piñón", name: "Plantar", work: 1.5, before: "hole", after: "sprout", token: "pinon", pay: 5,
      ask: "Tengo ocho piñones de un árbol que ya no está. ¿Los plantamos? Tú no los verás grandes. Yo menos.",
      done: "Ya está. Ahora hay ocho razones para volver.", spots: plant,
      lessons: ["Se planta recostado, a poca profundidad y con hojas encima.", "Los primeros años crece despacísimo. Está haciendo raíz.", "Una araucaria joven no aguanta el fuego. Las viejas, a veces."] },
    { id: "ra-nidos", title: "Se arrienda hueco", scene: "Cinco casas nuevas, todas ocupadas.", giver: "Chucao", label: "Colgar una caja nido", name: "Colgar", work: 1.2, before: "nestbox", after: "nest", token: "pinon", pay: 5,
      ask: "Los árboles viejos tienen huecos y los jóvenes todavía no. Hice cinco. Bajito, por favor.",
      done: "Oí un aleteo. Dos. Shhh. Están eligiendo pieza.", spots: nests,
      lessons: ["Un árbol muerto en pie es un edificio de departamentos.", "En primavera no se acerca nadie a un nido. Ni para la foto.", "El carpintero hace el hueco; el año siguiente lo usa otra ave."] },
    { id: "ra-agua", title: "Agua para la brigada", scene: "Seis tomas listas para cuando haga falta.", giver: "Humedal", label: "Ajustar la toma de agua", name: "Ajustar", work: 1.2, before: "drip", token: "pinon", pay: 5,
      ask: "Seis tomas de incendio, seis goteras. El día que las necesite, las quiero llenas.",
      done: "¡Seis de seis! Ojalá no las use nunca. Es lo mejor que puede pasarle a una toma.", spots: taps,
      lessons: ["El agua de incendio se revisa cuando no hay incendio.", "Lagunas y arroyos dan agua a los helicópteros: por eso no se ensucian.", "Primero avisar, después ayudar. Una brigada avisada llega; una sorprendida, no."] },
  ],
  secrets: [
    { id: "ra-estrellas", who: "Chucao", x: -41, z: -24, game: "stars", label: "Dibujar estrellas con Chucao", found: "¡Juego secreto! Aquí la noche todavía es negra.", hint: "el telescopio de la vuelta" },
    { id: "ra-piedras", who: "Brizna", x: 9.4, z: -9.4, game: "skip", label: "Lanzar piedras con Brizna", found: "¡Juego secreto! La laguna no se ofende.", hint: "la caña de la laguna" },
    { id: "ra-volantin", who: "Humedal", x: -52, z: -24, game: "kite", label: "Encumbrar volantines con Humedal", found: "¡Juego secreto! Un volantín también vigila.", hint: "el mirador del poniente" },
  ],
  finale: { who: "Pehuén", hero: "pehuen", scene: "Mil años de sombra. Hoy, un día más.", text: "Sendero limpio, piñones en tierra, nidos con dueño y agua a mano. Llevo la vida cuidando esto y hoy, por primera vez, me siento a mirar. Voy contigo a la brigada. El silbato va conmigo." },
};
const PIECES: OutPiece[] = [
  ["busstop", 9, 57.4, 2.2, 1, 2.1, { variant: 1 }], ["menuboard", 3.8, 51, 1.4, 0.4, 1.45], ["bin", -6.4, 52, 0.7, 0.6, 1], ["seat", -9, 56.4, 1.6, 0.6, 0.8], ["flowerbed", 10.6, 51.4, 1.5, 1.4, 0.7, { variant: 2 }], ["signpost", -11.4, 51.4, 0.8, 0.6, 2],
];
const VISITS: Spot[] = [[3, 45], [-8, 36.4], [-20, 31.6], [-35, 12.4], [-44, -9], [-24, -28.4], [0.6, -28], [-9, 10.4], [12, 29.8], [36, 19.6], [35.4, -6], [47.4, -24], [26, -29.4], [47, 25]];
export function generateReserve(def: ScenarioDef) {
  const season = reserveSeason();
  const burnt = season !== "green";
  // Los gigantes más viejos aguantan: tres de cada cuatro quedan negros, no caídos.
  const out: Outskirts = !burnt ? { ...RESERVE_OUT } : { ...RESERVE_OUT, grow: { tree: season === "closed" ? 0 : 6, rock: 60, undergrowth: season === "closed" ? 20 : 240, flower: season === "closed" ? 0 : 120 },
    pieces: RESERVE_OUT.pieces.filter(([kind], i) => kind !== "oak" && kind !== "bigpine" || i % 3 === 0 && season !== "closed").map((p, i): OutPiece => p[0] === "araucaria" && i % 4 ? [p[0], p[1], p[2], p[3], p[4], p[5], { variant: 9 }] : p) };
  const ring = brokenRing(stoneRing.laid);
  out.pieces = out.pieces.map((p): OutPiece => p[0] === "ring" ? ["ring", p[1], p[2], p[3], p[4], p[5], { variant: ring }] : p);
  return openWorld(def, {
    seed: 0xa7a, pieces: PIECES, spots: season === "closed" ? [[-8.4, 53.6], [2.4, 57.6], [12, 54]] : VISITS, start: { x: 0, z: 53 }, keep: RESERVE_YARD.hazards,
    stations: [["A", -3, 53.6], ["A", -8.4, 58.4], ["ABC", 6.4, 51.6], ["A", 9.4, 36.4], ["A", -18.6, 24.4], ["A", -36.4, 1], ["A", -30.6, -32.6], ["A", 1, -18], ["A", 40.6, 10], ["A", 41, -20], ["A", 10.8, -36.6]],
    doors: [],
  }, out);
}
export const RESERVE_GROUND: Patch[] = [[0, 54.4, 27, 12, "#9c8a66", true], [0, 54.4, 25.8, 10.8, "#dcc89c", true], [8.6, 58.8, 8, 1.8, "#2f6fb0", true]];
export const RESERVE_YARD: SitePlan = {
  open: "Aquí todo prende: hojas, ramas y apuro. Miremos bien antes de que llegue el calor.",
  perRound: 4,
  hazards: [
    { id: "colilla", x: -2, z: 33, prop: "butt", label: "Apagar la colilla", done: "¡Colilla mojada y guardada!", lesson: "Se moja, se deshace y se guarda. En un bosque seco, una basta." },
    { id: "fogata", x: 26, z: 26, prop: "wetmold", label: "Apagar bien la fogata", done: "¡Brasas frías!", lesson: "Agua, revolver, más agua. Si no puedes dejar la mano encima, no está apagada." },
    { id: "bidon", x: 43, z: 21, prop: "can", label: "Retirar el bidón de bencina", done: "¡Bidón fuera del bosque!", lesson: "La bencina no tiene nada que hacer entre árboles. Se avisa al guardaparque." },
    { id: "botella", x: -29, z: 24.6, prop: "bottle", label: "Recoger la botella de vidrio", done: "¡Botella a la mochila!", lesson: "El vidrio junta el sol en un punto. Ese punto puede quemar." },
    { id: "telefono", x: -7, z: 2.4, prop: "phone", label: "Poner el teléfono a la sombra", done: "¡Batería a la sombra!", lesson: "En el cerro, el teléfono es para pedir ayuda. Cuídale la batería." },
    { id: "lata", x: 5, z: -20, prop: "can", label: "Tapar la lata de combustible", done: "¡Tapada y lejos!", lesson: "La cocinilla se recarga fría, en tierra limpia y sin viento." },
  ],
  spills: [], cut: { kinds: [], label: "", done: "", lesson: "" },
  lessons: ["El fuego sube los cerros más rápido de lo que se corre. Se escapa hacia abajo o hacia los lados.", "Regla del treinta: más de 30 grados, menos de 30 % de humedad y más de 30 km/h de viento, cero fuego.", "Humo en el cerro: CONAF, 130. Bomberos, 132."],
  uses: {
    araucaria: { label: "Tocar la corteza", name: "Tocar", pose: "watch", lines: ["Placas gruesas, como un puzle. Es su armadura contra el fuego.", "Mil años. Tú, diez segundos. Se saludan igual."] },
    telescope: { label: "Mirar por el telescopio", name: "Mirar", pose: "watch", lines: ["Un cóndor. Dos. El segundo te está mirando a ti."] },
    signpost: { label: "Leer el letrero", name: "Leer", lines: ["«Sendero delgado, a propósito. Todo lo que no es sendero es alguien».", "«Prohibido encender fuego. Sí, también ese. Sí, también usted»."] },
    menuboard: { label: "Leer el tablero", name: "Leer", lines: ["«Focos hoy: 0». Alguien dibujó una carita feliz al lado."] },
    log: { label: "Mirar el tronco", name: "Mirar", lines: ["Musgo, hongos y un escarabajo con mucha prisa. Un tronco caído es un barrio."] },
    seat: { label: "Sentarse un rato", name: "Sentarse", pose: "sit", lines: ["Si te quedas quieto, el bosque se olvida de ti y sigue con lo suyo."] },
    lookout: { label: "Mirar el valle", name: "Mirar", pose: "watch", lines: ["Al oriente, la nieve. Al poniente, lejísimos, una raya brillante: el mar."] },
  },
};
/** Cerrada: del portal hacia dentro, ceniza y manchones negros. Al replantar queda algo de tizne entre lo verde. */
const SCORCHED: Patch[] = Array.from({ length: 34 }, (_, i): Patch => {
  const x = -38 + ((i * 37) % 77), z = 44 - ((i * 23) % 74), w = 9 + (i * 7) % 8;
  return [x, z, w, w * 0.72, ["#4c423a", "#5d5146", "#3f3833"][i % 3], true];
});
export const reserveGround = (season: string): Patch[] => season === "closed" ? [[0, 6, 118, 84, "#6d6152", true], ...SCORCHED, ...RESERVE_GROUND]
  : season === "green" ? RESERVE_GROUND : [...SCORCHED.filter((_, i) => i % 3 === 0).map(([x, z, w, d]): Patch => [x, z, w * 0.6, d * 0.6, "#6f6446", true]), ...RESERVE_GROUND];
