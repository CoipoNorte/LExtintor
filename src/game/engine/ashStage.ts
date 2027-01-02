import { BASE_LOOK, CAMPER_CAST, COATS, type RabbitLook } from "../actors/rabbitCast";
import { audio } from "../audio/audio";
import { HEALED, ROUNDS, SHY, VETS, WALL_TALK } from "../dialogue/ashLines";
import { quests } from "../rules/quests";
import { ASH_ZONES, type AshZone, CLINICS, ROUND, SECRET_WING, WALL } from "../sites/acts/act5";
import type * as THREE from "three";
import { Bench } from "./bench";
import { rand } from "./constants";
import { System } from "./system";
import type { GameNpc } from "./types";

type Prop = (build: (g: THREE.Group) => void, x: number, z: number) => THREE.Object3D;
type Say = (npc: GameNpc | null, who: string, line: { text: string; options: ReadonlyArray<{ id: string; label: string }> }) => void;
const VET_LOOKS: Readonly<Record<string, RabbitLook>> = {
  "Doctora Boldo": { ...BASE_LOOK, species: "sheep", fur: "#efe6d4", light: "#ffffff", mark: "#c9b79a", eyes: "lashes", outfit: "coat", cloth: "#dff0e0", trim: "#2f9460", gear: ["glasses", "satchel"] },
  "Practicante Maqui": { ...BASE_LOOK, species: "chinchilla", ...COATS.chinchilla, eyes: "wide", outfit: "vest", cloth: "#2f9460", trim: "#fff6e4", gear: ["satchel"], tempo: 1.2 },
};

/** Acto 5: animales con miedo, la pared que se mueve, las carpas veterinarias y la ronda con Lola. */
export class AshStage extends System {
  readonly bench = new Bench(this.g);
  private wall: THREE.Object3D | null = null;
  private tables = false;
  private clinic = false;
  private lola = false;
  private slide = -1;
  private told = 0;
  private draught = 0;

  private get zone(): AshZone | null { const id = this.g.scenarioId; return ASH_ZONES.find((z) => z === id) ?? null; }
  mounted() { this.wall = null; this.tables = this.clinic = this.lola = false; this.slide = -1; this.told = 0; }

  // ------------------------------------------------------------- animales
  /** `flee`: huyen de todo. `wary`: confían en quien se queda quieto. */
  get shy(): "flee" | "wary" | null {
    const { zone } = this;
    if (!zone || quests.current?.act !== 5) return null;
    return !quests.has("ayuda") ? "flee" : quests.has(zone === "fundidora" ? "fun-curar" : "lab-curar") ? null : "wary";
  }
  /** Cómo reacciona un animal a quien se acerca. */
  mood(kind: string, what: "quiet" | "trust" | "fled", x: number, z: number) {
    const { g } = this;
    if (what === "fled") {
      for (let i = 0; i < 7; i++) g.puffs.spawn(x, 0.2, z, rand(-1, 1), rand(0.4, 1.2), rand(-1, 1), 0.7, 0xb9aea2, 0.16, 0.5, 0.5);
      audio.sfx("step", 0.8);
      if (quests.current?.event === "flee" && !quests.counted(quests.current, kind)) g.callbacks.onToast(SHY.fled[this.told++ % SHY.fled.length], "info");
      g.course.note({ kind: "flee", id: kind });
      return;
    }
    g.marks.emitPopup(what === "quiet" ? SHY.quiet : "♥", x, 1.6, z, undefined, what === "quiet" ? "danger" : "score");
    if (what === "trust") audio.sfx("pickup", 0.5);
    if (this.told < 4) { this.told++; g.callbacks.onToast(what === "quiet" ? SHY.still : SHY.trust, "info"); }
  }
  /** Lo que se puede hacer con un animal que ya confía, si toca curarlo. */
  heals(kind: string): string | null { const q = quests.current; return this.zone && q?.event === "heal" && q.want?.includes(kind) && !quests.counted(q, kind) ? `Curar: ${kind}` : null; }
  heal(kind: string, x: number, z: number): boolean {
    if (!this.heals(kind)) return false;
    const { g } = this;
    g.controls.resetInput(); g.actionCooldown = 0.6;
    audio.sfx("clear", 0.5);
    for (let i = 0; i < 9; i++) g.puffs.spawn(x + rand(-0.4, 0.4), 0.5, z + rand(-0.4, 0.4), 0, rand(0.5, 1.1), 0, 1.1, 0xffb3c1, 0.1, 0.3, 0.8);
    g.marks.emitPopup("♥", x, 1.6, z, undefined, "score");
    g.callbacks.onToast(HEALED[kind] ?? "Curado.", "good");
    g.course.note({ kind: "heal", id: kind });
    g.report.emitHud();
    return true;
  }

  // ------------------------------------------------------------- en el mapa
  dress(prop: Prop) {
    const { g } = this, { wing } = g.level;
    if (wing && !this.tables) this.tables = this.bench.raise(prop);
    if (wing === "atrio" && g.scenarioId === "laboratorio" && !this.wall && (quests.current?.id === "pared" || quests.has("pared"))) this.raiseWall(prop);
    if (wing || g.place !== g.home) return;
    const { zone } = this, id = quests.current?.id;
    if (zone && !this.clinic && quests.has("oficina")) this.raiseClinic(zone, prop);
    const at = g.scenarioId;
    if (id === "ronda" && !this.lola && at && ROUND.some((z) => z === at) && at !== "forest" && !quests.counted(quests.current!, at)) this.bringLola();
  }
  /** Un tabique igual a los demás, salvo por las marcas del suelo. */
  private raiseWall(prop: Prop) {
    const { builder: b } = this.g;
    prop((g) => { for (let i = 0; i < 3; i++) b.cylinder(g, 0.5 + i * 0.1, 0.05, 0.3 + i * 0.16, 0.02, 1.5, "#8f86a8", false).rotation.z = Math.PI / 2; }, WALL.x, WALL.z);
    this.wall = prop((g) => {
      b.soft(g, 0, 0.9, 0, 1.7, 1.8, 0.16, "#d3c9ee", 0.03); b.soft(g, 0, 0.14, 0.09, 1.7, 0.2, 0.04, "#6a55b8", 0.01);
      for (const x of [-0.42, 0.42]) b.soft(g, x, 1.05, 0.09, 0.66, 1.2, 0.03, "#efeafb", 0.02);
      b.soft(g, 0, 1.1, 0.11, 0.34, 0.26, 0.03, "#fff6e4", 0.02); b.sphere(g, 0.7, 0.92, 0.12, 0.05, "#e0b04a");
    }, WALL.x, WALL.z - 0.35);
  }
  /** La carpa de la 33: toldo verde, cruz y un botiquín sobre la mesa. */
  private raiseClinic(zone: AshZone, prop: Prop) {
    this.clinic = true;
    const { g } = this, { builder: b } = g, { x, z, name } = CLINICS[zone];
    prop((o) => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cylinder(o, sx * 1.35, 0.85, sz * 0.95, 0.05, 1.7, "#f2e2c4");
      for (const s of [-1, 1]) b.soft(o, s * 0.76, 1.95, 0, 1.72, 0.08, 2.3, s < 0 ? "#2f9460" : "#3fa873", 0.02).rotation.z = -s * 0.42;
      b.soft(o, 0, 0.9, -0.95, 2.7, 1.6, 0.05, "#dff0e0", 0.02); b.soft(o, 0, 1.15, -0.9, 0.5, 0.16, 0.04, "#e0452f", 0.01); b.soft(o, 0, 1.15, -0.9, 0.16, 0.5, 0.05, "#e0452f", 0.01);
      b.soft(o, -0.1, 0.52, -0.2, 1.7, 0.09, 0.8, "#c99a66", 0.02); for (const s of [-1, 1]) b.soft(o, -0.1 + s * 0.68, 0.25, -0.2, 0.12, 0.5, 0.6, "#a9794c", 0.02);
      b.soft(o, -0.5, 0.68, -0.2, 0.42, 0.24, 0.3, "#fff6e4", 0.03); b.soft(o, -0.5, 0.7, -0.04, 0.16, 0.05, 0.02, "#e0452f", 0.01); b.taper(o, 0.3, 0.63, -0.2, 0.22, 0.16, 0.13, "#8fc0e0", 14);
      b.soft(o, 0.95, 0.12, 0.35, 0.7, 0.2, 0.56, "#e0a23a", 0.08);
    }, x, z);
    g.colliders.push({ x, z: z - 0.35, w: 2.9, d: 1.5 });
    const at = g.nav?.nearestFree(x + 0.2, z + 1.7) ?? { x, z: z + 1.7 }, { job, lines } = VETS[name];
    this.bring(`vet-${zone}`, name, job, lines, VET_LOOKS[name], at);
  }
  private bringLola() {
    this.lola = true;
    const { g } = this, { playerStart: s } = g.level, at = g.nav?.nearestFree(s.x + 3, s.z + 1) ?? { x: s.x + 3, z: s.z + 1 };
    this.bring("ronda-lola", "Lola", "De ronda", ["Me perdí solo una vez. En esta zona."], CAMPER_CAST.find((c) => c.name === "Lola")!.look, at);
  }
  private bring(id: string, name: string, job: string, lines: string[], look: RabbitLook, at: { x: number; z: number }) {
    const { g } = this;
    if (g.npcs.some((n) => n.name === name)) return;
    const npc = g.people.makeNpc({ id, roomId: 0, ...at }, undefined, { role: "paseante", name, homeX: at.x, homeZ: at.z, homeRadius: 0.4 }, look);
    Object.assign(npc, { job, lines, facing: Math.PI * 0.2 });
    g.npcs.push(npc);
    g.report.emitHud();
  }
  options() {
    const { g } = this, list = this.bench.options();
    if (!this.wall || this.slide >= 0 || Math.hypot(g.player.x - WALL.x, g.player.z - WALL.z) > 1.9) return list;
    return [...list, { id: "act-pared", label: quests.has("pared") ? WALL_TALK.again : WALL_TALK.enter, name: "Empujar", ...WALL, run: () => this.push() }];
  }
  private push() {
    this.slide = 0;
    this.g.controls.resetInput(); this.g.actionCooldown = 1;
    audio.sfx("thud", 0.6);
  }
  update(dt: number) {
    const { wall, g } = this;
    if (!wall) return;
    if (this.slide < 0) {
      // Por la rendija corre aire: se nota si uno se fija.
      if (!quests.has("pared") && (this.draught -= dt) <= 0) { this.draught = 0.7; g.puffs.spawn(WALL.x + 0.85, rand(0.2, 1.2), WALL.z - 0.2, 0.3, 0.1, 0.7, 0.9, 0xfff6e4, 0.05, 0.16, 0.4); }
      return;
    }
    const before = this.slide;
    this.slide = Math.min(1, before + dt * 1.3);
    wall.position.x = WALL.x - this.slide * 1.5;
    if (before < 1 && this.slide >= 1) {
      if (!quests.has("pared")) g.callbacks.onToast(WALL_TALK.ajar, "good");
      g.course.note({ kind: "wall" });
      g.trips.travel("site", null, false, SECRET_WING);
    }
  }
  /** Lola comenta lo que vio en esta zona. */
  greet(npc: GameNpc, say: Say): boolean {
    const q = quests.current, zone = ROUND.find((z) => z === this.g.scenarioId);
    if (q?.event !== "round" || npc.name !== "Lola" || !zone || quests.counted(q, zone)) return false;
    say(npc, npc.name, ROUNDS[zone]);
    this.g.course.note({ kind: "round", id: zone });
    return true;
  }
}
