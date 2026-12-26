import { GAS_OUT } from "./gasOutskirts";
import { gated, growOutskirts } from "./outskirts";
import type { FireType } from "../extinguishers";
import type { FurnitureDef, FurnitureKind, LevelDef, RoomDef, SpawnPoint, WallDef } from "../level";
import type { ScenarioDef } from "../scenarios";
import type { SitePlan } from "./siteLife";

/**
 * Gasolinera de carretera. Al fondo, minimarket, patio y taller; en medio, los
 * surtidores bajo la marquesina, el lavado y la descarga de la cisterna; delante,
 * la plaza segura entre el estacionamiento y el descanso de camioneros.
 */
const W = 52;
const D = 40;
const Q = Math.PI / 2;

/** Zonas con nombre: solo para el mapa. */
const ZONES: Array<[name: string, x0: number, x1: number, z0: number, z1: number, tint: string]> = [
  ["Minimarket", -24, -10, -18, -9, "#cfe3c4"],
  ["Patio", -9, 9, -18, -9, "#d8d2c4"],
  ["Taller", 10, 24, -18, -9, "#d5cbe0"],
  ["Lavado", -24, -11, -8, 5, "#c3e0ec"],
  ["Surtidores", -10, 10, -8, 4.5, "#f6d2b0"],
  ["Descarga", 11, 24, -8, 4, "#f0c3b8"],
  ["Estacionamiento", -24, -8, 6, 14, "#dcd8cc"],
  ["Plaza segura", -7, 7, 5.5, 14, "#c9e5b0"],
  ["Camioneros", 8, 24, 5, 14, "#e6d8ae"],
  ["Carretera", -26, 26, 14.6, 20, "#b9b8b4"],
];

const WALLS: WallDef[] = [
  // Borde del recinto; hacia la carretera, solo un guardarraíl.
  ...gated({ x: 0, z: -D / 2, w: W, d: 0.3 }, [[1.9, 4.7]]), ...gated({ x: 0, z: D / 2, w: W, d: 0.3, h: 0.45 }, [[-21.6, -18.4], [-2, 2], [16, 19]]),
  ...gated({ x: -W / 2, z: 0, w: 0.3, d: D }, [[3.6, 6.4], [14.5, 19.9]]), ...gated({ x: W / 2, z: 0, w: 0.3, d: D }, [[8.9, 11.7], [14.5, 19.9]]),
  // Minimarket, con puerta al sur.
  { x: -17, z: -18, w: 14, d: 0.24 }, { x: -24, z: -13.5, w: 0.24, d: 9 }, { x: -10, z: -13.5, w: 0.24, d: 9 },
  { x: -21.3, z: -9, w: 5.4, d: 0.24 }, { x: -12.7, z: -9, w: 5.4, d: 0.24 },
  // Taller, con dos bocas anchas.
  { x: 17, z: -18, w: 14, d: 0.24 }, { x: 10, z: -13.5, w: 0.24, d: 9 }, { x: 24, z: -13.5, w: 0.24, d: 9 },
  { x: 10.6, z: -9, w: 1.2, d: 0.24 }, { x: 17, z: -9, w: 1.8, d: 0.24 }, { x: 23.4, z: -9, w: 1.2, d: 0.24 },
];

type Piece = [kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, extra?: { rot?: number; variant?: number; fire?: FireType; name?: string }];
const PIECES: Piece[] = [
  // --- surtidores
  ["canopy", 0, -1.8, 15, 9, 3.3],
  ...[-6.6, 6.6].flatMap((x): Piece[] => [["post", x, -5.4, 0.4, 0.4, 3.2], ["post", x, 1.8, 0.4, 0.4, 3.2]]),
  ...[[-3.6, -4], [3.6, -4], [-3.6, 0.4], [3.6, 0.4]].map(([x, z], i): Piece => ["pump", x, z, 1.3, 0.7, 1.6, { variant: i, fire: "B", name: "surtidor" }]),
  ["car", -3.4, -6.7, 2.9, 1.4, 1.1, { variant: 0, fire: "B", name: "coche repostando" }],
  ["car", 3.4, 3.05, 2.9, 1.4, 1.1, { variant: 1, rot: Math.PI, fire: "B", name: "coche repostando" }],
  ["motorbike", -3.6, 3, 1.8, 0.7, 1.1, { fire: "B", name: "moto" }],
  ["bin", 0, -4, 0.7, 0.7, 0.95, { fire: "A", name: "papelera" }],
  ["sandbin", -9.1, 0.4, 1.1, 0.7, 0.8], ["sandbin", 9.4, -0.6, 1.1, 0.7, 0.8],
  ["estop", 0, 1.2, 0.4, 0.4, 1.4], ["estop", -10.6, -7.4, 0.4, 0.4, 1.4],
  // --- minimarket
  ["freezer", -20.5, -17.2, 2.4, 0.8, 1.9, { fire: "C", name: "nevera de bebidas" }],
  ["freezer", -16.2, -17.2, 2.4, 0.8, 1.9, { variant: 1, fire: "C", name: "nevera de helados" }],
  ["gondola", -21, -13, 2.6, 0.7, 1.3, { fire: "A", name: "góndola de papas fritas" }],
  ["gondola", -16.8, -13, 2.6, 0.7, 1.3, { variant: 1, fire: "A", name: "góndola de revistas" }],
  ["till", -12.6, -13.6, 2.2, 0.8, 1, { rot: Q, fire: "A", name: "caja del minimarket" }],
  // --- patio
  ["gascage", -5.4, -17.4, 2.2, 0.9, 1.6, { fire: "B", name: "jaula de bombonas" }],
  ["dumpster", 0.4, -17.2, 2, 1.1, 1.15, { fire: "A", name: "contenedor de basura" }],
  ["panel", 5.8, -17.6, 1, 0.5, 1.6, { fire: "C", name: "tablero eléctrico" }],
  // --- taller
  ["lift", 13.9, -14, 3.1, 1.9, 2, { variant: 2, fire: "B", name: "coche en el elevador" }],
  ["car", 20.4, -13.6, 2.9, 1.4, 1.1, { variant: 3, fire: "B", name: "coche en reparación" }],
  ["drums", 11, -17.2, 1.3, 0.9, 1, { fire: "B", name: "bidones de aceite" }],
  ["workbench", 17, -17.2, 2.4, 0.8, 1, { fire: "A", name: "banco con trapos" }],
  ["tires", 22.8, -16.9, 1.2, 1.2, 1, { fire: "A", name: "pila de neumáticos" }],
  // --- lavado
  ["washer", -20, -4.6, 1.2, 1, 1.9, { fire: "C", name: "rodillo de lavado" }],
  ["washer", -20, 2, 1.2, 1, 1.9, { fire: "C", name: "rodillo de lavado" }],
  ["car", -20, -1.3, 2.9, 1.4, 1.1, { variant: 4 }],
  ["vacuum", -14, -1.3, 0.8, 0.7, 1.5, { fire: "C", name: "aspiradora" }],
  // --- descarga
  ["tanker", 18, -4.3, 6.2, 1.9, 2.3, { fire: "B", name: "camión cisterna" }],
  ["tank", 21.8, 1.4, 2.2, 1.3, 1.3, { fire: "B", name: "depósito de gasolina" }],
  ["drums", 12.2, 1.6, 1.3, 0.9, 1, { variant: 1, fire: "B", name: "bidones de gasolina" }],
  // --- estacionamiento
  ["car", -20.6, 11.6, 2.9, 1.4, 1.1, { variant: 5, fire: "B", name: "coche aparcado" }],
  ["car", -14.6, 11.6, 2.9, 1.4, 1.1, { variant: 1, rot: Math.PI }],
  ["charger", -14.6, 8.4, 0.7, 0.6, 1.5, { fire: "C", name: "cargador eléctrico" }],
  ["crate", -23.4, 7.4, 1, 0.9, 0.8, { fire: "A", name: "palés viejos" }],
  // --- plaza segura
  ["busstop", -5.4, 11.4, 2.2, 1, 2.1], ["totem", 5.8, 12.4, 1.1, 0.4, 3.4],
  ["seat", 4.4, 7.4, 1.6, 0.6, 0.8], ["plant", -5.6, 7.2, 0.8, 0.8, 1], ["plant", 6.4, 9.4, 0.8, 0.8, 1],
  // --- camioneros
  ["truck", 18.6, 12, 6, 1.9, 2.3, { fire: "B", name: "camión de reparto" }],
  ["picnic", 13, 7.4, 2.1, 1.5, 0.74, { fire: "A", name: "mesa de pícnic" }],
  ["picnic", 18.6, 7.4, 2.1, 1.5, 0.74, { variant: 1, fire: "A", name: "mesa de pícnic" }],
  ["bin", 11.4, 12, 0.7, 0.7, 0.95, { fire: "A", name: "papelera" }],
  ["vending", 24.6, 7.6, 0.8, 0.75, 1.75, { rot: -Q, fire: "C", name: "máquina de aperitivos" }],
];

const WANDER: Array<[number, number]> = [
  [-18.6, -11], [-13.8, -16], [-2.4, -13], [3.4, -12.6], [7.6, -15.4], [16.8, -12], [21.6, -10.8], [8.4, -7], [-8.4, -5.4], [-16.6, -6.6],
  [-16.6, 4], [-11.6, 3.4], [14.4, -1.2], [23.8, -1.6], [15.8, 4.2], [22, 9.6], [9.8, 9.6], [-10.6, 8], [-17.6, 8], [-11, 13],
];

export function generateGasStation(def: ScenarioDef): LevelDef {
  const room = (id: number, name: string, x0: number, x1: number, z0: number, z1: number, rug: string): RoomDef => ({ id, name, x0, x1, z0, z1, rug, accent: rug });
  const furniture: FurnitureDef[] = [];
  const spawns: SpawnPoint[] = [];
  PIECES.forEach(([kind, x, z, w, d, h, extra = {}], i) => {
    const id = `gas-${kind}-${i}`;
    furniture.push({ id, kind, x, z, w, d, h, rot: extra.rot ?? 0, room: 0, burnable: !!extra.fire, variant: extra.variant ?? 0 });
    if (extra.fire) spawns.push({ x, y: Math.min(h, 1.3), z, room: 0, roomName: def.name, objectName: extra.name ?? kind, furnitureId: id, fireType: extra.fire });
  });
  const level: LevelDef = {
    floor: 0, seed: 0x6a5, layoutName: def.name, scenario: def.id,
    rooms: [room(0, def.name, -W / 2, W / 2, -D / 2, D / 2, def.ground.path)],
    zones: ZONES.map(([name, x0, x1, z0, z1, tint], i) => room(i, name, x0, x1, z0, z1, tint)),
    walls: WALLS.map((wall) => ({ ...wall })), portals: [], furniture, wallArt: [], debris: [], spawns,
    npcSpots: WANDER.map(([x, z], i) => ({ id: `gas-visitor-${i}`, roomId: 0, x, z })),
    extinguisherStations: ([
      ["B", 0, 3.4], ["ABC", -3.2, 6.4], ["BC", -9, -10.4], ["A", 9.4, 7.4], ["BC", 9, -10.4], ["B", 14, -7.8], ["BC", -11.6, 5.6],
    ] as const).map(([extinguisher, x, z], i) => ({ id: `gas-station-${i}`, room: 0, extinguisher, x, z })),
    playerStart: { x: 0, z: 8 }, stairs: { x: 0, z: 0 }, palette: def.palette, width: W, depth: D,
    firstSpawnId: spawns[0].furnitureId,
  };
  growOutskirts(level, GAS_OUT);
  return level;
}

/** Suelo: pintura de la carretera, plazas y zonas. Cada capa, con su altura. */
// La luz de atardecer lo calienta todo: los grises van azulados para que en pantalla se vean como asfalto.
export const GAS_GROUND: Array<[x: number, z: number, w: number, d: number, color: string]> = [
  [7, 42.6, 13.6, 8, "#c9b48c"], [7, 42.6, 12.6, 7, "#dcc9a2"], ...[-4, 0, 4].flatMap((dx): Array<[number, number, number, number, string]> => [[7 + dx, 42.6, 2.6, 2.6, "#cbb68e"], [7 + dx, 42.6, 1.6, 1.6, "#e6d6b4"]]),
  [0, 0, 52, 40, "#6c7788"], [0, 17.3, 112, 5.2, "#4d4f55"], ...Array.from({ length: 27 }, (_, i): [number, number, number, number, string] => [-52 + i * 4, 17.3, 1.8, 0.16, "#f4e9c8"]),
  [0, 14.72, 51.4, 0.12, "#f4e9c8"],
  [0, -1.8, 15, 9, "#8f98a6"], [-3.6, -4, 2.4, 1.5, "#d8d4c6"], [3.6, -4, 2.4, 1.5, "#d8d4c6"], [-3.6, 0.4, 2.4, 1.5, "#d8d4c6"], [3.6, 0.4, 2.4, 1.5, "#d8d4c6"],
  [-17, -13.5, 13.8, 8.8, "#efe4cc"], [17, -13.5, 13.8, 8.8, "#a7a2a6"], [-20, -1.3, 5, 8.6, "#9ec6d6"],
  [18, -4.3, 8, 3.4, "#d9b23c"], [18, -4.3, 7.7, 3.1, "#6c7788"],
  ...[-23.4, -17.6, -11.8].map((x): [number, number, number, number, string] => [x, 11.6, 0.12, 3.6, "#f7f2e2"]),
  [16.4, 7.4, 9.6, 3.6, "#9fb36c"],
];

export const GAS_PLAN: SitePlan = {
  open: "Aquí el peligro no siempre se ve: la gasolina suelta vapores que arden con una chispa. Antes de la oleada, busca descuidos y corrígelos.",
  perRound: 6,
  uses: {
    mural: { label: "Mirar el mural", name: "Mirar", lines: ["Un arroyo azul, tres árboles y el barrio entero pintado con los dedos. En la esquina: «Aquí nadie vende».", "Hay un hueco sin pintar. Dice: «Reservado para quien nos ayude»."] },
    windmill: { label: "Escuchar el molino", name: "Escuchar", lines: ["Fuuum… fuuum… Suena a mar, pero sin mojarte.", "Una placa: «Energía limpia. No gotea, no explota y no huele»."] },
    solar: { label: "Mirar el panel", name: "Mirar", lines: ["El cable, sujeto y sin roces. Un panel mal conectado también prende.", "Sol gratis desde hace cuatro mil millones de años. Evilla aún busca cómo cobrarlo."] },
    home: { label: "Llamar a la puerta", name: "Llamar", lines: ["«¡Está abierto! Y la estufa, apagada.» Así da gusto.", "Huele a pan y a detector de humo recién probado.", "Un cartel: «No vendemos la casa. Ni a Evilla ni a su primo.»"] },
    vending: { label: "Comprar algo", name: "Comprar", lines: ["Cae una galleta. Está un poco triste, pero es tuya.", "La máquina se queda pensando. Tú también.", "Dos galletas por el precio de una. No se lo digas a Evilla."] },
    freezer: { label: "Mirar la nevera", name: "Mirar", lines: ["Aire fresquito. Cierra pronto: si la nevera trabaja de más, se calienta por detrás.", "Quedan tres helados y una nota: «Los de Eucalipto NO».", "Zumba bajito. Bien: el motor respira."] },
    gondola: { label: "Curiosear", name: "Curiosear", lines: ["Papas con sabor a queso, a jamón y a «misterio».", "Una revista de 1998 todavía a la venta. Es optimismo.", "Un mapa de carreteras. Alguien marcó el Forestal con un corazón."] },
    till: { label: "Tocar el timbre", name: "Timbre", lines: ["¡Ding! Eucalipto levanta una oreja. La otra sigue durmiendo.", "Un cartel: «Prohibido descansar. Firmado: Evilla Corporativa». Alguien le dibujó bigotes."] },
    dumpster: { label: "Mirar entre los papeles", name: "Mirar", lines: ["Recibos rotos: «Fundidora, 3.000 litros, sin declarar». Qué raro que los tiren.", "Otro papel: «Nube Oscura paga el turno de noche». Bidón querrá guardarlo.", "Solo quedan cáscaras de plátano. Y son inocentes."] },
    gascage: { label: "Revisar las bombonas", name: "Revisar", lines: ["Cerradas, de pie y al aire libre. Así deben estar.", "El candado está puesto. Nadie juega con bombonas."] },
    charger: { label: "Mirar el cargador", name: "Mirar", lines: ["El cable, bien enrollado y seco. Un cable pisado acaba soltando chispas.", "Si este se quema, CO₂. Agua, jamás."] },
    totem: { label: "Leer los precios", name: "Leer", lines: ["Normal, súper y «súper cara».", "Debajo, en pequeño: «Una empresa de Evilla Corporativa»."] },
    busstop: { label: "Mirar los horarios", name: "Horarios", lines: ["El próximo bus pasa en cinco minutos. Lo pone desde el martes.", "Alguien escribió: «Vendrá. Hay que creer»."] },
  },
  hazards: [
    { id: "motor", x: -1.3, z: -6.8, prop: "exhaust", label: "Pedir que apague el motor", done: "¡Motor apagado!", lesson: "Motor apagado antes de cargar: una chispa basta para prender los vapores." },
    { id: "colilla", x: 1.6, z: -5.8, prop: "butt", label: "Apagar la colilla", done: "¡Colilla apagada!", lesson: "Nadie fuma en una gasolinera. Los vapores viajan pegados al suelo." },
    { id: "telefono", x: 3.6, z: -2.6, prop: "phone", label: "Guardar el teléfono", done: "¡Teléfono guardado!", lesson: "Al cargar se mira la manguera, no la pantalla: los descuidos acaban en derrame." },
    { id: "tapa", x: -5.8, z: -1.6, prop: "can", label: "Tapar el bidón", done: "¡Bidón tapado!", lesson: "Gasolina solo en envases homologados, cerrados y en el suelo al llenarlos." },
    { id: "manguera", x: -1.9, z: 1.7, prop: "hose", label: "Retirar la manguera gastada", done: "¡Manguera retirada!", lesson: "Una manguera agrietada gotea. Se deja fuera de uso y se avisa." },
    { id: "trapos", x: 14.6, z: -10.4, prop: "rags", label: "Guardar los trapos con aceite", done: "¡Trapos al cubo metálico!", lesson: "Los trapos con aceite pueden calentarse solos. Van a un cubo metálico con tapa." },
    { id: "tierra", x: 16.2, z: -2.4, prop: "cable", label: "Conectar la toma de tierra", done: "¡Cisterna a tierra!", lesson: "La cisterna se conecta a tierra antes de descargar: así no salta electricidad estática." },
    { id: "extintor", x: -14, z: -7.6, prop: "boxes", label: "Despejar el extintor", done: "¡Extintor a la vista!", lesson: "El extintor debe verse y alcanzarse sin apartar nada." },
    { id: "enchufe", x: -17.2, z: 1.2, prop: "plug", label: "Desconectar el cable mojado", done: "¡Cable desconectado!", lesson: "Agua y electricidad no se juntan. Primero se corta la corriente." },
    { id: "aceite", x: 17, z: -11.4, prop: "oil", label: "Secar el aceite", done: "¡Suelo seco!", lesson: "Un charco de aceite resbala y arde. Se cubre con absorbente y se recoge." },
  ],
  spills: [{ x: 0, z: -1.9 }, { x: 0.4, z: -6.6 }, { x: 15.4, z: -1.4 }, { x: 8, z: -3.4 }, { x: -7.4, z: -2.8 }],
  cut: { kinds: ["pump"], label: "Cortar los surtidores", done: "¡Surtidores cortados!", lesson: "La parada de emergencia corta todos los surtidores a la vez. Púlsala antes de coger el extintor." },
  lessons: [
    "El agua no apaga la gasolina: flota encima y la esparce. Espuma o polvo.",
    "Apunta a la base de la llama y barre de lado a lado, con el viento a la espalda.",
    "Si el fuego es más alto que tú, no lo pelees: aléjate y llama a los bomberos.",
    "Ten siempre la salida a tu espalda. Nunca dejes que el fuego te la quite.",
    "Si la manguera arde mientras cargas, no la saques: aléjate y pulsa la parada.",
  ],
};
