import * as THREE from "three";
import type { FurnitureDef } from "../world/levelTypes";
import type { LoungePose } from "../sites/siteLife";
import type { Sitter } from "../sites/sitters";
import type { SnackId } from "../actors/snack";
import type { VehicleKind } from "../sites/vehicles";
import type { Verb } from "../actors/actions";
import { ActionPlayer, MOVES, verbOf } from "../actors/actions";
import { KitchenService, SEATS, TABLES } from "../sites/kitchenService";
import { MENUS } from "../sites/vendors";
import { Meal, SNACKS } from "../actors/snack";
import { VEHICLES } from "../sites/vehicles";
import { audio } from "../audio/audio";
import { blocksPoint, clearLine } from "../world/geometry";
import { buildFurniture } from "../furniture/furniture";
import { coinsText } from "../actors/wardrobe";
import { findPerches, perchAt } from "../world/perch";
import { heroInfo } from "../actors/hero";
import { isFree, isSeated } from "../actors/seating";
import { RESTS, SEAT_RISE, rand } from "./constants";
import type { GameNpc, PromptOption } from "./types";
import { System } from "./system";

/** Sentarse, comer, ser atendido y los gestos con las manos. */
export class SeatsAndMeals extends System {
  /** Descanso en marcha: se corta al moverse o si hay trabajo. */
  // ------------------------------------------------ comer y ser atendido
  /** Lo que se está comiendo: se ve en las patas y pierde un trozo por bocado. */
  /** Quien está en su asiento: ni pasea ni se da la vuelta. */
  seatNpc({ name, job, look, lines, x, z, y, facing }: Sitter) {
    const npc = this.g.people.makeNpc({ id: `seat-${name}`, roomId: 0, x, z }, undefined, { role: "paseante", name, homeX: x, homeZ: z, homeRadius: 0 }, look);
    Object.assign(npc, { job, lines, y, facing, seat: facing });
    this.g.npcs.push(npc);
  }
  /** El servicio del restaurante: cocina, pase, sala y mesas. */
  service: KitchenService | null = null;
  openKitchen() {
    TABLES.forEach(({ name, job, look, lines }, i) => this.seatNpc({ name, job, look, lines, ...SEATS[i] }));
    this.service = new KitchenService({
      group: this.g.levelGroup, builder: this.g.builder, find: (name) => this.g.npcs.find((n) => n.name === name),
      path: (from, to) => this.g.nav?.path(from, to) ?? null,
      say: (name, text) => { const npc = this.g.npcs.find((n) => n.name === name); if (npc && Math.hypot(npc.x - this.g.player.x, npc.z - this.g.player.z) < 8) this.g.people.murmur(npc, text); },
      sound: (name, x, z) => { const near = this.g.hearing(x, z, 8); if (near > 0.05) { if (name === "bell") audio.office("bowl", near * 0.5); else audio.sfx(name, near * 0.35); } },
      steam: (x, y, z) => this.g.puffs.spawn(x + rand(-0.06, 0.06), y, z + rand(-0.06, 0.06), rand(-0.05, 0.05), 0.4, rand(-0.05, 0.05), 1, 0xffffff, 0.07, 0.24, 0.35),
    });
  }
  get kitchenCalm() { return this.g.fires.length === 0 && !this.g.scenarioWaveActive && !this.g.scenarioTimedOut; }
  meal: Meal | null = null;
  mealFocus = 0;
  /** Quien sirve, mientras trabaja y mientras espera la opinión. */
  server: { npc: GameNpc; age: number; act: "work" | "cheer" | "talk" } | null = null;
  startMeal(id: SnackId, options: { from?: { x: number; y: number; z: number }; quick?: boolean; after?: () => void } = {}) {
    this.meal?.dispose();
    this.meal = new Meal(this.g.rig, id, { ...options, shadows: !this.g.mobile });
    if (this.meal.quick) return;
    this.g.rig.gear(false);
    // De frente a la cámara, un poco de lado: comer de espaldas no se ve.
    if (!this.g.camera3d.chasing && !this.seated) this.g.player.facing = Math.atan2(this.g.cameraDir.x, this.g.cameraDir.z) + 0.28;
  }
  private endMeal(done: boolean) {
    const { meal } = this;
    if (!meal) return;
    this.meal = null;
    if (!meal.quick) this.g.rig.gear(!this.g.quests.armed);
    meal.dispose(done);
    if (!done) this.server = null;
  }
  updateMeal(dt: number) {
    if (this.server && (this.server.age += dt) > 14) this.server = null;
    const { meal } = this;
    if (!meal) return;
    if (!meal.quick && this.lounge?.pose !== "eat") { this.endMeal(false); return; }
    const beat = meal.update(dt), at = meal.where(this.g.tmpV);
    if (beat === "bite") {
      audio.sfx("eat", meal.quick ? 0.3 : 0.6);
      if (!meal.drink) for (let i = 0; i < (meal.quick ? 3 : 7); i++) this.g.confetti.spawn(at.x + rand(-0.08, 0.08), at.y, at.z + rand(-0.08, 0.08), rand(-0.7, 0.7), rand(0.3, 1.2), rand(-0.7, 0.7), rand(0.35, 0.6), meal.crumb, 0.055, 0.02, 1);
    }
    if (meal.hot && !meal.quick && Math.random() < dt * 5) this.g.puffs.spawn(at.x + rand(-0.05, 0.05), at.y + 0.14, at.z, rand(-0.05, 0.05), 0.35, rand(-0.05, 0.05), 0.9, 0xffffff, 0.05, 0.2, 0.35);
    if (beat === "joy" && this.server) this.server.act = "cheer";
    if (beat === "end") { this.endMeal(true); if (this.lounge?.pose === "eat") { if (this.lounge.seat === null) this.endLounge(); else this.lounge.pose = "sit"; } }
  }
  /** Quien atiende un mostrador, si está a su lado. */
  attendantOf(f: { x: number; z: number; w: number; d: number }): GameNpc | null {
    let best: GameNpc | null = null, near = 2.9;
    for (const npc of this.g.npcs) {
      if (npc.role !== "paseante" || npc === this.g.company.buddy || npc.state === "panic") continue;
      const gap = Math.hypot(Math.max(0, Math.abs(npc.x - f.x) - f.w / 2), Math.max(0, Math.abs(npc.z - f.z) - f.d / 2)) - (MENUS[npc.name] ? 0.8 : 0);
      if (gap < near && npc.id.startsWith("site-")) { near = gap; best = npc; }
    }
    return best;
  }
  menuOptions(name: string) {
    return (MENUS[name]?.dishes ?? []).map((dish, i) => ({ id: `eat:${i}`, label: `${dish.label} · ${coinsText(dish.price)}` }));
  }
  serve(npc: GameNpc, index: number) {
    const menu = MENUS[npc.name], dish = menu?.dishes[index];
    if (!dish) return;
    this.g.talk.closeScenarioDialogue();
    const treat = !this.g.coins.spend(dish.price);
    this.server = { npc, age: 0, act: "work" };
    this.g.camp?.comment(npc.name, treat ? `Hoy invita la casa. ${dish.serve}` : dish.serve);
    audio.sfx("pickup");
    this.siteLounge("eat", { kind: "", x: npc.x, z: npc.z, w: 1, d: 1, rot: 0 });
    this.startMeal(dish.food, { from: { x: npc.x, y: 0.85, z: npc.z }, after: () => {
      this.g.camp?.comment(heroInfo(this.g.heroId).name, dish.taste);
      this.g.scenarioPoints += 5; this.g.saves.saveScenarioProgress();
      this.g.marks.emitPopup("+5", this.g.player.x, 1.6, this.g.player.z, SNACKS[dish.food].name, "score");
      const bye = this.g.chats.nextLine(`bye-${npc.name}`, [...menu.bye]);
      window.setTimeout(() => { if (!this.g.disposed && !this.g.talk.scenarioDialogue && this.g.npcs.includes(npc)) this.g.camp?.comment(npc.name, bye); }, 3600);
    } });
    this.g.report.emitHud();
  }

  // ------------------------------------------------ gestos
  /** Gesto breve al usar cualquier cosa: agacharse, abrir, mirar o saludar. */
  gesture: { verb: Verb; time: number; span: number } | null = null;
  actor: ActionPlayer | null = null;
  /** Lo que ocurrirá cuando la pata llegue: la puerta se abre al empujarla, no antes. */
  winding: { left: number; run: () => void; target: { x: number; z: number } } | null = null;
  makeGesture(verb: Verb) { this.gesture = { verb, time: 0, span: MOVES[verb].span }; }
  /** Hace el gesto y, a mitad de camino, lo que tocaba. */
  actThen(label: string, target: { x: number; z: number }, run: () => void, own?: Verb) {
    const verb = own ?? verbOf(label);
    this.makeGesture(verb);
    const { player } = this.g;
    if (Math.hypot(target.x - player.x, target.z - player.z) > 0.15) player.facing = Math.atan2(target.x - player.x, target.z - player.z);
    this.winding = { left: MOVES[verb].hit * MOVES[verb].span, run, target };
  }
  updateWinding(dt: number) {
    const { winding } = this;
    if (!winding) return;
    this.g.player.vx = this.g.player.vz = 0;
    // Imán: medio paso hasta quedar a la distancia justa de la mano, si hay sitio.
    const { player } = this.g, [dx, dz] = [winding.target.x - player.x, winding.target.z - player.z], gap = Math.hypot(dx, dz), pull = Math.min(gap - 0.62, dt * 1.6);
    if (gap < 1.7 && pull > 0.002) { const x = player.x + dx / gap * pull, z = player.z + dz / gap * pull; if (!blocksPoint(this.g.getActiveColliders(), x, z, 0.3)) { player.x = x; player.z = z; } }
    if ((winding.left -= dt) > 0) return;
    this.winding = null;
    // El instante del contacto se nota: un destello donde llega la pata.
    for (let i = 0; i < 3; i++) this.workFx("spark", player.x, player.z, player.facing);
    winding.run();
    this.g.report.emitHud();
  }
  poseGesture(dt: number, t: number) {
    const { gesture } = this, { rig } = this.g;
    const work = this.g.cares.care?.doing ?? this.g.missions.trek?.doing ?? this.g.quests.doing ?? this.g.larder.doing ?? null, busy = this.g.spraying || !!this.meal && !this.meal.quick || !!this.lounge || !!this.g.motion.leap || !!work;
    // Con un mueble, la acción dura lo que dure el rato; suelta, lo que pide el gesto.
    const long = this.g.office?.doing ?? null;
    if (gesture && ((gesture.time += dt) >= gesture.span || busy)) this.gesture = null;
    const now = work ?? this.gesture ?? (busy ? null : long);
    if (!now) { this.actor?.rest(); return; }
    this.actor ??= new ActionPlayer(this.g.builder);
    const effect = this.actor.pose(rig, now.verb, now.time, now.span, t, dt);
    if (effect) this.workFx(effect, this.g.player.x, this.g.player.z, this.g.player.facing, this.actor.pouring ? this.actor.spout : undefined);
  }
  /** Lo que suelta una faena: gotas, vapor, polvo o un destello. */
  workFx(effect: "dust" | "drops" | "spark" | "steam" | "leaf", x: number, z: number, facing: number, spout?: THREE.Vector3) {
    const [ax, az] = [x + Math.sin(facing) * 0.45, z + Math.cos(facing) * 0.45], y = this.g.floorAt(x, z);
    if (effect === "drops" && spout) {
      // Un hilo que cae desde la boca. Cada gota nace ya avanzada en su caída: así se ve entero aunque el equipo dibuje pocas imágenes.
      const [fx, fz] = [Math.sin(facing) * 0.6, Math.cos(facing) * 0.6], floor = this.g.floorAt(x, z) + 0.04;
      for (let i = 0; i < 8; i++) {
        const age = i * 0.045 + rand(0, 0.03), y = spout.y - 0.35 * age - 3 * age * age;
        if (y < floor) break;
        this.g.water.spawn(spout.x + fx * age + rand(-0.02, 0.02), y, spout.z + fz * age + rand(-0.02, 0.02), fx, -0.35 - 6 * age, fz, 0.16, 0xc4ecfa, 0.05, 0.035, 6);
      }
    } else if (effect === "drops") this.g.water.spawn(ax + rand(-0.06, 0.06), y + 0.6, az + rand(-0.06, 0.06), Math.sin(facing) * 0.3, -0.4, Math.cos(facing) * 0.3, 0.6, 0xaee4f5, 0.06, 0.05, 1);
    else if (effect === "steam") this.g.puffs.spawn(ax, y + 0.75, az, rand(-0.06, 0.06), 0.4, rand(-0.06, 0.06), 0.9, 0xffffff, 0.06, 0.18, 0.4);
    else if (effect === "dust") for (let i = 0; i < 3; i++) this.g.puffs.spawn(ax + rand(-0.14, 0.14), y + 0.08, az + rand(-0.14, 0.14), rand(-0.4, 0.4), rand(0.2, 0.6), rand(-0.4, 0.4), 0.55, 0xcbb89e, 0.07, 0.22, 0.45);
    else this.g.confetti.spawn(ax + rand(-0.12, 0.12), y + 0.7, az + rand(-0.12, 0.12), rand(-0.2, 0.2), rand(0.3, 0.7), rand(-0.2, 0.2), 0.5, 0xffe9a8, 0.05, 0.02, 0.4);
  }

  lounge: { /** Lo sostiene una escena: no se levanta al moverse. */ held?: boolean; pose: LoungePose; time: number; /** Altura del asiento, si de verdad se sentó. */ seat: number | null; x: number; back: { x: number; z: number }; tally: Map<string, number>; seen: Set<object> } | null = null;
  updateLounge(dt: number) {
    const { lounge } = this, { player } = this.g;
    if (!lounge) return;
    lounge.time += dt;
    if (lounge.held) { player.vx = player.vz = 0; if (this.g.talk.scenarioDialogue) return; lounge.held = false; }
    const { x, y } = this.g.motion.readInput();
    // Ni con un incendio se salta desde lo alto: la noria baja a toda prisa.
    if (this.g.roads.ride) { player.vx = player.vz = 0; if (this.mustRise || Math.hypot(x, y) > 0.25 && lounge.time > 0.8) this.g.roads.leaveLounge(); return; }
    if (Math.hypot(x, y) > 0.25 && lounge.time > 0.35 || this.mustRise || lounge.seat === null && (!!this.g.talk.scenarioDialogue || lounge.time > ({ eat: 12, stretch: 7, sit: 60, watch: 180, ride: Infinity })[lounge.pose])) { this.endLounge(); return; }
    player.vx = player.vz = 0;
    // Quien comió sentado sigue sentado al terminar.
    if (lounge.pose === "eat" && !this.meal) { if (lounge.seat === null) this.endLounge(); else lounge.pose = "sit"; return; }
    if (lounge.pose !== "watch") return;
    for (const o of this.g.roads.traffic?.vehicles ?? []) {
      if (lounge.seen.has(o) || Math.abs(o.x - lounge.x) > 0.8) continue;
      lounge.seen.add(o);
      lounge.tally.set(o.kind, (lounge.tally.get(o.kind) ?? 0) + 1);
      this.g.marks.emitPopup(`${lounge.seen.size}`, o.x, 2.4, o.z, `Pasa ${VEHICLES[o.kind].name}`, "score");
    }
  }
  /** Saltito entre el suelo y el asiento: el sitio cambia ya y el cuerpo llega en un instante. */
  hopping: { x: number; y: number; z: number; t: number } | null = null;
  hopTo(x: number, z: number, rise: number) {
    const { player } = this.g, far = Math.hypot(player.x - x, player.z - z);
    this.hopping = far + Math.abs(rise) > 0.02 && far < 3 ? { x: player.x - x, y: -rise, z: player.z - z, t: 0 } : null;
    player.x = x; player.z = z;
  }
  /** Los demás, para no sentarse, bajar ni pararse encima de nadie. */
  folkAround(except: GameNpc | null = null) { return this.g.npcs.filter((n) => n !== except); }
  /** Sentado de verdad en cualquiera de los tres sistemas: mapas, oficina o campamento. */
  get seated() { return (this.lounge?.seat ?? null) !== null || !!this.g.office?.seated || !!this.g.camp?.seated; }
  /** Hay algo que no se puede hacer sentado. */
  get mustRise() { return !!this.g.duel || !!this.g.photos.snap || !!this.g.scenarioId && (this.g.scenarioWaveActive || this.g.fires.length > 0); }
  /** Con quién se puede charlar sin moverse del asiento: antes quien comparte mesa que quien pasa. */
  neighbour(): GameNpc | null {
    if (this.g.scenarioId && (this.g.scenarioWaveActive || this.g.scenarioTimedOut) || this.g.duel || this.g.fires.length) return null;
    const { player } = this.g;
    let best: GameNpc | null = null, near = 2.3;
    for (const npc of this.g.npcs) {
      if (!this.g.scenarioId && npc.state !== "safe") continue;
      const gap = Math.hypot(npc.x - player.x, npc.z - player.z), score = gap - (isSeated(npc) ? 0.5 : 0);
      if (gap > 2.3 || score >= near || !clearLine(this.g.level.walls, player.x, player.z, npc.x, npc.z)) continue;
      near = score; best = npc;
    }
    return best;
  }
  /** Lo que se puede hacer sin dejar el asiento: hablar con quien está al lado o levantarse. */
  restingChoices(rise: () => void): PromptOption[] {
    const { player } = this.g, npc = this.g.roads.ride ? null : this.neighbour(), sitting = this.seated, label = this.g.roads.ride ? "Bajarse" : sitting ? "Levantarse" : "Dejarlo";
    return [
      ...(npc ? [{ id: npc.id, kind: "talk" as const, label: npc.name, name: npc.name.replace(/^Conejo /, ""), target: npc, npc, run: () => { if (!sitting) rise(); this.g.chats.talkTo(npc); } }] : []),
      { id: "rise", kind: "office", label, name: label, target: { x: player.x, z: player.z }, run: rise },
    ];
  }
  /** Falso si no queda sitio. */
  siteLounge(pose: LoungePose, f: { kind: string; x: number; z: number; w: number; d: number; rot: number }): boolean {
    const { player } = this.g;
    // A la mesa se come sin levantarse.
    if (pose === "eat" && this.lounge && this.lounge.seat !== null) { Object.assign(this.lounge, { pose, time: 0 }); return true; }
    if (this.lounge) this.endLounge();
    if (this.g.office?.playing) this.g.office.stop();
    if (this.g.camp?.active) this.g.camp.finish();
    if (pose === "ride") return this.g.roads.board(f);
    // Sentarse es donde el mueble tenga una tabla para ello, a su altura y mirando hacia su lado. Lo demás se mira de pie.
    const rests = pose === "sit" || pose === "watch" && RESTS.has(f.kind);
    let spot: { x: number; y: number; z: number; facing: number } | null = null;
    if (rests) {
      const model = new THREE.Group();
      buildFurniture(this.g.builder, model, { ...(f as FurnitureDef), x: 0, z: 0, rot: 0, elevation: 0 }, this.g.level.seed);
      const bodies = this.folkAround(), { kind, w, d } = f;
      const free = findPerches(model, kind, w, d, (p) => isFree(perchAt({ ...p, y: 0, facing: 0 }, f), bodies));
      if (!free.length && findPerches(model, kind, w, d).length) { this.g.callbacks.onToast("No queda sitio: está ocupado.", "info"); return false; }
      spot = free.map((p) => perchAt(p, f)).sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0] ?? null;
    }
    this.lounge = { pose, time: 0, seat: spot && spot.y + SEAT_RISE, back: { x: player.x, z: player.z }, tally: new Map(), seen: new Set(this.g.roads.traffic?.vehicles.filter((o) => Math.abs(o.x - f.x) < 1.5)), x: f.x };
    const front = f.d / 2 + 0.35;
    if (spot) { this.hopTo(spot.x, spot.z, spot.y + SEAT_RISE); player.facing = spot.facing; }
    else {
      const at = { x: f.x + Math.sin(f.rot) * front, z: f.z + Math.cos(f.rot) * front };
      if (pose === "stretch" && Math.max(f.w, f.d) < 3 && isFree(at, this.folkAround()) && !this.g.blocked(at.x, at.z, 0.26)) { this.hopTo(at.x, at.z, 0); player.facing = f.rot; }
      else player.facing = Math.atan2(f.x - player.x, f.z - player.z);
    }
    player.vx = player.vz = 0;
    return true;
  }
  endLounge() {
    const { lounge } = this, { ride } = this.g.roads;
    if (!lounge) return;
    this.lounge = null;
    if (ride) {
      this.g.roads.ride = null; ride.end();
      // El carrusel deja en otro lado del que se subió: se baja hacia fuera, donde haya hueco.
      const mid = ride.group.getWorldPosition(new THREE.Vector3()), { player } = this.g, out = Math.atan2(player.x - mid.x, player.z - mid.z);
      if (!ride.tall) for (let i = 0; i < 16; i++) {
        const a = out + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, at = { x: mid.x + Math.sin(a) * 2.15, z: mid.z + Math.cos(a) * 2.15 };
        if (!this.g.blocked(at.x, at.z, 0.3) && isFree(at, this.folkAround())) { lounge.back = at; break; }
      }
    }
    // Se baja donde se subió; si alguien se puso ahí, al hueco de al lado.
    const bodies = this.folkAround();
    let { back } = lounge;
    if (!isFree(back, bodies)) for (let i = 0; i < 16; i++) {
      const a = (i % 8) * Math.PI / 4, reach = i < 8 ? 0.6 : 0.95, at = { x: back.x + Math.sin(a) * reach, z: back.z + Math.cos(a) * reach };
      if (!this.g.blocked(at.x, at.z, 0.3) && isFree(at, bodies) && clearLine(this.g.level.walls, back.x, back.z, at.x, at.z)) { back = at; break; }
    }
    this.hopTo(back.x, back.z, -(lounge.seat ?? 0));
    const total = [...lounge.tally.values()].reduce((a, b) => a + b, 0);
    if (total) this.g.callbacks.onToast(`Viste pasar ${total} ${total === 1 ? "vehículo" : "vehículos"}. Más visto: ${VEHICLES[[...lounge.tally].sort((a, b) => b[1] - a[1])[0][0] as VehicleKind].name}.`, "good");
  }
}
