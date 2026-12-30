import type { ExtinguisherType, FireType } from "../rules/extinguishers";
import { blocksPoint } from "../world/geometry";
import type { FurnitureKind, LevelDef, WallDef } from "../world/levelTypes";
import { levelColliders } from "../world/levelShape";
import { NavGrid } from "../world/navgrid";
import { BASE_LOOK, COATS, type RabbitLook } from "../actors/rabbitCast";
import type { ScenarioDef } from "../world/scenarios";
import type { SiteFolk } from "./gasCast";
import type { Wing } from ".";
import { hallLevel, type OutPiece } from "./outskirts";
import type { Patch } from "./patch";
import type { PropKind } from "./siteFurniture";
import type { Hazard } from "./siteLife";
import { LOOKS } from "./venueLooks";
import type { Mood } from "./wallDecor";

/**
 * Los pisos de arriba de los edificios. Cada uno es otra sala, que solo se monta
 * al subir: el celular nunca carga dos plantas a la vez. Una ficha dice cómo se
 * reparte, qué hay en cada cuarto y quién vive o trabaja allí.
 */
const Q = Math.PI / 2, W = 16, D = 11;
export const isUpper = (wing?: string | null) => !!wing && wing.endsWith("-alto");
export const lowerOf = (wing: string) => wing.replace(/-alto$/, "");
/** Dónde desembarca la escalera arriba: siempre al fondo a la izquierda, con el pasillo por delante. */
export const LANDING = { x: -6.9, z: -4, w: 1.3, d: 2.6 } as const;
type Extra = { rot?: number; variant?: number; fire?: FireType; name?: string };
const p = (kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, extra: Extra = {}): OutPiece => [kind, x, z, w, d, h, extra];
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });
const who = (name: string, job: string, x: number, z: number, part: Partial<RabbitLook>, ...lines: string[]): SiteFolk => ({ name, job, x, z, look: look(part), lines });
const wall = (vertical: boolean, at: number, from: number, to: number, ...gaps: Array<readonly [number, number]>): WallDef[] => {
  const out: WallDef[] = []; let a = from;
  for (const [g0, g1] of [...gaps, [to, to] as const]) { if (g0 - a > 0.2) out.push(vertical ? { x: at, z: (a + g0) / 2, w: 0.22, d: g0 - a, h: 0.95 } : { x: (a + g0) / 2, z: at, w: g0 - a, d: 0.22, h: 0.95 }); a = g1; }
  return out;
};
/** «cuartos»: pasillo al medio, dos piezas al fondo y tres al frente. «salon»: planta abierta y un cuarto a la derecha. */
const PLANS = {
  cuartos: [...wall(false, -1.3, -5.7, W / 2, [-3.2, -1.7], [3.9, 5.4]), ...wall(true, -5.7, -D / 2, -1.3), ...wall(true, 1.1, -D / 2, -1.3), ...wall(false, 1.3, -W / 2, W / 2, [-6.1, -4.6], [-0.8, 0.7], [4.6, 6.1]), ...wall(true, -2.8, 1.3, D / 2), ...wall(true, 2.6, 1.3, D / 2)],
  salon: [...wall(true, 3.1, -D / 2, D / 2, [-0.8, 0.8])],
} as const;
interface Upper { name: string; plan: keyof typeof PLANS; mood: Mood; floor: readonly [string, string]; rooms: readonly string[]; pieces: OutPiece[]; folk: SiteFolk[]; open: string }
const bed = (x: number, z: number, variant = 0, fire = false) => p("medbed", x, z, 1.1, 2.1, 0.75, { variant, ...(fire && { fire: "A" as const, name: "cama con mantas" }) });
const guest = (x: number, z: number, variant: number, fire = false) => p("guestbed", x, z, 2, 2.3, 0.75, { variant, ...(fire && { fire: "A" as const, name: "cama con calientacamas" }) });
const night = (x: number, z: number) => p("nightstand", x, z, 0.62, 0.55, 0.52);
const plant = (x: number, z: number) => p("plant", x, z, 0.6, 0.6, 0.9);
const rug = (x: number, z: number, variant: number) => p("homerug", x, z, 2.2, 1.6, 0.03, { variant });
const books = (x: number, z: number, variant: number, fire = false, rot = 0) => p("bookwall", x, z, 2, 0.5, 1.9, { variant, rot, ...(fire && { fire: "A" as const, name: "estante de libros" }) });
const strip = (x: number, z: number) => p("pcdesk", x, z, 1.8, 0.9, 1.3, { fire: "C", name: "computador sin ventilar" });

export const UPPERS: Readonly<Record<string, Upper>> = {
  hospital: { name: "Hospital, piso de reposo", plan: "cuartos", mood: "lab", floor: ["#e4f4ee", "#d2ebe2"], rooms: ["Sala de reposo", "Laboratorio chico", "Pieza tranquila", "Sala de espera", "Farmacia"], open: "Arriba descansan quienes no pueden correr. Su salida se revisa primero.", pieces: [
    bed(-4.6, -4.3, 1, true), bed(-2.6, -4.3, 2), bed(-0.3, -4.3), night(-3.6, -5), p("medshelf", 2.4, -5.1, 1.8, 0.6, 1.8, { fire: "B", name: "estante de alcohol" }), p("flasks", 4.8, -5, 1.8, 0.8, 1.2), p("controldesk", 6.9, -2.9, 1.6, 0.9, 1, { rot: -Q, fire: "C", name: "monitor de signos" }),
    bed(-7.2, 3.7, 1), p("chesterfield", -4, 4.8, 1.7, 0.85, 0.85, { rot: Math.PI }), p("seat", -1.7, 4.9, 1.6, 0.6, 0.8, { rot: Math.PI }), p("seat", 1.4, 4.9, 1.6, 0.6, 0.8, { rot: Math.PI }), p("medshelf", 7.4, 3.6, 1.8, 0.6, 1.8, { rot: -Q }), p("frontdesk", 4.4, 4.4, 2, 0.8, 1, { variant: 2, rot: Math.PI })],
  folk: [who("Enfermero Boldo", "Turno de reposo", -1.4, -2.2, { species: "beaver", ...COATS.coipo, eyes: "happy", outfit: "coat", cloth: "#d8f0ea", trim: "#3fae94", gear: ["badge"] }, "Quien no puede bajar escaleras va primero en la lista. Está pegada en la puerta.", "Los ascensores no se usan con humo. Se baja por la escalera, de a dos y sin correr.", "Aquí la alarma suena bajito y con luz. Asustar no cura a nadie."),
    who("Doña Melisa", "Vende cosas para descansar mejor", 5.4, 2.6, { species: "sheep", fur: "#f4ead8", light: "#fffdf8", mark: "#c9b89a", eyes: "sleepy", outfit: "dress", cloth: "#8fc0b0", trim: "#fff6e4", head: "bow", headColor: "#e8a0b0" }, "Una buena cama es media medicina. La otra media es que te cuenten algo.", "Tengo lámparas que no calientan. Mi abuela tenía de las otras. Tenía, digo.")] },
  colegio: { name: "Colegio, segundo piso", plan: "cuartos", mood: "lab", floor: ["#e6c890", "#edd29e"], rooms: ["Sala de ciencias", "Sala de computación", "Sala de música", "Biblioteca de aula", "Sala de profes"], open: "Fila, mano en el hombro y la escalera libre: así se baja con humo.", pieces: [
    p("blackboard", -4.4, -5.1, 1.8, 0.4, 1.7), p("schooldesk", -4.4, -3, 1, 0.9, 0.8), p("schooldesk", -0.4, -3, 1, 0.9, 0.8), p("flasks", -1.2, -5, 1.8, 0.8, 1.2, { fire: "B", name: "mechero de la clase" }), strip(2.6, -4.7), p("pcdesk", 6.6, -4.7, 1.8, 0.9, 1.3, { variant: 1 }), p("screen", 4.6, -5.2, 1.4, 0.3, 1.4),
    p("piano", -6.8, 4.2, 1.6, 1.2, 0.95), p("instruments", -4, 5, 1.8, 0.6, 1.9, { rot: Math.PI }), books(-1.6, 5, 2, true, Math.PI), rug(0.6, 3.6, 3), p("sofa", 6.9, 3.5, 2, 0.9, 0.85, { rot: -Q }), p("coffeebar", 4, 4.9, 1.8, 0.7, 1, { rot: Math.PI, fire: "C", name: "hervidor de los profes" })],
  folk: [who("Profe Cometa", "Ciencias naturales", -2.4, -2.6, { species: "owl", ...COATS.lechuza, eyes: "wide", outfit: "coat", cloth: "#5f7fc0", trim: "#ffffff", gear: ["glasses", "book"] }, "El humo sube, y por eso se sale agachado. Es física. También es sentido común.", "Hoy medimos cuánto tarda en apagarse una vela con un vaso encima. Sin aire no hay fuego.", "¿Preguntas? Todas sirven. Hasta la del dinosaurio."),
    who("Tizón", "Vende útiles y muebles del aula", 5.4, 2.6, { species: "monito", ...COATS.monito, eyes: "sly", outfit: "vest", cloth: "#c9574a", trim: "#f2d27a", head: "pencil", headColor: "#e8a53a" }, "Pupitre con historia: tres generaciones de chicles por debajo. Ya los saqué. Casi todos.", "Un lápiz corto es un lápiz que trabajó.")] },
  biblioteca: { name: "Biblioteca, altillo", plan: "salon", mood: "home", floor: ["#c98f60", "#d39a6b"], rooms: ["Altillo de lectura", "Archivo antiguo"], open: "Papel hasta el techo: aquí no entra ni una vela, ni siquiera de cumpleaños.", pieces: [
    books(-4.4, -5.1, 0, true), books(-2, -5.1, 1), books(0.6, -5.1, 2), p("chesterfield", -5.6, 1.2, 1.7, 0.85, 0.85, { rot: Q }), rug(-3.6, 1.2, 0), p("table", -3.6, 1.2, 0.9, 0.9, 0.45, { variant: 1 }), p("chesterfield", -1.5, 1.2, 1.7, 0.85, 0.85, { rot: -Q }), p("telescope", 1.7, 4.2, 1.2, 1.2, 1.7), p("desk", -5.6, 4.6, 2, 0.9, 0.78, { rot: Math.PI }), plant(-1, 5),
    p("archive", 4.6, -5, 1.8, 0.6, 1.6, { fire: "A", name: "archivo de cartas" }), p("archive", 6.8, -5, 1.8, 0.6, 1.6), books(7.6, 3, 3, false, -Q), p("maquette", 5.6, 3.6, 1.6, 1.2, 1, { variant: 1 }), p("panel", 7.6, -1.6, 1, 0.5, 1.6, { rot: -Q, fire: "C", name: "tablero del altillo" })],
  folk: [who("Don Pergamino", "Guardián del archivo", 5.4, -2.6, { species: "vizcacha", ...COATS.vizcacha, eyes: "sleepy", height: 0.95, outfit: "vest", cloth: "#7a5a3a", trim: "#f0d2a0", gear: ["glasses", "bowtie"], tempo: 0.75 }, "Aquí hay un mapa de la zona de 1890. El mar estaba igual. La gente, más elegante.", "El papel viejo arde como hoja seca. Por eso el extintor está más cerca que la silla."),
    who("Marcapáginas", "Encuaderna y vende rincones de lectura", -3.4, 3.4, { species: "mouse", fur: "#d9c4a8", light: "#fff6e8", mark: "#9a7a5a", ears: "mouse", eyes: "lashes", height: 0.9, outfit: "apron", cloth: "#4f7f6a", trim: "#fff6e4", head: "beret", headColor: "#b8564a" }, "Un libro sin lomo es un libro con frío. Yo les hago abrigo.", "Lámpara firme, lejos de la cortina, y un sillón que no te suelte.")] },
  posada: { name: "Posada, habitaciones", plan: "cuartos", mood: "home", floor: ["#d9ac7c", "#e2b98c"], rooms: ["Habitación del Puelche", "Habitación del Coirón", "Habitación chica", "Salita", "Habitación del Alba"], open: "En la puerta de cada pieza hay un plano. Se mira antes de dejar la maleta.", pieces: [
    guest(-4.4, -4.1, 0, true), night(-2.9, -5), rug(-1.6, -3.3, 2), p("shelf", 0.4, -5.1, 1.1, 0.4, 1.1), guest(2.6, -4.1, 1), night(4.1, -5), p("bath", 6.7, -4.8, 2.2, 1, 0.62), p("cot", -7.2, 3.8, 1.1, 2.1, 0.45, { fire: "A", name: "cama junto a la estufa" }), p("shelf", -3.9, 5.1, 1.1, 0.4, 1.1, { rot: Math.PI }),
    p("sofa", -1.4, 4.8, 2, 0.9, 0.85, { rot: Math.PI, variant: 1 }), p("lamp", 1.8, 4.9, 0.45, 0.45, 1.25, { fire: "C", name: "lámpara con pañuelo" }), guest(6.6, 4, 2), night(5, 4.9), rug(4.2, 2.8, 5)],
  folk: [who("Maleta", "Huésped desde el martes", -1.9, -2.2, { species: "dog", fur: "#c9a27a", light: "#fbeedb", mark: "#7a5a40", marking: "patch", eyes: "sly", outfit: "stripes", cloth: "#4f86b5", trim: "#ffffff", head: "explorer", headColor: "#b98a4f" }, "He dormido en cuarenta y dos hoteles. En todos cuento las puertas hasta la salida, a oscuras.", "Aquí el desayuno es a las ocho. O cuando huele.", "Traje poca ropa y muchos mapas."),
    who("Percala", "Camas, frazadas y rincones", 5.6, 2.5, { species: "mara", ...COATS.mara, eyes: "lashes", outfit: "apron", cloth: "#8a5a9a", trim: "#fff1d8", head: "bandana", headColor: "#f2c14e" }, "Sábana tirante, corazón contento.", "La estufa se apaga antes de cerrar los ojos. Lo bordé en una almohada.")] },
  pension: { name: "Pensión, segundo piso", plan: "cuartos", mood: "home", floor: ["#c98f5c", "#d49c6a"], rooms: ["Pieza de turno", "Costura", "Pieza del fondo", "Sala común", "Pieza de visita"], open: "Aquí se duerme de día. Silencio, y detectores en cada pieza.", pieces: [
    p("bunk", -4.9, -4.1, 1.15, 2.3, 1.7), p("bunk", -0.2, -4.1, 1.15, 2.3, 1.7, { fire: "A", name: "litera del turno" }), night(-3.7, -5), p("workbench", 2.6, -5, 2.2, 0.8, 1, { variant: 1, fire: "A", name: "mesa de costura" }), p("clothesrack", 6.5, -4.9, 2, 0.7, 1.5, { variant: 1 }), p("cot", -7.2, 3.8, 1.1, 2.1, 0.45), night(-6, 4.9), p("teaset", -1.8, 4.4, 1.1, 0.9, 0.6), p("sofa", 1.4, 4.8, 1.9, 0.9, 0.85, { rot: Math.PI }), p("cot", 7.1, 3.8, 1.1, 2.1, 0.45), p("arcadebox", 3.7, 4.8, 0.9, 0.9, 1.8, { rot: Math.PI, variant: 2, fire: "C", name: "máquina recalentada" })],
  folk: [who("Bostezo", "Turno de noche en la nave", -2.5, -2.3, { species: "bear", fur: "#8a6a50", light: "#e8cfae", mark: "#5a4232", eyes: "sleepy", girth: 1.12, outfit: "overalls", cloth: "#5f6f80", trim: "#f2c14e", tempo: 0.7 }, "¿Es de día? Entonces es de noche.", "Cargo el teléfono en la mesa. Bajo la almohada, se cocina.", "El vecino ronca en do mayor."),
    who("Hilacha", "Costura y arregla casas", 5.2, -2.6, { species: "cat", ...COATS.colocolo, eyes: "round", outfit: "dress", cloth: "#b8564a", trim: "#fff1d8", gear: ["glasses"] }, "Cortinas cortas cerca de la cocina. Las largas, para la ópera.", "La plancha descansa de pie. Yo, sentada.")] },
  museo: { name: "Museo, sala alta", plan: "salon", mood: "home", floor: ["#ecd6ac", "#f4e4c4"], rooms: ["Sala de los naufragios", "Taller de limpieza"], open: "Lo antiguo no se reemplaza. Aquí se previene el doble.", pieces: [
    p("jewels", -4.2, -5, 2.2, 0.8, 1, { fire: "A", name: "vitrina con terciopelo" }), p("gold", -1.6, -5, 0.8, 0.75, 1.3, { variant: 2 }), p("propboard", 0.8, -5.1, 1.8, 0.5, 1.5), p("rowboat", -3, 1.2, 2.6, 1.3, 0.7), p("telescope", -6.7, 3.8, 1.2, 1.2, 1.7), p("bigscreen", -2.4, 5.1, 2.8, 0.3, 1.8, { rot: Math.PI }), plant(1.9, 4.9),
    p("workbench", 5, -5, 2.4, 0.8, 1, { variant: 1, fire: "B", name: "banco con solventes" }), p("shelf", 7.6, -2.6, 1.8, 0.5, 1.6, { rot: -Q }), p("panel", 7.6, 1.8, 1, 0.5, 1.6, { rot: -Q, fire: "C", name: "tablero de la sala" }), p("crate", 4.2, 4.6, 0.9, 0.8, 0.7), p("maquette", 6.4, 4.2, 1.6, 1.2, 1)],
  folk: [who("Capitana Brújula", "Navegante retirada", -0.4, -1.4, { species: "otaria", ...COATS.otaria, eyes: "stern", outfit: "coat", cloth: "#2f4f7a", trim: "#f2d27a", head: "cap", headColor: "#22395a" }, "En un barco no hay calle a la que salir. Por eso el fuego se apaga chico o no se apaga.", "Naufragué dos veces. La segunda, a propósito: había un gato en el agua.", "El norte no se mueve. La que se mueve es una."),
    who("Coral", "Restaura y vende piezas del mar", 5.4, 1.4, { species: "chinchilla", ...COATS.chinchilla, eyes: "happy", outfit: "apron", cloth: "#e08a7a", trim: "#fff6e4", head: "flower", headColor: "#f2f0ea" }, "Cepillo suave, agua dulce y dos semanas. La prisa rompe jarrones.", "Los trapos con solvente van al tacho con tapa. Los pinceles también tienen horario.")] },
  bomberos19: { name: "Compañía 19, dormitorio", plan: "cuartos", mood: "works", floor: ["#d4cec2", "#e0dace"], rooms: ["Dormitorio de guardia", "Sala de radio", "Vestuario", "Rincón del café", "Gimnasio chico"], open: "Todo ordenado para salir en un minuto. El desorden también atrasa.", pieces: [
    p("bunk", -4.9, -4.1, 1.15, 2.3, 1.7, { fire: "A", name: "litera de guardia" }), p("bunk", -0.2, -4.1, 1.15, 2.3, 1.7), night(-3.7, -5), p("controldesk", 2.8, -4.9, 2.4, 0.9, 1, { fire: "C", name: "radio de la central" }), p("screen", 5.2, -5.2, 1.4, 0.3, 1.4), p("campmap", 7, -5, 1.4, 0.5, 1.5), p("suitrack", -6.5, 5, 2.2, 0.7, 1.9, { rot: Math.PI }), p("trophies", -3.8, 5.1, 1.15, 0.45, 1.05, { rot: Math.PI }), p("coffeebar", -1.4, 4.9, 1.9, 0.7, 1, { rot: Math.PI, fire: "C", name: "cafetera de guardia" }), p("table", 1.5, 4.2, 0.9, 0.9, 0.5), p("weights", 6.8, 4.9, 1.7, 0.7, 1.1, { rot: Math.PI }), p("treadmill", 3.7, 4.2, 0.9, 1.7, 1.2)],
  folk: [who("Voluntario Ñandú", "Turno de radio", 4.6, -3, { species: "austral", ...COATS.austral, eyes: "round", outfit: "turnout", cloth: "#2f3f58", trim: "#f5d25a", head: "cap", headColor: "#c9302c" }, "Dirección, qué se quema y si hay gente. Tres datos y ya vamos saliendo.", "Llaman por un gato en un árbol. Vamos igual. El gato baja solo, pero agradece.", "Dormir con botas es de película. Las dejamos al lado, abiertas."),
    who("Cabo Mate", "Economato de la compañía", 0.2, 2.6, { species: "beaver", ...COATS.coipo, eyes: "happy", outfit: "shirt", cloth: "#cf3a2e", trim: "#fff6e4", head: "beret", headColor: "#2f3f58" }, "Lo que sobra de la compañía se vende, y con eso compramos mangueras.", "El café de guardia no es rico. Es fiel.")] },
  residencial: { name: "Mirador, azotea y lavandería", plan: "salon", mood: "home", floor: ["#e8caa4", "#efd4b0"], rooms: ["Sala de vecinos", "Lavandería común"], open: "Ocho familias, una escalera. Bicicletas y cajas, a otra parte.", pieces: [
    p("longtable", -3.2, 1.4, 3, 1, 0.75), p("bigscreen", -2.4, -5.2, 2.8, 0.3, 1.8), p("sofa", -2.4, -2.6, 2.2, 0.9, 0.8, { rot: Math.PI, fire: "A", name: "sofá de los vecinos" }), books(1, -5.1, 1), p("pingpong", -3.4, 4.2, 2.5, 1.3, 0.95), plant(-7.2, 4.8), plant(2.2, 4.8), p("mailboxes", -7.6, 1.4, 1.4, 0.4, 1.5, { rot: Q }),
    p("laundry", 5.4, -5, 3.6, 0.9, 1.15, { fire: "C", name: "secadora con pelusa" }), p("laundry", 7.4, 2.4, 3, 0.9, 1.15, { rot: -Q, variant: 1 }), p("bin", 4, 4.7, 0.7, 0.7, 0.95, { fire: "A", name: "canasto de ropa" })],
  folk: [who("Doña Junta", "Preside la junta de vecinos", -0.4, 0.2, { species: "sheep", fur: "#f7f0e4", light: "#fbdccb", mark: "#6a4a3a", marking: "patch", eyes: "stern", outfit: "dress", cloth: "#7a9a5a", trim: "#fff6e4", gear: ["clipboard"] }, "Punto uno: la escalera. Punto dos: la escalera. Punto tres: quién dejó una bicicleta en la escalera.", "Cada familia sabe a quién le toca ayudar. La señora del quinto baja del brazo de Pancho.", "Nos juntamos los jueves. Hay galletas, por eso vienen."),
    who("Pancho Tuercas", "Arregla y vende cosas del edificio", 5.2, -1.4, { species: "goat", fur: "#d8cdb8", light: "#fbf6ea", mark: "#8a7a62", eyes: "happy", outfit: "overalls", cloth: "#4f7fa8", trim: "#f2c14e", head: "cap", headColor: "#e8745a" }, "El filtro de la secadora se limpia cada vez. Cada. Vez.", "Si algo hace ruido, lo arreglo. Si dejó de hacerlo, me preocupo.")] },
};
const HAZARDS: ReadonlyArray<readonly [string, PropKind, string, string, string]> = [
  ["escalera", "boxes", "Despejar la escalera", "¡Escalera libre!", "Con humo, la escalera es la salida. Nada la ocupa, ni un ratito."],
  ["regleta", "strip", "Separar las regletas", "¡Una sola regleta!", "Regleta sobre regleta, calor sobre calor. Una sola y directa a la pared."],
  ["cargador", "phone", "Desenchufar el teléfono", "¡Teléfono al aire!", "Cargando bajo tela se recalienta. Siempre sobre algo duro."],
];
const LESSONS = ["Arriba se cuenta distinto: ¿cuántas puertas hay hasta la escalera?", "Con humo, el ascensor no existe. Escalera, agachado y sin volver atrás.", "Si la puerta está caliente, no se abre: ropa bajo la rendija y a la ventana."];

/** Quita la puerta a la calle y deja solo la escalera. */
export function landing(level: LevelDef, to: string, label = "Bajar la escalera"): LevelDef {
  level.furniture = level.furniture.filter((f) => f.kind !== "doorway");
  level.doors = [{ x: LANDING.x, z: LANDING.z + LANDING.d / 2 + 0.55, label, to }];
  return level;
}
export const stairwell = p("homefit", LANDING.x, LANDING.z, LANDING.w, LANDING.d, 0.1, { variant: 4 });
export function upperWing(wing: string): Wing | undefined {
  const id = lowerOf(wing), u = isUpper(wing) ? UPPERS[id] : undefined, v = LOOKS.find((l) => l.id === id);
  if (!u || !v) return undefined;
  const hall = u.plan === "cuartos", [a, b] = u.floor;
  const ground: Patch[] = [[0, 0, W, D, a], ...Array.from({ length: 7 }, (_, i): Patch => [0, -D / 2 + 0.5 + i * 1.6, W, 0.8, b]), ...(hall ? [[1.1, 0, W - 2.4, 1.5, v.board, true] as Patch, [1.1, 0, W - 2.8, 1.1, "#fff6e4", true] as Patch] : [])];
  const at: ReadonlyArray<readonly [number, number]> = hall ? [[-5.1, -0.4], [-1.2, 2.6], [3.2, -2.4]] : [[-5.4, -1.2], [0.8, 3], [4.6, 0.4]];
  const hazards = HAZARDS.map(([hid, prop, label, done, lesson], i): Hazard => ({ id: hid, prop, label, done, lesson, x: at[i][0], z: at[i][1] }));
  const boxes = hall ? [[-5.7, 1.1, -D / 2, -1.3], [1.1, W / 2, -D / 2, -1.3], [-W / 2, -2.8, 1.3, D / 2], [-2.8, 2.6, 1.3, D / 2], [2.6, W / 2, 1.3, D / 2]] : [[-W / 2, 3.1, -D / 2, D / 2], [3.1, W / 2, -D / 2, D / 2]];
  const zones = u.rooms.map((name, i): [string, number, number, number, number, string] => [name, boxes[i][0], boxes[i][1], boxes[i][2], boxes[i][3], i % 2 ? a : b]);
  if (hall) zones.push(["Pasillo", -W / 2, W / 2, -1.3, 1.3, "#fff6e4"]);
  const stations: ReadonlyArray<readonly [ExtinguisherType, number, number]> = hall ? [["ABC", -7.3, 0.6], ["BC", 7.4, 0.5], ["A", 2.6, 0.6]] : [["ABC", -7.3, -0.6], ["BC", 2.5, -1.6], ["A", 3.8, 1.6]];
  return {
    name: u.name, visitors: [], folk: u.folk, ground, roof: "hall", crew: [],
    generate: (def: ScenarioDef) => landing(hallLevel({ ...def, palette: { ...def.palette, wall: v.wall, wallTrim: v.board } }, {
      wing, name: u.name, seed: 0x7900 + LOOKS.indexOf(v), w: W, d: D, walls: [...PLANS[u.plan]], pieces: [stairwell, ...u.pieces], start: { x: LANDING.x, z: hall ? 0 : -1 }, zones, spots: [], stations,
    }), id),
    plan: { open: u.open, perRound: 2, hazards, spills: [], cut: { kinds: ["panel", "coffeebar", "pcdesk", "controldesk", "laundry", "arcadebox", "treadmill"], label: "Cortar la corriente", done: "¡Sin corriente!", lesson: "Primero se corta. Después se apaga." }, lessons: LESSONS },
  };
}

/** Escalera de verdad en la planta baja, donde haya pared y sitio, sin mover un solo mueble. */
export function addStairs(level: LevelDef, to: string, busy: ReadonlyArray<{ x: number; z: number }>): LevelDef {
  const w = 1.3, d = 2.7, { width, depth } = level, solids = levelColliders(level), nav = new NavGrid(width, depth, solids);
  const people = [...busy, ...level.npcSpots, ...level.extinguisherStations, ...(level.doors ?? []), level.playerStart];
  const spots: Array<[number, number]> = [];
  // De la pared hacia dentro: primero lo pegado al fondo o a un costado, y solo si no cabe, más suelta.
  for (let off = 0; off < 5; off += 0.5) {
    for (let x = width / 2 - 1.05; x > -width / 2 + 1; x -= 0.25) spots.push([x, -depth / 2 + d / 2 + 0.2 + off]);
    for (let z = -depth / 2 + 2; z < depth / 2 - 3.2; z += 0.25) for (const s of [1, -1]) spots.push([s * (width / 2 - 0.95 - off), z]);
  }
  const flat = level.furniture.filter((f) => f.h > 0.06);
  for (const [x, z] of spots) {
    const front = { x, z: z + d / 2 + 0.55 };
    let free = true;
    for (let i = -2; free && i <= 2; i++) for (let k = -3; free && k <= 3; k++) free = !blocksPoint(solids, x + i * w / 4, z + k * d / 6, 0.12);
    if (!free || blocksPoint(solids, front.x, front.z, 0.45) || blocksPoint(solids, front.x, front.z + 0.6, 0.4)) continue;
    if (flat.some((f) => { const side = Math.abs(Math.sin(f.rot)) > 0.7, [fw, fd] = side ? [f.d, f.w] : [f.w, f.d]; return Math.abs(f.x - x) < (fw + w) / 2 + 0.1 && Math.abs(f.z - z) < (fd + d) / 2 + 0.1; })) continue;
    if (people.some((o) => Math.abs(o.x - x) < w / 2 + 0.7 && Math.abs(o.z - z) < d / 2 + 0.7 || Math.hypot(o.x - front.x, o.z - front.z) < 1.1)) continue;
    const near = nav.nearestFree(front.x, front.z);
    if (!near || !nav.path(level.playerStart, near)) continue;
    level.furniture.push({ id: `${level.wing}-stairs`, kind: "homefit", x, z, w, d, h: 2.3, rot: 0, room: 0, burnable: false, variant: 3 });
    // Que subir no deje a nadie encerrado detrás de la escalera.
    const after = new NavGrid(width, depth, levelColliders(level));
    if (people.every((o) => { const a = after.nearestFree(o.x, o.z); return a && after.path(level.playerStart, a); })) { (level.doors ??= []).push({ ...front, label: "Subir la escalera", to }); return level; }
    level.furniture.pop();
  }
  return level;
}
