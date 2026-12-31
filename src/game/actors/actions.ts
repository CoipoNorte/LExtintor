import * as THREE from "three";
import { pawOf, reach } from "./grip";
import type { Builder } from "../render/builder";

/**
 * Acciones con cuerpo: cada cosa que se hace tiene su movimiento y, si toca,
 * su herramienta en la pata. Aquí van las curvas y los objetos; el motor solo
 * dice qué acción es y cuánto lleva.
 */
export type Verb = "wave" | "open" | "knock" | "pick" | "plant" | "water" | "wipe" | "sweep" | "wrench" | "read" | "check" | "look" | "gaze" | "listen" | "photo" | "type" | "pay"
  | "stir" | "sort" | "cover" | "pull" | "dig" | "lever" | "spin" | "lift" | "warm" | "wash" | "piano" | "pour" | "climb" | "smell" | "dress" | "ready" | "use";

type PropId = "sapling" | "can" | "cloth" | "broom" | "wrench" | "book" | "clipboard" | "camera" | "coin" | "spoon" | "lid" | "shovel" | "dumbbell" | "cup" | "bag";
interface Move {
  /** Segundos que dura suelta. */ span: number;
  prop?: PropId;
  /** Instante, de 0 a 1, en que la pata llega a lo suyo: ahí ocurre la acción. */
  hit: number;
  /** Cada cuánto suelta su efecto, y cuál. */
  fx?: readonly ["dust" | "drops" | "spark" | "steam" | "leaf", number];
}
export const MOVES: Record<Verb, Move> = {
  wave: { span: 1, hit: 0.2 }, open: { span: 0.8, hit: 0.42 }, knock: { span: 0.95, hit: 0.5 }, pick: { span: 1.05, hit: 0.4, prop: "bag", fx: ["dust", 0.3] },
  plant: { span: 1.7, hit: 0.3, prop: "sapling", fx: ["dust", 0.24] }, water: { span: 1.6, hit: 0.3, prop: "can", fx: ["drops", 0.05] },
  wipe: { span: 1.3, hit: 0.3, prop: "cloth", fx: ["spark", 0.34] }, sweep: { span: 1.5, hit: 0.3, prop: "broom", fx: ["dust", 0.26] },
  wrench: { span: 1.4, hit: 0.36, prop: "wrench", fx: ["spark", 0.4] }, read: { span: 1.5, hit: 0.24, prop: "book" }, check: { span: 1.5, hit: 0.3, prop: "clipboard" },
  look: { span: 1.1, hit: 0.24 }, gaze: { span: 1.4, hit: 0.24 }, listen: { span: 1.5, hit: 0.24 }, photo: { span: 1.1, hit: 0.5, prop: "camera", fx: ["spark", 0.6] },
  type: { span: 1.1, hit: 0.3 }, pay: { span: 0.95, hit: 0.46, prop: "coin", fx: ["spark", 0.42] }, stir: { span: 1.6, hit: 0.25, prop: "spoon", fx: ["steam", 0.16] },
  sort: { span: 1.4, hit: 0.3 }, cover: { span: 1.05, hit: 0.5, prop: "lid" }, pull: { span: 0.95, hit: 0.55 }, dig: { span: 1.5, hit: 0.34, prop: "shovel", fx: ["dust", 0.36] },
  lever: { span: 0.95, hit: 0.5 }, spin: { span: 1.3, hit: 0.36 }, lift: { span: 1.8, hit: 0.3, prop: "dumbbell" }, warm: { span: 2, hit: 0.2 }, wash: { span: 1.5, hit: 0.3, fx: ["drops", 0.07] },
  ready: { span: 1.05, hit: 0.64, fx: ["spark", 0.2] },
  piano: { span: 1.6, hit: 0.2 }, pour: { span: 1.2, hit: 0.35, prop: "cup" }, climb: { span: 0.9, hit: 0.4 }, smell: { span: 1.3, hit: 0.3 }, dress: { span: 1.4, hit: 0.4 }, use: { span: 0.8, hit: 0.4 },
};

/** De lo que dice el botón, a lo que hace el cuerpo. Gana la primera que encaje. */
const WORDS: ReadonlyArray<readonly [Verb, RegExp]> = [
  // Todo minijuego arranca igual: se agacha, toma impulso y salta con las patas arriba.
  ["ready", /^(jugar |bucear |practicar|volar |correr |travesía|cruce a|vuelta a|cien metros|rescatar patitos|hacer que |hacer «)/],
  // Primero lo que otra palabra de la frase confundiría.
  ["lever", /^(cortar|parar) |detener|bajar el interruptor|apagar el motor|emergencia/], ["wave", /pedir que/], ["pour", /con agua/], ["sweep", /aspirar|destapar la ventilación/], ["pull", /acordonar|^atar |^conectar/], ["pick", /despejar (la salida|el paso)|colgar|alejar/],
  ["plant", /plantar/], ["water", /regar/], ["listen", /escuchar|oreja/], ["photo", /foto|cámara térmica/], ["piano", /piano|notas/], ["knock", /timbre|llamar a|campanilla|tocar la puerta/],
  ["pour", /mojar|enfriar/], ["pick", /^despejar (la|el) (escalera|extintor|salida)|^poner |elegir una|bocado|comer/], ["wave", /saludar|hablar|charlar|fantasma|marcar distancia|presidir/], ["smell", /tocar (la corteza|el oro)/], ["cover", /tapar|proteger|nido|barrera/], ["dress", /ponerte|vestir|protección/], ["dig", /arena|cavar|escoria|polvo d/],
  ["wrench", /ajustar|decorar|arreglar|válvula|llave|^cerrar|bomba|cambiar ruedas|armar|montar|levantar la casita/], ["pull", /desenchuf|desconect|cable|aislar|sacar la red|interruptor/],
  ["wipe", /limpiar|secar|lavar coches|despejar vaho/], ["wash", /lavarse|ducha/], ["sweep", /barrer|maleza|pasto seco|hojas/], ["sort", /separar|ordenar|repartir|entre los papeles|caja de mudanza|archivador|fardo/],
  ["pay", /comprar|pedir|^llamar:|tarjeta|bus a|jugo|bebida/], ["type", /computador|correo|monitor|pantalla|mando/], ["check", /revisar|repasar|contar|probar la|prueba|desafío/], ["read", /leer|hojear|manual|libro|ficha|menú/],
  ["stir", /cocinar|preparar|pizza|cortar|olla|merendar/], ["lift", /pesas/], ["lever", /palanca|encender|surtidor|descargar|cadena/], ["spin", /girar|rueda|ruleta/], ["warm", /calentar|abrigar|brasas/],
  ["smell", /oler|flor|palma/], ["pour", /apagar|llenar|agua/], ["pick", /recog|coger|tomar|^llevar|devolver|apartar|^mover|sacar|guardar|retirar|cosech|soltar|sujetar|curiosear/], ["climb", /subir|bajar|tobogán|saltar|atravesar|estirar|trotar/],
  ["open", /abrir|entrar|puerta|salir|empujar|ventana/], ["gaze", /estrellas|nubes|horizonte|valle|torre|campanario|árbol|ciudad|mirador|faro/], ["look", /mirar|ver |jugar en|asomar|buscar|notar/],
];
export function verbOf(label: string): Verb {
  const text = label.toLowerCase();
  return WORDS.find(([, words]) => words.test(text))?.[0] ?? "use";
}

export interface Stance {
  /** Pata derecha e izquierda: x negativo sube hacia delante; z positivo, hacia fuera. */
  r: readonly [number, number]; l: readonly [number, number];
  /** Cuerpo: inclinarse, ladearse, girar, agacharse y saltito. */
  lean: number; tilt: number; turn: number; dip: number; hop: number;
  /** Giro propio de la herramienta. */
  prop?: readonly [x: number, y: number, z: number];
}
const S = (v: number) => Math.sin(v);
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** Sube de 0 a 1 entre `a` y `b`. */
const step = (k: number, a: number, b: number) => smooth((k - a) / (b - a));
const still = { lean: 0, tilt: 0, turn: 0, dip: 0, hop: 0 };

/** La postura en el momento `k` (0 a 1) de la acción; `t` son segundos, para lo que se repite. */
export function stance(verb: Verb, k: number, t: number): Stance {
  switch (verb) {
    case "wave": return { ...still, r: [-2.65, 0.3 + S(t * 13) * 0.32], l: [-0.1, 0.12], tilt: S(t * 6.5) * 0.04, hop: Math.max(0, S(k * 6.3)) * 0.02 };
    // Toma el pomo, empuja con el hombro y suelta.
    case "open": { const push = step(k, 0.3, 0.75); return { ...still, r: [-1.25 - push * 0.35, 0.1 + push * 0.4], l: [-0.35, 0.1], lean: 0.05 + push * 0.2, turn: push * 0.22 }; }
    // Tres golpecitos.
    case "knock": return { ...still, r: [-1.75 - Math.abs(S(k * Math.PI * 3)) * 0.38, -0.08], l: [-0.1, 0.1], lean: 0.1, tilt: 0.03 };
    // Se agacha, agarra, se incorpora y lo guarda.
    case "pick": { const down = step(k, 0, 0.35) * (1 - step(k, 0.5, 0.8)); return { ...still, r: [-0.55 - down * 0.35, -0.1], l: [-0.95 + down * 0.35 - step(k, 0.5, 0.75) * 0.55, -0.12], lean: 0.08 + down * 0.6, dip: down * 0.13, prop: [0, 0, S(t * 7) * 0.1] }; }
    // Hoyo, brote y palmaditas a la tierra.
    case "plant": { const pat = step(k, 0.45, 0.6); return { ...still, r: [-0.72 + S(t * 15) * 0.2, -0.14], l: [-0.95 + step(k, 0, 0.4) * 0.3 - S(t * 15) * 0.14 * pat, -0.14], lean: 0.56, dip: 0.14, prop: [-0.56, 0, 0] }; }
    case "water": return { ...still, r: [-0.6, -0.2], l: [-1.45 + S(t * 2.6) * 0.05, -0.05], lean: 0.14, tilt: S(t * 2.6) * 0.05, turn: S(t * 2.6) * 0.16, prop: [0.75 * step(k, 0.1, 0.35), 0, 0] };
    // Círculos amplios con el paño; el cuerpo acompaña.
    case "wipe": return { ...still, r: [-0.5, 0], l: [-1.5 + S(t * 8) * 0.24, 0.05 + Math.cos(t * 8) * 0.34], lean: 0.2, tilt: Math.cos(t * 8) * 0.06 };
    case "sweep": return { ...still, r: [-0.85 + S(t * 6) * 0.2, -0.2], l: [-0.75 + S(t * 6) * 0.2, -0.1], lean: 0.18, turn: S(t * 6) * 0.34, prop: [0.15, 0, S(t * 6) * 0.4] };
    // Aprieta a tirones, con una pausa entre vuelta y vuelta.
    case "wrench": { const pullAt = smooth((t * 2.1) % 1); return { ...still, r: [-1.05, -0.24], l: [-1.4 + pullAt * 0.42, 0.24 - pullAt * 0.42], lean: 0.24 + pullAt * 0.05, dip: 0.04, tilt: pullAt * 0.06, prop: [1.2, 0, 0.9 - pullAt * 1.5] }; }
    case "read": return { ...still, r: [-1.12 - Math.max(0, S(k * 12.6)) ** 8 * 0.3, -0.34], l: [-1.12, -0.3], lean: 0.12, tilt: S(t * 1.6) * 0.03, prop: [-0.65, 0, 0] };
    // Mira, asiente y marca la casilla.
    case "check": { const mark = Math.max(0, S(k * 18)) ** 3; return { ...still, r: [-1.25 + mark * 0.16, -0.42 + mark * 0.14], l: [-1.05, -0.3], lean: 0.08 + mark * 0.05, prop: [-0.6, 0, 0] }; }
    // Pata en la frente y barrido de lado a lado.
    case "look": return { ...still, r: [-0.2, 0.08], l: [-2.25, -0.3], lean: 0.2, turn: S(k * 6.3) * 0.26 };
    case "gaze": return { ...still, r: [-0.3, 0.2], l: [-2.3, -0.32], lean: -0.17, turn: S(k * 6.3) * 0.2, hop: step(k, 0.1, 0.4) * 0.025 };
    case "listen": return { ...still, r: [-0.15, 0.08], l: [-2.35, 0.12], lean: 0.14, tilt: -0.24 - S(t * 2) * 0.02, turn: -0.3 };
    case "photo": { const click = Math.max(0, 1 - Math.abs(k - 0.5) * 16); return { ...still, r: [-1.7, -0.36], l: [-1.7, -0.32], lean: 0.05 - click * 0.05, dip: 0.03 + click * 0.02 }; }
    case "type": return { ...still, r: [-1.2 + S(t * 24) * 0.09, -0.16], l: [-1.2 - S(t * 21) * 0.09, -0.16], lean: 0.16, tilt: S(t * 3) * 0.02 };
    case "pay": { const give = step(k, 0.12, 0.45) * (1 - step(k, 0.65, 0.95)); return { ...still, r: [-0.2, 0.1], l: [-0.7 - give * 0.85, -0.05], lean: give * 0.17, prop: [0, k * 14, 0] }; }
    case "stir": return { ...still, r: [-0.95, -0.12], l: [-1.12 + S(t * 6) * 0.16, -0.05 + Math.cos(t * 6) * 0.2], lean: 0.16, tilt: Math.cos(t * 6) * 0.04, prop: [0.35 + S(t * 6) * 0.2, 0, Math.cos(t * 6) * 0.25] };
    // Una pata toma mientras la otra deja, a su montón.
    case "sort": return { ...still, r: [-1.05 + S(t * 6) * 0.35, 0.15 + S(t * 6) * 0.4], l: [-1.05 - S(t * 6) * 0.35, 0.15 - S(t * 6) * 0.4], lean: 0.24, turn: S(t * 6) * 0.22 };
    // La tapa entra de lado y baja: nunca de frente.
    case "cover": { const slide = step(k, 0.15, 0.55); return { ...still, r: [-0.4, 0.35], l: [-1.75 + slide * 0.6, -0.55 + slide * 0.5], lean: 0.1 + slide * 0.16, turn: (1 - slide) * 0.3, prop: [0, 0, (1 - slide) * 0.5] }; }
    case "pull": { const tug = step(k, 0.35, 0.6); return { ...still, r: [-1.4 + tug * 0.75, -0.2], l: [-1.4 + tug * 0.75, -0.2], lean: 0.24 - tug * 0.44, hop: S(tug * Math.PI) * 0.05 }; }
    // Hunde la pala, carga y vuelca a un lado.
    case "dig": { const c = (t * 1.35) % 1, load = step(c, 0.3, 0.6) * (1 - step(c, 0.85, 1)); return { ...still, r: [-0.9 - load * 0.45, -0.22], l: [-0.65 - load * 0.6, -0.08], lean: 0.44 - load * 0.26, turn: load * 0.5, dip: 0.08 * (1 - load), prop: [0.5 - load * 0.9, 0, 0] }; }
    case "lever": { const down = step(k, 0.3, 0.55); return { ...still, r: [-2.3 + down * 1.35, 0.05], l: [-0.3, 0.2], lean: down * 0.22, dip: down * 0.05 }; }
    case "spin": return { ...still, r: [-1.45 + S(t * 5) * 0.4, Math.cos(t * 5) * 0.36], l: [-1.45 - S(t * 5) * 0.4, -Math.cos(t * 5) * 0.36], lean: 0.14, tilt: S(t * 5) * 0.09 };
    // Sube con esfuerzo y baja de golpe.
    case "lift": { const c = (t * 0.95) % 1, up = step(c, 0.1, 0.55) * (1 - step(c, 0.7, 0.92)); return { ...still, r: [-0.6 - up * 2, 0.1], l: [-0.6 - up * 2, 0.1], lean: 0.12 - up * 0.2, dip: (1 - up) * 0.07, tilt: S(t * 28) * 0.012 * up }; }
    case "warm": return { ...still, r: [-1.32 + S(t * 9) * 0.05, -0.12], l: [-1.32 - S(t * 9) * 0.05, -0.12], lean: 0.12, tilt: S(t * 1.7) * 0.04 };
    case "wash": return { ...still, r: [-1.1 + S(t * 11) * 0.13, -0.36], l: [-1.1 - S(t * 11) * 0.13, -0.36], lean: 0.26 };
    case "piano": return { ...still, r: [-1.25 + Math.max(0, S(t * 9)) * 0.2, 0.06 + S(t * 1.8) * 0.2], l: [-1.25 + Math.max(0, S(t * 9 + 2)) * 0.2, 0.06 - S(t * 1.8) * 0.2], lean: 0.12 + S(t * 4.5) * 0.04, tilt: S(t * 2.2) * 0.09 };
    case "pour": { const tip = step(k, 0.25, 0.6); return { ...still, r: [-0.35, 0.1], l: [-1.5 + S(t * 3) * 0.04, 0], lean: 0.12 + tip * 0.08, prop: [tip * 1.7, 0, 0] }; }
    case "climb": return { ...still, r: [-1.9 + S(t * 9) * 0.6, 0], l: [-1.9 - S(t * 9) * 0.6, 0], lean: 0.1, hop: Math.abs(S(t * 9)) * 0.05 };
    // Se acerca, aspira y se estira contento.
    // Se encoge, salta y cae firme: «¡vamos!».
    case "ready": { const load = step(k, 0, 0.32) * (1 - step(k, 0.36, 0.5)), up = step(k, 0.36, 0.62) * (1 - step(k, 0.72, 0.96)); return { ...still, r: [-0.2 + load * 0.75 - up * 2.5, 0.12 + up * 0.28], l: [-0.2 + load * 0.75 - up * 2.5, 0.12 + up * 0.28], lean: load * 0.34 - up * 0.1, dip: load * 0.13, hop: up * 0.17, tilt: up * S(t * 16) * 0.04 }; }
    case "smell": { const air = step(k, 0.3, 0.6); return { ...still, r: [-0.5, 0.05], l: [-0.95, -0.12], lean: 0.4 - air * 0.45, hop: air * (1 - step(k, 0.7, 1)) * 0.03, tilt: air * 0.05 }; }
    // Mangas, casco y un tirón para que ajuste.
    case "dress": { const hat = step(k, 0.35, 0.6); return { ...still, r: [-1 - hat * 1.55, -0.15], l: [-1 - hat * 1.55, -0.15], lean: 0.08 - hat * 0.08, tilt: S(t * 9) * 0.05 * (1 - hat), dip: Math.max(0, S(k * 9.4 - 6)) * 0.04 }; }
    default: { const reach = S(k * Math.PI); return { ...still, r: [-1.25 * reach - 0.1, -0.12], l: [-0.7 * reach - 0.1, -0.12], lean: 0.18 * reach }; }
  }
}

/** Entra rápido, se mantiene y sale despacio: nada empieza ni acaba de golpe. */
export const blend = (time: number, span: number) => Math.min(smooth(time / 0.16), smooth((span - time) / 0.24));

type Make = (b: Builder, g: THREE.Object3D) => void;
/** Herramientas, con el agarre en el origen y de pie. */
const PROPS: Record<PropId, Make> = {
  sapling: (b, g) => { b.taper(g, 0, -0.07, 0, 0.055, 0.035, 0.09, "#6b4a30"); b.cylinder(g, 0, 0.05, 0, 0.012, 0.18, "#7a5a36"); for (const [x, y, z] of [[0.05, 0.1, 0], [-0.05, 0.13, 0.02], [0, 0.18, -0.02]]) b.sphere(g, x, y, z, 0.05, "#7fb158", 0.7); },
  can: (b, g) => { b.cylinder(g, 0, -0.08, 0.08, 0.09, 0.16, "#4a9aa8"); b.box(g, 0, 0.02, 0.05, 0.025, 0.025, 0.16, "#2f6f7c"); const s = b.cylinder(g, 0, -0.03, 0.24, 0.016, 0.2, "#4a9aa8"); s.rotation.x = 0.9; b.sphere(g, 0, 0.035, 0.32, 0.04, "#8fcbd4", 0.6); },
  cloth: (b, g) => { b.soft(g, 0, -0.02, 0.05, 0.19, 0.035, 0.15, "#fff6e4", 0.016); b.soft(g, 0, -0.018, 0.05, 0.194, 0.02, 0.05, "#e8584a", 0.009); },
  broom: (b, g) => { b.cylinder(g, 0, 0.02, 0.06, 0.018, 0.86, "#b98a5a"); b.soft(g, 0, -0.43, 0.06, 0.24, 0.06, 0.08, "#c0553a", 0.02); for (let i = 0; i < 5; i++) b.box(g, (i - 2) * 0.046, -0.51, 0.06, 0.036, 0.12, 0.06, i % 2 ? "#e8c069" : "#dcae52"); },
  wrench: (b, g) => { b.soft(g, 0, 0.09, 0, 0.045, 0.28, 0.026, "#aeb6bb", 0.012); for (const s of [-1, 1]) b.soft(g, s * 0.035, 0.26, 0, 0.034, 0.09, 0.03, "#aeb6bb", 0.012); b.soft(g, 0, -0.02, 0, 0.056, 0.13, 0.036, "#d2442f", 0.014); },
  book: (b, g) => { for (const s of [-1, 1]) { b.soft(g, s * 0.085, 0.06, 0.05, 0.17, 0.22, 0.022, "#c0553a", 0.008).rotation.y = s * 0.24; b.box(g, s * 0.083, 0.062, 0.034, 0.15, 0.195, 0.014, "#fffaf0", false).rotation.y = s * 0.24; } },
  clipboard: (b, g) => { b.soft(g, 0, 0.06, 0.05, 0.2, 0.26, 0.018, "#a8744a", 0.008); b.box(g, 0, 0.05, 0.036, 0.165, 0.2, 0.008, "#fffaf0", false); for (let i = 0; i < 3; i++) { b.box(g, 0.02, 0.1 - i * 0.05, 0.03, 0.09, 0.01, 0.004, "#8a7f70", false); b.box(g, -0.055, 0.1 - i * 0.05, 0.03, 0.022, 0.022, 0.004, "#3f8f5a", false); } b.soft(g, 0, 0.185, 0.036, 0.08, 0.03, 0.026, "#aeb6bb", 0.008); },
  camera: (b, g) => { b.soft(g, 0.07, 0.03, 0.05, 0.21, 0.13, 0.08, "#33343a", 0.02); b.cylinder(g, 0.07, 0.03, 0.11, 0.045, 0.05, "#5a5d66").rotation.x = Math.PI / 2; b.cylinder(g, 0.07, 0.03, 0.137, 0.03, 0.01, "#8fd0e6").rotation.x = Math.PI / 2; b.box(g, 0.13, 0.105, 0.05, 0.04, 0.02, 0.03, "#e8584a", false); },
  coin: (b, g) => { b.cylinder(g, 0, 0.05, 0.05, 0.05, 0.014, "#f3b83a").rotation.x = Math.PI / 2; b.cylinder(g, 0, 0.05, 0.05, 0.034, 0.02, "#ffd978").rotation.x = Math.PI / 2; },
  spoon: (b, g) => { b.cylinder(g, 0, -0.02, 0.04, 0.014, 0.34, "#b98a5a"); b.sphere(g, 0, -0.21, 0.04, 0.042, "#a8744a", 1.2); },
  lid: (b, g) => { b.cylinder(g, 0, -0.03, 0.14, 0.17, 0.022, "#aeb6bb"); b.cylinder(g, 0, -0.012, 0.14, 0.12, 0.022, "#c8ced2"); b.sphere(g, 0, 0.02, 0.14, 0.03, "#33343a"); },
  shovel: (b, g) => { b.cylinder(g, 0, 0.04, 0.05, 0.017, 0.62, "#b98a5a"); b.soft(g, 0, -0.35, 0.05, 0.15, 0.19, 0.024, "#8d959b", 0.011); b.soft(g, 0, 0.36, 0.05, 0.12, 0.035, 0.035, "#d2442f", 0.014); },
  dumbbell: (b, g) => { b.cylinder(g, 0, 0, 0.03, 0.016, 0.24, "#aeb6bb").rotation.z = Math.PI / 2; for (const s of [-1, 1]) b.cylinder(g, s * 0.12, 0, 0.03, 0.065, 0.07, "#3f7fb5").rotation.z = Math.PI / 2; },
  cup: (b, g) => { b.taper(g, 0, 0.02, 0.05, 0.075, 0.055, 0.14, "#4a9aa8"); b.cylinder(g, 0, 0.08, 0.05, 0.06, 0.012, "#aee4f5"); },
  bag: (b, g) => { b.sphere(g, 0, -0.06, 0.06, 0.085, "#d9b98a", 1.05); b.taper(g, 0, 0.045, 0.06, 0.055, 0.025, 0.05, "#c9a470"); b.box(g, 0, 0.02, 0.06, 0.06, 0.014, 0.06, "#c0553a", false); },
};

/** Boca de lo que echa agua, en las medidas de su dibujo. */
const MOUTH: Partial<Record<PropId, readonly [number, number, number]>> = { can: [0, 0.035, 0.35], cup: [0, 0.1, 0.12] };
/** Lo que se toma con las dos patas: por dónde va la izquierda y por dónde la derecha. */
const BOTH: Partial<Record<PropId, readonly [left: readonly [number, number, number], right: readonly [number, number, number]]>> = {
  broom: [[0, 0.2, 0.06], [0, -0.04, 0.06]], shovel: [[0, 0.16, 0.05], [0, -0.08, 0.05]], book: [[-0.15, 0, 0.03], [0.15, 0, 0.03]], clipboard: [[-0.1, 0, 0.05], [0.1, 0, 0.05]],
  camera: [[-0.04, 0, 0.05], [0.18, 0, 0.05]], dumbbell: [[-0.055, 0, 0.03], [0.055, 0, 0.03]], lid: [[-0.15, -0.03, 0.12], [0.15, -0.03, 0.12]],
};
const SIZE = 1.35;
export interface ActorRig { root: THREE.Object3D; body: THREE.Object3D; arm: THREE.Object3D; armL: THREE.Object3D; hand: THREE.Object3D; paws?: readonly [THREE.Vector3, THREE.Vector3] }
/** Pone la postura y la herramienta sobre un cuerpo que ya está animado. */
export class ActionPlayer {
  private models = new Map<PropId, THREE.Group>();
  private shown: THREE.Group | null = null;
  private cue = 0;
  /** Por dónde sale el agua en este cuadro: el pico de la regadera o el borde del vaso. Null sin agua a la vista. */
  readonly spout = new THREE.Vector3();
  pouring = false;
  private at = new THREE.Vector3();
  private to = new THREE.Vector3();
  constructor(private builder: Builder) {}

  /** Devuelve el efecto que toca soltar en este instante, si toca. */
  pose(rig: ActorRig, verb: Verb, time: number, span: number, t: number, dt: number): "dust" | "drops" | "spark" | "steam" | "leaf" | null {
    const move = MOVES[verb], on = blend(time, span), s = stance(verb, Math.min(1, time / span), t);
    const arm = (o: THREE.Object3D, x: number, z: number) => o.rotation.set(o.rotation.x + (x - o.rotation.x) * on, o.rotation.y * (1 - on), o.rotation.z + (z - o.rotation.z) * on);
    arm(rig.arm, s.r[0], s.r[1]); arm(rig.armL, s.l[0], -s.l[1]);
    rig.body.rotation.x += s.lean * on; rig.body.rotation.z += s.tilt * on; rig.body.rotation.y += s.turn * on;
    rig.body.position.y += (s.hop - s.dip) * on;
    const model = move.prop ? this.model(move.prop) : null;
    if (this.shown !== model) { this.shown?.removeFromParent(); this.shown = model; if (model) rig.root.add(model); }
    if (model) {
      if (model.parent !== rig.root) rig.root.add(model);
      rig.hand.updateWorldMatrix(true, false);
      rig.root.worldToLocal(rig.hand.getWorldPosition(this.at));
      model.rotation.set(...(s.prop ?? [0, 0, 0]));
      model.scale.setScalar(Math.max(0.01, on * SIZE));
      const grips = BOTH[move.prop!], { at, to } = this;
      if (grips && rig.paws) {
        // Delante del pecho y centrado: la izquierda manda y la derecha llega a su sitio.
        const [left, right] = grips;
        rig.armL.updateWorldMatrix(true, false);
        rig.body.worldToLocal(rig.armL.localToWorld(pawOf(rig.armL, rig.paws[1], at)));
        at.set(-Math.max(0.03, (right[0] - left[0]) / 2 * SIZE), at.y, Math.max(0.27, at.z));
        reach(rig.armL, rig.paws[1], -1, at, on);
        rig.armL.updateWorldMatrix(true, false);
        rig.root.worldToLocal(rig.armL.localToWorld(pawOf(rig.armL, rig.paws[1], at)));
        model.position.copy(at).sub(to.set(...left).multiplyScalar(on * SIZE).applyQuaternion(model.quaternion));
        model.updateWorldMatrix(true, false);
        reach(rig.arm, rig.paws[0], 1, rig.body.worldToLocal(model.localToWorld(at.set(...right))), on);
      } else model.position.copy(at);
    }
    const mouth = move.prop && MOUTH[move.prop];
    this.pouring = !!(model && mouth);
    if (model && mouth) { model.updateWorldMatrix(true, false); model.localToWorld(this.spout.set(...mouth)); }
    this.cue -= dt;
    if (!move.fx || on < 0.8 || this.cue > 0) return null;
    this.cue = move.fx[1];
    return move.fx[0];
  }
  rest() { this.shown?.removeFromParent(); this.shown = null; this.cue = 0; }
  private model(id: PropId) {
    let group = this.models.get(id);
    if (!group) { group = new THREE.Group(); PROPS[id](this.builder, group); group.traverse((o) => { o.castShadow = false; }); this.models.set(id, group); }
    return group;
  }
}
