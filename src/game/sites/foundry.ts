import { FOUNDRY_OUT } from "./foundryOutskirts";
import { gated, growOutskirts } from "./outskirts";
import type { FireType } from "../extinguishers";
import type { FurnitureDef, FurnitureKind, LevelDef, RoomDef, SpawnPoint, WallDef } from "../level";
import type { ScenarioDef } from "../scenarios";
import type { SitePlan } from "./siteLife";

/**
 * La Fundidora de Evilla. Al fondo, almacén de metales, horno y moldes; delante,
 * taller de corte, plaza segura y vestuario. Por medio corre el canal de colada:
 * se cruza con la luz verde o se rodea por los extremos.
 */
const W = 48;
const D = 36;
const Q = Math.PI / 2;

const ZONES: Array<[name: string, x0: number, x1: number, z0: number, z1: number, tint: string]> = [
  ["Almacén de metales", -23.6, -8.6, -17.6, -6, "#c9cfd6"],
  ["Horno", -7.8, 7.8, -17.6, -6, "#f3b48a"],
  ["Moldes", 8.6, 23.6, -17.6, -6, "#e6cf9a"],
  ["Canal de colada", -23.6, 23.6, -5.4, -0.6, "#f0a070"],
  ["Taller de corte", -23.6, -8.6, 0, 17.6, "#d5cbe0"],
  ["Plaza segura", -7.6, 7.6, 3, 17.6, "#c9e5b0"],
  ["Vestuario", 8.6, 23.6, 0, 17.6, "#b9d6e6"],
];

const WALLS: WallDef[] = [
  // Salidas: a los cerros, al barrio, a las lomas y al río.
  ...gated({ x: 0, z: -D / 2, w: W, d: 0.3 }, [[18.4, 20.2]]), ...gated({ x: 0, z: D / 2, w: W, d: 0.3, h: 0.45 }, [[-2, 2], [-18.4, -15.4], [15, 18]]),
  ...gated({ x: -W / 2, z: 0, w: 0.3, d: D }, [[-0.7, 1.9]]), ...gated({ x: W / 2, z: 0, w: 0.3, d: D }, [[-0.7, 1.3]]),
  // Separaciones a media altura entre el horno y sus vecinos.
  { x: -8.2, z: -15.4, w: 0.24, d: 5, h: 1.6 }, { x: 8.2, z: -15.4, w: 0.24, d: 5, h: 1.6 },
  { x: -8.1, z: 14.4, w: 0.24, d: 6.8, h: 1.1 }, { x: 8.1, z: 14.4, w: 0.24, d: 6.8, h: 1.1 },
];

/** Por dónde corre el metal: baja del horno y se reparte a los lados. */
export const FOUNDRY_LANES = [{ x0: -0.6, x1: 0.6, z0: -13.4, z1: -3.8 }, { x0: -17, x1: 17, z0: -5, z1: -3.8 }] as const;

type Piece = [kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, extra?: { rot?: number; variant?: number; fire?: FireType; name?: string }];
const PIECES: Piece[] = [
  // --- horno
  ["furnace", 0, -15.6, 5.4, 3, 3.4], ["ladle", -5.2, -11.6, 1.8, 1.6, 2], ["estop", -4, -7.4, 0.6, 0.5, 1.4],
  ["panel", 5.8, -17.2, 1, 0.5, 1.6, { fire: "C", name: "cuadro del horno" }], ["drums", -6.6, -16.8, 1.3, 0.9, 1, { variant: 1, fire: "B", name: "bidones de combustible" }],
  ["scrap", 5.4, -10.6, 1.8, 1.3, 0.9, { fire: "D", name: "restos de magnesio" }],
  // --- almacén de metales
  ["ingot", -21.2, -16.4, 1.8, 1.2, 0.8, { fire: "D", name: "lingotes de magnesio" }], ["ingot", -17.2, -16.4, 1.8, 1.2, 0.8, { variant: 1, fire: "D", name: "lingotes de aluminio" }],
  ["ingot", -13, -16.4, 1.8, 1.2, 0.8, { fire: "D", name: "lingotes de titanio" }], ["scrap", -21.4, -11.8, 1.8, 1.3, 0.9, { fire: "D", name: "viruta de magnesio" }],
  ["scrap", -16.8, -11.4, 1.8, 1.3, 0.9, { variant: 1, fire: "D", name: "viruta de aluminio" }], ["crate", -11.6, -11.4, 1, 0.9, 0.8, { fire: "A", name: "cajas de embalaje" }],
  ["shelf", -22.8, -7.6, 1.8, 0.6, 1.6, { rot: Q, fire: "A", name: "estante de etiquetas" }],
  // --- moldes
  ["mold", 11, -7.4, 2.2, 1.2, 0.7, { fire: "D", name: "molde rebosado" }], ["mold", 15, -7.4, 2.2, 1.2, 0.7, { variant: 1, fire: "D", name: "molde de engranajes" }],
  ["mold", 11.4, -12.2, 2.2, 1.2, 0.7, { variant: 1, fire: "D", name: "molde enfriando" }], ["mold", 16, -12.2, 2.2, 1.2, 0.7, { fire: "D", name: "molde de campanas" }],
  ["crane", 14.4, -10, 11, 7.4, 4], ["controldesk", 21.6, -16.8, 2.6, 0.9, 1.35, { variant: 2, fire: "C", name: "mando de la grúa" }],
  ["workbench", 15.4, -17, 2.4, 0.8, 1, { fire: "A", name: "banco de moldeo" }], ["drums", 22, -9.8, 1.3, 0.9, 1, { variant: 1, fire: "B", name: "bidones de aceite" }],
  // --- taller de corte y forja
  ["sawbench", -20.4, 3, 2.6, 1.2, 1.2, { fire: "D", name: "sierra de magnesio" }], ["sawbench", -15.4, 3, 2.6, 1.2, 1.2, { variant: 1, fire: "C", name: "motor de la amoladora" }],
  ["gascage", -22.2, 8, 1.8, 1, 1.7, { fire: "B", name: "jaula de botellas" }], ["drums", -22, 12, 1.3, 0.9, 1, { fire: "B", name: "bidones de disolvente" }],
  ["anvil", -15.4, 9.4, 1.4, 0.9, 1], ["quench", -18.6, 9.6, 1.1, 1.1, 0.9], ["forgefire", -15.6, 14.6, 2.4, 1.3, 1.5],
  ["workbench", -20.6, 16.6, 2.4, 0.8, 1, { fire: "A", name: "banco con trapos" }], ["dumpster", -10.8, 15.8, 2, 1.1, 1.15, { fire: "A", name: "contenedor de cartón" }],
  // --- vestuario
  ["suitrack", 12, 4, 2.6, 0.9, 1.9], ["suitrack", 17, 4, 2.6, 0.9, 1.9, { variant: 1 }], ["bench", 14.6, 8.4, 2, 0.6, 0.5],
  ["sofa", 21.6, 9, 2.2, 0.9, 0.8, { rot: -Q, fire: "A", name: "sofá del descanso" }], ["vending", 22.6, 14, 0.8, 0.75, 1.75, { rot: -Q, fire: "C", name: "máquina de bebidas" }],
  ["crate", 12, 15.6, 1, 0.9, 0.8, { fire: "A", name: "cajas de guantes" }], ["panel", 22.8, 2, 1, 0.5, 1.6, { rot: -Q, fire: "C", name: "tablero del vestuario" }],
  // --- plaza
  ["sandbin", -6.6, 1, 1.4, 0.8, 0.9], ["sandbin", 19.6, -2, 1.4, 0.8, 0.9], ["estop", 5, 1, 0.6, 0.5, 1.4],
  ["menuboard", -5.6, 15.4, 1.4, 0.4, 1.45], ["seat", 3, 16, 1.6, 0.6, 0.8], ["plant", 6.6, 16, 0.8, 0.8, 1],
];

const WANDER: Array<[number, number]> = [
  [-12, 6], [-18.4, 6], [-12.4, 12], [-18, 13], [11, 7], [17.6, 7.4], [18, 12], [12, 12.4], [-3, 1.6], [2.4, 1.2], [-13.6, -8.4], [19, -13.6], [-10, -1.8], [10, -1.8],
];

/** Hormigón oscuro, caldeado junto al horno; el canal, con su borde de aviso. */
export const FOUNDRY_GROUND: Array<[x: number, z: number, w: number, d: number, color: string]> = [
  // Paseo y plaza; luego, el hormigón de la nave.
  [-12, 21.6, 88, 4.4, "#a08c7c"], ...Array.from({ length: 29 }, (_, i): [number, number, number, number, string] => [-54.4 + i * 3, 21.6, 1.4, 3.8, "#b39e8c"]),
  [-3, 41, 14.6, 8.6, "#b98a6a"], [-3, 41, 13.6, 7.6, "#d0a684"], [-3, 40.4, 3.6, 3.6, "#e6c9a4"],
  [0, 0, 48, 36, "#6b5f5c"],
  [0, -11.4, 15.8, 12.2, "#7c5a4c"], [-16.2, -11.4, 15, 12.2, "#6f737b"], [16.2, -11.4, 15, 12.2, "#7d6c54"],
  [-16.2, 8.6, 15, 17.4, "#6b6678"], [16.2, 8.6, 15, 17.4, "#5f7484"],
  [0, -4.4, 35.2, 2.2, "#e0b63f"], [0, -9, 2.2, 9.4, "#e0b63f"], [0, -4.4, 34.6, 1.7, "#2f2a2c"], [0, -8.9, 1.7, 9.6, "#2f2a2c"],
  [0, 9.8, 9.6, 9.6, "#5a4a3f"], [0, 9.8, 8.8, 8.8, "#77604f"],
];

export const FOUNDRY_PLAN: SitePlan = {
  open: "Aquí arde el metal, y el metal ardiendo no admite agua: la convierte en explosión. Polvo D, en capa suave, y paciencia.",
  first: "Mira la luz antes de cruzar el canal. Si ves un charco cerca, arena; y si aprieta, parada de colada.",
  perRound: 6,
  hazards: [
    { id: "viruta", x: -19, z: -9, prop: "shavings", label: "Recoger la viruta", done: "¡Viruta al cubo!", lesson: "La viruta de magnesio prende con una chispa. Poca, seca y en cubo metálico con tapa." },
    { id: "molde", x: 13.2, z: -9.8, prop: "wetmold", label: "Secar el molde", done: "¡Molde seco!", lesson: "Un molde húmedo explota al recibir metal: el agua se hace vapor de golpe. Siempre seco y caliente." },
    { id: "disolvente", x: -18, z: 4.8, prop: "can", label: "Alejar el disolvente", done: "¡Disolvente lejos!", lesson: "Cortar metal lanza chispas a más de diez metros. Los líquidos inflamables, fuera del taller." },
    { id: "careta", x: 14.4, z: 6, prop: "mask", label: "Colgar la careta", done: "¡Careta en su sitio!", lesson: "La careta en el suelo no protege a nadie. Se cuelga limpia, y se usa." },
    { id: "botella", x: -20, z: 7.4, prop: "bottle", label: "Atar la botella de gas", done: "¡Botella sujeta!", lesson: "Una botella de gas se guarda de pie y con cadena. Si cae y se rompe la válvula, sale como un cohete." },
    { id: "salida", x: 9.8, z: 9.8, prop: "boxes", label: "Despejar la salida", done: "¡Salida libre!", lesson: "Con calor extremo se sale en segundos. El camino, siempre despejado." },
    { id: "trapos", x: -18.2, z: 15.4, prop: "rags", label: "Guardar los trapos", done: "¡Trapos al cubo!", lesson: "Un trapo con aceite puede calentarse solo. Al cubo metálico, con tapa." },
    { id: "manguera", x: 3.4, z: -8.4, prop: "hose", label: "Retirar la manguera", done: "¡Manguera fuera!", lesson: "Junto al horno no se deja una manguera: alguien, con la mejor intención, la usaría." },
    { id: "aceite", x: 19.4, z: -8, prop: "oil", label: "Limpiar el aceite", done: "¡Suelo limpio!", lesson: "Aceite en el suelo son dos peligros: resbala y arde." },
    { id: "polvo", x: -12, z: 1.6, prop: "dust", label: "Aspirar el polvo metálico", done: "¡Sin polvo!", lesson: "El polvo de metal en el aire puede explotar. Se aspira con equipo especial, nunca se sopla." },
  ],
  spills: [{ x: -11, z: -2.7 }, { x: -5, z: -2.7 }, { x: 5, z: -2.7 }, { x: 11.6, z: -2.7 }, { x: -2.4, z: -8 }, { x: 2.4, z: -11 }],
  pour: { lanes: FOUNDRY_LANES, lamps: [[-17.8, -2.6], [-8, -2.6], [-1.6, -2.6], [8, -2.6], [17.8, -2.6], [-1.7, -13], [1.7, -13]], suit: "suitrack" },
  cut: { kinds: ["mold"], label: "Parar la colada", done: "¡Horno cerrado!", lesson: "Con el horno cerrado, el canal se enfría y los moldes dejan de arder." },
  lessons: [
    "Agua jamás sobre metal ardiendo: se hace vapor de golpe y lo lanza por los aires.",
    "El polvo D se echa en capa suave. Con fuerza, dispersas la viruta y arde más.",
    "Un metal apagado por fuera sigue ardiendo por dentro. Cubre, espera y no lo muevas.",
    "Casco, careta, guantes, delantal y botas. Las cinco cosas, no la que pille más cerca.",
    "Agua y metal fundido no pueden encontrarse. Ni un charco, ni un molde húmedo.",
  ],
  uses: {
    belltower: { label: "Mirar el campanario", name: "Mirar", lines: ["Un toque, la hora; dos, el pan; tres, todos a la plaza.", "En la campana pone: «Me hizo Badajo. ¿QUÉ?»."] },
    slag: { label: "Mirar la escoria", name: "Mirar", lines: ["Negra, áspera y fría. Entre dos piedras asoma una margarita con muy mal genio.", "Un cartel torcido: «Evilla: paisaje natural». Alguien añadió: «Ja»."] },
    minecart: { label: "Mirar la vagoneta", name: "Mirar", lines: ["Antes llevaba mineral. Ahora lleva petunias. Ha ganado con el cambio.", "Chispín ha escrito en el lado: «Prohibido correr (yo sí)»."] },
    mural: { label: "Mirar el mural", name: "Mirar", lines: ["El río pintado de azul. El pintor gastó todo el azul que había. Hacía falta.", "Abajo, las manos de todo el barrio. Una es de gorila."] },
    windmill: { label: "Escuchar el molino", name: "Escuchar", lines: ["Fuuum… Romero Viento lo saluda por su nombre: Paquita.", "Placa: «Con el viento no se funde metal. Todavía»."] },
    solar: { label: "Mirar el panel", name: "Mirar", lines: ["El sol da calor gratis y no salpica.", "Debajo, el pasto al ras. Las chispas no tienen dónde sentarse."] },
    home: { label: "Llamar a la puerta", name: "Llamar", lines: ["Toc, toc. «¡Un momento, que cuelgo los guantes!»", "Huele a guiso y a hierro. Buena mezcla, si no se confunden las cucharas.", "Un cartel de forja: «Aquí se sale por los dos lados»."] },
    furnace: { label: "Mirar el horno", name: "Mirar", lines: ["Mil quinientos grados. Los bigotes te piden que des un paso atrás.", "En la puerta, una placa: «Propiedad de Evilla». Debajo, una multa. Debajo, otra multa."] },
    ladle: { label: "Mirar la cuchara", name: "Mirar", lines: ["Caben doscientos kilos de metal. No es para la sopa.", "Por dentro está forrada de ladrillo. Por fuera, de muescas: una por colada."] },
    suitrack: { label: "Repasar el equipo", name: "Mirar", lines: ["Casco, careta, guantes, delantal y botas. Ya lo llevas todo.", "Cada percha tiene un nombre. La de Risco Alto está sin estrenar."] },
    mold: { label: "Mirar el molde", name: "Mirar", lines: ["Arena bien seca, prensada a mano. El dibujo parece una rueda.", "En una esquina, alguien escribió con el dedo: «Fragua estuvo aquí»."] },
    quench: { label: "Mirar la tina", name: "Mirar", lines: ["Aquí se templa el hierro sólido. Al metal fundido, ni una gota.", "El agua sigue tibia. El último en usarla llevaba prisa."] },
    controldesk: { label: "Mirar el mando", name: "Mirar", lines: ["Última carga: «Bidones, turno de noche. Destino: río». Falta la firma.", "La grúa pide permiso para moverse. Buena educación."] },
    shelf: { label: "Leer una etiqueta", name: "Leer", lines: ["«Magnesio. No mojar». Subrayado tres veces.", "«Residuos. Destino:». El destino está tachado con rotulador."] },
    menuboard: { label: "Leer el cartel", name: "Leer", lines: ["«Días sin accidentes: 212». Y debajo, a lápiz: «Con Felipe mirando».", "«Turnos de doce horas por vuestro bien. Evilla Corporativa»."] },
  },
};

export function generateFoundry(def: ScenarioDef): LevelDef {
  const room = (id: number, name: string, x0: number, x1: number, z0: number, z1: number, rug: string): RoomDef => ({ id, name, x0, x1, z0, z1, rug, accent: rug });
  const furniture: FurnitureDef[] = [];
  const spawns: SpawnPoint[] = [];
  PIECES.forEach(([kind, x, z, w, d, h, extra = {}], i) => {
    const id = `fd-${kind}-${i}`;
    furniture.push({ id, kind, x, z, w, d, h, rot: extra.rot ?? 0, room: 0, burnable: !!extra.fire, variant: extra.variant ?? 0 });
    if (extra.fire) spawns.push({ x, y: Math.min(h, 1.3), z, room: 0, roomName: def.name, objectName: extra.name ?? kind, furnitureId: id, fireType: extra.fire });
  });
  const level: LevelDef = {
    floor: 0, seed: 0xfd1, layoutName: def.name, scenario: def.id,
    rooms: [room(0, def.name, -W / 2, W / 2, -D / 2, D / 2, def.ground.path)],
    zones: ZONES.map(([name, x0, x1, z0, z1, tint], i) => room(i, name, x0, x1, z0, z1, tint)),
    walls: WALLS.map((wall) => ({ ...wall })), portals: [], furniture, wallArt: [], debris: [], spawns,
    npcSpots: WANDER.map(([x, z], i) => ({ id: `fd-visitor-${i}`, roomId: 0, x, z })),
    extinguisherStations: ([
      ["D", -9.8, -9], ["D", 6.6, -7.6], ["D", -11, 3.6], ["D", 19.6, -10.8], ["D", 4.4, 2.6], ["BC", -19.4, -7], ["BC", 9.8, 2.4], ["ABC", -9.8, 9], ["A", 19.4, 15], ["B", -19.8, 13.6], ["BC", 18.8, -15],
    ] as const).map(([extinguisher, x, z], i) => ({ id: `fd-station-${i}`, room: 0, extinguisher, x, z })),
    playerStart: { x: 0, z: 10 }, stairs: { x: 0, z: 0 }, palette: def.palette, width: W, depth: D,
    firstSpawnId: spawns[0].furnitureId,
  };
  growOutskirts(level, FOUNDRY_OUT);
  return level;
}
