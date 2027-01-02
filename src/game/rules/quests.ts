import type { ScenarioId } from "../world/scenarios";
import type { JobKind } from "./agenda";
import type { Keys } from "./coach";
import type { Key } from "./unlocks";
import { CHAPTERS, chapter, jumpTo, rewind, type Chapter } from "../dialogue/story";
import { actsSave, blankActs, storeActs } from "../save/actsSave";
import { forgetZone, markZone } from "../save/storage";
import { ACT1 } from "../sites/acts/act1";
import { ACT2 } from "../sites/acts/act2";
import { ACT3 } from "../sites/acts/act3";
import { ACT4 } from "../sites/acts/act4";
import { ACT5 } from "../sites/acts/act5";
import { ACT6 } from "../sites/acts/act6";

/**
 * Las misiones de la Aventura, como datos: qué se pide, qué abre y a dónde lleva
 * la flecha. Cada acto tiene su archivo en `sites/acts/`. Van en orden y piden una
 * cosa nueva cada una; hacer algo antes de tiempo también cuenta, salvo en las escenas.
 * Al sumar misiones, apuntarlas también en `ADDED` (`save/actsSave.ts`).
 */
export type QuestEvent = JobKind | "map" | "agenda" | "orders" | "wave" | "train" | "mission" | "rank" | "mate" | "arrive" | "chapter"
  | "spark" | "portrait" | "spot" | "garden" | "wildshot" | "relic" | "ancient" | "raid" | "tower" | "proof" | "home" | "blaze"
  | "flee" | "wall" | "sort" | "mend" | "heal" | "round"
  | "breath" | "wildfire" | "crew" | "radio";
/** A dónde lleva la flecha. Lo resuelve `engine/course.ts`. */
export type QuestGoal = "neighbour" | "door" | "giver" | "game" | "captain" | "coach" | "trainer" | "brigade" | "trust" | "lola"
  | "smoke" | "tower" | "sector" | "spot" | "hosts" | "land" | "meadow" | "flora" | "beast" | "halo" | "gifts" | "nickolai" | "host" | "proof" | "heap" | "wall" | "piece" | "breath" | "crew";
export interface Quest {
  id: string; act: 1 | 2 | 3 | 4 | 5 | 6; title: string;
  /** En qué punto de la historia toca. */ chapter: Chapter;
  /** Dónde se hace; sin zona, es un viaje. */ zone?: ScenarioId;
  /** En una frase, para los menús. */ brief: string;
  /** Qué hacer, con los botones de quien juega. */ how: (k: Keys) => string;
  event: QuestEvent; want?: readonly string[]; goal: number; /** Cuenta cosas distintas. */ distinct?: true; /** Solo cuenta cuando le toca: es una escena. */ strict?: true;
  go: QuestGoal | null; /** A quién buscar, si no lo dice `want`. */ who?: readonly string[]; /** Varias ramas seguidas se hacen en cualquier orden. */ branch?: string; /** La guía la pone el camino: Metro o Edificio X. */ ride?: true;
  /** Botón que brilla. */ lit?: "map" | "bag" | "pause";
  /** Llaves que da al empezar. */ opens: readonly Key[];
  /** Se dice al lograrlo. */ done: string;
}
export const QUESTS: readonly Quest[] = [...ACT1, ...ACT2, ...ACT3, ...ACT4, ...ACT5, ...ACT6];
/** Monedas por misión y al cerrar un acto. */
export const QUEST_COINS = 5, ACT_COINS = 25;
/** No son visitas: ahí empieza la historia. */
const HOME_BASE = "bomberos19";

class QuestBook {
  has(id: string) { return actsSave().hechas.includes(id); }
  /** Zona en la que se está: entre ramas paralelas, manda la de aquí. La pone el motor. */
  here: ScenarioId | null = null;
  /** La primera por hacer de cada rama abierta; fuera de las ramas, una sola. */
  private get heads(): readonly Quest[] {
    const at = QUESTS.findIndex((q) => !this.has(q.id)), first = QUESTS[at];
    if (!first?.branch) return first ? [first] : [];
    const heads = new Map<string, Quest>();
    for (let i = at; QUESTS[i]?.branch; i++) { const q = QUESTS[i]; if (!this.has(q.id) && !heads.has(q.branch!)) heads.set(q.branch!, q); }
    return [...heads.values()];
  }
  get current(): Quest | null { const { heads } = this; return heads.find((q) => q.branch && q.zone === this.here) ?? heads[0] ?? null; }
  /** Misiones a las que ya se llegó: las actuales y todas las anteriores, rama por rama. */
  get reached(): readonly Quest[] {
    const { heads } = this, at = QUESTS.indexOf(heads[0]);
    if (!heads.length) return QUESTS;
    const end = heads[0].branch ? QUESTS.findIndex((q, i) => i > at && !q.branch) : at + 1;
    return QUESTS.filter((q, i) => i <= at || i < end && (this.has(q.id) || heads.includes(q)));
  }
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
