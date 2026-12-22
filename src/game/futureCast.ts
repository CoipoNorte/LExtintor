import type { RabbitCostume } from "./npc";
import { BASE_LOOK, type RabbitLook } from "./rabbitCast";

/**
 * Animales de los próximos niveles. Ya están modelados y animados: se ven en
 * el inspector y algunos se asoman a la oficina de la portada.
 */
export interface FutureCharacter { id: string; name: string; job: string; about: string; look: RabbitLook; costume?: RabbitCostume }
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });

export const FELIPE: FutureCharacter = {
  id: "felipe", name: "Felipe", job: "Supervisor de obras metalúrgicas y control de riesgos",
  about: "Serio por fuera, con el humor más seco de la Fundidora. «El metal fundido no lee carteles. Tú sí».",
  look: look({ species: "wolf", fur: "#8d939b", light: "#dfe3e6", mark: "#4b5159", eyes: "stern", girth: 0.92, height: 1.13, legs: 0.19, outfit: "office", cloth: "#eef1f4", trim: "#1d1f24", pants: "#353b47", gear: ["tie"], tempo: 0.85, bounce: 0.45, sway: 0.7 }),
};

export const FUTURE_CAST: FutureCharacter[] = [
  FELIPE,
  { id: "gata-chef", name: "Canela", job: "Cocinera", about: "Nunca deja una sartén sola. Ni un plato sin probar.",
    look: look({ species: "cat", fur: "#e8a45c", light: "#fff3e0", mark: "#b9692f", marking: "spots", eyes: "lashes", girth: 0.98, height: 0.98, outfit: "chef", cloth: "#fffaf0", trim: "#c1452f", headColor: "#c1452f", gear: ["ladle"], tempo: 1.1, bounce: 0.6, sway: 1.3 }), costume: "cocinero" },
  { id: "gato-pinche", name: "Tizón", job: "Pinche de cocina", about: "Negro como el hollín, y muy orgulloso de que no lo sea.",
    look: look({ species: "cat", fur: "#4a4650", light: "#e9e4e6", mark: "#2f2c34", marking: "mask", eyes: "wide", girth: 0.92, height: 0.94, outfit: "apron", cloth: "#6fa08f", trim: "#fdf3df", head: "bandana", headColor: "#d8654a", tempo: 1.3, bounce: 0.8 }) },
  { id: "perro-gasolinera", name: "Bidón", job: "Encargado de gasolinera", about: "Motor apagado, móvil guardado y nadie fuma. En ese orden.",
    look: look({ species: "dog", fur: "#d9a566", light: "#fff0d9", mark: "#8d5a32", marking: "blaze", eyes: "round", girth: 1.06, height: 1.02, outfit: "jumpsuit", cloth: "#3f7f9e", trim: "#f2b84b", head: "cap", headColor: "#d5493a", tempo: 1.2, bounce: 1.1, sway: 1.3 }) },
  { id: "perra-gasolinera", name: "Chispita", job: "Mecánica de gasolinera", about: "Huele una fuga de gasolina a tres manzanas.",
    look: look({ species: "dog", fur: "#f4eee4", light: "#ffffff", mark: "#5a4a44", marking: "patch", earTips: true, eyes: "happy", girth: 0.94, height: 0.96, outfit: "jumpsuit", cloth: "#d5653a", trim: "#fbe3b0", tempo: 1.35, bounce: 1.3, sway: 1.4 }) },
  { id: "oso-chef", name: "Bruno Osorio", job: "Chef", about: "Manos enormes, soufflés diminutos. Tapa la olla y respira.",
    look: look({ species: "bear", fur: "#7d5238", light: "#dfc09a", mark: "#5a3825", eyes: "round", brows: 0, girth: 1.26, height: 1.12, outfit: "chef", cloth: "#fffaf0", trim: "#5b4636", headColor: "#4f7f5e", tempo: 0.75, bounce: 0.5, sway: 1.4 }), costume: "cocinero" },
  { id: "koala-tienda", name: "Eucalipto", job: "Vendedor del minimarket", about: "Atiende despacio, pero siempre sabe dónde está el extintor.",
    look: look({ species: "koala", fur: "#9aa0a8", light: "#eff0ee", mark: "#6d737c", eyes: "round", girth: 1.06, height: 0.92, outfit: "apron", cloth: "#4f9a6b", trim: "#f7efd8", gear: ["badge"], tempo: 0.65, bounce: 0.6 }) },
  { id: "castor-sistemas", name: "Tronco", job: "Informático", about: "Construye redes como quien construye presas: con copia de seguridad.",
    look: look({ species: "beaver", fur: "#8a5a3b", light: "#e2bd92", mark: "#4f3324", eyes: "round", girth: 1.08, height: 0.94, outfit: "sweater", cloth: "#5b6fa8", trim: "#cfd8ef", head: "headphones", headColor: "#f0b84f", gear: ["glasses", "badge"], tempo: 1.05, bounce: 0.8 }) },
  { id: "komodo-fundidora", name: "Fragua", job: "Operario de la Fundidora", about: "El calor no le molesta. Que le quiten el casco, sí.",
    look: look({ species: "komodo", fur: "#7f8a5c", light: "#cfc89a", mark: "#59633f", eyes: "round", girth: 1.08, height: 1.02, outfit: "jumpsuit", cloth: "#4a5566", trim: "#f2a03d", tempo: 0.8, bounce: 0.4, sway: 1.2 }), costume: "fundidor" },
];
