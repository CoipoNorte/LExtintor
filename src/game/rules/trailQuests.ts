import type { Scene, SceneSpot } from "../furniture/scenes";
import type { Owner } from "./interact";
import * as THREE from "three";
import type { AudioEngine } from "../audio/audio";
import type { Builder } from "../render/builder";
import type { FxLayer } from "../render/fx";
import { STATUES, statueTier } from "../furniture/haloStatues";
import type { LevelDef } from "../world/levelTypes";
import type { ParticlePool } from "../render/particles";
import { beeRoute, bloomSpots, buildBee, buildPot, buildShovel, buildShowy, flowerPoints, GardenQuest, ROUND_POINTS, SHOWY, startBeds } from "./gardenQuest";
import { buildBrush, buildCrate, buildFairy, buildMound, buildMuddy, buildRelic, RELIC, RelicQuest, type Relic } from "./relicQuest";
import { BEE_FOUND, BEE_GO, BEE_SCOLD, BEE_TURN, FAIRY, FAIRY_FOUND, FAIRY_GO, FAIRY_SCOLD, FAIRY_TURN, FLOWER_IN, FLOWER_UP, PLOT_EMPTY, RAIN_LINES, RELIC_DIG } from "../dialogue/trailLines";
import { storeTrail, type TrailSave } from "../save/trailSave";
import { GARDEN_HOST, PLOTS, SMOKE_SPOTS, TOOL_STANDS } from "../world/wildPlaces";

/**
 * Los encargos del sendero que se juegan andando: la arqueología y la clase de
 * jardinería de Flora, y el humo que vigila Encino. Sigue vivo aunque se entre
 * en la carpa: solo se vuelve a montar su parte visible.
 */
export interface QuestHost {
  level: LevelDef; builder: Builder; group: THREE.Group; audio: AudioEngine; fx: FxLayer;
  puffs: ParticlePool; water: ParticlePool; embers: ParticlePool; confetti: ParticlePool;
  player: { x: number; z: number; facing: number };
  say: (name: string, text: string) => void;
  hero: () => string;
  /** Una escena breve en el sitio. */
  scene?: (scene: Scene, at: SceneSpot) => void;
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
  /** Todo limpio: Flora cuenta qué ha salido. */
  relicsDone: () => void;
  /** Cuánto se nubla el sendero, de 0 a 1. */
  gloom: (k: number) => void;
}
export interface QuestOption { id: string; label: string; x: number; z: number; run: () => void; /** De qué mueble es, para juntar sus acciones. */ owner?: Owner }
const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export class TrailQuests {
  garden: GardenQuest | null = null;
  relic: RelicQuest | null = null;
  /** Qué flor hay en cada bancal; lo plantado a medias se conserva entre visitas. */
  beds: Array<number | null>;
  smoke: { x: number; z: number; time: number; phase: "fire" | "rain" | "done" } | null = null;
  private host: QuestHost | null = null;
  private bedMeshes: Array<THREE.Group | null> = [];
  private bedKeys: Array<number | null> = [];
  private bee: ReturnType<typeof buildFairy> | null = null;
  private blooms: Array<{ mesh: THREE.Group; x: number; z: number; time: number; gone: boolean }> = [];
  private parked: THREE.Group | null = null;
  private kit: { key: string; hand: THREE.Object3D; shovel: THREE.Group; pot: THREE.Group } | null = null;
  private pop = 1;
  private swing = 0;
  private rest = 0;
  private work: { verb: "dig" | "plant" | "pull"; time: number; span: number; done: () => void; x: number; z: number; beat: number } | null = null;
  /** Mesa de limpieza: el barro, lo que esconde y el pincel. */
  private bench: { mud: THREE.Group; brush: THREE.Group; prize: THREE.Group | null; relic: Relic | null; time: number } | null = null;
  /** Pieza recién desenterrada, camino de la caja. */
  private lump: { mesh: THREE.Group; x: number; z: number; time: number } | null = null;
  private call = 0;
  private lastSmoke = -1;
  private haze = 0;
  private puff = 0;

  /** Suerte de más al limpiar, por lo aprendido de arqueología. */
  luck = 0;
  constructor(readonly save: TrailSave) { this.beds = startBeds(save.garden); }
  /** Con las patas en la faena, el personaje no anda. */
  /** Flora está limpiando: la cámara se acerca más. */
  get cleaning() { return !!this.bench; }
  get busy() { return !!this.work || !!this.bench || this.smoke?.phase === "rain"; }
  /** El encargo de Flora que está en marcha, sea cual sea. */
  get errand(): GardenQuest | RelicQuest | null { return this.garden ?? this.relic; }
  /** Tiene la pala en la pata: el botón de acción cava en vez de rociar. */
  get armed() { return !!this.host && !!this.errand?.armed; }
  /** Giro del brazo de la pala; null si va a su aire. */
  get arm(): number | null {
    if (!this.armed) return null;
    // Al trabajar manda el gesto de la faena, con las dos patas en la herramienta.
    if (this.work) return null;
    const beat = this.swing > 0 ? (0.45 - this.swing) * 7 : 0;
    return beat ? -1.15 + Math.cos(beat) * 0.75 : -0.55;
  }
  /** Desenterrar es a pala, sacar una mata es de un tirón y plantar se hace con las patas. */
  get doing() { return this.work ? { verb: this.work.verb, time: this.work.time, span: this.work.span } : null; }
  get focus(): { x: number; z: number } | null {
    if (this.smoke?.phase === "rain" && this.host) return { x: (this.smoke.x + this.host.player.x) / 2, z: (this.smoke.z + this.host.player.z) / 2 };
    if (this.bench && this.host) return { x: (GARDEN_HOST.x + this.host.player.x) / 2, z: (GARDEN_HOST.z + this.host.player.z) / 2 };
    return this.work ? { x: this.work.x, z: this.work.z } : null;
  }
  /** Punto que señala la flecha del borde. */
  get beacon(): { x: number; z: number } | null {
    if (!this.host) return null;
    if (this.smoke?.phase === "fire") return this.smoke;
    const { garden, relic } = this;
    if (relic) return relic.phase === "tools" ? TOOL_STANDS[3] : relic.phase === "bloom" ? relic.mounds.find((m) => !m.dug) ?? null : relic.phase === "follow" ? null : GARDEN_HOST;
    if (garden?.phase === "tools") return TOOL_STANDS[1];
    if (garden?.phase === "bloom") return garden.blooms[0] ?? null;
    if (garden?.phase === "carry") return PLOTS.find((_, i) => garden.beds[i] === null) ?? null;
    return garden?.phase === "done" ? GARDEN_HOST : null;
  }

  // ---------------------------------------------------------------- encargos
  /** `ready`: ya lleva la pala de la ronda anterior. */
  startRelics(ready = false) {
    this.garden = null;
    if (ready) this.clearGarden();
    this.relic = new RelicQuest();
    if (ready) this.callBee();
  }
  /** `ready`: ya lleva la pala de la ronda anterior. */
  startGarden(ready = false) {
    this.relic = null;
    if (ready) this.clearGarden();
    this.garden = new GardenQuest(Math.min(3, this.save.garden), this.beds);
    if (ready) this.callBee();
  }
  /** Se deja la pala y se recupera el extintor. */
  stopErrand() {
    if (!this.errand) return;
    this.garden = this.relic = null;
    this.work = null;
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
    const { garden, relic } = this;
    if (relic) {
      if (relic.phase === "tools") return "Toma la pala y la caja de arqueología de los tocones del huerto.";
      if (relic.phase === "follow") return relic.bee.mood === "back" || relic.bee.mood === "scold" ? "Has perdido a la luciérnaga, pero vuelve a por ti." : "¡Hey, look! Sigue a la Luciérnaga Extraña.";
      if (relic.phase === "bloom") return `Cava en los montículos con el botón de acción. Quedan ${relic.left}.`;
      return relic.phase === "carry" ? `Lleva la caja a Flora: ${relic.box} ${relic.box === 1 ? "pieza" : "piezas"} por limpiar.` : "Habla con Flora: ya está todo limpio.";
    }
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
  // ------------------------------------------------------------------ montaje
  attach(host: QuestHost) {
    this.detach();
    this.host = host;
    this.bedMeshes = PLOTS.map(() => null);
    this.bedKeys = PLOTS.map(() => null);
    host.gear(!this.errand?.armed);
  }
  detach() {
    if (this.smoke?.phase === "rain") this.smoke.phase = "done";
    for (const mesh of [...this.bedMeshes]) mesh?.removeFromParent();
    this.bedMeshes = [];
    this.work = null;
    this.haze = 0;
    this.clearGarden();
    if (this.errand?.armed) this.host?.gear(true);
    this.host = null;
  }

  /** Lo que se puede hacer desde donde está el jugador. */
  options(): QuestOption[] {
    const { host } = this;
    if (!host || this.busy) return [];
    const { player } = host;
    const near = (p: { x: number; z: number }, r: number) => Math.hypot(p.x - player.x, p.z - player.z) < r;
    const list: QuestOption[] = [];
    PLOTS.forEach((p, i) => {
      if (!near(p, 1.65)) return;
      const bed = this.beds[i];
      // Con la flor a la espalda, los huecos son para la pala.
      if (this.garden?.phase === "carry") return;
      list.push({ id: `plot-${i}`, label: bed !== null ? "Oler la flor" : "Mirar la tierra", ...p, run: () => {
        host.say(host.hero(), bed !== null ? `${SHOWY[bed].name}. ${SHOWY[bed].smell}` : PLOT_EMPTY);
        host.scene?.(bed !== null ? { thing: "butterfly", move: "orbit", fx: "petals", sound: "chime" } : { thing: "snail", move: "stroll", fx: "dust", sound: "thud" }, { x: p.x, z: p.z, w: 0.9, d: 0.9, h: 0.35, rot: 0 });
      } });
    });
    if (this.relic?.phase === "tools") for (const [i, p] of TOOL_STANDS.slice(1).entries()) if (near(p, 1.15)) list.push({ id: `tool-${i}`, label: "Tomar pala y caja", ...p, run: () => this.takeTools() });
    if (this.garden?.phase === "tools") for (const [i, p] of TOOL_STANDS.slice(0, 2).entries()) if (near(p, 1.15)) list.push({ id: `tool-${i}`, label: "Tomar pala y maceta", ...p, run: () => this.takeTools() });
    return list.sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z)).slice(0, 2);
  }

  // ----------------------------------------------------------------- huerto
  private takeTools() {
    const { host } = this;
    if (!this.errand || !host) return;
    host.audio.sfx("pickup", 0.7);
    host.gear(false);
    this.burst(host.player.x, 0.8, host.player.z, 16);
    this.callBee();
  }
  private callBee() {
    const { host, garden, relic } = this;
    if (!host) return;
    if (relic) {
      relic.lead(host.player, beeRoute(host.level, host.player));
      host.audio.nature("fairy", 1);
      host.say(FAIRY, FAIRY_GO[0]);
      this.call = 5;
    }
    if (!garden) return;
    garden.lead(host.player, beeRoute(host.level, host.player));
    host.audio.nature("buzz", 0.8);
    host.say("Zumba", pick(garden.left === garden.total ? BEE_GO.slice(0, 1) : BEE_GO.slice(1)));
  }
  /** Botón de acción con la pala en la pata. */
  strike() {
    const { host, garden, relic } = this;
    if (!host || !this.armed || this.busy || this.swing > 0) return;
    const site = relic?.job(host.player);
    if (site) { this.begin("dig", site.x, site.z, 1.35, () => this.unearth(site.index)); return; }
    const job = garden?.job(host.player);
    if (!job) {
      this.swing = 0.45;
      host.audio.sfx("rubble", 0.16);
      const [x, z] = [host.player.x + Math.sin(host.player.facing) * 0.6, host.player.z + Math.cos(host.player.facing) * 0.6];
      for (let i = 0; i < 4; i++) host.puffs.spawn(x, 0.1, z, rand(-0.6, 0.6), rand(0.6, 1.3), rand(-0.6, 0.6), 0.4, 0x9b7a56, 0.09, 0.04, 4);
      return;
    }
    this.begin(job.verb === "lift" ? "pull" : "plant", job.x, job.z, 1.2, () => (job.verb === "lift" ? this.lift(job.index) : this.plant(job.index)));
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
  // ------------------------------------------------------------- arqueología
  private unearth(index: number) {
    const host = this.host!;
    const relic = this.relic!;
    const { x, z } = relic.mounds[index];
    const last = relic.dig(index);
    if (this.blooms[index]) this.blooms[index].gone = true;
    this.lump?.mesh.removeFromParent();
    const mesh = new THREE.Group();
    buildMuddy(host.builder, mesh);
    host.group.add(mesh);
    this.lump = { mesh, x, z, time: 0 };
    this.pop = 0;
    host.audio.sfx("rubble", 0.5);
    host.audio.sfx("cheese", 0.5);
    navigator.vibrate?.([14, 30, 14]);
    host.say(host.hero(), last ? "La caja está llena. ¡A ver qué dice Flora!" : pick(RELIC_DIG));
  }
  /** Flora se pone con lo que trae la caja. */
  startCleaning() { if (this.host && this.relic?.phase === "carry") this.nextPiece(); }
  private nextPiece() {
    const host = this.host!;
    const mud = new THREE.Group();
    buildMuddy(host.builder, mud);
    const brush = buildBrush(host.builder);
    host.group.add(mud, brush);
    this.bench = { mud, brush, prize: null, relic: null, time: 0 };
  }
  private clearBench() {
    for (const mesh of [this.bench?.mud, this.bench?.brush, this.bench?.prize]) mesh?.removeFromParent();
    this.bench = null;
  }
  private updateBench(dt: number) {
    const { bench, relic } = this;
    const host = this.host!;
    if (!bench || !relic) return;
    const { player } = host;
    const before = bench.time;
    const t = bench.time += dt;
    // Entre los dos y por encima de las orejas: se ve desde cualquier cámara.
    const [x, z] = [(GARDEN_HOST.x + player.x) / 2, (GARDEN_HOST.z + player.z) / 2];
    player.facing = Math.atan2(GARDEN_HOST.x - player.x, GARDEN_HOST.z - player.z);
    const spin = t * 2.2;
    // El barro cae a escobillazos hasta que se ve lo que hay.
    const dirt = Math.max(0, 1 - t / RELIC.reveal);
    bench.mud.visible = dirt > 0.02;
    bench.mud.position.set(x, 1.4, z);
    bench.mud.rotation.y = spin;
    bench.mud.scale.setScalar(Math.min(1, t / 0.25) * (0.55 + dirt * 0.55));
    const sweep = Math.sin(t * 15);
    bench.brush.visible = t < RELIC.reveal;
    bench.brush.position.set(x + sweep * 0.2, 1.65 + Math.cos(t * 7) * 0.12, z + 0.22);
    bench.brush.rotation.set(0.7, 0, sweep * 0.4);
    if (t < RELIC.reveal && Math.floor(t / 0.21) !== Math.floor(before / 0.21)) {
      host.audio.nature("flutter", 0.22);
      for (let i = 0; i < 7; i++) host.puffs.spawn(x + rand(-0.15, 0.15), 1.6, z + 0.1, rand(-0.9, 0.9), rand(0.2, 1.2), rand(-0.3, 0.9), rand(0.4, 0.7), i % 2 ? 0x7a5a42 : 0x9b7a56, 0.1, 0.03, 5);
    }
    if (!bench.relic && t >= RELIC.reveal) {
      const found = bench.relic = relic.clean(this.save, Math.random, this.luck);
      storeTrail(this.save);
      const prize = bench.prize = new THREE.Group();
      buildRelic(host.builder, prize, found);
      host.group.add(prize);
      host.points(found.points);
      const rare = found.kind !== "scrap";
      this.burst(x, 1.65, z, rare ? 42 : 10);
      host.audio.sfx(rare ? "clear" : "pickup", 0.7);
      if (rare) { host.audio.office("bowl", 0.7); navigator.vibrate?.([20, 40, 20, 40, 40]); }
      host.toast(found.kind === "statue" ? `Estatuilla milenaria: ${found.name} · ${this.save.statues.size} de ${STATUES.length} · +${found.points} puntos`
        : found.kind === "twin" ? `Estatuilla repetida: ${found.name} · +${found.points} puntos` : `${found.name}, para abono: +${found.points} puntos`);
      host.say("Flora", found.line);
    }
    if (bench.prize && bench.relic) {
      const k = t - RELIC.reveal;
      const rare = bench.relic.kind !== "scrap";
      const out = Math.min(1, Math.max(0, (RELIC.clean + (rare ? 0.9 : 0) - t) / 0.25));
      bench.prize.position.set(x, 1.38 + Math.min(0.16, k * 0.5), z);
      bench.prize.rotation.y = spin;
      bench.prize.scale.setScalar(Math.max(0.001, (1 + Math.sin(Math.min(1, k / 0.35) * Math.PI) * 0.3) * 1.25 * out));
      host.fx.glow(x, 1.65, z, rare ? 1.7 : 1, rare ? 0.24 + Math.sin(t * 6) * 0.06 : 0.12);
      if (out === 0) {
        this.clearBench();
        if (relic.phase === "done") host.relicsDone(); else this.nextPiece();
      }
    }
  }
  private updateRelic(dt: number, time: number) {
    const host = this.host!;
    const { relic, lump } = this;
    if (lump) {
      // Salta del suelo a la caja.
      const k = Math.min(1, (lump.time += dt) / 0.75);
      lump.mesh.position.set(lump.x + (host.player.x - lump.x) * k, Math.sin(k * Math.PI) * 1.2 + k * 0.9, lump.z + (host.player.z - lump.z) * k);
      lump.mesh.rotation.y += dt * 9;
      lump.mesh.scale.setScalar(1 - k * 0.6);
      if (k === 1) { lump.mesh.removeFromParent(); this.lump = null; this.pop = 0; host.audio.sfx("thud", 0.4); }
    }
    if (!relic) return;
    if (relic.phase === "follow") {
      const event = relic.fly(dt, host.player);
      if (event === "scold") { host.audio.nature("fairy", 1); navigator.vibrate?.(30); host.say(FAIRY, pick(FAIRY_SCOLD)); }
      else if (event === "turn") { host.audio.nature("fairy", 0.8); host.say(FAIRY, pick(FAIRY_TURN)); this.call = 5; }
      else if (event === "arrive") {
        relic.mounds = bloomSpots(relic.bee, [], host.free).map(({ x, z }) => ({ x, z, dug: false }));
        host.audio.nature("fairy", 1);
        host.say(FAIRY, pick(FAIRY_FOUND));
      } else if ((this.call -= dt) < 0) { this.call = 6; host.audio.nature("fairy", 0.6); }
    }
    this.showBee(time);
    if (relic.phase === "bloom" && !this.blooms.length) this.blooms = relic.mounds.map(({ x, z, dug }, i) => {
      const mesh = new THREE.Group();
      buildMound(host.builder, mesh);
      mesh.position.set(x, 0, z);
      host.group.add(mesh);
      return { mesh, x, z, time: -i * 0.28, gone: dug };
    });
    for (const mound of this.blooms) {
      const old = mound.time;
      mound.time += dt;
      if (old < 0 && mound.time >= 0) host.audio.sfx("rubble", 0.25);
      const k = Math.min(1, Math.max(0.001, mound.time / 0.4));
      const flat = mound.gone ? 0.3 : 1;
      mound.mesh.scale.set(k, mound.mesh.scale.y + (k * flat - mound.mesh.scale.y) * Math.min(1, dt * 9), k);
      if (!mound.gone) host.fx.glow(mound.x, 0.25, mound.z, 1.7 * k, 0.26 + Math.sin(time * 4 + mound.x) * 0.1, true);
    }
    this.updateBench(dt);
  }
  private burst(x: number, y: number, z: number, count: number) {
    for (let k = 0; k < count; k++) this.host!.confetti.spawn(x + rand(-0.4, 0.4), y, z + rand(-0.4, 0.4), rand(-1, 1), rand(1.2, 2.8), rand(-1, 1), rand(0.7, 1.3), pick([0xf4a6b8, 0xfff3ea, 0xf7cf6b, 0x8fd694, 0xb6c0ff]), 0.08, 0.04, 1.4);
  }
  private clearGarden() {
    for (const mesh of [this.bee?.bee, this.parked, this.kit?.shovel, this.kit?.pot, this.lump?.mesh, ...this.blooms.map((b) => b.mesh)]) mesh?.removeFromParent();
    this.clearBench();
    this.bee = this.parked = this.kit = this.lump = null;
    this.blooms = [];
    this.swing = 0;
  }

  private updateGarden(dt: number, time: number) {
    const host = this.host!;
    const { garden } = this;
    if (!this.armed) return;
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
    if (!garden) { this.updateRelic(dt, time); return; }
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
    const garden = this.errand!;
    const fairy = !!this.relic;
    if (!this.bee) { this.bee = fairy ? buildFairy() : buildBee(host.builder); host.group.add(this.bee.bee); this.bee.bee.position.set(garden.bee.x, 1.2, garden.bee.z); }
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
      // Mientras Flora limpia, se aparta para no taparlo.
      const wide = this.bench ? 1.9 : 0.95;
      x = player.x + Math.cos(time * 1.3) * wide; z = player.z + Math.sin(time * 1.3) * wide; y += this.bench ? 1 : 0.35; turn = -time * 1.3;
    }
    const k = 0.2;
    bee.position.set(bee.position.x + (x - bee.position.x) * k, bee.position.y + (y - bee.position.y) * k, bee.position.z + (z - bee.position.z) * k);
    b.x = garden.phase === "follow" && garden.route.length ? b.x : bee.position.x;
    b.z = garden.phase === "follow" && garden.route.length ? b.z : bee.position.z;
    bee.rotation.set(0.12, turn, Math.sin(time * 5) * 0.1, "YXZ");
    wings.forEach((wing, i) => { wing.rotation.z = (i ? 1 : -1) * (0.35 + Math.sin(time * 55) * 0.6); });
    host.fx.glow(bee.position.x, bee.position.y, bee.position.z, 1.15, fairy ? 0.1 : 0.4);
    host.fx.glow(bee.position.x, 0.06, bee.position.z, 0.8, 0.22, true);
    if (Math.random() < (fairy ? 0.4 : 0.22)) host.confetti.spawn(bee.position.x, bee.position.y - 0.1, bee.position.z, rand(-0.15, 0.15), rand(-0.1, 0.2), rand(-0.15, 0.15), 1.1, fairy ? 0xbdeeff : 0xffe27a, 0.07, 0.02, 0.25);
  }

  /** Pala en la pata izquierda y maceta a la espalda, sobre el personaje que toque. */
  private syncKit(dt: number) {
    const host = this.host!;
    const { garden, relic } = this;
    const { hand, back } = host.anchors();
    const key = relic ? `box${relic.box}` : `${garden!.pot}`;
    if (!this.kit || this.kit.key !== key || this.kit.hand !== hand) {
      this.kit?.shovel.removeFromParent();
      this.kit?.pot.removeFromParent();
      this.kit = { key, hand, shovel: buildShovel(host.builder), pot: relic ? buildCrate(host.builder, relic.box) : buildPot(host.builder, garden!.pot) };
      hand.add(this.kit.shovel);
      back.add(this.kit.pot);
    }
    // Al hombro mientras se anda; al cavar, la hoja baja al suelo.
    const digging = this.swing > 0;
    this.kit.shovel.visible = !this.work;
    const { rotation } = this.kit.shovel;
    const k = Math.min(1, dt * 16);
    rotation.x += ((digging ? Math.PI : 0.3) - rotation.x) * k;
    rotation.z += ((digging ? 0 : 0.42) - rotation.z) * k;
    this.pop = Math.min(1, this.pop + dt * 2.6);
    this.kit.pot.scale.setScalar(1 + Math.sin(this.pop * Math.PI) * 0.28);
  }

  // ------------------------------------------------------------------ cavar
  private begin(verb: "dig" | "plant" | "pull", x: number, z: number, span: number, done: () => void) {
    const { player } = this.host!;
    player.facing = Math.atan2(x - player.x, z - player.z);
    this.work = { verb, time: 0, span, done, x, z, beat: 0 };
  }

  // ------------------------------------------------------------------- bucle
  update(dt: number, time: number) {
    const { host } = this;
    if (!host) return;
    this.syncBeds();
    this.updateGarden(dt, time);
    const { work } = this;
    if (work) {
      work.time += dt;
      if (Math.floor(work.time / 0.32) !== work.beat) { work.beat = Math.floor(work.time / 0.32); this.workBeat(work); }
      if (work.time >= work.span) { this.work = null; work.done(); }
    }
    this.updateSmoke(dt, time);
  }

  private workBeat(work: NonNullable<TrailQuests["work"]>) {
    const host = this.host!;
    host.audio.sfx("rubble", 0.24);
    for (let i = 0; i < 6; i++) host.puffs.spawn(work.x + rand(-0.2, 0.2), 0.2, work.z + rand(-0.2, 0.2), rand(-0.9, 0.9), rand(1, 2.2), rand(-0.9, 0.9), rand(0.4, 0.8), i % 2 ? 0x7a5a42 : 0x9b7a56, 0.13, 0.05, 4);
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
