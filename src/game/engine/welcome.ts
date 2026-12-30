import { ZONE_INTROS } from "../dialogue/zoneIntro";
import type { GameNpc } from "./types";
import { System } from "./system";

/** La bienvenida de cada zona la primera vez que se llega. */
export class Welcome extends System {
  /** Presentación de la zona: quién habla, por qué paso va y de dónde vino. */
  now: { npc: GameNpc; step: number; from: { x: number; z: number } } | null = null;
  get def() { return this.g.scenarioId ? ZONE_INTROS[this.g.scenarioId] : undefined; }
  /** En el bosque presenta Nickolai (o Momo, si el jugador es Nickolai). */
  private host(): GameNpc | undefined { return this.g.fox?.npc ?? this.g.npcs.find((n) => n.name === this.def?.host); }
  start() {
    const npc = this.host();
    if (!npc || !this.def || !this.g.scenarioId) return;
    this.g.triumph.discover(this.g.scenarioId);
    this.now = { npc, step: 0, from: { x: npc.x, z: npc.z } };
    const at = this.g.nav?.nearestFree(this.g.player.x + 1.2, this.g.player.z + 0.5);
    if (at) { npc.x = at.x; npc.z = at.z; }
    npc.vx = npc.vz = 0;
    npc.path = [];
    this.say();
  }
  say() {
    const { now: intro, def } = this;
    if (!intro || !def) return;
    const last = intro.step >= def.steps.length - 1;
    this.g.talk.openScenarioDialogue(intro.npc, intro.npc.name, def.steps[intro.step], last ? [{ id: "close", label: "¡Vamos allá!" }] : [{ id: "intro:next", label: "Sigue" }, { id: "close", label: "Ya me lo sé" }]);
  }
  /** Quien vino de su puesto a saludar, vuelve a él. */
  end() {
    const { now: intro } = this;
    this.now = null;
    if (!intro || this.g.helperOf(intro.npc) || Math.hypot(intro.from.x - intro.npc.x, intro.from.z - intro.npc.z) < 3) return;
    this.g.runFade();
    intro.npc.x = intro.from.x;
    intro.npc.z = intro.from.z;
  }
}
