import { KITCHEN_OUT } from "./kitchenOutskirts";
import { gated, growOutskirts } from "./outskirts";
import type { FireType } from "../extinguishers";
import type { FurnitureDef, FurnitureKind, LevelDef, RoomDef, SpawnPoint, WallDef } from "../level";
import type { ScenarioDef } from "../scenarios";
import type { SitePlan } from "./siteLife";

/**
 * LomitosAlpaso Juan Chonguito. Al fondo, despensa, cocina caliente y callejón
 * de las bombonas; delante, el comedor, con la entrada como sitio seguro.
 */
const W = 44;
const D = 32;
const Q = Math.PI / 2;

const ZONES: Array<[name: string, x0: number, x1: number, z0: number, z1: number, tint: string]> = [
  ["Despensa", -21.6, -9, -15.6, -3.4, "#d3dfc0"],
  ["Cocina caliente", -8.4, 10.4, -15.6, -3.4, "#f3cdb4"],
  ["Callejón", 11, 21.6, -15.6, -3.4, "#cfcdc8"],
  ["Comedor oeste", -21.6, -7.4, -2.4, 15.6, "#f2dfb6"],
  ["Entrada segura", -6.4, 6.4, 2.6, 15.6, "#c9e5b0"],
  ["Comedor este", 7.4, 21.6, -2.4, 15.6, "#f2dfb6"],
];

const WALLS: WallDef[] = [
  // Cuatro salidas: al monte, al mercado, a las huertas y al río.
  ...gated({ x: 0, z: -D / 2, w: W, d: 0.3 }, [[15.1, 17.6]]), ...gated({ x: 0, z: D / 2, w: W, d: 0.3, h: 0.45 }, [[-2, 2], [-16.6, -13.6], [13.6, 16.6]]),
  ...gated({ x: -W / 2, z: 0, w: 0.3, d: D }, [[-1.6, 1.6]]), ...gated({ x: W / 2, z: 0, w: 0.3, d: D }, [[-1.6, 1.6]]),
  // Entre la despensa y la cocina.
  { x: -8.7, z: -12.4, w: 0.24, d: 6.9 }, { x: -8.7, z: -4.6, w: 0.24, d: 3.2 },
  // Entre la cocina y el callejón.
  { x: 10.7, z: -12.4, w: 0.24, d: 6.9 }, { x: 10.7, z: -4.6, w: 0.24, d: 3.2 },
  // Frente al comedor: cuatro puertas anchas.
  { x: -19.5, z: -3, w: 5, d: 0.24 }, { x: -9.5, z: -3, w: 9, d: 0.24 }, { x: 1.5, z: -3, w: 7, d: 0.24 }, { x: 11.5, z: -3, w: 7, d: 0.24 }, { x: 20, z: -3, w: 4, d: 0.24 },
];

type Piece = [kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, extra?: { rot?: number; variant?: number; fire?: FireType; name?: string }];
const DINERS: Array<[number, number]> = [[-18.6, 1.6], [-12.6, 1.6], [-18.6, 6.4], [-12.6, 6.4], [-18.6, 11.4], [-12.6, 11.4], [12.6, 1.6], [18.6, 1.6], [12.6, 6.4], [18.6, 6.4], [18.6, 11.4]];
const PIECES: Piece[] = [
  // --- cocina caliente
  ...[-5.6, -1.2, 3.2].map((x, i): Piece => ["range", x, -15, 2.4, 1, 1.05, { variant: i, fire: "K", name: "sartén con aceite" }]),
  ["fryer", 7.4, -15, 1.7, 1, 1.05, { fire: "K", name: "freidora" }],
  ["woodoven", 8.8, -10.9, 1.9, 1.9, 1.6, { rot: -Q, fire: "A", name: "horno de leña" }],
  ["prep", -4.6, -9.8, 2.8, 1, 0.95, { fire: "A", name: "mesa con trapos" }],
  ["prep", 1, -9.8, 2.8, 1, 0.95, { variant: 1, fire: "A", name: "mesa de amasado" }],
  ["range", -4.6, -5.6, 2.4, 1, 1.05, { variant: 1, fire: "K", name: "plancha con grasa" }],
  ["fryer", 1, -5.6, 1.7, 1, 1.05, { variant: 1, fire: "K", name: "freidora de papas" }],
  ["lids", 6.6, -4.2, 1.8, 0.7, 1.75],
  ["estop", -7.6, -11.6, 0.4, 0.4, 1.4], ["estop", 9.7, -7.2, 0.4, 0.4, 1.4],
  // --- despensa
  ["freezer", -19.6, -15, 2.4, 0.8, 1.9, { fire: "C", name: "cámara fría" }],
  ["freezer", -15.4, -15, 2.4, 0.8, 1.9, { variant: 1, fire: "C", name: "congelador" }],
  ["panel", -11, -15.3, 1, 0.5, 1.6, { fire: "C", name: "tablero eléctrico" }],
  ["gondola", -19.4, -10.4, 2.6, 0.7, 1.3, { fire: "A", name: "estante de la despensa" }],
  ["gondola", -14.6, -9, 2.6, 0.7, 1.3, { variant: 1, fire: "A", name: "estante de especias" }],
  ["crate", -20.6, -5.6, 1, 0.9, 0.8, { fire: "A", name: "cajas de cartón" }],
  ["lids", -11.4, -4.2, 1.8, 0.7, 1.75],
  // --- callejón
  ["gascage", 19, -15, 2.2, 0.9, 1.6, { fire: "B", name: "jaula de bombonas" }],
  ["dumpster", 13.8, -14.8, 2, 1.1, 1.15, { fire: "A", name: "contenedor de basura" }],
  ["drums", 20.6, -9.4, 1.3, 0.9, 1, { variant: 1, fire: "K", name: "bidones de aceite usado" }],
  ["motorbike", 15.6, -8.6, 1.8, 0.7, 1.1, { fire: "B", name: "moto de reparto" }],
  ["bin", 12.2, -4.6, 0.7, 0.7, 0.95, { fire: "A", name: "papelera" }],
  // --- comedor
  ...DINERS.map(([x, z], i): Piece => ["diner", x, z, 2.2, 1.2, 0.8, { variant: i, ...(i % 3 === 2 ? {} : { fire: "A" as const, name: "mesa con velas" }) }]),
  ["coffeebar", 1.4, -1.4, 2.4, 0.8, 1, { fire: "C", name: "cafetera" }],
  ["till", 12.4, 11.6, 2.2, 0.8, 1, { fire: "C", name: "caja registradora" }],
  // --- entrada
  ["menuboard", -4.8, 13.4, 1.4, 0.4, 1.45], ["plant", 5.8, 13.6, 0.8, 0.8, 1], ["plant", -21, 14.8, 0.8, 0.8, 1], ["plant", 21, 14.8, 0.8, 0.8, 1], ["seat", 3.2, 13.8, 1.6, 0.6, 0.8],
];

const WANDER: Array<[number, number]> = [
  [-15.6, 3.8], [-9.4, 4], [-15.6, 9], [-9.4, 9], [-15.4, 13.8], [9.4, 4], [15.6, 4], [15.6, 9], [9.2, 12.8], [15.6, 13.8], [-6.4, 0.6], [6, 0.4], [16.4, -11.6], [-17, -7],
];

/** Suelo a cuadros en la cocina, madera en el comedor y alfombra en la entrada. */
export const KITCHEN_GROUND: Array<[x: number, z: number, w: number, d: number, color: string]> = [
  // Paseo de adoquines y plaza del mercado; luego, la tarima del edificio.
  [-12, 19.6, 84, 4.4, "#b8a68c"], ...Array.from({ length: 28 }, (_, i): [number, number, number, number, string] => [-52.4 + i * 3, 19.6, 1.4, 3.8, "#c6b59b"]),
  [-6, 38.6, 15.6, 8.6, "#c9a77c"], [-6, 38.6, 14.6, 7.6, "#dcc096"], ...[-11, -6, -1].map((x): [number, number, number, number, string] => [x, 38.9, 2.4, 2.4, "#c98a5f"]),
  [0, 0, 44, 32, "#a8754c"],
  [0.9, -9.5, 19.2, 12.8, "#d9d6cb"],
  ...Array.from({ length: 60 }, (_, i): [number, number, number, number, string] => [-7.8 + (i % 10) * 1.92 + (Math.floor(i / 10) % 2) * 0.96, -14.8 + Math.floor(i / 10) * 2.1, 0.96, 1.05, "#c3c4bd"]),
  [-15.3, -9.5, 12.9, 12.8, "#b9c0ab"], [16.4, -9.5, 11, 12.8, "#7c8188"],
  ...Array.from({ length: 11 }, (_, i): [number, number, number, number, string] => [0, -2 + i * 1.7, 43.4, 0.05, "#8d5f3e"]),
  [0, 9.2, 8.4, 8.4, "#a5402f"], [0, 9.2, 7.6, 7.6, "#c25a43"],
];

export const KITCHEN_PLAN: SitePlan = {
  open: "En la cocina el fuego avisa: primero humea. Antes de la oleada, busca descuidos. Y grábate esto: agua sobre aceite, jamás.",
  perRound: 6,
  hazards: [
    { id: "trapo", x: -3.2, z: -13.6, prop: "rags", label: "Apartar el trapo del fogón", done: "¡Trapo lejos!", lesson: "Los trapos, lejos de los fogones. Prenden antes de que huelas nada." },
    { id: "mango", x: 1.2, z: -13.6, prop: "pan", label: "Girar el mango hacia dentro", done: "¡Mango hacia dentro!", lesson: "Los mangos no asoman por el borde: un roce y el aceite caliente vuela." },
    { id: "grasa", x: 5.4, z: -13.6, prop: "oil", label: "Limpiar la grasa", done: "¡Grasa limpia!", lesson: "La grasa acumulada en la campana es combustible. Se limpia a menudo." },
    { id: "freidora", x: 2.8, z: -6.8, prop: "can", label: "Retirar el aceite que sobra", done: "¡Freidora a su nivel!", lesson: "La freidora, hasta la marca y nunca más: al hervir, rebosa." },
    { id: "gas", x: 17, z: -13.6, prop: "hose", label: "Ajustar la manguera de gas", done: "¡Manguera ajustada!", lesson: "Si huele a gas: ventila, no toques interruptores y cierra la llave." },
    { id: "enchufe", x: -16.8, z: -12.8, prop: "plug", label: "Secar el enchufe", done: "¡Enchufe seco!", lesson: "Agua y electricidad no se juntan. Primero se corta la corriente." },
    { id: "extintor", x: -6.4, z: -4.4, prop: "boxes", label: "Despejar el paso", done: "¡Paso libre!", lesson: "Ni cajas ni mesas en la salida. En un apuro, cada paso cuenta." },
    { id: "colilla", x: 14.4, z: -12.6, prop: "butt", label: "Apagar la colilla", done: "¡Colilla apagada!", lesson: "Una colilla en la basura arde horas después, cuando ya no hay nadie." },
    { id: "cajas", x: -9.6, z: -1.4, prop: "boxes", label: "Apartar las cajas de la puerta", done: "¡Puerta despejada!", lesson: "Las puertas se dejan libres por los dos lados." },
    { id: "cable", x: 4, z: -0.6, prop: "cable", label: "Recoger el cable", done: "¡Cable recogido!", lesson: "Un cable pisado se pela por dentro. Luego llega la chispa." },
  ],
  spills: [],
  pans: { kinds: ["range"], tool: "lids" },
  cut: { kinds: ["range", "fryer"], label: "Cortar el gas", done: "¡Gas cortado!", lesson: "Sin gas no hay fogón. Corta primero y apaga después." },
  lessons: [
    "Nunca eches agua al aceite ardiendo: estalla en una bola de fuego.",
    "Apaga el fogón, desliza la tapa desde un lado y no la levantes hasta que enfríe.",
    "No muevas una sartén encendida. Se tapa donde está.",
    "El extintor K enfría y sella el aceite. Dispara a distancia y en suave.",
    "Si no puedes con el fuego, sal, cierra la puerta y pide ayuda.",
  ],
  uses: {
    market: { label: "Mirar el puesto", name: "Mirar", lines: ["Tomates, calabazas y una risa de fondo. Huele a mañana.", "Cartel: «Lo feo también alimenta. Mitad de precio». Una zanahoria con piernas te saluda.", "Junto al toldo, un extintor y un cubo de arena. Merienda piensa en todo."] },
    greenhouse: { label: "Mirar el invernadero", name: "Mirar", lines: ["Dentro llueve hacia arriba. Es el vaho de las plantas, que respiran.", "Una nota: «Puerros: hoy, dos gritos»."] },
    mural: { label: "Mirar el mural", name: "Mirar", lines: ["El valle entero pintado con remolacha y cúrcuma. Si llueve, se vuelve sopa.", "Abajo pone: «Aquí se cocina despacio»."] },
    home: { label: "Llamar a la puerta", name: "Llamar", lines: ["«¡Pasa! No, espera, que apago el fogón. ¡Ahora sí!»", "Se oye una cazuela, una radio y a alguien probando la salsa.", "Junto al timbre: «Vecinos vigilados por sus propias abuelas»."] },
    windmill: { label: "Escuchar el molino", name: "Escuchar", lines: ["Muele harina y da luz. Hace dos trabajos y no se queja.", "Fuuum… Las aspas huelen un poco a pan."] },
    freezer: { label: "Abrir la cámara", name: "Abrir", lines: ["Frío, verdura y una tarta con cartel: «De Bruno. Ni la mires».", "La puerta cierra bien. Si no, el motor trabaja de más y se calienta."] },
    gondola: { label: "Mirar el estante", name: "Mirar", lines: ["Harina, arroz y especias de colores. La harina en el aire también arde: con cuidado.", "Un frasco sin etiqueta. Tizón dice que es «sorpresa»."] },
    menuboard: { label: "Leer el menú", name: "Leer", lines: ["Lomito al paso, lomito al plato y lomito al vuelo. Este último es para llevar.", "Abajo, tachado: «Cuenta de Nube Oscura: 14 cenas pendientes»."] },
    till: { label: "Tocar la campanilla", name: "Timbre", lines: ["¡Ding! Tres animales piden la cuenta a la vez.", "En el cajón hay una carta de compra de Nube Oscura. Sin firmar, por suerte."] },
    diner: { label: "Mirar la mesa", name: "Mirar", lines: ["Una vela junto a la servilleta. Mejor un poco más lejos.", "Alguien dejó una nota: «El mejor lomito del mundo. Volveré con mi abuela».", "Reservado para «R. Alto y socios». Don Juan le dio la vuelta al cartel."] },
  },
};

export function generateKitchen(def: ScenarioDef): LevelDef {
  const room = (id: number, name: string, x0: number, x1: number, z0: number, z1: number, rug: string): RoomDef => ({ id, name, x0, x1, z0, z1, rug, accent: rug });
  const furniture: FurnitureDef[] = [];
  const spawns: SpawnPoint[] = [];
  PIECES.forEach(([kind, x, z, w, d, h, extra = {}], i) => {
    const id = `kitchen-${kind}-${i}`;
    furniture.push({ id, kind, x, z, w, d, h, rot: extra.rot ?? 0, room: 0, burnable: !!extra.fire, variant: extra.variant ?? 0 });
    if (extra.fire) spawns.push({ x, y: Math.min(h, 1.3), z, room: 0, roomName: def.name, objectName: extra.name ?? kind, furnitureId: id, fireType: extra.fire });
  });
  const level: LevelDef = {
    floor: 0, seed: 0xc0c, layoutName: def.name, scenario: def.id,
    rooms: [room(0, def.name, -W / 2, W / 2, -D / 2, D / 2, def.ground.path)],
    zones: ZONES.map(([name, x0, x1, z0, z1, tint], i) => room(i, name, x0, x1, z0, z1, tint)),
    walls: WALLS.map((wall) => ({ ...wall })), portals: [], furniture, wallArt: [], debris: [], spawns,
    npcSpots: WANDER.map(([x, z], i) => ({ id: `kitchen-visitor-${i}`, roomId: 0, x, z })),
    extinguisherStations: ([
      ["K", -7.6, -7.4], ["K", 8.6, -13.2], ["ABC", 5, 0.8], ["A", -10, 6.6], ["BC", -12.6, -14.4], ["A", 9.8, 9], ["BC", 12, -10.8], ["K", -2, -1.4],
    ] as const).map(([extinguisher, x, z], i) => ({ id: `kitchen-station-${i}`, room: 0, extinguisher, x, z })),
    playerStart: { x: 0, z: 9.6 }, stairs: { x: 0, z: 0 }, palette: def.palette, width: W, depth: D,
    firstSpawnId: spawns[0].furnitureId,
  };
  growOutskirts(level, KITCHEN_OUT);
  return level;
}
