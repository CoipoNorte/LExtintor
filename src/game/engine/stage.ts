import { SPROUT } from "../sites/acts/act2";
import { ACT_SPOTS, PRIZES, SMOKE, sectorOf } from "../sites/acts/act1";
import { ANYA_HELLO, FOX_BYE, FOX_HELLO, GIFTS, METAL_STATUE, PRIZE_SHELF, RAID, RAID_ASK, RAID_OVER, SMOKE_LIT, SMOKE_TALK, SPROUT_TALK, type SceneLine } from "../dialogue/actLines";
import { audio } from "../audio/audio";
import { bakeProp } from "../render/bakeProp";
import { quests } from "../rules/quests";
import { buzz } from "../input/pad";
import { getScenario } from "../world/scenarios";
import type * as THREE from "three";
import { rand } from "./constants";
import { System } from "./system";
import type { GameNpc } from "./types";

const FIRE = "acto-humo", SHELF = { x: -9.45, z: 4.2 };
/** El ataque: cuánto dura como mucho y desde cuándo puede desbordar. */
const LONGEST = 55, SOONEST = 20;

/** Las escenas de los actos: lo que una misión pone en el mapa, y quién lo dice. Los textos están en `dialogue/actLines.ts`. */
export class Stage extends System {
  private level: object | null = null;
  private wait = 0;
  private puff = 0;
  private bin: THREE.Object3D | null = null;
  private sprout: THREE.Object3D | null = null;
  private junk: Array<{ dispose: () => void }> = [];
  private told = false;
  private lit = false;
  /** El ataque de Nube Oscura, mientras dura. */
  raid: { time: number; next: number; half: boolean; over: boolean } | null = null;

  private on(id: string) { return quests.current?.id === id; }
  private get street() { const { g } = this; return g.scenarioId === "centro" && !g.level.wing && g.place === g.home; }
  private show(npc: GameNpc | null, who: string, line: SceneLine, role = "") {
    this.g.talk.openScenarioDialogue(npc, who, line.text, line.options.map((o) => ({ ...o })));
    if (role) this.g.talk.scenarioDialogue!.role = role;
    this.g.report.emitHud();
  }

  // ------------------------------------------------------------- en el mapa
  /** Se montó otro mapa: nada de lo anterior sigue puesto. */
  private mounted() {
    this.level = this.g.level;
    this.bin = this.sprout = this.raid = null; this.told = this.lit = false; this.wait = 0;
    for (const o of this.junk) o.dispose();
    this.junk = [];
    if (this.g.level.wing === "bomberos19" && quests.has("premios")) this.raiseShelf();
  }
  private prop(build: Parameters<typeof bakeProp>[0], x: number, z: number) {
    const mesh = bakeProp(build, !this.g.mobile, (item) => this.junk.push(item));
    mesh.position.set(x, 0, z);
    this.g.levelGroup.add(mesh);
    return mesh;
  }
  /** Los premios al reciclaje, a la vista de toda la compañía. */
  private raiseShelf() {
    const { builder: b } = this.g;
    this.prop((g) => {
      b.soft(g, 0, 0.42, 0, 1.7, 0.84, 0.42, "#8a5a38", 0.03); b.soft(g, 0, 0.86, 0, 1.8, 0.06, 0.5, "#c99a5e", 0.02);
      PRIZES.forEach((_, i) => {
        const x = -0.63 + i * 0.42, tone = ["#e9bd4f", "#c9d2d8", "#8fd0c0", "#d39a62"][i];
        b.soft(g, x, 0.94, 0, 0.2, 0.1, 0.16, "#5b4636", 0.02); b.taper(g, x, 1.06, 0, 0.1, 0.04, 0.14, tone, 12); b.sphere(g, x, 1.2, 0, 0.1, tone); b.sphere(g, x + 0.03, 1.32, 0, 0.06, "#79b35a", 0.45);
      });
    }, SHELF.x, SHELF.z).rotation.y = Math.PI / 2;
  }
  options() {
    const { g } = this;
    if (g.place === "ancient") return this.sprout && Math.hypot(g.player.x - SPROUT.x, g.player.z - SPROUT.z) < 1.8 ? [{ id: "act-brote", label: "Recoger un brote", name: "Brote", ...SPROUT, run: () => this.pick() }] : [];
    if (g.level.wing !== "bomberos19" || !quests.has("premios") || Math.hypot(g.player.x - SHELF.x, g.player.z - SHELF.z) > 1.8) return [];
    return [{ id: "act-premios", label: "Ver los premios", name: "Premios", ...SHELF, run: () => { g.talk.openScenarioDialogue(null, "Premios de la ciudad", g.chats.nextLine("act-premios", PRIZE_SHELF), null); g.talk.scenarioDialogue!.role = "Estación 19"; } }];
  }

  /** Una planta que de este lado ya no crece. */
  private grow() {
    const { builder: b } = this.g;
    this.sprout = this.prop((g) => {
      b.sphere(g, 0, 0.04, 0, 0.5, "#5a4330", 0.3);
      for (let i = 0; i < 9; i++) { const a = i * 0.7, leaf = b.taper(g, Math.cos(a) * 0.24, 0.3, Math.sin(a) * 0.24, 0.07, 0.012, 0.7, ["#4f9a8c", "#79b35a", "#5f9a4c"][i % 3], 6); leaf.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); }
      b.taper(g, 0, 0.5, 0, 0.04, 0.03, 0.9, "#5f9a4c", 7);
      for (let i = 0; i < 6; i++) b.sphere(g, Math.cos(i * 1.05) * 0.16, 1, Math.sin(i * 1.05) * 0.16, 0.12, "#9be4ff", 0.6);
      b.sphere(g, 0, 1.04, 0, 0.1, "#fff3dc");
    }, SPROUT.x, SPROUT.z);
  }
  private pick() {
    const { g } = this;
    g.controls.resetInput(); g.actionCooldown = 0.4;
    audio.sfx("pickup");
    this.show(null, SPROUT_TALK.who, SPROUT_TALK, "Bosque antiguo");
    g.course.note({ kind: "ancient", id: "planta" });
  }

  /** Pone en la calle lo que pide la misión en curso, y deja lo que ya quedó hecho. */
  private dress() {
    const { care, careBook: book } = this.g.cares;
    if (this.g.place === "ancient" && !this.sprout && (this.on("halo") || quests.has("halo"))) this.grow();
    if (!care || !this.street) return;
    for (const set of ACT_SPOTS) {
      const now = this.on(set.quest!), done = quests.has(set.quest!);
      if (!now && !(done && set.after)) continue;
      // Manda la misión: si se repite la historia, vuelve a estar por hacer.
      const count = now ? quests.got(quests.current!) : set.spots.length;
      if (care.add(set, () => { if (book.count(set) !== count) book.rig(set, count); })) this.g.report.emitHud();
    }
    if (this.on("humo") && !this.bin) {
      const { builder: b } = this.g;
      this.bin = this.prop((g) => {
        b.taper(g, 0, 0.36, 0, 0.3, 0.24, 0.72, "#4f7f5e", 14); b.hoop(g, 0, 0.72, 0, 0.3, 0.03, "#2f5a40").rotation.x = Math.PI / 2;
        for (const [x, z, c, r] of [[0.06, 0.05, "#fff6e4", 0.3], [-0.1, -0.04, "#d8b98a", -0.4], [0.02, -0.12, "#f0705e", 0.1]] as const) b.soft(g, x, 0.78, z, 0.24, 0.16, 0.05, c, 0.02).rotation.z = r;
      }, SMOKE.x, SMOKE.z);
    }
  }
  /** El papelero: primero humea, luego alguien lo explica, y al aceptar prende. */
  private smoke(dt: number) {
    const { g } = this;
    if (!this.street || !this.bin) return;
    const burning = g.fires.some((f) => f.id === FIRE);
    if (this.lit) { if (!burning) { this.lit = false; g.course.note({ kind: "spark" }); } return; }
    if (!this.on("humo")) return;
    if ((this.puff -= dt) <= 0) { this.puff = 0.28; g.puffs.spawn(SMOKE.x + rand(-0.1, 0.1), 0.85, SMOKE.z + rand(-0.1, 0.1), rand(-0.1, 0.1), 0.9, rand(-0.1, 0.1), 1.6, 0x8f8880, 0.16, 0.6, 0.5); }
    const far = Math.hypot(g.player.x - SMOKE.x, g.player.z - SMOKE.z);
    if (far > 6) this.told = false;
    if (this.told || far > 3.4 || !g.course.lessonOpen || g.talk.inDialogue || g.veil.busy) return;
    this.told = true;
    g.controls.resetInput();
    this.show(null, SMOKE_TALK.who, SMOKE_TALK, "Letra A");
  }
  private ignite() {
    const { g } = this;
    if (!this.street || !this.on("humo") || this.lit) return;
    g.firefight.addFire({ ...SMOKE, y: 0.8, room: 0, roomName: "la esquina", objectName: "papelero", furnitureId: FIRE, fireType: "A" }, -0.3);
    this.lit = g.fires.some((f) => f.id === FIRE);
    audio.sfx("spread", 0.5);
    g.callbacks.onToast(SMOKE_LIT, "fire");
    g.report.emitHud();
  }

  update(dt: number) {
    if (this.level !== this.g.level) this.mounted();
    if (this.g.demo) return;
    this.smoke(dt);
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.5;
    this.dress();
  }

  // ------------------------------------------------------------ lo que se dice
  /** Si la historia tiene algo que decir con este vecino, va antes que su menú. */
  greet(npc: GameNpc): boolean {
    const q = quests.current, who = npc.name.replace("Momo", npc.id === "flora" ? "Flora" : "Nickolai");
    if (!q || this.g.scenarioId !== "forest" || this.g.scenarioWaveActive || this.g.scenarioTimedOut || q.distinct && quests.counted(q, npc.name)) return false;
    const line = q.id === "bienvenida" ? who === "Anya" ? ANYA_HELLO : who === "Nickolai" ? FOX_HELLO : null
      : q.id === "regalos" ? who === "Lola" || who === "Flora" ? GIFTS[who] : null
        : who !== "Nickolai" ? null : q.id === "ataque" ? RAID_ASK : q.id === "alta" ? FOX_BYE : null;
    if (!line) return false;
    this.show(npc, npc.name, line);
    return true;
  }
  choose(what: string): boolean {
    if (what !== "smoke" && what !== "raid" && what !== "home") return false;
    this.g.talk.closeScenarioDialogue();
    if (what === "smoke") this.ignite(); else if (what === "raid") this.startRaid(); else this.g.trips.metroOut("centro");
    return true;
  }
  /** Flora limpió la caja. Devuelve lo que dice si entre el barro venía la pieza de metal. */
  relics(): string | null { const now = this.on("pudu"); this.g.course.note({ kind: "relic" }); return now ? METAL_STATUE : null; }
  /** Quién salió en la foto, y si sirve para la historia. */
  shot(who: string | null) {
    const { g } = this;
    if (!who) return;
    if (g.fauna?.beasts.some((b) => b.rig.kind.name === who)) g.course.note(g.place === "ancient" ? { kind: "ancient", id: "foto" } : { kind: "wildshot", id: who });
    const npc = this.street ? g.npcs.find((n) => n.name === who) : undefined;
    if (npc) g.course.note({ kind: "portrait", id: sectorOf(npc) });
  }

  // ------------------------------------------------------------- el ataque
  private startRaid() {
    const { g } = this, def = g.scenarioId ? getScenario(g.scenarioId) : undefined;
    if (!def || g.place !== g.home || g.scenarioWaveActive || g.scenarioTimedOut || !this.on("ataque")) return;
    g.waveOut = g.level.spawns.some((s) => s.out);
    g.waves.beginScenarioWave(def, 40);
    this.raid = { time: 0, next: 0.3, half: false, over: false };
    g.callbacks.onToast(RAID.start, "fire");
  }
  /** Prende cada vez más rápido. No se gana: se aguanta. */
  updateRaid(dt: number) {
    const { g, raid } = this;
    if (!raid || raid.over) return;
    raid.time += dt;
    g.scenarioTime = Math.max(1, LONGEST - raid.time);
    g.scenarioIntensity = Math.min(3, 1 + raid.time / 20);
    const { limit } = g.upgrades.skills, full = g.fires.length >= limit - (raid.time < SOONEST ? 1 : 0);
    if (!raid.half && raid.time > SOONEST * 0.7) { raid.half = true; g.callbacks.onToast(RAID.half, "fire"); }
    if ((raid.next -= dt) <= 0 && !full) { raid.next = Math.max(0.8, 2.8 - raid.time * 0.05); g.waves.spawnScenarioFire(); g.scenarioRemaining = Math.max(1, g.scenarioRemaining - 1); }
    if (raid.time < LONGEST && !(full && raid.time >= SOONEST)) return;
    raid.over = true;
    Object.assign(g, { scenarioWaveActive: false, scenarioTime: 0, scenarioRemaining: 0, waveOut: false });
    audio.sfx("clear", 0.7); buzz([20, 40, 20]);
    g.callbacks.onToast(RAID.saved, "good");
    if (!g.fires.length) { this.rescued(); return; }
    for (const fire of g.fires) g.waves.spawnScenarioHelper(fire);
    g.scenarioTimedOut = true;
    g.report.emitHud();
  }
  /** Los campistas terminaron. Devuelve false si no había ataque. */
  rescued(): boolean {
    if (!this.raid) return false;
    const { g } = this;
    this.raid = null; g.scenarioTimedOut = false;
    g.burstConfetti(g.player.x, 1.2, g.player.z, 40); g.cheer = 1;
    const fox = g.fox?.npc ?? null;
    // Primero se habla: si el ataque contara antes, esta charla valdría por la despedida.
    this.show(fox, fox?.name ?? "Nickolai", RAID_OVER);
    g.course.note({ kind: "raid" });
    return true;
  }
}
