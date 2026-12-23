import * as THREE from "three";
import type { AudioEngine } from "./audio";
import type { Builder } from "./builder";
import type { FxLayer } from "./fx";
import { buildStatue, STATUES, STATUE_TIERS, statuePool, statueTier } from "./haloStatues";
import type { LevelDef } from "./level";
import type { ParticlePool } from "./particles";
import { buildCrop, PLOT_SIGNS, type Crop } from "./trailFurniture";
import { DIG_FOUND, DIG_NONE, GARDEN, GARDEN_OOPS, PLOT_EMPTY, PLOT_SMELL, RAIN_LINES, type GardenStep } from "./trailLines";
import { storeTrail, type TrailSave } from "./trailSave";
import { GARDEN_HOST, pathDistance, PLOTS, SMOKE_SPOTS, TOOL_STANDS, TRAIL_FIRE, TRAIL_TENT } from "./wildPlaces";

/**
 * Los encargos del sendero que se juegan andando: buscar las tallas del Halo,
 * la clase de jardinería y el humo que vigila Encino. Sigue vivo aunque se
 * entre en la carpa: solo se vuelve a montar su parte visible.
 */
export const DIG = { shovels: 4, mounds: [5, 6, 7], sight: [5, 3.5, 2.1], chance: [0.5, 0.32, 0.2], pity: 0.06, seconds: 1.5 };
/** Probabilidad de que salga una talla; cada fallo seguido ayuda un poco. */
export const digChance = (tier: number, dry: number) => Math.min(0.85, DIG.chance[Math.min(2, tier)] + dry * DIG.pity);
export type Tool = "seeds" | "shovel" | "can" | "basket";
const TOOL_NAMES: Record<Tool, string> = { seeds: "semillas", shovel: "la pala", can: "la regadera", basket: "la cesta" };
const TOOLS: Tool[] = ["seeds", "shovel", "can", "basket"];
const CROP_NAMES: Record<Crop, string> = { rosa: "rosas", margarita: "margaritas", girasol: "girasoles", fresa: "fresas", tomate: "tomates" };
export const SEEDS: Crop[] = ["rosa", "margarita", "girasol"];

export interface Bed { crop: Crop; grown: boolean }
/** Estado de la clase: puro, para poder jugarla entera en una prueba. */
export class GardenClass {
  readonly beds: Array<Bed | null>;
  step = 0;
  tool: Tool | null = null;
  seed: Crop = "rosa";
  /** Planta en brazos, a medio mudar. */
  carry: Bed | null = null;
  constructor(readonly level: number) { this.beds = GARDEN[level].start.map((crop) => crop && { crop, grown: true }); }
  get now(): GardenStep | null { return GARDEN[this.level].steps[this.step] ?? null; }
  /** Lo que haría la herramienta en ese bancal. */
  verb(): GardenStep["verb"] | null {
    if (!this.tool) return null;
    return this.tool === "seeds" ? "plant" : this.tool === "can" ? "water" : this.tool === "basket" ? "pick" : this.carry ? "place" : "take";
  }
  use(plot: number): boolean {
    const { now } = this;
    const verb = this.verb();
    if (!now || verb !== now.verb || plot !== now.plot || verb === "plant" && this.seed !== now.crop) return false;
    const bed = this.beds[plot];
    if (verb === "plant") this.beds[plot] = { crop: this.seed, grown: false };
    else if (verb === "water") { if (bed) bed.grown = true; }
    else if (verb === "take") { this.carry = bed; this.beds[plot] = null; }
    else if (verb === "place") { this.beds[plot] = this.carry; this.carry = null; }
    else this.beds[plot] = null;
    this.step++;
    return true;
  }
}

interface Mound { x: number; z: number; mesh: THREE.Group; dug: boolean }
export interface QuestHost {
  level: LevelDef; builder: Builder; group: THREE.Group; audio: AudioEngine; fx: FxLayer;
  puffs: ParticlePool; water: ParticlePool; embers: ParticlePool; confetti: ParticlePool;
  player: { x: number; z: number; facing: number };
  say: (name: string, text: string) => void;
  hero: () => string;
  ripple: (x: number, z: number, size: number) => void;
  toast: (text: string) => void;
  /** Abre la elección de semillas. */
  askSeeds: () => void;
  /** Flora cierra la clase en persona. */
  classDone: (level: number) => void;
  /** Cuánto se nubla el sendero, de 0 a 1. */
  gloom: (k: number) => void;
}
export interface QuestOption { id: string; label: string; x: number; z: number; run: () => void }
const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export class TrailQuests {
  dig: { shovels: number; mounds: Array<{ x: number; z: number; dug: boolean }>; found: number[] } | null = null;
  garden: GardenClass | null = null;
  smoke: { x: number; z: number; time: number; phase: "fire" | "rain" | "done" } | null = null;
  /** Una búsqueda que acaba de terminar y Flora aún no ha comentado. */
  digReport: number[] | null = null;
  private host: QuestHost | null = null;
  private mounds: Mound[] = [];
  private bedMeshes: Array<THREE.Group | null> = [];
  private bedKeys: string[] = [];
  private work: { time: number; span: number; done: () => void; x: number; z: number; kind: "dig" | "garden"; beat: number } | null = null;
  private prize: { mesh: THREE.Group; time: number } | null = null;
  private held: THREE.Group | null = null;
  private heldKey = "";
  private lastSmoke = -1;
  private haze = 0;
  private puff = 0;

  constructor(readonly save: TrailSave) {}
  /** Con las patas en la faena, el personaje no anda. */
  get busy() { return !!this.work || this.smoke?.phase === "rain"; }
  get pose() { return this.work ? { hold: true, dip: Math.abs(Math.sin(this.work.time * 5)) * 0.3 } : null; }
  get focus(): { x: number; z: number } | null {
    if (this.smoke?.phase === "rain" && this.host) return { x: (this.smoke.x + this.host.player.x) / 2, z: (this.smoke.z + this.host.player.z) / 2 };
    return this.work ? { x: this.work.x, z: this.work.z } : null;
  }
  /** Punto que señala la flecha del borde. */
  get beacon() { return this.host && this.smoke?.phase === "fire" ? this.smoke : null; }

  // ---------------------------------------------------------------- encargos
  startDig(level: LevelDef, random = Math.random) {
    const tier = Math.min(2, statueTier(this.save.statues));
    const { wild } = level;
    const mounds: Array<{ x: number; z: number; dug: boolean }> = [];
    for (let tries = 0; mounds.length < DIG.mounds[tier] && tries < 900; tries++) {
      const x = (random() - 0.5) * (level.width - 6);
      const z = -11.5 + random() * (level.depth - 11.5);
      // Las primeras, cerca del camino; las últimas, bien metidas en el bosque.
      const path = wild ? pathDistance(wild, x, z) : 1;
      if (path < [0.8, 1.2, 1.7][tier] || path > [2.4, 3.6, 6][tier]) continue;
      if ([...PLOTS, ...TOOL_STANDS, TRAIL_FIRE, TRAIL_TENT, GARDEN_HOST].some((p) => Math.hypot(p.x - x, p.z - z) < 3.4)) continue;
      if (mounds.some((m) => Math.hypot(m.x - x, m.z - z) < 6)) continue;
      if (level.furniture.some((f) => f.kind !== "undergrowth" && f.kind !== "flower" && Math.hypot(f.x - x, f.z - z) < Math.max(f.w, f.d) / 2 + 0.8)) continue;
      mounds.push({ x, z, dug: false });
    }
    this.dig = { shovels: DIG.shovels, mounds, found: [] };
  }
  startGarden(level: number) { this.garden = new GardenClass(level); }
  startSmoke() {
    let i = Math.floor(Math.random() * SMOKE_SPOTS.length);
    if (i === this.lastSmoke) i = (i + 1) % SMOKE_SPOTS.length;
    this.lastSmoke = i;
    this.smoke = { ...SMOKE_SPOTS[i], time: 0, phase: "fire" };
  }

  /** Lo que toca ahora, en una frase. */
  get tracker(): string | null {
    if (this.dig) return `${this.warmth()} Quedan ${this.dig.shovels} ${this.dig.shovels === 1 ? "palada" : "paladas"}.`;
    if (this.digReport) return "Vuelve a la carpa: Flora quiere ver qué has encontrado.";
    if (this.garden) return this.garden.now?.say ?? null;
    if (this.smoke) return this.smoke.phase === "rain" ? null : this.smoke.phase === "done" ? "Cuéntale a Encino lo que has visto." : "Hay humo entre los árboles. Acércate a mirar.";
    return null;
  }
  private warmth() {
    const { player } = this.host ?? {};
    if (!player || !this.dig) return "Busca la tierra removida del sendero.";
    const near = Math.min(...this.dig.mounds.filter((m) => !m.dug).map((m) => Math.hypot(m.x - player.x, m.z - player.z)), Infinity);
    return near < 2.2 ? "¡Aquí mismo! Cava." : near < 5 ? "Caliente: está muy cerca." : near < 10 ? "Templado: vas bien." : near < 17 ? "Tibio: por aquí cerca, no." : "Frío: prueba otro rincón.";
  }

  // ------------------------------------------------------------------ montaje
  attach(host: QuestHost) {
    this.detach();
    this.host = host;
    this.bedMeshes = PLOTS.map(() => null);
    this.bedKeys = PLOTS.map(() => "");
  }
  detach() {
    if (this.smoke?.phase === "rain") this.smoke.phase = "done";
    for (const mesh of [...this.mounds.map((m) => m.mesh), ...this.bedMeshes, this.prize?.mesh, this.held]) mesh?.removeFromParent();
    this.mounds = [];
    this.bedMeshes = [];
    this.prize = this.work = this.held = null;
    this.heldKey = "";
    this.haze = 0;
    this.host = null;
  }

  /** Lo que se puede hacer desde donde está el jugador. */
  options(): QuestOption[] {
    const { host } = this;
    if (!host || this.busy) return [];
    const { player } = host;
    const near = (p: { x: number; z: number }, r: number) => Math.hypot(p.x - player.x, p.z - player.z) < r;
    const list: QuestOption[] = [];
    if (this.dig) for (const [i, m] of this.dig.mounds.entries()) if (!m.dug && near(m, 1.3)) list.push({ id: `dig-${i}`, label: "Cavar", ...m, run: () => this.digAt(i) });
    PLOTS.forEach((p, i) => {
      if (!near(p, 1.65)) return;
      const { garden } = this;
      const bed = this.bedsShown[i];
      if (!garden) { list.push({ id: `plot-${i}`, label: bed ? "Oler las flores" : "Mirar la tierra", ...p, run: () => host.say(host.hero(), bed ? PLOT_SMELL[bed.crop] : PLOT_EMPTY) }); return; }
      const verb = garden.verb();
      const label = !verb ? "Mirar el bancal" : verb === "plant" ? `Plantar ${CROP_NAMES[garden.seed]}` : { water: "Regar", take: "Sacar con la pala", place: "Colocar aquí", pick: "Cosechar" }[verb];
      list.push({ id: `plot-${i}`, label, ...p, run: () => this.tend(i) });
    });
    if (this.garden && !this.garden.carry) TOOL_STANDS.forEach((p, i) => {
      const tool = TOOLS[i];
      if (near(p, 0.95) && (this.garden!.tool !== tool || tool === "seeds")) list.push({ id: `tool-${tool}`, label: tool === "seeds" ? "Elegir semillas" : `Tomar ${TOOL_NAMES[tool]}`, ...p, run: () => this.take(tool) });
    });
    return list.sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z)).slice(0, 2);
  }

  private get bedsShown(): Array<Bed | null> {
    if (this.garden) return this.garden.beds;
    // Sin clase, el huerto enseña lo que ya se aprendió.
    const full: Crop[] = ["fresa", "margarita", "rosa", "girasol", "tomate", "rosa"];
    return full.map((crop, i) => (i < 3 + this.save.garden ? { crop, grown: true } : null));
  }

  // ----------------------------------------------------------------- jardín
  private take(tool: Tool) {
    const { garden, host } = this;
    if (!garden || !host) return;
    if (tool === "seeds") { host.askSeeds(); return; }
    garden.tool = tool;
    host.audio.sfx("pickup", 0.6);
  }
  seeds(crop: Crop) {
    if (!this.garden) return;
    this.garden.tool = "seeds";
    this.garden.seed = crop;
    this.host?.audio.sfx("pickup", 0.6);
  }
  private tend(i: number) {
    const { garden, host } = this;
    if (!garden || !host) return;
    const verb = garden.verb();
    if (!verb) { host.say("Flora", `Primero, la herramienta: las tienes en los tocones. Este bancal es el del dibujo: ${PLOT_SIGNS[i]}.`); return; }
    const right = garden.now?.verb === verb && garden.now.plot === i && (verb !== "plant" || garden.seed === garden.now.crop);
    if (!right) { host.audio.sfx("thud", 0.3); host.say("Flora", pick(GARDEN_OOPS[verb])); return; }
    const { x, z } = PLOTS[i];
    this.begin("garden", x, z, 0.95, () => {
      garden.use(i);
      host.audio.sfx("cheese", 0.5);
      for (let k = 0; k < 14; k++) host.confetti.spawn(x + rand(-0.5, 0.5), 0.5, z + rand(-0.3, 0.3), rand(-0.8, 0.8), rand(1.2, 2.6), rand(-0.8, 0.8), rand(0.7, 1.2), pick([0xf4a6b8, 0xfff3ea, 0xf7cf6b, 0x8fd694]), 0.08, 0.04, 1.4);
      const next = garden.now;
      if (next) { host.say("Flora", next.say); return; }
      const { level } = garden;
      this.save.garden = Math.max(this.save.garden, level + 1);
      storeTrail(this.save);
      this.garden = null;
      host.classDone(level);
    });
  }

  // ------------------------------------------------------------------ cavar
  private begin(kind: "dig" | "garden", x: number, z: number, span: number, done: () => void) {
    const { player } = this.host!;
    player.facing = Math.atan2(x - player.x, z - player.z);
    this.work = { time: 0, span, done, x, z, kind, beat: 0 };
  }
  private digAt(i: number) {
    const { dig, host } = this;
    if (!dig || !host || dig.shovels < 1) return;
    const spot = dig.mounds[i];
    this.begin("dig", spot.x, spot.z, DIG.seconds, () => {
      spot.dug = true;
      dig.shovels--;
      const { save } = this;
      const pool = statuePool(save.statues);
      const lucky = pool.length > 0 && Math.random() < digChance(statueTier(save.statues), save.dry);
      if (lucky) {
        const id = pick(pool);
        save.statues.add(id);
        save.dry = 0;
        dig.found.push(id);
        const mesh = new THREE.Group();
        buildStatue(host.builder, mesh, id);
        mesh.position.set(spot.x, 0.1, spot.z);
        host.group.add(mesh);
        if (this.prize) this.prize.mesh.removeFromParent();
        this.prize = { mesh, time: 0 };
        host.audio.sfx("clear", 0.7);
        host.audio.office("bowl", 0.7);
        navigator.vibrate?.([20, 40, 20, 40, 40]);
        host.toast(`Talla encontrada: ${STATUES[id].name} · ${save.statues.size} de ${STATUES.length}`);
        host.say(host.hero(), pick(DIG_FOUND));
      } else {
        save.dry++;
        host.audio.sfx("rubble", 0.4);
        host.say(host.hero(), pick(DIG_NONE));
      }
      storeTrail(save);
      if (dig.shovels < 1 || !pool.length || dig.mounds.every((m) => m.dug) || lucky && pool.length === 1) {
        this.digReport = dig.found;
        this.dig = null;
      }
    });
  }

  // ------------------------------------------------------------------- bucle
  update(dt: number, time: number) {
    const { host } = this;
    if (!host) return;
    this.syncMounds(dt);
    this.syncBeds();
    this.syncHeld();
    const { work } = this;
    if (work) {
      work.time += dt;
      if (Math.floor(work.time / 0.32) !== work.beat) { work.beat = Math.floor(work.time / 0.32); this.workBeat(work); }
      if (work.time >= work.span) { this.work = null; work.done(); }
    }
    if (this.prize) {
      const { mesh } = this.prize;
      const t = this.prize.time += dt;
      mesh.position.y = 0.1 + Math.min(1, t / 0.6) * 0.75 + Math.sin(t * 2.4) * 0.03;
      mesh.rotation.y += dt * 1.6;
      mesh.scale.setScalar(Math.min(1, t / 0.4) * Math.min(1, Math.max(0.001, (4.6 - t) / 0.5)) * 1.2);
      host.fx.glow(mesh.position.x, mesh.position.y + 0.3, mesh.position.z, 1.9, 0.5 + Math.sin(t * 5) * 0.12);
      if (t > 4.6) { mesh.removeFromParent(); this.prize = null; }
    }
    this.updateSmoke(dt, time);
  }

  private workBeat(work: NonNullable<TrailQuests["work"]>) {
    const host = this.host!;
    const { garden } = this;
    if (work.kind === "garden" && garden?.tool === "can") {
      host.audio.sfx("splash", 0.25);
      for (let i = 0; i < 16; i++) host.water.spawn(work.x + rand(-0.5, 0.5), 1.05, work.z + rand(-0.3, 0.3), rand(-0.2, 0.2), rand(-0.3, 0.2), rand(-0.2, 0.2), 0.6, 0xbfe8f5, 0.08, 0.04, 5);
      return;
    }
    host.audio.sfx("rubble", work.kind === "dig" ? 0.4 : 0.22);
    for (let i = 0; i < (work.kind === "dig" ? 9 : 5); i++) host.puffs.spawn(work.x + rand(-0.2, 0.2), 0.2, work.z + rand(-0.2, 0.2), rand(-0.9, 0.9), rand(1, 2.2), rand(-0.9, 0.9), rand(0.4, 0.8), i % 2 ? 0x7a5a42 : 0x9b7a56, 0.13, 0.05, 4);
  }

  private syncMounds(dt: number) {
    const { host, dig } = this;
    if (!dig) { for (const m of this.mounds) m.mesh.removeFromParent(); this.mounds = []; return; }
    if (!this.mounds.length) this.mounds = dig.mounds.map(({ x, z, dug }) => {
      const mesh = new THREE.Group();
      const b = host!.builder;
      for (const [dx, dz, r] of [[0, 0, 0.44], [0.3, 0.12, 0.26], [-0.28, -0.1, 0.3], [0.05, 0.3, 0.22]]) b.sphere(mesh, dx, 0.03, dz, r, dx ? "#7d5b41" : "#6b4b36", 0.42);
      for (let i = 0; i < 4; i++) b.sphere(mesh, Math.cos(i * 1.7) * 0.42, 0.06, Math.sin(i * 1.7) * 0.36, 0.05, "#a89a86", 0.7);
      b.taper(mesh, 0.05, 0.22, 0, 0.014, 0.004, 0.16, "#7fae55", 5);
      mesh.position.set(x, 0, z);
      mesh.scale.setScalar(0.001);
      host!.group.add(mesh);
      return { x, z, mesh, dug };
    });
    const sight = DIG.sight[Math.min(2, statueTier(this.save.statues))];
    const { player, fx } = host!;
    this.mounds.forEach((m, i) => {
      m.dug = dig.mounds[i].dug;
      const near = Math.hypot(m.x - player.x, m.z - player.z);
      const goal = m.dug ? 0.75 : near < sight ? 1 : 0.001;
      const s = m.mesh.scale.x + (goal - m.mesh.scale.x) * Math.min(1, dt * 7);
      m.mesh.scale.set(s, m.dug ? s * 0.35 : s, s);
      m.mesh.visible = s > 0.02;
      if (!m.dug && near < sight) fx.glow(m.x, 0.2, m.z, 1.1, 0.16 + Math.sin(performance.now() / 300 + i) * 0.06, true);
    });
  }

  private syncBeds() {
    const host = this.host!;
    this.bedsShown.forEach((bed, i) => {
      const key = bed ? `${bed.crop}-${bed.grown}` : "";
      if (key === this.bedKeys[i]) return;
      this.bedKeys[i] = key;
      this.bedMeshes[i]?.removeFromParent();
      this.bedMeshes[i] = null;
      if (!bed) return;
      const mesh = new THREE.Group();
      buildCrop(host.builder, mesh, bed.crop, bed.grown);
      mesh.position.set(PLOTS[i].x, 0, PLOTS[i].z);
      host.group.add(mesh);
      this.bedMeshes[i] = mesh;
    });
  }

  /** Herramienta o planta que se lleva en las patas. */
  private syncHeld() {
    const { host, garden, work } = this;
    const key = work?.kind === "dig" ? "shovel" : garden?.carry ? `carry-${garden.carry.crop}` : garden?.tool ? garden.tool + garden.seed : "";
    if (key !== this.heldKey) {
      this.heldKey = key;
      this.held?.removeFromParent();
      this.held = null;
      if (key) {
        const b = host!.builder;
        const g = this.held = new THREE.Group();
        if (garden?.carry && key.startsWith("carry")) { b.sphere(g, 0, 0.05, 0, 0.2, "#6b4b36", 0.7); const plant = new THREE.Group(); buildCrop(b, plant, garden.carry.crop, true); plant.scale.setScalar(0.62); g.add(plant); }
        else if (key === "shovel" || garden?.tool === "shovel") { b.cylinder(g, 0, 0.16, 0, 0.03, 0.85, "#e0b878"); b.soft(g, 0, -0.32, 0, 0.24, 0.28, 0.04, "#aab6bf", 0.05); b.soft(g, 0, 0.6, 0, 0.2, 0.05, 0.05, "#d9483b", 0.02); }
        else if (garden?.tool === "can") { b.taper(g, 0, 0, 0, 0.12, 0.1, 0.2, "#5f9cb5", 14); const spout = b.taper(g, 0, 0.05, 0.2, 0.024, 0.02, 0.24, "#5f9cb5", 8); spout.rotation.x = 0.85; b.hoop(g, 0, 0.12, 0, 0.08, 0.014, "#3f7a94"); }
        else if (garden?.tool === "basket") { b.taper(g, 0, 0, 0, 0.15, 0.2, 0.16, "#c9945a", 14); b.hoop(g, 0, 0.07, 0, 0.18, 0.015, "#a06f3f", Math.PI); }
        else { b.soft(g, 0, 0.05, 0, 0.17, 0.23, 0.04, "#fff6e4", 0.015); b.sphere(g, 0, 0.07, 0.022, 0.05, garden?.seed === "rosa" ? "#ef7f9c" : garden?.seed === "girasol" ? "#f7c64f" : "#c9d6e6").scale.z = 0.012; }
        host!.group.add(g);
      }
    }
    if (!this.held) return;
    const { player } = host!;
    const dip = this.pose?.dip ?? 0;
    this.held.position.set(player.x + Math.sin(player.facing) * 0.52, 0.66 - dip * 0.7, player.z + Math.cos(player.facing) * 0.52);
    this.held.rotation.set(dip * 1.4, player.facing, 0, "YXZ");
  }

  // ----------------------------------------------------------- humo y lluvia
  private updateSmoke(dt: number, time: number) {
    const host = this.host!;
    const { smoke } = this;
    const raining = smoke?.phase === "rain";
    const goal = raining && smoke.time < 5.4 ? 1 : 0;
    const old = this.haze;
    this.haze += (goal - this.haze) * Math.min(1, dt * 1.6);
    if (Math.abs(this.haze - old) > 0.0005) host.gloom(this.haze);
    if (!smoke || smoke.phase === "done") return;
    smoke.time += dt;
    const { x, z } = smoke;
    const size = raining ? Math.max(0, 1 - Math.max(0, smoke.time - 1.8) / 2.4) : 1;
    if (size > 0) {
      const flick = Math.sin(time * 9 + x) * 0.05;
      host.fx.flame(x, 0.05, z, (0.95 + flick) * size, (1.3 + flick) * size, 0.4, 0.75);
      host.fx.flame(x + 0.2, 0.04, z - 0.15, 0.6 * size, 0.85 * size, 0.8, 0.7);
      host.fx.glow(x, 0.06, z, 3.4 * size, 0.36, true);
    }
    if ((this.puff -= dt) <= 0) {
      this.puff = raining ? 0.07 : 0.16;
      // Un hilo de humo alto, para verlo de lejos; con la lluvia, vapor blanco.
      host.puffs.spawn(x + rand(-0.1, 0.1), 0.8, z + rand(-0.1, 0.1), rand(-0.15, 0.25), rand(1.3, 1.9), rand(-0.1, 0.1), raining ? 1.2 : 2.6, raining && smoke.time > 1.5 ? 0xf3f3ee : 0x9c958b, 0.24, 0.95, -0.1);
    }
    if (smoke.phase === "fire") {
      if (Math.hypot(host.player.x - x, host.player.z - z) > 4.6) return;
      smoke.phase = "rain";
      smoke.time = 0;
      host.player.facing = Math.atan2(x - host.player.x, z - host.player.z);
      host.audio.nature("gust", 0.8);
      host.say(host.hero(), "Un momento… ¿eso ha sido una gota?");
      return;
    }
    if (smoke.time > 0.9 && smoke.time < 5.6) {
      const heavy = Math.min(1, (smoke.time - 0.9) / 1.2);
      for (let i = 0; i < 7 * heavy; i++) {
        const a = Math.random() * 6.28;
        const r = Math.sqrt(Math.random()) * 2.3;
        host.water.spawn(x + Math.cos(a) * r, rand(4.2, 5.4), z + Math.sin(a) * r, 0, -5.5, 0, 0.72, i % 2 ? 0xcfeaf5 : 0xa8d6ea, 0.085, 0.07, 6);
      }
      if (Math.random() < dt * 12) host.ripple(x + rand(-1.7, 1.7), z + rand(-1.7, 1.7), rand(0.3, 0.7));
      if (Math.random() < dt * 9) host.audio.sfx("splash", 0.14);
    }
    if (smoke.time > 4.3 && smoke.time - dt <= 4.3) host.say(host.hero(), RAIN_LINES[Math.min(RAIN_LINES.length - 1, this.save.rains)]);
    if (smoke.time > 6.6) {
      smoke.phase = "done";
      this.save.rains++;
      storeTrail(this.save);
      host.audio.nature("chirp", 0.8);
      for (let i = 0; i < 20; i++) host.confetti.spawn(x + rand(-1, 1), 0.3, z + rand(-1, 1), rand(-0.4, 0.4), rand(0.8, 2), rand(-0.4, 0.4), rand(1, 1.8), pick([0xf4a6b8, 0xfff3ea, 0xf7cf6b, 0x8fd694]), 0.09, 0.04, 0.6);
    }
  }
}
export const tierJustDone = (save: TrailSave): number => { const tier = statueTier(save.statues); return tier > save.told ? tier : 0; };
export const tierSize = (tier: number) => STATUE_TIERS[Math.min(2, tier)];
