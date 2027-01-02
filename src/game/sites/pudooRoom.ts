import { BASE_LOOK } from "../actors/rabbitCast";
import type { FireType } from "../rules/extinguishers";
import type { FurnitureKind } from "../world/levelTypes";
import { SECRET_WING } from "./acts/act5";
import type { Wing } from "./index";
import { hallLevel, type OutPiece } from "./outskirts";

/** La sala que esconde la pared del atrio: lo que dejaron los pudús y las hormigas, y quien lo guarda. */
const W = 15, D = 11, Q = Math.PI / 2;
const p = (kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, extra: { rot?: number; variant?: number; fire?: FireType; name?: string } = {}): OutPiece => [kind, x, z, w, d, h, extra];
const PIECES: OutPiece[] = [
  p("bookwall", -5, -5, 3.4, 0.5, 1.9, { fire: "A", name: "estante de cuadernos" }), p("archive", -1.4, -5, 1.6, 0.6, 1.3, { fire: "A", name: "archivador de papel" }), p("bookwall", 4.6, -5, 3.4, 0.5, 1.9, { variant: 3 }),
  p("pcdesk", 1.4, -4.8, 1.8, 0.9, 1.3, { fire: "C", name: "computador viejo" }), p("plant", -6.8, 4.3, 0.8, 0.8, 1), p("plant", 6.8, 4.3, 0.8, 0.8, 1), p("trophies", -7, 0.6, 1.15, 0.45, 1.05, { rot: Q }),
];
/** Dónde se exponen las seis piezas, en dos filas. */
export const SORT_SPOTS: ReadonlyArray<readonly [x: number, z: number]> = [[-4.6, -1.4], [-4.6, 1.2], [-2.6, 2.9], [2.6, 2.9], [4.6, 1.2], [4.6, -1.4]];
export const PUDOO_ROOM: Wing = {
  name: "Sala secreta de Juan Pudoo", roof: "hall", visitors: [], crew: [[-1.4, 1], [1.4, 1]],
  ground: [[0, 0, W, D, "#cbb894"], [0, 0.6, 11, 6.4, "#8a5a46"], [0, 0.6, 10.4, 5.8, "#b57a58"], [0, 4.6, 3, 1.6, "#fff6e4"]],
  folk: [{ name: "Juan Pudoo", job: "Científico de lo antiguo", x: 0, z: -2.4, look: { ...BASE_LOOK, species: "goat", fur: "#9a5a34", light: "#e9c9a2", mark: "#5f3822", eyes: "round", brows: 1, girth: 1, height: 0.8, outfit: "coat", cloth: "#fbf7ee", trim: "#8a5a46", gear: ["glasses", "satchel"], tempo: 1.1 }, lines: [
    "Un objeto antiguo no está viejo. Está esperando que alguien pregunte bien.",
    "¿Sabes cómo se llama la ciudad? Pantiago. «Pan» es «todo», o es pan. Los dos significados me gustan.",
    "Por este valle pasaban todos: del mar al monte y del desierto al bosque. Por eso hay de todo. Por eso hay que cuidarlo todo.",
    "Mi hijo Juanito dice que se dedicará a la política. Le dije que primero aprenda a barrer. Lo mismo, pero con resultados.",
    "El papel arde con una letra A. Mis once años de apuntes, también. Por eso el extintor está más cerca que el té.",
  ] }],
  plan: { open: "Aquí todo es papel y paciencia. Si algo prende, letra A, y las piezas primero.", perRound: 0, hazards: [], spills: [], cut: { kinds: ["pcdesk"], label: "Cortar la corriente", done: "¡Sin corriente!", lesson: "Primero se corta. Después se apaga." }, lessons: ["Los archivos viejos arden rápido: pasillos libres y nada de velas."] },
  generate: (def) => {
    const level = hallLevel(def, {
      wing: SECRET_WING, name: "Sala secreta", seed: 0x9d00, w: W, d: D, walls: [], pieces: PIECES, start: { x: 0, z: D / 2 - 2 },
      zones: [["Archivo", -W / 2, W / 2, -D / 2, -3, "#cbb894"], ["Mesas de estudio", -W / 2, W / 2, -3, 3.8, "#b57a58"], ["Entrada", -3, 3, 3.8, D / 2, "#fff6e4"]],
      spots: [], stations: [["A", -6.6, -2.6], ["ABC", 6.6, -2.6]],
    });
    // Se entra por detrás de la pared, no desde la calle.
    Object.assign(level.doors![0], { label: "Volver al atrio", to: "atrio" });
    return level;
  },
};
