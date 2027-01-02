import { SPROUT } from "../sites/acts/act2";
import { PRIZES, SMOKE, sectorOf } from "../sites/acts/act1";
import { GUEST_SPOTS, HEAPS } from "../sites/acts/act4";
import { CAMPER_CAST } from "../actors/rabbitCast";
import { GAS_FOLK } from "../sites/gasCast";
import { KITCHEN_FOLK } from "../sites/kitchenCast";
import { SERVER_FOLK } from "../sites/serverCast";
import { STORY_SPOTS } from "../sites/acts/spots";
import { GUESTS, HEAP_OVER, HEAP_TALK, HEAT } from "../dialogue/cityLines";
import { WILDFIRE, WILDFIRE_OVER } from "../dialogue/rootLines";
import { SCENES } from "../dialogue/scenes";
import { METAL_STATUE, PRIZE_SHELF, RAID, RAID_OVER, SMOKE_LIT, SMOKE_TALK, SPROUT_TALK, type SceneLine } from "../dialogue/actLines";
import { audio } from "../audio/audio";
import { bakeProp } from "../render/bakeProp";
import { QUESTS, quests } from "../rules/quests";
import { buzz } from "../input/pad";
import { getScenario } from "../world/scenarios";
import type * as THREE from "three";
import { rand } from "./constants";
import { AshStage } from "./ashStage";
import { RootStage } from "./rootStage";
import { System } from "./system";
import type { GameNpc } from "./types";

const FIRE = "acto-humo", SHELF = { x: -9.45, z: 4.2 };
/** El ataque: cuánto dura como mucho y desde cuándo puede desbordar. */
const LONGEST = 55, SOONEST = 20;
/** Los montones de basura: cada cuánto prende uno, y cuándo va la 33 por él (uno sí, uno no). */
const HEAP_FIRE = "acto-calor-", HEAP_GAP = 5, HEAP_HELP = [26, 4] as const;
/** Fuegos que no se ganan: se aguantan hasta que llega ayuda. */
const SIEGES = { raid: { quest: "ataque", lines: RAID, over: RAID_OVER, who: "Nickolai" }, wildfire: { quest: "res-fuego", lines: WILDFIRE, over: WILDFIRE_OVER, who: "Humedal" } } as const;
const ZONE_OF = new Map(QUESTS.map((q) => [q.id, q.zone]));

/** Las escenas de los actos: lo que una misión pone en el mapa, y quién lo dice. Los textos están en `dialogue/actLines.ts`. */
export class Stage extends System {
  /** Lo propio del acto 5. */
  readonly ash = new AshStage(this.g);
  /** Lo propio del acto 6. */
  readonly roots = new RootStage(this.g);
  private level: object | null = null;
  private wait = 0;
  private puff = 0;
  private bin: THREE.Object3D | null = null;
  private sprout: THREE.Object3D | null = null;
  private junk: Array<{ dispose: () => void }> = [];
  private told = false;
  private lit = false;
  /** El ataque de Nube Oscura, mientras dura. */
  raid: { kind: keyof typeof SIEGES; time: number; next: number; half: boolean; over: boolean } | null = null;
  /** La vereda que arde, mientras dura: cuántos montones prendieron y cuánto lleva cada uno. */
  heat: { lit: number; next: number; ages: Map<string, number>; told: boolean } | null = null;
  private telling = false;
  /** Con esta persona toca una escena y aún no es ella la que habla: una bienvenida o un comentario no la reemplazan. */
  owes(name: string) { return !this.telling && !!SCENES[quests.current?.id ?? ""]?.[name]; }
  private heaps = false;
  private guests = false;

  private on(id: string) { return quests.current?.id === id; }
  private get outside() { const { g } = this; return !!g.scenarioId && !g.level.wing && g.place === g.home; }
  private get street() { return this.g.scenarioId === "centro" && this.outside; }
  private show(npc: GameNpc | null, who: string, line: SceneLine, role = "") {
    this.g.talk.openScenarioDialogue(npc, who, line.text, line.options.map((o) => ({ ...o })));
    if (role) this.g.talk.scenarioDialogue!.role = role;
    this.g.report.emitHud();
  }

  // ------------------------------------------------------------- en el mapa
  /** Se montó otro mapa: nada de lo anterior sigue puesto. */
  private mounted() {
    this.level = this.g.level;
    this.bin = this.sprout = this.raid = this.heat = null; this.told = this.lit = this.heaps = this.guests = false; this.wait = 0;
    for (const o of this.junk) o.dispose();
    this.junk = [];
    this.ash.mounted(); this.roots.mounted();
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
    const { g } = this, ash = this.ash.options();
    if (ash.length) return ash;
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
    this.ash.dress((build, x, z) => this.prop(build, x, z));
    this.roots.dress((build, x, z) => this.prop(build, x, z));
    if (this.g.place === "ancient" && !this.sprout && (this.on("halo") || quests.has("halo"))) this.grow();
    if (!care || !this.outside) return;
    for (const set of STORY_SPOTS) {
      if (ZONE_OF.get(set.quest!) !== this.g.scenarioId) continue;
      const now = this.on(set.quest!), done = quests.has(set.quest!);
      if (!now && !(done && set.after) || set.gone && quests.has(set.gone)) continue;
      // Manda la misión: si se repite la historia, vuelve a estar por hacer.
      const count = now ? quests.got(quests.current!) : set.spots.length;
      if (care.add(set, () => { if (book.count(set) !== count) book.rig(set, count); })) this.g.report.emitHud();
    }
    if (!this.street) return;
    if (this.on("porquien") && !this.guests) this.invite();
    if (this.on("ola33") && !this.heaps) {
      this.heaps = true;
      const { builder: b } = this.g;
      HEAPS.forEach(([x, z], i) => this.prop((g) => {
        for (const [dx, dz, r, c] of [[-0.34, 0.1, 0.34, "#3b3f48"], [0.3, -0.12, 0.3, "#59667c"], [0.02, 0.34, 0.26, "#2f3540"]] as const) { b.sphere(g, dx, r * 0.8, dz, r, c, 0.85); b.taper(g, dx, r * 1.7, dz, 0.09, 0.03, 0.14, c, 8); }
        b.soft(g, 0.5, 0.14, 0.36, 0.42, 0.28, 0.34, "#c99a66", 0.02).rotation.y = i; b.cylinder(g, -0.5, 0.12, 0.42, 0.06, 0.34, "#8fd0c0").rotation.z = 1.5;
      }, x, z));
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

  /** Quienes vinieron a la plaza a decir por quién se hace todo esto. */
  private invite() {
    this.guests = true;
    const { g } = this, cast = [...GAS_FOLK, ...SERVER_FOLK, ...KITCHEN_FOLK, ...CAMPER_CAST];
    for (const { name, x, z } of GUEST_SPOTS) {
      const who = cast.find((c) => c.name === name);
      if (!who || g.npcs.some((n) => n.name === name)) continue;
      const at = g.nav?.nearestFree(x, z) ?? { x, z };
      const npc = g.people.makeNpc({ id: `visita-${name}`, roomId: 0, ...at }, undefined, { role: "paseante", name, homeX: at.x, homeZ: at.z, homeRadius: 0.4 }, who.look);
      npc.job = "De visita"; npc.lines = [GUESTS[name].text.split("\n")[0]];
      npc.facing = Math.atan2(-at.x, 4 - at.z);
      g.npcs.push(npc);
    }
    this.g.report.emitHud();
  }

  // ------------------------------------------------------- la vereda que arde
  private sidewalk(dt: number) {
    const { g, heat } = this;
    if (!heat) {
      if (!this.street || !this.heaps || !this.on("ola33")) return;
      const far = Math.min(...HEAPS.map(([x, z]) => Math.hypot(g.player.x - x, g.player.z - z)));
      if (far > 7) this.told = false;
      if (this.told || far > 4 || !g.course.lessonOpen || g.talk.inDialogue || g.veil.busy) return;
      this.told = true;
      g.controls.resetInput();
      this.show(null, HEAP_TALK.who, HEAP_TALK, "Por la radio");
      return;
    }
    const mine = g.fires.filter((f) => f.id.startsWith(HEAP_FIRE));
    if (heat.lit < HEAPS.length && ((heat.next -= dt) <= 0 || !mine.length)) {
      // Prende el montón más cercano de los que faltan.
      const i = HEAPS.map(([x, z], k) => ({ k, far: Math.hypot(g.player.x - x, g.player.z - z) })).filter(({ k }) => !heat.ages.has(HEAP_FIRE + k)).sort((a, b) => a.far - b.far)[0].k;
      const [x, z] = HEAPS[i], id = HEAP_FIRE + i;
      g.firefight.addFire({ x, z, y: 0.5, room: 0, roomName: "la vereda", objectName: "montón de basura", furnitureId: id, fireType: "A" }, -0.3);
      heat.ages.set(id, 0); heat.lit++; heat.next = HEAP_GAP;
      audio.sfx("spread", 0.5);
    }
    let k = 0;
    for (const [id, age] of heat.ages) {
      const wait = HEAP_HELP[k++ % 2], now = age + dt, fire = mine.find((f) => f.id === id);
      heat.ages.set(id, now);
      if (!fire || age >= wait || now < wait) continue;
      g.waves.spawnScenarioHelper(fire);
      if (!heat.told) { heat.told = true; g.callbacks.onToast(HEAT.help, "good"); }
    }
    if (heat.lit < HEAPS.length || mine.length || g.scenarioHelpers.length || g.talk.inDialogue) return;
    this.heat = null;
    audio.sfx("clear", 0.7); buzz([20, 40, 20]);
    g.burstConfetti(g.player.x, 1.2, g.player.z, 40); g.cheer = 1;
    g.callbacks.onToast(HEAT.won, "good");
    this.show(null, HEAP_TALK.who, HEAP_OVER, "Compañía 33");
    g.course.note({ kind: "blaze" });
  }
  private startHeat() {
    if (!this.street || !this.on("ola33") || this.heat) return;
    this.heat = { lit: 0, next: 0, ages: new Map(), told: false };
    this.g.callbacks.onToast(HEAT.start, "fire");
  }

  update(dt: number) {
    if (this.level !== this.g.level) this.mounted();
    quests.here = this.g.scenarioId;
    if (this.g.demo) return;
    this.smoke(dt);
    this.sidewalk(dt);
    this.ash.update(dt); this.roots.update(dt);
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.5;
    this.dress();
  }

  // ------------------------------------------------------------ lo que se dice
  /** Si la historia tiene algo que decir con este vecino, va antes que su menú. */
  greet(npc: GameNpc): boolean {
    if (!this.g.scenarioWaveActive && !this.g.scenarioTimedOut && (this.ash.greet(npc, (...a) => this.show(...a)) || this.roots.greet(npc, (...a) => this.show(...a)))) return true;
    const q = quests.current, who = npc.name.replace("Momo", npc.id === "flora" ? "Flora" : "Nickolai");
    if (!q || q.zone !== this.g.scenarioId || this.g.scenarioWaveActive || this.g.scenarioTimedOut || q.distinct && quests.counted(q, npc.name)) return false;
    const line = SCENES[q.id]?.[who];
    if (!line) return false;
    this.telling = true;
    this.show(npc, npc.name, line);
    this.telling = false;
    return true;
  }
  choose(what: string): boolean {
    if (this.ash.bench.choose(what) || this.roots.choose(what)) return true;
    if (what !== "smoke" && what !== "raid" && what !== "wildfire" && what !== "home" && what !== "heat") return false;
    this.g.talk.closeScenarioDialogue();
    if (what === "smoke") this.ignite(); else if (what === "heat") this.startHeat(); else if (what === "raid" || what === "wildfire") this.startRaid(what); else this.g.trips.metroOut("centro");
    return true;
  }
  /** Flora limpió la caja. Devuelve lo que dice si entre el barro venía la pieza de metal. */
  relics(): string | null { const now = this.on("pudu"); this.g.course.note({ kind: "relic" }); return now ? METAL_STATUE : null; }
  /** Quién salió en la foto, y si sirve para la historia. */
  shot(who: string | null) {
    const { g } = this;
    if (!who) return;
    if (g.fauna?.beasts.some((b) => b.rig.kind.name === who)) g.course.note(g.place === "ancient" ? { kind: "ancient", id: "foto" } : { kind: "wildshot", id: who });
    if (g.place !== "ancient" && g.fauna?.beasts.some((b) => b.rig.kind.name === who)) g.shops.jot({ kind: "sight", id: who });
    const npc = this.street ? g.npcs.find((n) => n.name === who) : undefined;
    if (npc) g.course.note({ kind: "portrait", id: sectorOf(npc) });
  }

  // ------------------------------------------------------------- el ataque
  private startRaid(kind: keyof typeof SIEGES) {
    const { g } = this, def = g.scenarioId ? getScenario(g.scenarioId) : undefined;
    if (!def || g.place !== g.home || g.scenarioWaveActive || g.scenarioTimedOut || !this.on(SIEGES[kind].quest) || def.id === "reserva" && g.reserve.season !== "green") return;
    g.waveOut = g.level.spawns.some((s) => s.out);
    g.waves.beginScenarioWave(def, 40);
    this.raid = { kind, time: 0, next: 0.3, half: false, over: false };
    g.callbacks.onToast(SIEGES[kind].lines.start, "fire");
  }
  /** Prende cada vez más rápido. No se gana: se aguanta. */
  updateRaid(dt: number) {
    const { g, raid } = this;
    if (!raid || raid.over) return;
    raid.time += dt;
    g.scenarioTime = Math.max(1, LONGEST - raid.time);
    g.scenarioIntensity = Math.min(3, 1 + raid.time / 20);
    const { limit } = g.upgrades.skills, full = g.fires.length >= limit - (raid.time < SOONEST ? 1 : 0);
    if (!raid.half && raid.time > SOONEST * 0.7) { raid.half = true; g.callbacks.onToast(SIEGES[raid.kind].lines.half, "fire"); }
    if ((raid.next -= dt) <= 0 && !full) { raid.next = Math.max(0.8, 2.8 - raid.time * 0.05); g.waves.spawnScenarioFire(); g.scenarioRemaining = Math.max(1, g.scenarioRemaining - 1); }
    if (raid.time < LONGEST && !(full && raid.time >= SOONEST)) return;
    raid.over = true;
    Object.assign(g, { scenarioWaveActive: false, scenarioTime: 0, scenarioRemaining: 0, waveOut: false });
    audio.sfx("clear", 0.7); buzz([20, 40, 20]);
    g.callbacks.onToast(SIEGES[raid.kind].lines.saved, "good");
    if (!g.fires.length) { this.rescued(); return; }
    for (const fire of g.fires) g.waves.spawnScenarioHelper(fire);
    g.scenarioTimedOut = true;
    g.report.emitHud();
  }
  /** Los campistas terminaron. Devuelve false si no había ataque. */
  rescued(): boolean {
    if (!this.raid) return false;
    const { g } = this, { kind } = this.raid, siege = SIEGES[kind];
    this.raid = null; g.scenarioTimedOut = false;
    g.burstConfetti(g.player.x, 1.2, g.player.z, 40); g.cheer = 1;
    const host = (kind === "raid" ? g.fox?.npc : g.npcs.find((n) => n.name === siege.who)) ?? null;
    // Primero se habla: si el ataque contara antes, esta charla valdría por la despedida.
    this.show(host, host?.name ?? siege.who, siege.over);
    g.course.note({ kind });
    return true;
  }
}
