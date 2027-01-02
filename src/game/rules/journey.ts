import type { ScenarioId } from "../world/scenarios";
import { chapter } from "../dialogue/story";
import { zoneSeen } from "../save/storage";
import { actsSave } from "../save/actsSave";
import { has, heldKeys, type Key } from "./unlocks";
import { quests } from "./quests";
import { agenda, ZONE_LABEL, ZONES } from "./agenda";
import { estates } from "./estate";

/**
 * El viaje: el mundo se descubre de a poco. Se parte en el Centro; tras el
 * Edificio X se abre el Forestal; al conocerlo, los cuatro barrios del Metro; con
 * los cuatro, el Laboratorio; y la Reserva cuando todas las demás se han visitado
 * y ayudado. Además, cada zona pide su llave (`unlocks.ts`): la da la historia.
 *
 * - Abierta: se puede viajar hasta allí.
 * - Descubierta: ya se llegó y se habló con quien recibe. Recién ahí sale en el menú.
 */
export const QUARTERS: readonly ScenarioId[] = ["fundidora", "cocina", "servidores", "gasolinera"];
/** Cuánto hay que ayudar para que una zona cuente: un juego vale dos; un foco o un cuidado, uno. */
export const HELP = 3;
const ALL_OPEN = "patitas:mundo-abierto";

/** Al Centro se llega con la historia: después de la primera reunión ya se conoce. */
export const found = (id: ScenarioId) => zoneSeen(id) || id === "centro" && chapter() !== "nuevo";
export const help = (id: ScenarioId) => Math.min(HELP, estates.deeds.get(id) ?? 0);
/** Lo que cuenta para la Reserva: visitada y con una mano echada. */
export const settled = (id: ScenarioId) => found(id) && help(id) >= HELP;
export const others = ZONES.filter((id) => id !== "reserva");

const freed = () => { try { return localStorage.getItem(ALL_OPEN) === "1"; } catch { return false; } };
/** Pruebas: abre o cierra el mundo entero sin tocar lo jugado. */
export function freeWorld(on: boolean) { try { if (on) localStorage.setItem(ALL_OPEN, "1"); else localStorage.removeItem(ALL_OPEN); } catch { /* sin almacenamiento */ } }
export const worldFreed = freed;

/** La historia ya llegó a nombrarla: antes, ni sale en los menús. */
export const unveiled = (id: ScenarioId) => id === "centro" || found(id) || has(`zona:${id}` as Key);
export function isOpen(id: ScenarioId): boolean {
  if (id === "centro" || found(id) || freed() || actsSave().abiertas.includes(id)) return true;
  if (!unveiled(id)) return false;
  if (id === "playa" || id === "represa" || id === "basural") return true;
  if (id === "forest") return chapter() === "forestal" || chapter() === "libre";
  if (QUARTERS.includes(id)) return found("forest");
  if (id === "laboratorio") return QUARTERS.every(found);
  // La abre la historia al cerrar el acto 5; sin ella, haber ayudado en todas partes.
  return quests.has("general9") || others.every(settled);
}
export const openZones = () => ZONES.filter(isOpen);

/** Qué falta para poder ir, en una frase corta. */
export function needs(id: ScenarioId): string {
  if (isOpen(id)) return "";
  if (!unveiled(id)) return "La historia todavía no llega hasta allá.";
  const list = (ids: readonly ScenarioId[]) => ids.map((z) => ZONE_LABEL[z]).join(", ").replace(/, ([^,]*)$/, " y $1");
  if (id === "forest") return chapter() === "vuelta" ? "Primero, habla con la capitana en el Centro." : "Primero, tu turno en el Edificio X.";
  if (QUARTERS.includes(id)) return "Primero hay que conocer el Forestal.";
  if (id === "laboratorio") return `Falta conocer: ${list(QUARTERS.filter((z) => !found(z)))}.`;
  const unseen = others.filter((z) => !found(z));
  return unseen.length ? `Falta conocer: ${list(unseen)}.` : `Falta ayudar en: ${list(others.filter((z) => !settled(z)))}.`;
}

/** Lo siguiente que conviene hacer y en qué zona; `tower`, si es el Edificio X. */
export function nextMove(): { text: string; to: ScenarioId | "tower" | null } {
  const q = quests.current;
  if (q && !q.ride && q.zone && found("centro") && chapter() !== "vuelta") return { text: q.brief, to: q.zone };
  if (q && chapter() === "libre") {
    const stop = q.ride && (q.want as readonly ScenarioId[] | undefined)?.find((z) => !found(z) && isOpen(z));
    if (stop) return { text: q.brief, to: stop };
    const next = q.event === "round" ? (q.want as readonly ScenarioId[]).find((z) => !quests.counted(q, z)) : null;
    if (!q.ride && !q.zone) return { text: q.brief, to: next ?? null };
  }
  if (chapter() === "nuevo" && !found("centro")) return { text: "Empieza en el Centro.", to: "centro" };
  if (chapter() === "vuelta" && !isOpen("forest")) return { text: "La capitana te espera en la plaza del Centro.", to: "centro" };
  if (!isOpen("forest")) return { text: "Haz tu turno en el Edificio X.", to: "tower" };
  if (!found("forest")) return { text: "Toma el Metro al Forestal.", to: "forest" };
  const quarter = QUARTERS.find((z) => !found(z) && unveiled(z));
  if (quarter) return { text: `Conoce los barrios del Metro: falta ${ZONE_LABEL[quarter]}.`, to: quarter };
  if (!found("laboratorio")) return { text: "Se abrió el Laboratorio: toma el bus, Línea Roja.", to: "laboratorio" };
  const coast = (["playa", "represa", "basural"] as const).find((z) => !found(z));
  if (coast) return { text: `Toma el bus: falta conocer ${coast === "basural" ? "el" : "la"} ${ZONE_LABEL[coast]}.`, to: coast };
  const idle = others.find((z) => !settled(z));
  if (idle) return { text: `${ZONE_LABEL[idle]}: echa una mano (${help(idle)} de ${HELP}).`, to: idle };
  return found("reserva") ? { text: "El mundo entero te conoce.", to: null } : { text: "Se abrió la Reserva: toma el bus azul.", to: "reserva" };
}
/** Lo mismo en una frase, para los menús. */
export const nextStep = () => nextMove().text;
export const progress = () => ({ found: ZONES.filter(found).length, total: ZONES.length });

// Los encargos del día se sortean solo entre lugares a los que se puede ir.
agenda.reach = openZones;
// Y solo sobre lo que ya se sabe hacer.
agenda.keys = heldKeys;
