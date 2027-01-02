import { BASE_LOOK, COATS, type RabbitLook } from "../actors/rabbitCast";
import { equipFirefighter } from "../actors/hero";
import { audio } from "../audio/audio";
import { buzz } from "../input/pad";
import { BREATH, CREW_GO, CREW_LOST, CREW_TALK, CREW_TRIO, CREW_UP, RADIO_TALK } from "../dialogue/rootLines";
import { quests } from "../rules/quests";
import { has } from "../rules/unlocks";
import { CALM_SPOTS, CREW, type CrewName, RADIO } from "../sites/acts/act6";
import type * as THREE from "three";
import { rand } from "./constants";
import { System } from "./system";
import type { ActiveFire, GameNpc } from "./types";

type Prop = (build: (g: THREE.Group) => void, x: number, z: number) => THREE.Object3D;
type Say = (npc: GameNpc | null, who: string, line: { text: string; options: ReadonlyArray<{ id: string; label: string }> }) => void;
const LOOKS: Readonly<Record<CrewName, RabbitLook>> = {
  Yesca: { ...BASE_LOOK, species: "fox", ...COATS.culpeo, eyes: "wide", outfit: "overalls", helmet: ["#c9473a", "#8f2f26"], cloth: "#c9473a", trim: "#f5d25a", height: 0.86, tempo: 1.3, bounce: 1.3 },
  Mecha: { ...BASE_LOOK, fur: "#8b8178", light: "#efe7da", mark: "#5a5358", ears: "lop", eyes: "round", brows: 1, outfit: "overalls", helmet: ["#2f6fae", "#1f4a78"], cloth: "#2f6fae", trim: "#fff6e4", height: 0.94, girth: 1.06 },
  Ohmio: { ...BASE_LOOK, species: "chinchilla", ...COATS.chinchilla, eyes: "happy", outfit: "overalls", helmet: ["#2f9460", "#1f6642"], cloth: "#2f9460", trim: "#f5d25a", gear: ["glasses"], height: 0.84 },
};
/** Cuánto hay que quedarse quieto, y cada cuánto sale un aprendiz o el equipo. */
const STILL = 5, CREW_GAP = 4.5, TEAM_GAP = 2.4, AT_ONCE = 3;

/** Acto 6: los claros donde no se hace nada, los tres aprendices y el walkie-talkie. */
export class RootStage extends System {
  /** Quién acompaña en la próxima oleada. */
  mate: CrewName | null = null;
  private zone: string | null = null;
  private rings = false;
  private waiting = false;
  private still = 0;
  private next = 0;
  private turn = 0;
  private told = false;
  private wasWave = false;
  /** El equipo llamado por radio: lo que le queda aquí, y lo que falta para poder llamarlo otra vez. */
  private stay = 0;
  private rest = 0;
  private shown = -1;

  mounted() {
    this.rings = this.waiting = this.told = this.wasWave = false; this.still = 0;
    if (this.zone !== this.g.scenarioId) { this.zone = this.g.scenarioId; this.mate = null; this.stay = 0; }
  }
  private on(id: string) { return quests.current?.id === id; }

  // ------------------------------------------------------------- en el mapa
  dress(prop: Prop) {
    const { g } = this;
    if (g.level.wing || g.place !== g.home) return;
    if (this.on("res-calma") && g.scenarioId === "reserva" && !this.rings) {
      this.rings = true;
      const { builder: b } = g;
      for (const { x, z } of CALM_SPOTS) prop((o) => { for (let i = 0; i < 11; i++) { const a = i * Math.PI * 2 / 11; b.sphere(o, Math.cos(a) * 1.7, 0.08, Math.sin(a) * 1.7, 0.16 + (i % 3) * 0.04, ["#a9a69c", "#c9c2b2", "#8d9a86"][i % 3], 0.7); } }, x, z);
    }
    if (this.on("aprendices") && g.scenarioId === "centro" && !this.waiting && !this.mate && !g.scenarioWaveActive) this.gather();
  }
  private gather() {
    this.waiting = true;
    const { g } = this;
    for (const { name, bottle, x, z } of CREW) {
      if (quests.counted(quests.current!, name) || g.npcs.some((n) => n.name === name)) continue;
      const at = g.nav?.nearestFree(x, z) ?? { x, z };
      const npc = g.people.makeNpc({ id: `crew-${name}`, roomId: 0, ...at }, "overol", { role: "paseante", name, homeX: at.x, homeZ: at.z, homeRadius: 0.5 }, LOOKS[name]);
      Object.assign(npc, { job: CREW_TALK[name].job, lines: CREW_TALK[name].lines });
      equipFirefighter(npc.rig, g.mobile).setExtinguisher(bottle);
      g.npcs.push(npc);
    }
    g.report.emitHud();
  }
  greet(npc: GameNpc, say: Say): boolean {
    const who = CREW.find((c) => npc.id === `crew-${c.name}`);
    if (!who || !this.on("aprendices") || this.mate) return false;
    say(npc, npc.name, { text: CREW_TALK[who.name].ask, options: [{ id: `story:crew-${who.name}`, label: "Ven conmigo" }, { id: "close", label: "Espérame aquí" }] });
    return true;
  }
  choose(what: string): boolean {
    const who = CREW.find((c) => what === `crew-${c.name}`);
    if (!who) return false;
    const { g } = this, npc = g.npcs.find((n) => n.id === what);
    g.talk.closeScenarioDialogue();
    if (!npc || !this.on("aprendices") || this.mate) return true;
    this.mate = who.name;
    // Se mete bajo tierra: por ahí sale después junto al foco.
    for (let i = 0; i < 12; i++) g.puffs.spawn(npc.x, 0.2, npc.z, rand(-1, 1), rand(0.4, 1.3), rand(-1, 1), 0.8, 0xa9855c, 0.18, 0.55, 0.6);
    g.npcs = g.npcs.filter((n) => n !== npc);
    g.actorsGroup.remove(npc.rig.root); npc.rig.dispose();
    audio.sfx("rubble", 0.5);
    g.callbacks.onToast(`${who.name} ${CREW_GO}`, "good");
    g.signpost.refresh(); g.report.emitHud();
    return true;
  }

  // ------------------------------------------------------------- respirar
  private breathe(dt: number) {
    const { g } = this, q = quests.current;
    if (q?.event !== "breath" || g.scenarioId !== q.zone || !this.rings || !g.course.lessonOpen || g.talk.inDialogue) return;
    const spot = CALM_SPOTS.find((s) => !quests.counted(q, s.name) && Math.hypot(g.player.x - s.x, g.player.z - s.z) < 1.7);
    if (!spot || Math.hypot(g.player.vx, g.player.vz) > 0.15) { this.still = 0; return; }
    const step = (t: number) => Math.floor(t / (STILL / BREATH.lines.length)), before = this.still;
    this.still += dt;
    if (before === 0 || step(before) !== step(this.still) && step(this.still) < BREATH.lines.length) g.marks.emitPopup(BREATH.lines[before === 0 ? 0 : step(this.still)], g.player.x, 1.9, g.player.z, undefined, "info");
    if (Math.random() < dt * 5) { const a = rand(0, Math.PI * 2); g.puffs.spawn(spot.x + Math.cos(a) * 2, rand(0.3, 1.6), spot.z + Math.sin(a) * 2, -Math.sin(a) * 0.8, 0.25, Math.cos(a) * 0.8, 1.6, 0x9fc77f, 0.06, 0.1, 0.7); }
    if (this.still < STILL) return;
    this.still = 0;
    audio.sfx("pickup", 0.4);
    g.callbacks.onToast(BREATH.done[spot.name], "good");
    g.course.note({ kind: "breath", id: spot.name });
  }

  // ------------------------------------------------------- los aprendices
  /** Con quién se cuenta ahora: un aprendiz, los tres en el Laboratorio, o nadie. */
  private get crew(): ReadonlyArray<typeof CREW[number]> {
    if (this.on("aprendices") && this.mate) return CREW.filter((c) => c.name === this.mate);
    return this.on("abc") && this.g.scenarioId === "laboratorio" ? CREW : [];
  }
  /** Manda a alguien del equipo al foco que mejor sabe apagar. */
  private send(crew: ReadonlyArray<typeof CREW[number]>): boolean {
    const { g } = this, busy = new Set(g.scenarioHelpers.filter((h) => h.phase !== "return").map((h) => h.fireId));
    if (g.scenarioHelpers.length >= AT_ONCE) return false;
    const open = g.fires.filter((f) => f.age > 1 && f.hit <= 0 && !busy.has(f.id));
    for (let i = 0; i < crew.length; i++) {
      const who = crew[(this.turn + i) % crew.length], fire = open.find((f) => (who.fires as readonly string[]).includes(f.fireType));
      if (fire) { this.turn += i + 1; this.dig(who, fire); return true; }
    }
    // Nadie tiene el suyo: se ayuda igual.
    if (!open.length || !crew.length) return false;
    this.dig(crew[this.turn++ % crew.length], open[0]);
    return true;
  }
  /** Sale de su madriguera junto al foco, con su extintor. */
  private dig(who: typeof CREW[number], fire: ActiveFire) {
    const { g } = this;
    g.waves.spawnScenarioHelper(fire, LOOKS[who.name]);
    equipFirefighter(g.scenarioHelpers[g.scenarioHelpers.length - 1].rig, g.mobile).setExtinguisher(who.bottle);
  }
  private train(dt: number) {
    const { g } = this, { crew } = this, wave = g.scenarioWaveActive && !g.stage.raid && !g.duel;
    if (wave && !this.wasWave && crew.length) { this.next = 3; this.told = false; }
    if (!wave && this.wasWave && g.scenarioTimedOut && this.mate) g.callbacks.onToast(CREW_LOST, "info");
    this.wasWave = wave;
    if (!wave || !crew.length || (this.next -= dt) > 0) return;
    if (!this.send(crew)) { this.next = 0.6; return; }
    this.next = CREW_GAP / Math.min(2, crew.length);
    if (!this.told) { this.told = true; g.callbacks.onToast(crew.length > 1 ? CREW_TRIO : `${crew[0].name} ${CREW_UP}`, "good"); }
  }
  /** Se superó una oleada: quien fue contigo ya tiene la suya. */
  cleared() {
    const { crew, g } = this;
    if (!crew.length) return;
    if (crew.length > 1) { g.course.note({ kind: "crew", id: "equipo" }); return; }
    const [{ name }] = crew;
    this.mate = null; this.waiting = false;
    g.callbacks.onToast(CREW_TALK[name].done, "good");
    g.course.note({ kind: "crew", id: name });
  }

  // ------------------------------------------------------- el walkie-talkie
  private get alarm() { const { g } = this; return !g.demo && !g.duel && !g.reserve.doom && !g.trips.drill && !g.stage.raid && (g.scenarioWaveActive || !!g.reserve.blaze); }
  /** Lo que enseña el marcador; nada, si no hay emergencia o aún no se tiene. */
  get radio(): { state: "ready" | "here" | "rest"; left: number } | null {
    if (!this.alarm || !has("radio")) return null;
    return this.stay > 0 ? { state: "here", left: Math.ceil(this.stay) } : this.rest > 0 ? { state: "rest", left: Math.ceil(this.rest) } : { state: "ready", left: 0 };
  }
  call(): boolean {
    const { g } = this;
    if (this.radio?.state !== "ready" || g.talk.inDialogue || g.paused) return false;
    this.stay = RADIO.stay; this.rest = RADIO.rest; this.next = 0.4;
    audio.sfx("pickup", 0.8); buzz([15, 30, 15]);
    g.callbacks.onToast(RADIO_TALK.call[this.turn % RADIO_TALK.call.length], "good");
    g.course.note({ kind: "radio" });
    g.report.emitHud();
    return true;
  }
  private answer(dt: number) {
    const { g } = this;
    if (this.stay > 0) {
      this.stay = this.alarm ? this.stay - dt : 0;
      if ((this.next -= dt) <= 0) this.next = this.send(CREW) ? TEAM_GAP : 0.5;
      if (this.stay <= 0) { this.stay = 0; g.callbacks.onToast(RADIO_TALK.bye, "info"); }
    } else if (this.rest > 0 && (this.rest -= dt) <= 0) { this.rest = 0; if (has("radio")) g.callbacks.onToast(RADIO_TALK.ready, "good"); }
    const left = this.radio?.left ?? -1;
    if (left !== this.shown) { this.shown = left; g.report.emitHud(); }
  }

  update(dt: number) {
    this.breathe(dt);
    // Con el equipo completo en camino, el aprendiz va con ellos.
    if (this.stay <= 0) this.train(dt); else this.wasWave = this.g.scenarioWaveActive;
    this.answer(dt);
  }
}
