import * as THREE from "three";
import type { AudioEngine } from "./audio";
import type { Builder } from "./builder";
import type { FxLayer } from "./fx";
import { buildStatue, STATUES, STATUE_TIERS, statuePool, statueTier } from "./haloStatues";
import type { LevelDef } from "./level";
import type { ParticlePool } from "./particles";
import { beeRoute, bloomSpots, buildBee, buildPot, buildShovel, buildShowy, flowerPoints, GardenQuest, ROUND_POINTS, SHOWY, startBeds } from "./gardenQuest";
import { BEE_FOUND, BEE_GO, BEE_SCOLD, BEE_TURN, DIG_FOUND, DIG_NONE, FLOWER_IN, FLOWER_UP, PLOT_EMPTY, RAIN_LINES } from "./trailLines";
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
interface Mound { x: number; z: number; mesh: THREE.Group; dug: boolean }
export interface QuestHost {
  level: LevelDef; builder: Builder; group: THREE.Group; audio: AudioEngine; fx: FxLayer;
  puffs: ParticlePool; water: ParticlePool; embers: ParticlePool; confetti: ParticlePool;
  player: { x: number; z: number; facing: number };
  say: (name: string, text: string) => void;
  hero: () => string;
  ripple: (x: number, z: number, size: number) => void;
  toast: (text: string) => void;
  /** Suelo libre para andar. */
  free: (x: number, z: number) => boolean;
  points: (count: number) => void;
  /** Con la pala, el extintor se queda en el huerto. */
  gear: (extinguisher: boolean) => void;
  /** Pata izquierda y espalda del personaje de ahora mismo. */
  anchors: () => { hand: THREE.Object3D; back: THREE.Object3D };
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
  garden: GardenQuest | null = null;
  /** Qué flor hay en cada bancal; lo plantado a medias se conserva entre visitas. */
  beds: Array<number | null>;
  smoke: { x: number; z: number; time: number; phase: "fire" | "rain" | "done" } | null = null;
  /** Una búsqueda que acaba de terminar y Flora aún no ha comentado. */
  digReport: number[] | null = null;
  private host: QuestHost | null = null;
  private mounds: Mound[] = [];
  private bedMeshes: Array<THREE.Group | null> = [];
  private bedKeys: Array<number | null> = [];
  private bee: ReturnType<typeof buildBee> | null = null;
  private blooms: Array<{ mesh: THREE.Group; x: number; z: number; time: number; gone: boolean }> = [];
  private parked: THREE.Group | null = null;
  private kit: { key: string; hand: THREE.Object3D; shovel: THREE.Group; pot: THREE.Group } | null = null;
  private pop = 1;
  private swing = 0;
  private rest = 0;
  private work: { time: number; span: number; done: () => void; x: number; z: number; kind: "dig" | "garden"; beat: number } | null = null;
  private prize: { mesh: THREE.Group; time: number } | null = null;
  private held: THREE.Group | null = null;
  private heldKey = "";
  private lastSmoke = -1;
  private haze = 0;
  private puff = 0;

  constructor(readonly save: TrailSave) { this.beds = startBeds(save.garden); }
  /** Con las patas en la faena, el personaje no anda. */
  get busy() { return !!this.work || this.smoke?.phase === "rain"; }
  /** Tiene la pala en la pata: el botón de acción cava en vez de rociar. */
  get armed() { return !!this.host && !!this.garden?.armed; }
  /** Giro del brazo de la pala; null si va a su aire. */
  get arm(): number | null {
    if (!this.armed) return null;
    const beat = this.work?.kind === "garden" ? this.work.time * 7 : this.swing > 0 ? (0.45 - this.swing) * 7 : 0;
    return beat ? -1.15 + Math.cos(beat) * 0.75 : -0.55;
  }
  get pose() { return this.work ? { hold: this.work.kind === "dig", dip: Math.abs(Math.sin(this.work.time * 5)) * 0.3 } : null; }
  get focus(): { x: number; z: number } | null {
    if (this.smoke?.phase === "rain" && this.host) return { x: (this.smoke.x + this.host.player.x) / 2, z: (this.smoke.z + this.host.player.z) / 2 };
    return this.work ? { x: this.work.x, z: this.work.z } : null;
  }
  /** Punto que señala la flecha del borde. */
  get beacon(): { x: number; z: number } | null {
    if (!this.host) return null;
    if (this.smoke?.phase === "fire") return this.smoke;
    const { garden } = this;
    if (garden?.phase === "tools") return TOOL_STANDS[1];
    if (garden?.phase === "bloom") return garden.blooms[0] ?? null;
    if (garden?.phase === "carry") return PLOTS.find((_, i) => garden.beds[i] === null) ?? null;
    return garden?.phase === "done" ? GARDEN_HOST : null;
  }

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
  /** `ready`: ya lleva la pala de la ronda anterior. */
  startGarden(ready = false) {
    this.dig = null;
    this.garden = new GardenQuest(Math.min(3, this.save.garden), this.beds);
    if (ready) this.callBee();
  }
  /** Se deja la pala y se recupera el extintor. */
  stopGarden() {
    if (!this.garden) return;
    this.garden = null;
    this.clearGarden();
    this.host?.gear(true);
  }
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
    const { garden } = this;
    if (garden) {
      const count = `Flores: ${garden.total - garden.left} de ${garden.total}.`;
      if (garden.phase === "tools") return "Toma la pala y la maceta de los tocones del huerto.";
      if (garden.phase === "follow") return garden.bee.mood === "back" || garden.bee.mood === "scold" ? "Has perdido a Zumba, pero vuelve a por ti." : `Sigue a Zumba, la abeja. ${count}`;
      if (garden.phase === "bloom") return "Acércate a una flor y usa la pala con el botón de acción.";
      if (garden.phase === "carry") return `Lleva la flor al huerto y plántala en un hueco con la pala. ${count}`;
      return "Habla con Flora: el huerto está listo.";
    }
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
    this.bedKeys = PLOTS.map(() => null);
    host.gear(!this.garden?.armed);
  }
  detach() {
    if (this.smoke?.phase === "rain") this.smoke.phase = "done";
    for (const mesh of [...this.mounds.map((m) => m.mesh), ...this.bedMeshes, this.prize?.mesh, this.held]) mesh?.removeFromParent();
    this.mounds = [];
    this.bedMeshes = [];
    this.prize = this.work = this.held = null;
    this.heldKey = "";
    this.haze = 0;
    this.clearGarden();
    if (this.garden?.armed) this.host?.gear(true);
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
      const bed = this.beds[i];
      // Con la flor a la espalda, los huecos son para la pala.
      if (this.garden?.phase === "carry") return;
      list.push({ id: `plot-${i}`, label: bed !== null ? "Oler la flor" : "Mirar la tierra", ...p, run: () => host.say(host.hero(), bed !== null ? `${SHOWY[bed].name}. ${SHOWY[bed].smell}` : PLOT_EMPTY) });
    });
    if (this.garden?.phase === "tools") for (const [i, p] of TOOL_STANDS.slice(0, 2).entries()) if (near(p, 1.15)) list.push({ id: `tool-${i}`, label: "Tomar pala y maceta", ...p, run: () => this.takeTools() });
    return list.sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z)).slice(0, 2);
  }

  // ----------------------------------------------------------------- huerto
  private takeTools() {
    const { host } = this;
    if (!this.garden || !host) return;
    host.audio.sfx("pickup", 0.7);
    host.gear(false);
    this.burst(host.player.x, 0.8, host.player.z, 16);
    this.callBee();
  }
  private callBee() {
    const { host, garden } = this;
    if (!host || !garden) return;
    garden.lead(host.player, beeRoute(host.level, host.player));
    host.audio.nature("buzz", 0.8);
    host.say("Zumba", pick(garden.left === garden.total ? BEE_GO.slice(0, 1) : BEE_GO.slice(1)));
  }
  /** Botón de acción con la pala en la pata. */
  strike() {
    const { host, garden } = this;
    if (!host || !garden || this.busy || this.swing > 0) return;
    const job = garden.job(host.player);
    if (!job) {
      this.swing = 0.45;
      host.audio.sfx("rubble", 0.16);
      const [x, z] = [host.player.x + Math.sin(host.player.facing) * 0.6, host.player.z + Math.cos(host.player.facing) * 0.6];
      for (let i = 0; i < 4; i++) host.puffs.spawn(x, 0.1, z, rand(-0.6, 0.6), rand(0.6, 1.3), rand(-0.6, 0.6), 0.4, 0x9b7a56, 0.09, 0.04, 4);
      return;
    }
    this.begin("garden", job.x, job.z, 1.2, () => (job.verb === "lift" ? this.lift(job.index) : this.plant(job.index)));
  }
  private lift(index: number) {
    const host = this.host!;
    const garden = this.garden!;
    const { x, z, kind } = garden.blooms[index];
    garden.lift(index);
    this.pop = 0;
    for (const bloom of this.blooms) bloom.gone = true;
    this.burst(x, 0.7, z, 26);
    host.audio.sfx("cheese", 0.7);
    navigator.vibrate?.([14, 30, 14]);
    host.toast(`${SHOWY[kind].name}, a la maceta`);
    host.say(host.hero(), pick(FLOWER_UP));
  }
  private plant(index: number) {
    const host = this.host!;
    const garden = this.garden!;
    const { x, z } = PLOTS[index];
    const gain = flowerPoints(garden.lost);
    const done = garden.plant(index);
    this.burst(x, 0.8, z, 30);
    host.ripple(x, z, 0.8);
    host.audio.sfx("cheese", 0.7);
    host.points(gain + (done ? ROUND_POINTS : 0));
    host.toast(`Flor plantada: +${gain} puntos${done ? ` · Huerto listo: +${ROUND_POINTS}` : ""}`);
    if (!done) { this.rest = 2.6; garden.route = []; host.say("Flora", pick(FLOWER_IN)); return; }
    const { level } = garden;
    this.save.garden = Math.min(3, Math.max(this.save.garden, level + 1));
    storeTrail(this.save);
    host.classDone(level);
  }
  private burst(x: number, y: number, z: number, count: number) {
    for (let k = 0; k < count; k++) this.host!.confetti.spawn(x + rand(-0.4, 0.4), y, z + rand(-0.4, 0.4), rand(-1, 1), rand(1.2, 2.8), rand(-1, 1), rand(0.7, 1.3), pick([0xf4a6b8, 0xfff3ea, 0xf7cf6b, 0x8fd694, 0xb6c0ff]), 0.08, 0.04, 1.4);
  }
  private clearGarden() {
    for (const mesh of [this.bee?.bee, this.parked, this.kit?.shovel, this.kit?.pot, ...this.blooms.map((b) => b.mesh)]) mesh?.removeFromParent();
    this.bee = this.parked = this.kit = null;
    this.blooms = [];
    this.swing = 0;
  }

  private updateGarden(dt: number, time: number) {
    const host = this.host!;
    const { garden } = this;
    if (!garden?.armed) return;
    const { player, builder } = host;
    this.swing = Math.max(0, this.swing - dt);
    this.syncKit(dt);
    if (!this.parked) {
      // El extintor espera junto a los tocones.
      const g = this.parked = new THREE.Group();
      builder.taper(g, 0, 0.21, 0, 0.12, 0.12, 0.34, "#c1272d", 14);
      builder.sphere(g, 0, 0.38, 0, 0.12, "#c1272d", 0.6);
      builder.cylinder(g, 0, 0.2, 0, 0.124, 0.09, "#2456a6");
      builder.taper(g, 0, 0.48, 0, 0.035, 0.03, 0.08, "#2c2b29", 8);
      builder.soft(g, 0.05, 0.53, 0, 0.16, 0.03, 0.05, "#2c2b29", 0.01);
      g.position.set((TOOL_STANDS[1].x + TOOL_STANDS[2].x) / 2, 0, TOOL_STANDS[1].z + 0.15);
      host.group.add(g);
    }
    if (garden.phase === "follow") {
      if (this.rest > 0) this.rest -= dt;
      else if (!garden.route.length) this.callBee();
      else {
        const event = garden.fly(dt, player);
        if (event === "scold") { host.audio.nature("buzz", 1); navigator.vibrate?.(30); host.say("Zumba", pick(BEE_SCOLD)); }
        else if (event === "turn") { host.audio.nature("buzz", 0.5); host.say("Zumba", pick(BEE_TURN)); }
        else if (event === "arrive") {
          garden.blooms = bloomSpots(garden.bee, garden.beds, host.free);
          host.audio.sfx("clear", 0.6);
          host.say("Zumba", pick(BEE_FOUND));
        }
      }
    }
    this.showBee(time);
    if (garden.phase === "bloom" && !this.blooms.length) this.blooms = garden.blooms.map(({ x, z, kind }, i) => {
      const mesh = new THREE.Group();
      buildShowy(builder, mesh, kind);
      mesh.position.set(x, 0, z);
      host.group.add(mesh);
      return { mesh, x, z, time: -i * 0.28, gone: false };
    });
    for (const bloom of this.blooms) {
      const before = bloom.time;
      bloom.time += dt;
      if (before < 0 && bloom.time >= 0) { this.burst(bloom.x, 0.5, bloom.z, 16); host.audio.sfx("pickup", 0.4); }
      if (bloom.gone) { bloom.mesh.scale.multiplyScalar(Math.max(0, 1 - dt * 6)); continue; }
      const k = Math.min(1, Math.max(0, bloom.time / 0.55));
      const size = k <= 0 ? 0.001 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
      bloom.mesh.scale.setScalar(size * 1.35);
      bloom.mesh.rotation.z = Math.sin(time * 1.8 + bloom.x) * 0.06;
      host.fx.glow(bloom.x, 0.95, bloom.z, 1.9 * k, 0.32 + Math.sin(time * 3 + bloom.z) * 0.1);
      host.fx.glow(bloom.x, 0.06, bloom.z, 1.7 * k, 0.3, true);
    }
    if (this.blooms.length && this.blooms.every((b) => b.gone && b.mesh.scale.x < 0.02)) { for (const b of this.blooms) b.mesh.removeFromParent(); this.blooms = []; }
    if (garden.phase === "carry") PLOTS.forEach((p, i) => { if (garden.beds[i] === null) host.fx.glow(p.x, 0.3, p.z, 1.5, 0.22 + Math.sin(time * 4) * 0.1, true); });
  }

  private showBee(time: number) {
    const host = this.host!;
    const garden = this.garden!;
    if (!this.bee) { this.bee = buildBee(host.builder); host.group.add(this.bee.bee); this.bee.bee.position.set(garden.bee.x, 1.2, garden.bee.z); }
    const { bee, wings } = this.bee;
    const { player } = host;
    const b = garden.bee;
    let [x, y, z] = [b.x, 1.25 + Math.sin(time * 3.4) * 0.12, b.z];
    let turn = b.heading;
    if (garden.phase === "follow" && garden.route.length && !(this.rest > 0)) {
      if (b.mood === "wait") {
        // Da vueltas mientras espera, para que se la vea.
        x += Math.cos(time * 3) * 0.55; z += Math.sin(time * 3) * 0.55; turn = -time * 3;
      } else if (b.mood === "guide") { const sway = Math.sin(time * 4.2) * 0.45; x += Math.cos(b.heading) * sway; z -= Math.sin(b.heading) * sway; }
      else if (b.mood === "scold") { x += Math.sin(time * 26) * 0.05; turn = Math.atan2(player.x - b.x, player.z - b.z); }
    } else {
      // Sin nada que buscar, revolotea junto a la maceta.
      x = player.x + Math.cos(time * 1.3) * 0.95; z = player.z + Math.sin(time * 1.3) * 0.95; y += 0.35; turn = -time * 1.3;
    }
    const k = 0.2;
    bee.position.set(bee.position.x + (x - bee.position.x) * k, bee.position.y + (y - bee.position.y) * k, bee.position.z + (z - bee.position.z) * k);
    b.x = garden.phase === "follow" && garden.route.length ? b.x : bee.position.x;
    b.z = garden.phase === "follow" && garden.route.length ? b.z : bee.position.z;
    bee.rotation.set(0.12, turn, Math.sin(time * 5) * 0.1, "YXZ");
    wings.forEach((wing, i) => { wing.rotation.z = (i ? 1 : -1) * (0.35 + Math.sin(time * 55) * 0.6); });
    host.fx.glow(bee.position.x, bee.position.y, bee.position.z, 1.15, 0.4);
    host.fx.glow(bee.position.x, 0.06, bee.position.z, 0.8, 0.22, true);
    if (Math.random() < 0.22) host.confetti.spawn(bee.position.x, bee.position.y - 0.1, bee.position.z, rand(-0.15, 0.15), rand(-0.1, 0.2), rand(-0.15, 0.15), 1.1, 0xffe27a, 0.07, 0.02, 0.25);
  }

  /** Pala en la pata izquierda y maceta a la espalda, sobre el personaje que toque. */
  private syncKit(dt: number) {
    const host = this.host!;
    const garden = this.garden!;
    const { hand, back } = host.anchors();
    const key = `${garden.pot}`;
    if (!this.kit || this.kit.key !== key || this.kit.hand !== hand) {
      this.kit?.shovel.removeFromParent();
      this.kit?.pot.removeFromParent();
      this.kit = { key, hand, shovel: buildShovel(host.builder), pot: buildPot(host.builder, garden.pot) };
      hand.add(this.kit.shovel);
      back.add(this.kit.pot);
    }
    // Al hombro mientras se anda; al cavar, la hoja baja al suelo.
    const digging = this.work?.kind === "garden" || this.swing > 0;
    const { rotation } = this.kit.shovel;
    const k = Math.min(1, dt * 16);
    rotation.x += ((digging ? Math.PI : 0.3) - rotation.x) * k;
    rotation.z += ((digging ? 0 : 0.42) - rotation.z) * k;
    this.pop = Math.min(1, this.pop + dt * 2.6);
    this.kit.pot.scale.setScalar(1 + Math.sin(this.pop * Math.PI) * 0.28);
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
    this.updateGarden(dt, time);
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
    this.beds.forEach((bed, i) => {
      if (bed === this.bedKeys[i]) return;
      this.bedKeys[i] = bed;
      this.bedMeshes[i]?.removeFromParent();
      this.bedMeshes[i] = null;
      if (bed === null) return;
      const mesh = new THREE.Group();
      buildShowy(host.builder, mesh, bed);
      mesh.scale.setScalar(1.3);
      mesh.position.set(PLOTS[i].x, 0.18, PLOTS[i].z);
      host.group.add(mesh);
      this.bedMeshes[i] = mesh;
    });
  }

  /** La pala de las tallas, solo mientras se cava. */
  private syncHeld() {
    const { host, work } = this;
    const key = work?.kind === "dig" ? "shovel" : "";
    if (key !== this.heldKey) {
      this.heldKey = key;
      this.held?.removeFromParent();
      this.held = null;
      if (key) {
        const b = host!.builder;
        const g = this.held = new THREE.Group();
        b.cylinder(g, 0, 0.16, 0, 0.03, 0.85, "#e0b878"); b.soft(g, 0, -0.32, 0, 0.24, 0.28, 0.04, "#aab6bf", 0.05); b.soft(g, 0, 0.6, 0, 0.2, 0.05, 0.05, "#d9483b", 0.02);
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
