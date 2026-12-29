import { WINE } from "../dialogue/landLines";
import { BASKET_FRUIT } from "../rules/larder";
import { System } from "./system";

/** Una cosa de misión: qué es, para quién y cuántas se llevan de las que piden. */
export interface SatchelItem { id: string; name: string; note: string; have: number; need: number | null }

/** Lo que se lleva por encargo: el bolsillo de las misiones de la mochila. */
export class Satchel extends System {
  list(): SatchelItem[] {
    const { g } = this, zone = g.scenarioId, out: SatchelItem[] = [];
    if (!zone) return out;
    const add = (id: string, name: string, note: string, have: number, need: number | null = null) => out.push({ id, name: name.replace(/^(una?|la|el|los|las) /i, "").replace(/^./, (c) => c.toUpperCase()), note, have, need });
    const { errands, care, careBook } = g.cares, { carry } = errands, { larder } = g, task = care?.task, { squad } = g.missions, mission = squad.active(zone) ? squad.mission(zone) : null;
    if (carry) add("encargo", carry.item, `Para ${carry.to.who}, en ${carry.to.place}`, 1, 1);
    if (task) { const have = careBook.count(task); add("cuidado", task.title, have < task.spots.length ? `${task.label}. Lo pidió ${task.giver}` : `Listo: cuéntaselo a ${task.giver}`, have, task.spots.length); }
    if (mission) add("mision", mission.title, squad.ready(zone) ? "Lista para entregar" : "Misión de la brigada", squad.got(zone), mission.goal);
    if (larder.picked) add("fruta", "Fruta suelta", "Con cinco se arma una canasta", larder.picked, BASKET_FRUIT);
    if (larder.bunches !== null) add("racimos", "Racimos de uva", "Para la botella de Parra", larder.bunches, WINE.bunches);
    if (larder.crates) add("canastas", "Canastas de zanahoria", "Esperan en el puesto de la huerta", larder.crates);
    const { relic, garden } = g.quests;
    if (relic?.phase === "carry" || relic?.phase === "bloom") add("halo", "Piezas del Halo", "Flora las limpia en su carpa", relic.box);
    if (g.quests.armed) add("herramientas", relic ? "Pala y caja de arqueología" : "Herramientas de jardín", garden || relic ? "Prestadas por Flora" : "Prestadas", 1);
    // Salidas y rescates cuentan lo suyo en su propia frase: «Semillas: 2 de 5».
    const trek = /^([^:.\d]+?):? (\d+) de (\d+)/.exec(g.missions.trek?.tracker ?? "");
    if (trek) add("salida", trek[1], "Expedición de la brigada", Number(trek[2]), Number(trek[3]));
    if (g.field.rescue?.phase === "carry") add("camilla", "Camilla con un herido", "Despacio, hasta Caléndula", 1, 1);
    return out;
  }
}
