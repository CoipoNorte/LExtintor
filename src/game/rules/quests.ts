import type { ScenarioId } from "../world/scenarios";
import type { JobKind } from "./agenda";
import type { Keys } from "./coach";
import type { Key } from "./unlocks";
import { CHAPTERS, chapter, jumpTo, rewind, type Chapter } from "../dialogue/story";
import { actsSave, blankActs, storeActs } from "../save/actsSave";
import { forgetZone, markZone } from "../save/storage";
import { ACT1 } from "../sites/acts/act1";
import { ACT2 } from "../sites/acts/act2";

/**
 * Las misiones de la Aventura, como datos: qué se pide, qué abre y a dónde lleva
 * la flecha. Cada acto tiene su archivo en `sites/acts/`. Van en orden y piden una
 * cosa nueva cada una; hacer algo antes de tiempo también cuenta, salvo en las escenas.
 * Al sumar misiones, apuntarlas también en `ADDED` (`save/actsSave.ts`).
 */
export type QuestEvent = JobKind | "map" | "agenda" | "orders" | "wave" | "train" | "mission" | "rank" | "mate" | "arrive" | "chapter"
  | "spark" | "portrait" | "spot" | "garden" | "wildshot" | "relic" | "ancient" | "raid";
/** A dónde lleva la flecha. Lo resuelve `engine/course.ts`. */
export type QuestGoal = "neighbour" | "door" | "giver" | "game" | "captain" | "coach" | "trainer" | "brigade" | "trust" | "lola"
  | "smoke" | "tower" | "sector" | "spot" | "hosts" | "land" | "meadow" | "flora" | "beast" | "halo" | "gifts" | "nickolai";
export interface Quest {
  id: string; act: 1 | 2; title: string;
  /** En qué punto de la historia toca. */ chapter: Chapter;
  /** Dónde se hace; sin zona, es un viaje. */ zone?: ScenarioId;
  /** En una frase, para los menús. */ brief: string;
  /** Qué hacer, con los botones de quien juega. */ how: (k: Keys) => string;
  event: QuestEvent; want?: readonly string[]; goal: number; /** Cuenta cosas distintas. */ distinct?: true; /** Solo cuenta cuando le toca: es una escena. */ strict?: true;
  go: QuestGoal | null; /** La guía la pone el camino: Metro o Edificio X. */ ride?: true;
  /** Botón que brilla. */ lit?: "map" | "bag" | "pause";
  /** Llaves que da al empezar. */ opens: readonly Key[];
  /** Se dice al lograrlo. */ done: string;
}
export const QUESTS: readonly Quest[] = [...ACT1, ...ACT2];
/** Monedas por misión y al cerrar un acto. */
export const QUEST_COINS = 5, ACT_COINS = 25;
/** No son visitas: ahí empieza la historia. */
const HOME_BASE = "bomberos19";

class QuestBook {
  has(id: string) { return actsSave().hechas.includes(id); }
  get current(): Quest | null { return QUESTS.find((q) => !this.has(q.id)) ?? null; }
  /** Misiones a las que ya se llegó: la actual y todas las anteriores. */
  get reached(): readonly Quest[] { const at = QUESTS.findIndex((q) => !this.has(q.id)); return at < 0 ? QUESTS : QUESTS.slice(0, at + 1); }
  /** Cuántas seguidas están hechas. */
  get index() { const at = QUESTS.findIndex((q) => !this.has(q.id)); return at < 0 ? QUESTS.length : at; }
  got(q: Quest) { const n = actsSave().cuenta[q.id]; return Math.min(q.goal, Array.isArray(n) ? n.length : n ?? 0); }
  counted(q: Quest, id: string) { const n = actsSave().cuenta[q.id]; return Array.isArray(n) && n.includes(id); }
  actDone(act: Quest["act"]) { return QUESTS.every((q) => q.act !== act || this.has(q.id)); }
  /** Apunta lo que acaba de pasar. Devuelve las misiones recién cumplidas. */
  note(event: { kind: QuestEvent; id?: string; n?: number }): Quest[] {
    const save = actsSave(), news: Quest[] = [], { current } = this;
    if (event.kind === "venue" && event.id === HOME_BASE) return news;
    let changed = false;
    for (const q of QUESTS) {
      if (q.event !== event.kind || this.has(q.id) || q.strict && q !== current || q.want && !q.want.includes(event.id ?? "")) continue;
      if (q.distinct) {
        const list = save.cuenta[q.id], seen = Array.isArray(list) ? list : [];
        if (!event.id || seen.includes(event.id)) continue;
        save.cuenta[q.id] = [...seen, event.id];
      } else save.cuenta[q.id] = (Number(save.cuenta[q.id]) || 0) + (event.n ?? 1);
      changed = true;
      if (this.got(q) < q.goal) continue;
      save.hechas.push(q.id);
      delete save.cuenta[q.id];
      news.push(q);
    }
    if (changed) storeActs();
    return news;
  }
  /** Quien ya tiene el mundo abierto puede soltar lo que falta. */
  skip() { const save = actsSave(); save.hechas = QUESTS.map((q) => q.id); save.cuenta = {}; storeActs(); }
  /** La historia otra vez desde el principio; lo abierto, abierto queda. */
  replay(open: readonly ScenarioId[]) {
    const save = actsSave();
    Object.assign(save, { hechas: [], cuenta: {}, abiertas: [...new Set([...save.abiertas, ...open])] });
    jumpTo("nuevo"); // también vuelven las tarjetas de acto
    storeActs();
  }
  /** Pruebas: partida nueva. */
  restart() { blankActs(); rewind(); }
  /** Pruebas: hechas las primeras `n`, ni una más, con la historia en su sitio. */
  jump(n: number) {
    const save = actsSave(), next = QUESTS[n];
    save.hechas = QUESTS.slice(0, n).map((q) => q.id); save.cuenta = {};
    const to: Chapter = next?.chapter ?? "libre";
    jumpTo(to === "nuevo" && n ? "edificio" : to);
    for (const q of QUESTS) if (q.event === "arrive" && q.want?.length === 1) (this.has(q.id) ? markZone : forgetZone)(q.want[0]);
    storeActs();
  }
  /** Lo que se cumple con solo estar en cierto punto. */
  reachedChapter(id: string) { return CHAPTERS.indexOf(chapter()) >= CHAPTERS.indexOf(id as Chapter); }
}
export const quests = new QuestBook();
