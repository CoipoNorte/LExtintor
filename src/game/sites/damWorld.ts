import type { ScenarioDef } from "../world/scenarios";
import type { Relief } from "../look/relief";
import { DAM_FOLK } from "./damCast";
import { openWorld, type OutPiece, type Outskirts } from "./outskirts";
import type { Patch } from "./patch";
import type { SitePlan } from "./siteLife";
import { sectorDoors, sectorGround, withShops } from "./venueLooks";

/**
 * El cajón del Puelche, entre la Playa y el Restaurante. Se sube río arriba: abajo la
 * vega, a media ladera el prado y los molinos, después la central y, sobre la
 * presa, el lago. Aquí se mira a la cordillera: el norte de la pantalla es el
 * oriente, y el agua baja hacia el mar.
 */
export const DAM_RELIEF: Relief = {
  knots: [[-104, 24], [-66, 6], [-9, 6], [2, 3], [26, 3], [42, 0]],
  cliff: { z: -22.4, rise: 5, ramp: [-40, -24], slope: 11 }, wave: 1.5,
};
type Piece = OutPiece;
const lamp = (x: number, z: number, i: number): Piece => ["streetlamp", x, z, 0.4, 0.4, 3, { variant: i % 3 }];
const LAKE = { x: 8, z: -45.5, r: 17 };
export const DAM_OUT: Outskirts = withShops<Outskirts>({
  w: 104, d: 132, centerZ: 0, seed: 0xa9da,
  bare: [{ x: -14, z: 50, w: 22, d: 13 }, { x: -9, z: -15, w: 16, d: 9 }, { x: 14, z: -24.5, w: 78, d: 6 }, { x: 24, z: -13.6, w: 12, d: 7 }],
  map: {
    kind: "trail", lake: LAKE,
    streams: [
      { width: 2, points: [[8, -20.6], [9, -14], [6.4, -5], [9.6, 6], [8, 14], [6.6, 24], [10.4, 34], [9, 46], [12, 56], [11, 66]] },
      { width: 1.8, points: [[17, -66], [13.6, -62], [11, -56]] },
    ],
    ponds: [{ x: 34, z: 53.5, r: 4 }],
    paths: [
      // Del bus al prado, y del prado a la cuesta.
      [[-14, 50], [-14, 41], [-17, 31], [-14, 20], [-19, 7], [-27, -3], [-34, -12], [-37, -24], [-34, -35], [-25, -40], [-14, -46], [-13, -56]],
      // La orilla: por encima de la presa y por el oriente del lago.
      [[-34, -35], [-23, -30], [-14, -26.6], [-2, -26.2], [8, -26], [20, -26.2], [30, -32], [31, -46], [26, -58]],
      // La central.
      [[-19, 7], [-10, -2], [-7, -11.4], [-0.4, -11]], [[-0.4, -11], [3, -4]],
      // Los molinos, al otro lado del río.
      [[-14, 20], [-3, 15.6], [8, 14], [20, 13], [32, 9], [42, 15], [40, 27], [28, 32], [19, 28], [20, 13]],
      [[40, 27], [43, 40], [28, 46.4], [9, 46], [-3, 46.6], [-14, 50]],
      // El prado que intentan recuperar.
      [[-14, 20], [-25, 18], [-37, 18.4], [-45, 27], [-38, 38], [-26, 42.6], [-14, 41]],
      [[-37, 18.4], [-44, 7], [-34, -12]],
    ],
  },
  bridges: [{ stream: 0, z: 14 }, { stream: 0, z: 46 }],
  pieces: [
    // --- La presa, la roca a sus lados y la central al pie
    ["dam", 8, -22.2, 32, 1.6, 5.7], ["powerhouse", -11, -17, 9, 3.6, 4.6, { fire: "C", name: "tablero de la central" }],
    ...[[-27, 2], [-19.6, 0], [-12, 1], [27.6, 2], [34.8, 0], [42, 1], [49, 2]].map(([x, v]): Piece => ["cliff", x, -22.4, 7.4, 1.8, 5.6, { variant: v }]),
    ["pylon", 22, -14.4, 2, 2, 8.4], ["pylon", 47, -8, 2, 2, 8.4], ["pylon", 47, 50, 2, 2, 8.4], ["transformer", 28, -14.6, 2.6, 1.6, 2, { fire: "C", name: "transformador sin mantención" }],
    ["drums", -17.6, -13.8, 1.3, 0.9, 1, { variant: 1, fire: "B", name: "aceite de turbina" }], ["menuboard", 1.6, -14.4, 1.4, 0.4, 1.45], ["crate", 31.4, -10.8, 1, 0.9, 0.8, { fire: "A", name: "cajas de la empresa" }],
    // --- El parque eólico
    ["turbine", 26, 4, 1.4, 1.4, 11, { variant: 0 }], ["turbine", 38, 2, 1.4, 1.4, 12, { variant: 1 }], ["turbine", 48, 22, 1.4, 1.4, 11.4, { variant: 2 }], ["turbine", 32, 21, 1.4, 1.4, 10.6, { variant: 1 }], ["turbine", 33, 39, 1.4, 1.4, 11.2, { variant: 0 }],
    ["home", 20.5, 38.4, 5, 4, 3.4, { variant: 1 }], ["panel", 36.6, 11.6, 1, 0.5, 1.6, { fire: "C", name: "tablero del molino" }], ["lookout", 45, 11, 1.8, 0.7, 0.9], ["solar", 25, 26.6, 2.8, 1.3, 1.5], ["blanket", 36, 30.6, 2.2, 1.9, 0.1, { variant: 1 }],
    // --- El prado
    ["greenhouse", -31, 25, 4, 3, 2.6], ["compost", -31, 13.4, 2.1, 1.1, 1.1], ["hive", -45, 15, 0.8, 0.8, 1.2], ["hive", -47, 17.4, 0.8, 0.8, 1.2, { variant: 1 }], ["well", -23.6, 23, 1.4, 1.4, 2],
    ["home", -43, 33.4, 5, 4, 3.4, { variant: 0 }], ["haybale", -33, 33, 1.5, 1.2, 1.1, { fire: "A", name: "fardo de pasto seco" }], ["haybale", -31, 34.6, 1.5, 1.2, 1.1, { variant: 1 }], ["picnic", -20, 25.4, 2.1, 1.5, 0.74], ["birdhouse", -40, 10.4, 0.5, 0.5, 2.2],
    ["streetpiano", -20.4, 14.6, 1.8, 1.5, 1.5, { variant: 3 }], ["bunting", -28, 20.8, 5, 0.3, 2.8, { variant: 1 }], ["market", -20, 37, 3, 1.4, 2.2, { variant: 0, fire: "K", name: "sartén de las sopaipillas" }],
    // --- Las orillas del lago
    ["fishing", -11.6, -50, 0.5, 1.2, 1.1, { rot: -Math.PI / 2 }], ["rowboat", -13.4, -38, 3.6, 1.7, 0.9, { play: "canoe" }], ["telescope", 34.6, -39, 1.2, 1.2, 1.7], ["blanket", 34.6, -50, 2.2, 1.9, 0.1, { variant: 0 }], ["home", -31, -48, 5, 4, 3.4, { variant: 3 }],
    ["picnic", -21, -51, 2.1, 1.5, 0.74], ["netpost", 28.4, -53, 1.4, 0.5, 1.2], ["genset", 41, -36, 3.4, 1.5, 1.7, { fire: "B", name: "generador del refugio" }], ["lookout", 14, -24.9, 1.8, 0.5, 0.9], ["driftwood", 27.4, -61, 2.2, 0.8, 0.5, { fire: "A", name: "fogata mal apagada" }], ["seat", -20.6, -35.4, 1.6, 0.6, 0.8],
    ...[[-10.4, -41], [27, -39.6], [-7, -58], [30, 51], [38.6, 55.4], [5, 38], [4, 28]].map(([x, z], i): Piece => ["reeds", x, z, 1.4, 1.4, 1.5, { variant: i }]),
    lamp(-24, 45, 0), lamp(-10.6, 34, 1), lamp(-16.4, 4, 2), lamp(-30.4, -28, 0), lamp(18, 17, 1), lamp(34.6, -33, 2),
  ],
  fires: [[-26, -56]],
  marks: [
    { name: "Vega del Puelche", x: -14, z: 50 }, { name: "Prado Nuevo", x: -34, z: 18 }, { name: "Parque Eólico", x: 34, z: 12 }, { name: "Central Nube Oscura", x: -11, z: -14 },
    { name: "Cuesta del Arriero", x: -36, z: -22 }, { name: "Lago Embalsado", x: 8, z: -45 }, { name: "Orilla de las Taguas", x: 32, z: -46 }, { name: "Refugio", x: -31, z: -48 },
  ],
  grow: { tree: 96, rock: 70, undergrowth: 520, flower: 640 },
  folk: DAM_FOLK,
  care: [
    { id: "rp-basura", title: "Lo que baja el río", scene: "La vega, limpia; el agua, sin papeles.", giver: "Don Canelo", label: "Recoger la basura", name: "Recoger", work: 0.8, before: "trash", clears: true, token: "gota", pay: 5,
      ask: "Los de la central almuerzan arriba y la basura almuerza abajo. Ocho bolsas llegaron a la vega. ¿Las sacamos antes de que lleguen al mar?",
      done: "Ocho. Les mandé una foto con el logo bien enfocado. Se ve precioso, ¿no?",
      spots: [[-4, 53], [3.6, 50], [-2, 40], [15, 50.4], [1, 31], [14, 22], [2.4, 7], [14.6, 0]],
      lessons: ["Lo que cae en la cordillera termina en el mar. Es el mismo río, solo que cansado.", "Una bolsa tapa un canal, y un canal tapado deja una siembra sin agua.", "Una botella de vidrio al sol hace de lupa. Así parten algunos incendios."] },
    { id: "rp-quillay", title: "El prado que vuelve", scene: "Quillayes, peumos y boldos donde había tierra pelada.", giver: "Retoño", label: "Plantar un árbol nativo", name: "Plantar", work: 1.5, before: "hole", after: "sprout", token: "gota", pay: 5,
      ask: "¡Hice ocho hoyos! Bueno, siete hoyos y una caída. Tengo quillay, peumo, boldo y espino. ¿Plantamos?",
      done: "¡Ocho arbolitos! Les puse nombre. Todos se llaman Ernesto.",
      spots: [[-41, 23.6], [-48, 22], [-33, 21.6], [-23, 11.4], [-38, 14.4], [-26, 30], [-48.6, 10], [-30, 6]],
      lessons: ["El árbol de aquí sabe vivir con la lluvia de aquí. Por eso casi no pide agua.", "Deja una taza de tierra alrededor: junta la lluvia y la entrega despacio.", "Con raíces, el cerro se sujeta. Sin ellas, baja en la primera tormenta."] },
    { id: "rp-riego", title: "Que no se pierda ni una", scene: "Las llaves del canal, sin una gota de más.", giver: "Aspa", label: "Ajustar la llave", name: "Ajustar", work: 1.2, before: "drip", token: "gota", pay: 5,
      ask: "El canal pierde agua por seis llaves. Seis. Y abajo, Don Canelo riega con regadera. Apretemos.",
      done: "Seis llaves mudas. ¿Oyes? Eso es el agua llegando adonde tiene que llegar.",
      spots: [[17, 9], [24, 17], [38, 19], [45, 30], [23, 43], [36, 43.4]],
      lessons: ["Una llave que gotea pierde más de treinta litros al día.", "Regar temprano o de noche: a mediodía la mitad se va en vapor.", "Un estanque lleno en el campo también sirve a Bomberos."] },
    { id: "rp-nidos", title: "Vecindario flotante", scene: "Cinco nidos que suben y bajan con el lago.", giver: "Tagüita", label: "Poner un nido flotante", name: "Poner", work: 1.2, before: "nestbox", after: "nest", token: "gota", pay: 5,
      ask: "Cuando la central suelta agua, el lago baja de golpe y los nidos quedan colgando. Hice cinco que flotan. ¿Me ayudas a ponerlos?",
      done: "¡Cinco! Una tagua ya se subió. Dio dos vueltas y puso cara de propietaria.",
      spots: [[-12, -45], [-9, -35.4], [27, -34.4], [28.4, -49], [-10.6, -57]],
      lessons: ["Si el nivel baja de a poco, los nidos aguantan. De golpe, no.", "Lejos de los totorales entre septiembre y enero: ahí hay cunas.", "Agua turbia, menos luz abajo; menos plantas, menos peces, menos aves."] },
  ],
  secrets: [
    { id: "rp-piedras", who: "Nevada", x: -11.6, z: -50, game: "skip", label: "Lanzar piedras con Nevada", found: "¡Juego secreto! Un lago quieto es una invitación.", hint: "la caña del lago" },
    { id: "rp-volantin", who: "Aspa", x: 45, z: 11, game: "kite", label: "Encumbrar volantines con Aspa", found: "¡Juego secreto! Donde hay molinos, hay viento.", hint: "el mirador de los molinos" },
    { id: "rp-abejas", who: "Retoño", x: -45, z: 15, game: "bees", label: "Volar con las abejas y Retoño", found: "¡Juego secreto! Las abejas también reforestan.", hint: "las colmenas del prado" },
  ],
  finale: { who: "Don Canelo", hero: "nevada", scene: "El río es de quien lo cuida. Hoy, eso somos todos.", text: "Mira para arriba. Prado verde, canal sin fugas, nidos ocupados. Nube Oscura sigue ahí, pero ahora la miramos muchos. Nevada quiere bajar contigo a la brigada: dice que la nieve, el agua y el fuego son la misma historia." },
}, "represa");
const PIECES: OutPiece[] = [
  ["fountain", -14, 53, 2.4, 2.4, 2, { variant: 1 }], ["busstop", -20.6, 52.6, 2.2, 1, 2.1, { variant: 1 }], ["seat", -17.6, 46.4, 1.6, 0.6, 0.8, { rot: Math.PI }], ["menuboard", -8, 55, 1.4, 0.4, 1.45], ["bin", -10.4, 46, 0.7, 0.6, 1],
  ["snackcart", -6.6, 49, 2, 1.2, 2.2, { variant: 2, fire: "K", name: "carrito de mote con huesillo" }], ["flowerbed", -22.4, 47.4, 1.5, 1.4, 0.7, { variant: 2 }], ["parasol", -21.6, 56, 1.7, 1.7, 2.6, { variant: 3, fire: "A", name: "mesa con servilletas" }],
  ...[[-23.4, 51], [-5, 53.4], [-18.6, 56.4]].map(([x, z], i): OutPiece => ["streetlamp", x, z, 0.4, 0.4, 3, { variant: i % 3 }]),
];
const SPOTS: Array<[number, number]> = [[-12, 45], [-17, 34], [-15.4, 23], [-23, 2], [-36, -18], [-28.6, -38], [-6, -26.3], [22, -27], [30.6, -40], [24, 12.4], [41, 21], [36, 43], [2, 46.6], [-41, 24], [-30, 40.6]];
export function generateDam(def: ScenarioDef) {
  const level = openWorld(def, {
    seed: 0xa9d, pieces: PIECES, spots: SPOTS, start: { x: -14, z: 47.6 }, keep: DAM_YARD.hazards,
    stations: [["ABC", -17.4, 49.4], ["K", -4.6, 51], ["A", -28.4, 36], ["K", -17, 38.6], ["BC", -5, -12.4], ["BC", 24.8, -11.4], ["B", 38, -33.4], ["ABC", 34, 7], ["A", 25, -55.6], ["ABC", -31.4, -8], ["A", -22.4, 20.6], ["B", -19.6, -10.6]],
    doors: [...sectorDoors("represa")],
  }, DAM_OUT);
  level.relief = DAM_RELIEF;
  return level;
}
export const DAM_GROUND: Patch[] = [
  ...sectorGround("represa"),
  // Vega: cemento claro con dibujo. Central y coronación: cemento gris.
  [-14, 51, 21, 13, "#b9c4b0", true], [-14, 51, 19.8, 11.8, "#e6dfcb", true], [-14, 53, 6, 5.6, "#8fb8c4", true], [-14, 53, 5, 4.6, "#f3ecd8", true],
  [-9, -14.4, 17, 9, "#a9a69c"], [-9, -11.4, 15.6, 0.3, "#d9c25a"], [25.4, -13.6, 13, 6.6, "#a9a69c"],
  [8, -25.9, 44, 1.9, "#b7b3a6"], [8, -25.9, 43, 0.24, "#e6dfcb"],
];
export const DAM_YARD: SitePlan = {
  open: "Viento, pasto seco y una central sin mantención. Subamos con la lista, que el fuego cuesta arriba corre el doble.",
  perRound: 5,
  hazards: [
    { id: "fogata", x: -22, z: -54, prop: "wetmold", label: "Apagar bien la fogata", done: "¡Brasas mojadas y frías!", lesson: "Agua, revolver y más agua. Si no puedes tocarla con la mano, no está apagada." },
    { id: "colilla", x: -11, z: 24, prop: "butt", label: "Apagar la colilla", done: "¡Colilla apagada!", lesson: "Pasto seco, viento y una colilla: con eso alcanza para perder un cerro." },
    { id: "gas", x: -5, z: 46.8, prop: "bottle", label: "Sujetar el cilindro del carrito", done: "¡Cilindro sujeto!", lesson: "El cilindro, de pie, con cadena y a la sombra." },
    { id: "bidon", x: -14.8, z: -11, prop: "can", label: "Tapar el aceite de turbina", done: "¡Bidón tapado!", lesson: "Aceite destapado cerca de un tablero: basta una chispa. Y si llega al río, mata peces." },
    { id: "trapos", x: 31.4, z: -13.6, prop: "rags", label: "Guardar los trapos con aceite", done: "¡Trapos en su lata!", lesson: "El trapo con aceite se calienta solo. Lata metálica y con tapa." },
    { id: "cable", x: 28.4, z: 12.4, prop: "cable", label: "Recoger el cable suelto", done: "¡Cable recogido!", lesson: "Un cable en el pasto no se toca: se avisa y se corta la corriente primero." },
    { id: "telefono", x: -36, z: 28, prop: "phone", label: "Poner el teléfono a la sombra", done: "¡Batería a la sombra!", lesson: "Una batería al sol se hincha. Y en el cerro, el teléfono es para pedir ayuda: que no se cocine." },
  ],
  spills: [], cut: { kinds: ["powerhouse", "transformer"], label: "Cortar la corriente", done: "¡Sin corriente!", lesson: "Primero se corta. Después se apaga." },
  lessons: ["El fuego sube los cerros más rápido de lo que baja. Se escapa hacia los lados y hacia abajo.", "Si suena la sirena de la presa, sal del cauce y sube. No vuelvas por nada.", "Humo en el cerro: aléjate y llama a CONAF, al 130, o a Bomberos, al 132."],
  uses: {
    fountain: { label: "Mirar la fuente", name: "Mirar", pose: "watch", lines: ["El agua da la vuelta y se usa otra vez. Alguien aquí hizo bien la tarea."] },
    dam: { label: "Mirar la presa", name: "Mirar", pose: "watch", lines: ["Cemento, una compuerta y un cartel: «Propiedad de Nube Oscura». El río no opina, pero empuja.", "Una marca blanca en el muro: hasta ahí llegaba el agua hace diez años."] },
    turbine: { label: "Escuchar el molino", name: "Escuchar", pose: "watch", lines: ["Fuuum… fuuum… Una vuelta, diez tazas de té. Sin humo.", "Una aspa va pintada de oscuro. Es para que los cóndores la vean."] },
    transformer: { label: "Leer la ficha", name: "Leer", lines: ["«Última mantención:» y después, nada. Alguien borró la fecha con el dedo."] },
    pylon: { label: "Mirar la torre", name: "Mirar", lines: ["Zumba. Debajo no se encumbran volantines ni se planta nada alto."] },
    hive: { label: "Saludar a las abejas", name: "Saludar", lines: ["Zzz. Están ocupadas. Trabajan gratis para todo el cajón."] },
    well: { label: "Mirar el pozo", name: "Mirar", lines: ["Tiraste una piedra. Uno, dos, tres, cuatro… Antes sonaba al dos."] },
    greenhouse: { label: "Mirar los plantines", name: "Mirar", lines: ["Quillay, peumo, boldo. Cada uno con su nombre. Todos se llaman Ernesto."] },
    haybale: { label: "Revisar el fardo", name: "Revisar", lines: ["Seco, lejos de la casa y sin colillas cerca. Así sí."] },
    lookout: { label: "Mirar el valle", name: "Mirar", pose: "watch", lines: ["Abajo, el río hace eses hasta el mar. Detrás, la cordillera guarda la nieve que queda.", "Un cóndor. No mueve ni una pluma. El viento hace todo el trabajo."] },
    seat: { label: "Sentarse un rato", name: "Sentarse", pose: "sit", lines: ["El lago está tan quieto que hay dos cordilleras."] },
    parasol: { label: "Sentarse un momento", name: "Mesa", pose: "sit", lines: ["Mote con huesillo. Primero el jugo, después el mote y al final la discusión por el durazno."] },
    snackcart: { label: "Pedir mote con huesillo", name: "Pedir", pose: "eat", lines: ["Helado, dulce y con cuchara larga. El verano entero en un vaso."] },
    menuboard: { label: "Leer el tablón", name: "Leer", lines: ["«Reunión de regantes: jueves. Tema: el agua. Otra vez el agua. Siempre el agua».", "Un aviso con logo gris: «Este río cambiará de dueño». Alguien escribió abajo: «Nunca tuvo»."] },
  },
};
