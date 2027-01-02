/** Constantes y cálculos sueltos del motor. */
import type { ArcadeId } from "../arcade";
import type { ExtinguisherSfx } from "../audio/audio";
import type { ExtinguisherType } from "../rules/extinguishers";
import type { FurnitureDef } from "../world/levelTypes";
import type { RabbitLook } from "../actors/rabbitCast";
import type { ScenarioRabbitRole } from "../world/scenarios";
import { CAMPER_CAST } from "../actors/rabbitCast";
import type { KeyFolk, PromptKind } from "./types";

/** Segundos quieto en un piso despejado antes de que se abra el agujero. */
export const HOLE_AFTER = 60;

/** Dentro del Forestal: el campamento o uno de sus interiores. */
/** Los juegos que propone cada vecino de un mapa de trabajo. */
export const COIN_HOW = "Las monedas salen de apagar focos, cuidar cada zona y jugar bien.";

/** Salas con acabados nobles, como los pisos altos del edificio. */
export const ELEGANT: ReadonlySet<string> = new Set(["joyeria", "miralagos", "propiedades"]);

/** A quién buscar en el Forestal, y para qué. */
export const FOREST_KEY: Record<string, readonly [KeyFolk["role"], string]> = {
  Nickolai: ["guide", "Bombero: enseña y acompaña"], Lola: ["mission", "Fotos de aves y paseos"], Flora: ["mission", "Tallas del Halo y jardinería"],
  Encino: ["mission", "Cuidado del sendero"], "Caléndula": ["mission", "Rescate de bichitos"],
};

export const SITE_OFFERS: Record<string, readonly ArcadeId[]> = { Totora: ["stream"], Salmuera: ["stream"], "Cáscara": ["sort"], Compuerta: ["stream"], Cometa: ["stars"], "Bidón": ["kart", "fuel", "spill"], Chispita: ["kart", "unload", "tires", "wash"], "Bruno Osorio": ["frenzy", "rush", "pizza"], Canela: ["stack", "chop"], "Tizón": ["pans", "hood"], "Juan Chonguito": ["frenzy", "tray"], Tronco: ["maze", "wires"], Clavija: ["breakers", "thermal"], Escarcha: ["air"], Fragua: ["forge", "cast"], Limadura: ["crane", "powder"], Hebilla: ["dress"], Remanso: ["stream"],
  "Doña Pista": ["kart", "tires", "lanes"], "Doña Frazada": ["hide", "pairs"], "Ocho Bits": ["sonic", "castle", "slug", "jumper"], Soldadura: ["wires", "sort", "pet"], Vainilla: ["cafe", "sweets"], "Don Ají": ["bento", "pantry", "burger"], Remache: ["dress", "bridge"], Filigrana: ["blocks", "pairs", "sweets"],
  "Doctora Nébula": ["slug", "maze"], Mechero: ["blocks", "sums", "sweets"], Probeta: ["pairs", "stars"], "Don Traspié": ["tour", "bridge"], "Mamá Pelusa": ["pet", "hide"], Brinco: ["dash", "lanes"], "Pompón": ["pantry"], Zarza: ["stream"],
  Trueno: ["gym", "swim", "pingpong"], Canelita: ["cafe", "coffee", "cocoa"], "Orégano": ["pizza", "chop"], Quesillo: ["burger", "dogs", "stack"], Espumita: ["pairs", "sort"], "Pétalo": ["bees", "jumper"], Quilate: ["sweets"], Chicharra: ["pet", "tour", "thermal"], Tuerca: ["tires", "kart"], Lag: ["sonic", "castle", "slug", "bridge", "dash"], "Capitana Raulí": ["talk19", "dress"],
  "Doña Clave": ["piano"], "Doctora Matico": ["lanes"], "Don Cerrojo": ["hide"], "Profe Tiza": ["sums", "english"], "Señorita Tomo": ["words"], "Doña Etiqueta": ["pantry"], Umi: ["sushi", "bento", "matcha"], Palomita: ["brawl", "dune", "saber", "chase", "braid", "jumper"], Dedal: ["dress"], Cromo: ["wash", "kart"], "Maestro Roble": ["blocks"], "Capitán Arrayán": ["flag", "talk33"],
  "Doña Latita": ["belt", "sort"], "Tito Cartón": ["belt", "sort"], "Don Cristal": ["drops", "stream"], "Doña Cochayuyo": ["nets", "chop"], "Tío Boya": ["nets", "tides"], Contramaestre: ["blocks", "nets"], Guinche: ["crane"],
  "Neón": ["quarter", "wash"], Turbina: ["quarter", "kart"], "Don Bujía": ["quarter", "tires"], "Maestro Long": ["royale", "cup", "squad"], "Abuela Mei": ["pairs", "sweets"], Pompa: ["crane", "sweets"], "Quínoa": ["bento", "chop", "pantry"], "Señor Caldo": ["sushi", "chop"],
  Marraqueta: ["stack", "cocoa"], Boldina: ["lanes"], Perinola: ["blocks", "dash"], Rulo: ["dress"], Estampilla: ["words", "pairs"], Caserita: ["pantry", "chop"], Bambalina: ["hide", "dress"], "Doctor Patita": ["pet"] };

/** Una de las cosas que se pueden hacer donde está el jugador. */
/** De noche alumbran: alto de la luz, ancho del charco y fuerza. */
export const NIGHT_LAMPS: Partial<Record<FurnitureDef["kind"], readonly [number, number, number]>> = {
  lamp: [1.15, 3.4, 1], post: [3.1, 4.4, 1], busstop: [1.9, 3.6, 0.9], metro: [2, 4, 1], stall: [1.7, 3, 0.8], coffeebar: [1.6, 3.2, 0.9], canopy: [2.4, 5, 0.8], lighthouse: [3.4, 6, 1], streetpiano: [1.6, 3, 0.8], signpost: [1.4, 2.2, 0.55], birdhouse: [1.2, 1.6, 0.4],
};

/** Globo sobre lo que se puede tocar: dibujo según lo que pasará. */
export const BUBBLES: Partial<Record<PromptKind, string>> = { talk: "•••", rescue: "♥", debris: "!", stairs: "↑", exit: "↩", door: "↪", cheese: "♨" };

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export const EXTINGUISHER_SFX_MAP: Record<ExtinguisherType, ExtinguisherSfx> = {
  A: "water", B: "foam", ABC: "powder", BC: "co2", D: "metal-dust", K: "wet-chemical", X: "powder",
};

export const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Nombres y personalidades de los conejos campistas. */
/** Oficio de cada campista: el de CAMPER_CAST[i] es CAMPER_TRAITS[(i * 3 + 1) % 8]. */
export const CAMPER_TRAITS: string[][] = [
  [
    "¡Hola, soy senderista! Conozco cada sendero de este bosque, hasta los que no están en el mapa.",
    "Los tres puentes de madera cruzan el río; los de cuerda de los extremos son para valientes con prisa.",
    "Si subes al norte por el camino central llegas al claro de tiro con arco. Apunta al círculo amarillo, no a mí.",
    "Antes de una caminata larga reviso mis botas, mi cantimplora y que nadie haya dejado brasas encendidas.",
  ],
  [
    "¡Soy el cocinero del campamento! El asador del centro es mi territorio sagrado.",
    "Una zanahoria asada con un toque de hierbas es el mejor premio después de una oleada de focos.",
    "Las mesas de picnic del centro tienen sitio para todos. Menos para el que deja la fogata encendida.",
    "Para encender el asador usa poca leña y mira que no quede ninguna llama cuando terminemos de comer.",
  ],
  [
    "¡Pío, soy el bromista del grupo! ¿Quieres oír un chiste? ¿Qué le dijo un extintor a un fuego? ¡Nos vemos en la próxima!",
    "A los niños campistas les encanta esconderme las paletas. Un día las encontraré todas... o no.",
    "Me encanta esconderme detrás de los arcos y saludar cuando pasa alguien. Nunca falla el susto.",
    "Si ves una pelota rodando por el centro, probablemente la pateé yo. Bueno, la pateé dos veces.",
  ],
  [
    "Eh... hola. Soy un poco tímido, pero me encanta charlar cuando hay calma en el campamento.",
    "Prefiero las canoas junto al río: allí el agua suena raro y se está muy tranquilo.",
    "A veces me quedo mirando las cañas de pescar sin moverme. Creo que los peces me tienen miedo.",
    "Cuando hay una oleada de focos me escondo en el centro. No es cobardía, es estrategia.",
  ],
  [
    "Soy la polilla de los libros... digo, el conejo lector. Aprendo mucho en el colegio, aunque sea aburrido.",
    "Los carteles de los arcos dicen CAMPAMENTO. Antes decían otra cosa, pero nadie se acuerda.",
    "El Conejo Instructor habla mucho y sabe mucho. Escúchalo cuando anuncie una oleada.",
    "Si alguna vez te pierdes, busca la casona de madera del centro. Es el edificio más grande del claro.",
  ],
  [
    "Mmm... ¿qué? Ah, perdona, me quedé dormido junto al tronco. ¡Soy el dormilón oficial!",
    "Las mejores siestas del bosque se echan en la orilla del río, con el sol en la panza.",
    "Una vez me dormí tanto que me taparon con una manta... y era una lona de la carpa de bomberos.",
    "Si me ves quieto en un picnic, no estoy pensando: estoy echando la siesta de después de comer.",
  ],
  [
    "¡Soy músico! Toco los troncos del centro como si fueran tambores. Los conejos pequeños bailan.",
    "El río lleva el ritmo de todo el campamento: shhh, shhh, shhh. Suena a canción de cuna.",
    "Cuando suena la campana de una oleada, toco más fuerte para que nadie se asuste.",
    "En las fogatas de las zonas de acampada cantamos canciones de bomberos. La letra casi siempre es correcta.",
  ],
  [
    "Soy pintor. Me encanta dibujar los pinos del borde: ahora son más bajos y caben en mi cuaderno.",
    "Si ves una diana de tiro con arco con el centro amarillo, el que pintó los círculos fui yo.",
    "Las canoas junto al río tienen el color exacto de la madera vieja. ¡Me costó tres intentos conseguirlo!",
    "El centro del campamento es mi lienzo favorito: piedra, madera, flores y conejos por todas partes.",
  ],
];

/** Color de la etiqueta del nombre: el de su ropa, si el texto blanco se lee encima. */
export function nameTone(look: RabbitLook): string {
  const light = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  };
  return [look.cloth, look.trim, look.headColor, look.mark].find((color) => light(color) < 0.6) ?? "#4f7f5e";
}

/** Cargo que se lee bajo el nombre al hablar. */
export const ROLE_TITLES: Record<ScenarioRabbitRole | "campista", string> = {
  bombero: "Bombero del campamento", rescatista: "Primeros auxilios", instructor: "Jefe de oleadas", nino: "Peque campista",
  zorro: "Zorro bombero", lider: "Líder Campista", campista: "Campista", paseante: "De paseo",
};

/** Lola tiene su propio papel: no se cuenta entre quienes van y vienen. */
export const CAMPERS = CAMPER_CAST.map((_, i) => i).filter((i) => CAMPER_CAST[i].name !== "Lola");

/** Rincones por los que deambula Lola, uno distinto cada poco. */
export const LOLA_HAUNTS = [{ x: 9.5, z: 3 }, { x: 12, z: 12 }, { x: 0, z: 14 }, { x: -12, z: 12 }, { x: -13, z: 2 }, { x: 19, z: 2 }];

export const MAX_FIRES = 12;

/** Donde juegan los niños de las pistolas de agua. */
export const WATER_SPOT = { x: -2.6, z: 3.4 };

/** Tecla para cambiar entre varias interacciones. */
export const SWAP_KEY = "KeyQ";
/** Walkie-talkie. */
export const RADIO_KEY = "KeyT";

export const MAX_CHEESES = 3;

export const CHEESE_RANGE = 2.0;

/** Segundos que dura el salto de un arroyo. */
export const LEAP_TIME = 0.55;

export const WALL_H = 1.0;

/** Mantas, colchas, canchas y carpas: las losas de los caminos llegan a 0,1 de alto y las tapaban. */
/** Cómo llama el bombero a cada extintor y para qué lo recomienda. */
export const AGENT_NAMES: Record<ExtinguisherType, string> = { A: "Agua", B: "Espuma", ABC: "Polvo", BC: "CO₂", D: "Polvo especial", K: "Acetato", X: "Tipo X" };

export const AGENT_TIPS: Record<ExtinguisherType, string> = {
  A: "El agua es lo mejor para la madera.",
  B: "La espuma tapa el combustible y corta los vapores.",
  ABC: "El polvo ABC apaga madera, líquidos y eléctrico.",
  BC: "El CO₂ no conduce la electricidad ni moja. Ideal para tableros y neveras.",
  D: "Solo para metales. Se echa suave, sin levantar la viruta.",
  K: "Para aceite de cocina, y siempre con el fogón apagado.",
  X: "¡El Tipo X lo apaga todo! Cuídalo mucho.",
};

export const FLAT_KINDS: ReadonlySet<string> = new Set(["blanket", "quilt", "court", "tent", "cabin", "lodge", "snailtrack", "plot"]);

export const FLAT_LIFT = 0.06;

/** Entre una losa pintada y la de debajo: menos, y de lejos parpadean. */
export const LAYER = 0.0046;

export const GRAVITY = -9.5;

/** Distancia (m) a la que dejan de oírse los pasos ajenos y el fuego. */
export const STEP_HEARING = 2.4;

export const FIRE_HEARING = 3.6;

/** Tiempo para el siguiente foco según cuántos focos hay: 1 → 75 s, 10 o más → 10 s. */
export function spreadDelayForFireCount(count: number): number {
  if (count <= 1) return 75;
  if (count >= 10) return 10;
  return 75 - ((count - 1) * (75 - 10)) / 9;
}

/** Qué arroja cada extintor: líquido (gotas), polvo (nube) o gas (solo niebla). */
export function sprayAgent(type: ExtinguisherType): "liquid" | "powder" | "gas" {
  if (type === "A" || type === "B" || type === "K") return "liquid";
  if (type === "BC") return "gas";
  return "powder";
}

/** Colores de gota según el agente líquido. */
export function liquidDropColors(type: ExtinguisherType): [number, number] {
  if (type === "B") return [0xe8f4f8, 0xd4edf5];
  if (type === "K") return [0xffd9b5, 0xffe7cc];
  return [0xe9fbff, 0xbfe8f2];
}

export const FLAME_SVG =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12.4 2.8c.9 4-2 5.3-2 7.5 0 1.4 1 2.4 2.3 2.4 1.7 0 2.6-1.5 2.5-3.2 2.1 1.7 3.3 4.3 3.3 6.6A6.5 6.5 0 0 1 12 22.5a6.5 6.5 0 0 1-6.5-6.4c0-4.9 4.6-7.4 6.9-13.3Z"/></svg>';

/** Huella: hay algo de campo por allí. */
export const BASKET_SVG = `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M3.5 11h17l-2.2 9H5.7z" fill="#e3b06a"/><path d="M6.5 11C6.5 1.6 17.5 1.6 17.5 11M9.5 11v9M14.5 11v9"/></svg>`;

export const WAY_SVG = `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 21V4"/><path d="M6 4.500h12l-3 4 3 4H6" fill="currentColor"/></svg>`;

export const FIELD_SVG = `<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor"><ellipse cx="12" cy="16" rx="5" ry="4.2"/><circle cx="5.4" cy="11" r="2.2"/><circle cx="9.6" cy="6.6" r="2.3"/><circle cx="14.4" cy="6.6" r="2.3"/><circle cx="18.6" cy="11" r="2.2"/></svg>`;

export const STAIRS_SVG =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20.5h5v-4h4.5v-4H17v-4h4"/><path d="M19 3.5v5h-5"/></svg>';

export const dampSimple = (value: number, target: number, dt: number) => value + (target - value) * Math.min(1, dt * 3);

export const easeOutBack = (x: number) => {
  const c1 = 1.9;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/** Miradores con banca y telas del suelo: ahí sí se mira sentado. */
/** El cuerpo sentado baja unos centímetros respecto a los pies: se compensa para que descanse sobre la tabla y no dentro. */
export const SEAT_RISE = 0.03;

export const RESTS: ReadonlySet<string> = new Set(["lookout", "quilt", "beachspot", "blanket", "seat"]);

/** Monedas que deja una partida del modo Arcade, según el puntaje. */
export const arcadeCoins = (score: number) => Math.min(120, Math.floor(score / 250));
