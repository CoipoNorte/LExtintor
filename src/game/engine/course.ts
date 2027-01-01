import { PLAYS } from "../rules/agenda";
import { ACT_COINS, QUEST_COINS, QUESTS, quests, type Quest, type QuestEvent } from "../rules/quests";
import { TOKEN_IDS, tokensOf } from "../rules/tokens";
import { worldWide } from "../rules/unlocks";
import { CAPTAIN, STATION } from "../dialogue/story";
import { ACTS } from "../dialogue/acts";
import { audio } from "../audio/audio";
import { keyNames } from "../input/controls";
import { playOf } from "../furniture/playables";
import { zoneSeen } from "../save/storage";
import { wardrobe } from "../actors/wardrobe";
import { SITE_OFFERS } from "./constants";
import type { HudState } from "./types";
import { System } from "./system";

type Spot = { x: number; z: number };
const plain = (name: string) => name.replace(/^Conej[oa] /, "");

/** Las misiones de la Aventura: cuál toca, a dónde llevar y su premio. Los datos están en `sites/acts/`. */
export class Course extends System {
  private wait = 0;
  /** Nombre de la flecha que puso la misión. */
  lessonWay = "";
  /** Se puede atender a la misión: en un mapa abierto y sin emergencias. */
  get lessonOpen() { return !!this.g.scenarioId && !this.g.reserve.doom && this.g.phase === "playing" && !this.g.demo && !this.g.duel && !this.g.trips.drill && !this.g.scenarioWaveActive && !this.g.scenarioTimedOut && this.g.fires.length === 0 && !this.g.flight && !this.g.arcade && !this.g.missions.trek?.kind && !this.g.welcome.now && !this.g.seats.lounge?.held; }
  /** La misión que se hace aquí. Las de viaje y las de otra zona las guía `signpost`. */
  private get quest(): Quest | null {
    const q = this.lessonOpen && !this.g.signpost.busy ? quests.current : null;
    return q && !q.ride && (!q.zone || q.zone === this.g.scenarioId) ? q : null;
  }
  private closest<T extends Spot>(list: readonly T[]): T | null {
    const { player } = this.g, far = (o: Spot) => Math.hypot(o.x - player.x, o.z - player.z);
    return list.reduce<T | null>((best, o) => !best || far(o) < far(best) ? o : best, null);
  }
  /** Puertas de locales; el Edificio X y las propiedades piden otras cosas. */
  private doors(): Array<Spot & { wing?: string | null }> { return this.g.trips.passages().filter((d) => d.wing && d.wing !== "edificio" && !d.wing.startsWith("home:")); }
  /** La salida a la calle, si se está bajo techo. */
  private exit(): Spot | null {
    if (this.g.level.wing) return this.closest(this.g.trips.passages().filter((d) => !d.wing));
    return this.g.place === this.g.home ? null : this.g.trips.cabinDoor();
  }
  private target(q: Quest): Spot | null {
    const people = this.g.npcs.filter((n) => n.state !== "panic"), named = people.filter((n) => n.name && !/Campista|^Bombero/.test(n.name));
    switch (q.go) {
      case "neighbour": return this.closest(named.filter((n) => !quests.counted(q, n.name)));
      case "door": return this.closest(this.doors());
      case "giver": return this.closest(this.g.report.keyFolk().filter((n) => n.role === "mission"));
      case "game": {
        const fits = (game: string) => !!q.want?.includes(game), wings = new Set(PLAYS.filter(([game]) => fits(game)).map(([, , wing]) => wing));
        const here = [...named.filter((n) => SITE_OFFERS[plain(n.name)]?.some(fits)), ...this.g.level.furniture.filter((f) => { const play = playOf(f); return !!play && fits(play.game); })];
        return this.closest<Spot>(here) ?? this.closest(this.doors().filter((d) => wings.has(d.wing!)));
      }
      case "captain": return named.find((n) => n.name === CAPTAIN) ?? this.doors().find((d) => d.wing === STATION) ?? null;
      case "coach": return this.closest(people.filter((n) => n.role === "instructor"));
      case "trainer": return this.closest(people.filter((n) => n.role === "bombero"));
      case "brigade": return people.find((n) => n.id === "brigada") ?? null;
      case "trust": return this.closest(named.filter((n) => tokensOf(plain(n.name)).length > 0));
      case "lola": return people.find((n) => n.name === "Lola") ?? null;
      default: return null;
    }
  }
  private goal(q: Quest): Spot | null { return q.go ? this.target(q) ?? this.exit() : null; }

  lessonHud(): HudState["lesson"] {
    const q = this.quest;
    if (!q) return null;
    const act = QUESTS.filter((o) => o.act === q.act), got = quests.got(q);
    return { id: q.id, n: act.indexOf(q) + 1, total: act.length, title: q.title, text: q.how(keyNames()), got: q.goal > 1 ? `${got} de ${q.goal}` : null, lit: q.lit ?? null, lead: !!this.goal(q), free: worldWide() };
  }
  /** Algo pasó, le tocara o no: quizá cumple una misión. */
  note(event: { kind: QuestEvent; id?: string; n?: number }) {
    if (!this.g.scenarioId || this.g.demo || this.g.reserve.doom || this.g.duel) return;
    for (const q of quests.note(event)) this.pay(q);
  }
  private pay(q: Quest) {
    if (this.g.way.spot && this.g.way.spot.name === this.lessonWay) this.g.way.spot = null;
    this.wait = 0;
    this.g.signpost.refresh();
    this.g.coins.add(QUEST_COINS);
    audio.sfx("pickup", 0.8);
    this.g.callbacks.onToast(`${q.done} +${QUEST_COINS} monedas.`, "good");
    if (quests.actDone(q.act)) {
      const card = ACTS[q.act === 1 ? "recluta" : "bosque"], suit = q.act === 1 && !wardrobe.owned.has("egresado");
      this.g.coins.add(ACT_COINS);
      if (suit) { wardrobe.gain("egresado"); this.g.redress(); }
      this.g.triumph.win({ title: `${card.number} completo: ${card.title}`, say: q.act === 1 ? "El Metro volvió a andar. Próxima parada: el bosque." : "Tiendas, casas, buses y barrios: la ciudad entera te espera.", coins: ACT_COINS, extra: suit ? ["Traje: Primeros pasos"] : undefined });
    }
    this.g.triumph.look();
    this.g.report.emitHud();
  }
  /** Lo que se cumple estando donde toca: solo mira la misión en curso. */
  private look(q: Quest) {
    if (q.event === "chapter" && quests.reachedChapter(q.want![0])) this.note({ kind: "chapter", id: q.want![0] });
    else if (q.event === "arrive") { const at = q.want!.find((id) => zoneSeen(id) || id === this.g.scenarioId); if (at) this.note({ kind: "arrive", id: at }); }
    else if (q.event === "rank" && TOKEN_IDS.some((id) => this.g.purse.rank(id) > 0)) this.note({ kind: "rank" });
    else if (q.event === "mate" && this.g.mate) this.note({ kind: "mate" });
  }
  /** Lleva andando hasta lo que pide la misión, y lo hace al llegar. */
  leadLesson() {
    const q = this.quest, goal = q && this.goal(q);
    if (!goal || !q) return;
    this.g.touch.tapWho = this.g.npcs.find((n) => Math.hypot(n.x - goal.x, n.z - goal.z) < 0.05) ?? null;
    this.g.touch.tapNear(goal, 0.95);
  }
  updateLesson(dt: number) {
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.5;
    const now = quests.current;
    if (!now || !this.lessonOpen || this.g.talk.inDialogue) return;
    this.look(now);
    const q = this.quest;
    if (!q) return;
    // La flecha de la misión cede ante la que haya puesto quien juega.
    const goal = this.goal(q), mine = !this.g.way.spot || this.g.way.spot.name === this.lessonWay;
    if (goal && mine && Math.hypot(goal.x - this.g.player.x, goal.z - this.g.player.z) > 3.2 && (!this.g.way.spot || Math.hypot(goal.x - this.g.way.spot.x, goal.z - this.g.way.spot.z) > 1.5)) {
      this.lessonWay = q.title;
      this.g.way.set({ name: q.title, x: goal.x, z: goal.z });
    }
  }
}
