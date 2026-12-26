import { SERVER_OUT } from "./serverOutskirts";
import { gated, growOutskirts } from "./outskirts";
import type { FireType } from "../extinguishers";
import type { FurnitureDef, FurnitureKind, LevelDef, RoomDef, SpawnPoint, WallDef } from "../level";
import type { ScenarioDef } from "../scenarios";
import type { SitePlan } from "./siteLife";

/**
 * Centro de datos de Nube Oscura. Al fondo, baterías, sala de servidores en
 * cuatro filas y refrigeración; delante, control, recepción segura y generador.
 */
const W = 48;
const D = 36;

const ZONES: Array<[name: string, x0: number, x1: number, z0: number, z1: number, tint: string]> = [
  ["Baterías", -23.6, -13.4, -17.6, -4.4, "#eadfae"],
  ["Servidores", -12.8, 12.8, -17.6, -4.4, "#b9cdea"],
  ["Refrigeración", 13.4, 23.6, -17.6, -4.4, "#bfe6f0"],
  ["Control", -23.6, -8.6, -3.4, 17.6, "#d5cbe8"],
  ["Recepción segura", -7.6, 7.6, 3, 17.6, "#c9e5b0"],
  ["Generador", 8.6, 23.6, -3.4, 10.6, "#efd9a6"],
  ["Carga", 8.6, 16.6, 10.6, 17.6, "#e2d3b4"],
  ["Despacho de Risco Alto", 17.2, 23.6, 11, 17.6, "#d9a6ae"],
];

const WALLS: WallDef[] = [
  // Salidas: al bosque, a la Colonia, al embalse y a la loma.
  ...gated({ x: 0, z: -D / 2, w: W, d: 0.3 }, [[-10.2, -7.8]]), ...gated({ x: 0, z: D / 2, w: W, d: 0.3, h: 0.45 }, [[-2, 2], [-18.6, -15.6], [9.6, 12.4]]),
  ...gated({ x: -W / 2, z: 0, w: 0.3, d: D }, [[1.5, 4.5]]), ...gated({ x: W / 2, z: 0, w: 0.3, d: D }, [[-2.7, 0.3]]),
  { x: -13.1, z: -14, w: 0.24, d: 7.8 }, { x: -13.1, z: -5.6, w: 0.24, d: 3.2 },
  { x: 13.1, z: -14, w: 0.24, d: 7.8 }, { x: 13.1, z: -5.6, w: 0.24, d: 3.2 },
  // Frente: una puerta ancha por sala, y dos para los servidores.
  { x: -21.8, z: -4, w: 4.4, d: 0.24 }, { x: -12, z: -4, w: 9.4, d: 0.24 }, { x: 0, z: -4, w: 8.6, d: 0.24 }, { x: 12, z: -4, w: 9.4, d: 0.24 }, { x: 21.8, z: -4, w: 4.4, d: 0.24 },
  // Mamparas de la recepción.
  { x: -8.1, z: 14, w: 0.24, d: 7.6 }, { x: 8.1, z: 14, w: 0.24, d: 7.6 },
  // Despacho al fondo del generador: se entra por el costado.
  { x: 20.4, z: 10.8, w: 7, d: 0.24 }, { x: 17, z: 15.8, w: 0.24, d: 4.2 },
];

export const ROW_NAMES = ["naranja", "verde", "morada", "roja"] as const;
const ROW_Z = [-15.4, -12.4, -9.4, -6.4];
type Piece = [kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, extra?: { rot?: number; variant?: number; fire?: FireType; name?: string; id?: string }];
const PIECES: Piece[] = [
  // --- servidores: cuatro filas de tres armarios, con su interruptor a la izquierda
  ...ROW_Z.flatMap((z, row): Piece[] => [
    ...[-5.4, 0.6, 6.6].map((x, i): Piece => ["serverbank", x, z, 4, 0.9, 1.7, { variant: row, fire: "C", name: `servidor de la fila ${ROW_NAMES[row]}`, id: `dc-r${row}-bank-${i}` }]),
    ["breaker", -10.4, z, 0.5, 0.4, 1.6, { variant: row, id: `dc-r${row}-breaker` }],
  ]),
  // --- baterías
  ["ups", -20.6, -17, 2.6, 0.9, 1.6, { fire: "C", name: "armario de baterías" }], ["ups", -16, -17, 2.6, 0.9, 1.6, { fire: "C", name: "batería de reserva" }],
  ["ups", -20.6, -12.6, 2.6, 0.9, 1.6, { fire: "C", name: "banco de baterías" }],
  ["panel", -22.8, -7, 1, 0.5, 1.6, { rot: Math.PI / 2, fire: "C", name: "tablero eléctrico" }],
  // --- refrigeración
  ["chiller", 16, -17, 2.4, 0.9, 1.7, { fire: "C", name: "climatizador" }], ["chiller", 20.6, -17, 2.4, 0.9, 1.7, { fire: "C", name: "compresor" }],
  ["chiller", 20.8, -12.4, 2.4, 0.9, 1.7, { fire: "C", name: "bomba de frío" }], ["crate", 22.6, -6.6, 1, 0.9, 0.8, { fire: "A", name: "cajas de filtros" }],
  // --- control
  ["screenwall", -16.4, -1.6, 4.4, 0.7, 2, { fire: "C", name: "pantalla gigante" }],
  ["controldesk", -19.6, 6, 2.6, 0.9, 1.35, { fire: "C", name: "puesto de control" }], ["controldesk", -13.2, 6, 2.6, 0.9, 1.35, { variant: 1, fire: "C", name: "puesto de vigilancia" }],
  ["controldesk", -19.6, 10.6, 2.6, 0.9, 1.35, { variant: 2, fire: "C", name: "puesto de redes" }], ["shelf", -13, 11, 1.8, 0.6, 1.6, { fire: "A", name: "estante de manuales" }],
  ["sofa", -20.4, 15.6, 2.2, 0.9, 0.8, { fire: "A", name: "sofá de guardia" }], ["vending", -14.4, 16.4, 0.8, 0.75, 1.75, { fire: "C", name: "máquina de aperitivos" }],
  // --- generador
  ["genset", 13.4, 1.6, 3.4, 1.5, 1.7, { fire: "B", name: "generador diésel" }], ["genset", 20, 1.6, 3.4, 1.5, 1.7, { fire: "B", name: "generador de reserva" }],
  ["drums", 21.8, 7, 1.3, 0.9, 1, { variant: 1, fire: "B", name: "bidones de diésel" }], ["workbench", 13, 7.6, 2.4, 0.8, 1, { fire: "A", name: "banco con trapos" }],
  ["crate", 18.4, 8.4, 1, 0.9, 0.8, { fire: "A", name: "palés de embalaje" }], ["dumpster", 14, 15.6, 2, 1.1, 1.15, { fire: "A", name: "contenedor de cartón" }],
  // --- despacho de Risco Alto
  ["archive", 22.4, 17, 1.3, 0.7, 1.5], ["maquette", 19.85, 14, 2.2, 1.4, 0.9], ["sofa", 23, 13, 2.2, 0.9, 0.8, { rot: -Math.PI / 2, fire: "A", name: "sofá de dirección" }], ["plant", 18, 16.9, 0.8, 0.8, 1],
  // --- recepción
  ["accessgate", 0, 0.6, 2.4, 0.8, 1.05], ["till", 5.8, 7.4, 2.2, 0.8, 1], ["menuboard", -5.6, 15.4, 1.4, 0.4, 1.45], ["plant", 6.6, 16, 0.8, 0.8, 1], ["seat", 3, 16, 1.6, 0.6, 0.8],
];

const WANDER: Array<[number, number]> = [
  [-16.4, 8.4], [-11, 2.6], [-16, 13], [-10.6, 8.6], [11, 5], [17, 5], [17.4, 10], [11.2, 12.4], [-5, 1.4], [5, 0], [-18, -8.6], [17.6, -13.6], [-7.4, -2], [7.4, -2.2],
];

/** Loseta técnica clara en la sala, pasillo frío azul y pasillo caliente rojizo. */
export const SERVER_GROUND: Array<[x: number, z: number, w: number, d: number, color: string]> = [
  // Paseo y plaza; luego, el suelo del edificio.
  [12, 21.6, 88, 4.4, "#aeb4ba"], ...Array.from({ length: 29 }, (_, i): [number, number, number, number, string] => [-30.4 + i * 3, 21.6, 1.4, 3.8, "#c1c7cc"]),
  [2, 41, 14.6, 8.6, "#b9a98e"], [2, 41, 13.6, 7.6, "#d3c5a8"], [4.6, 42.8, 3.4, 3.4, "#9fb6c4"], [-2, 41.6, 2.6, 2.6, "#c98f6a"],
  [0, 0, 48, 36, "#8d98a6"],
  [0, -11, 25.8, 13.6, "#c5ced9"], [-18.5, -11, 10.6, 13.6, "#a9adb0"], [18.5, -11, 10.6, 13.6, "#b7d3dd"],
  [0.6, -13.9, 16.4, 1.7, "#8fc3e8"], [0.6, -10.9, 16.4, 1.7, "#e8b59a"], [0.6, -7.9, 16.4, 1.7, "#8fc3e8"],
  [-16.3, 7, 14.8, 20.6, "#8f8fb0"], [16.3, 7, 14.8, 20.6, "#9a978f"],
  [20.4, 14.2, 6.4, 6.6, "#6a4a58"], [19.85, 14, 4, 3.4, "#8a5f6e"],
  [16.7, 1.6, 12.4, 3.4, "#e0b63f"], [16.7, 1.6, 12, 3, "#85827b"],
  [0, 9.8, 9.6, 9.6, "#3f5f7f"], [0, 9.8, 8.8, 8.8, "#55799b"],
];

const rowOf = (id: string) => { const m = /^dc-r(\d)-/.exec(id); return m ? Number(m[1]) : null; };

export const SERVER_PLAN: SitePlan = {
  open: "Aquí el fuego es eléctrico: con corriente, vuelve a prender. Primero se corta la fila que arde y después se apaga. Agua, jamás.",
  first: "Mira el color de la fila que arde y corta su interruptor, a la izquierda. Solo esa.",
  perRound: 6,
  hazards: [
    { id: "regleta", x: -15, z: 8, prop: "strip", label: "Separar las regletas", done: "¡Regletas separadas!", lesson: "Una regleta enchufada a otra se recalienta. Una sola, y directa a la pared." },
    { id: "rejilla", x: 18.2, z: -15.4, prop: "boxes", label: "Destapar la ventilación", done: "¡Aire libre!", lesson: "Con la ventilación tapada, el calor no sale. Un palmo libre, como mínimo." },
    { id: "polvo", x: 3.6, z: -13.9, prop: "dust", label: "Aspirar el polvo", done: "¡Sin polvo!", lesson: "El polvo guarda el calor y arde con una chispa. Se limpia con el equipo apagado." },
    { id: "carton", x: -2.4, z: -7.9, prop: "boxes", label: "Sacar las cajas de cartón", done: "¡Cartón fuera!", lesson: "En la sala de servidores no se guarda cartón: es leña al lado de un enchufe." },
    { id: "cafe", x: 3.6, z: -10.9, prop: "coffee", label: "Retirar el café", done: "¡Café a salvo!", lesson: "Líquidos lejos de los equipos. Un vaso volcado es un cortocircuito." },
    { id: "pelado", x: 9.8, z: -10.9, prop: "cable", label: "Cambiar el cable pelado", done: "¡Cable nuevo!", lesson: "Un cable pelado no se tapa con cinta: se corta la corriente y se cambia." },
    { id: "bateria", x: -18.2, z: -15.2, prop: "battery", label: "Acordonar la batería hinchada", done: "¡Zona acordonada!", lesson: "Una batería hinchada no se toca. Se aleja a la gente y se avisa a los bomberos." },
    { id: "salida", x: -9.8, z: -2.2, prop: "boxes", label: "Despejar la salida", done: "¡Salida libre!", lesson: "Con CO₂ en el aire hay que poder salir deprisa. La puerta, siempre libre." },
    { id: "enchufe", x: 17, z: 3.8, prop: "plug", label: "Secar el enchufe", done: "¡Enchufe seco!", lesson: "Agua y electricidad no se juntan. Primero se corta la corriente." },
    { id: "trapos", x: 11, z: 9.4, prop: "rags", label: "Guardar los trapos", done: "¡Trapos al cubo!", lesson: "Los trapos con aceite pueden calentarse solos. Al cubo metálico, con tapa." },
  ],
  spills: [],
  rows: { of: rowOf, names: ROW_NAMES },
  cut: { kinds: [], label: "Cortar la fila", done: "¡Fila sin corriente!", lesson: "Sin corriente ya es un fuego más: el CO₂ lo apaga y no vuelve." },
  lessons: [
    "Corta la corriente antes de apagar. Un equipo con corriente vuelve a prender.",
    "CO₂ en lo eléctrico: no moja y no deja residuo. Agua, nunca.",
    "El CO₂ desplaza el oxígeno. En una sala cerrada: avisa, sal y ventila.",
    "Batería de litio hinchada: no se toca. Se evacúa y se llama a los bomberos.",
    "El calor pasa de un equipo al vecino. Cuanto antes cortes, menos arde.",
  ],
  proofs: true,
  uses: {
    dish: { label: "Escuchar la antena", name: "Escuchar", lines: ["Crac… «aquí Abuela Dial»… crac. Hoy hay receta de galletas.", "Gira despacito, buscando a alguien con quien hablar."] },
    mural: { label: "Mirar el mural", name: "Mirar", lines: ["Una nube oscura llueve sobre un bosque… y el bosque crece. Buen final.", "En la esquina, cuarenta patitas de colores: una por cada vecino."] },
    solar: { label: "Mirar el panel", name: "Mirar", lines: ["La Colonia tiene luz del sol. El edificio de al lado sigue quemando diésel.", "El pasto de debajo está cortado al ras. Así ninguna chispa encuentra compañía."] },
    windmill: { label: "Escuchar el molino", name: "Escuchar", lines: ["Fuuum… Cometa dice que es la Tierra roncando.", "Placa: «Molino 2. El 1 se fue de vacaciones»."] },
    home: { label: "Llamar a la puerta", name: "Llamar", lines: ["«¡Estoy en una llamada! ¡Con mi abuela! ¡Desde la otra habitación!»", "Se oye una radio, un hervidor y un gato opinando.", "Cartel en la puerta: «Regletas: una. Y vigilada»."] },
    archive: { label: "Mirar el archivador", name: "Mirar", lines: ["Carpetas: «Multas», «Más multas» y «Multas (tapa blanda)».", "El último cajón guarda una siesta: antifaz, mantita y un despertador sin pilas."] },
    maquette: { label: "Mirar la maqueta", name: "Mirar", lines: ["Veinte naves y un árbol de plástico. El árbol lleva una etiqueta: «provisional».", "El río está pintado de gris. Alguien ha dibujado un pececito triste."] },
    controldesk: { label: "Mirar la pantalla", name: "Mirar", lines: ["Correo sin leer: «El río del Forestal enfriará gratis el nuevo centro. Los animales, ya se irán».", "Una alerta parpadea desde enero: «Temperatura alta». Alguien le puso una pegatina encima.", "Carpeta «No abrir». Dentro, otra carpeta: «En serio»."] },
    screenwall: { label: "Mirar el panel", name: "Mirar", lines: ["Plano en pantalla: «Forestal, fase uno: despejar». Debajo, la firma de Risco Alto.", "Carga del sistema: 140 %. La barra se ha salido del dibujo."] },
    shelf: { label: "Hojear un manual", name: "Leer", lines: ["«Capítulo 1: en caso de fuego, siga trabajando». Alguien lo tachó con rabia.", "Un informe de inspección: suspenso en todo. Grapado a un cheque de Evilla."] },
    accessgate: { label: "Pasar la tarjeta", name: "Pasar", lines: ["Pip. «Bienvenido, visitante nueve mil». No hay premio.", "Pip. La puerta te da los buenos días. Es la única."] },
    chiller: { label: "Notar el frío", name: "Mirar", lines: ["Aire a dieciocho grados. Los bigotes se ponen tiesos.", "Los filtros están limpios. Escarcha los peina."] },
    genset: { label: "Escuchar el generador", name: "Mirar", lines: ["Ronronea. Si se va la luz, despierta en diez segundos.", "El tubo de escape da a la calle: el humo de un motor, dentro, no perdona."] },
    menuboard: { label: "Leer el cartel", name: "Leer", lines: ["«Días sin incendios: 0». El cero está muy gastado.", "«Nube Oscura: tus datos, nuestro calor»."] },
  },
};

export function generateServerRoom(def: ScenarioDef): LevelDef {
  const room = (id: number, name: string, x0: number, x1: number, z0: number, z1: number, rug: string): RoomDef => ({ id, name, x0, x1, z0, z1, rug, accent: rug });
  const furniture: FurnitureDef[] = [];
  const spawns: SpawnPoint[] = [];
  PIECES.forEach(([kind, x, z, w, d, h, extra = {}], i) => {
    const id = extra.id ?? `dc-${kind}-${i}`;
    furniture.push({ id, kind, x, z, w, d, h, rot: extra.rot ?? 0, room: 0, burnable: !!extra.fire, variant: extra.variant ?? 0 });
    if (extra.fire) spawns.push({ x, y: Math.min(h, 1.3), z, room: 0, roomName: def.name, objectName: extra.name ?? kind, furnitureId: id, fireType: extra.fire });
  });
  const level: LevelDef = {
    floor: 0, seed: 0xdc1, layoutName: def.name, scenario: def.id,
    rooms: [room(0, def.name, -W / 2, W / 2, -D / 2, D / 2, def.ground.path)],
    zones: ZONES.map(([name, x0, x1, z0, z1, tint], i) => room(i, name, x0, x1, z0, z1, tint)),
    walls: WALLS.map((wall) => ({ ...wall })), portals: [], furniture, wallArt: [], debris: [], spawns,
    npcSpots: WANDER.map(([x, z], i) => ({ id: `dc-visitor-${i}`, roomId: 0, x, z })),
    extinguisherStations: ([
      ["BC", -11.6, -7.9], ["BC", 11.6, -13.8], ["BC", -14.4, -13.4], ["BC", -9.6, 5], ["A", -10.4, 13], ["B", 10, 4], ["ABC", 4.4, 2.6], ["A", 15.6, 11.6], ["BC", 14.6, -10.6],
    ] as const).map(([extinguisher, x, z], i) => ({ id: `dc-station-${i}`, room: 0, extinguisher, x, z })),
    playerStart: { x: 0, z: 10 }, stairs: { x: 0, z: 0 }, palette: def.palette, width: W, depth: D,
    firstSpawnId: spawns[0].furnitureId,
  };
  growOutskirts(level, SERVER_OUT);
  return level;
}
