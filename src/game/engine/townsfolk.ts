import { makeCoin, makePanicSign } from "../render/tokenSprites";
import { keeperIn } from "../sites/quietKeepers";
import { trialLevel } from "../sites/trialRoom";
import * as THREE from "three";
import type { Errand } from "../actors/habits";
import type { LandFolk } from "../world/campLands";
import type { RabbitCostume } from "../actors/npc";
import type { RabbitLook } from "../actors/rabbitCast";
import type { ScenarioDef, ScenarioRabbitRole } from "../world/scenarios";
import type { WildFolk } from "../world/wildPlaces";
import { ANCIENT_FOLK, TRAIL_FOLK } from "../dialogue/natureLines";
import { ANCIENT_SPOTS, GARDEN_HOST, TRAIL_SPOTS } from "../world/wildPlaces";
import { Acting, EMOTES } from "../actors/expression";
import { BEACH_CREW, SPILL_LINES } from "../sites/spill";
import { CABIN_HOST } from "../world/cabinLevel";
import { CAMPER_CAST, COSPLAY_LOOKS, FLORA_LOOK, FOX_LOOKS, LAND_LOOKS, OFFICE_CAST, WILD_LOOKS, pickCast } from "../actors/rabbitCast";
import { CAREFREE_LIKES } from "../tower/towerCrowd";
import { Ending } from "../sites/ending";
import { FLORA_HOST } from "../world/tentLevel";
import { FRIENDS, HAUNTS, Habit, SMALL_TALK, plainName } from "../actors/habits";
import { FUTURE_CAST } from "../actors/futureCast";
import { HOME_GUEST_SPOT, homeGuest } from "../world/homeLevel";
import { HOME_MAIN, home } from "../rules/home";
import { KidRange } from "../actors/campKids";
import { LAND_LINES } from "../dialogue/landLines";
import { LAND_SPOTS } from "../world/campLands";
import { LODGE_FOLK } from "../world/lodgeLevel";
import { MENUS } from "../sites/vendors";
import { OFFICE_MORE } from "../dialogue/moreLines";
import { RESCUE_RANGE } from "../rules/balance";
import { calmReach } from "../rules/trades";
import { SNACK_AT } from "../actors/snack";
import { STAIRS_LAYOUT, findPath, levelColliders } from "../world/levelShape";
import { SiteLife } from "../sites/siteLife";
import { Trade, tradeOf } from "../actors/trades";
import { animateRabbit, createRabbit } from "../actors/npc";
import { audio } from "../audio/audio";
import { buzz } from "../input/pad";
import { chilean } from "../dialogue/chilean";
import { eraOf } from "../tower/tower";
import { floorCast } from "../tower/towerCast";
import { getScenario } from "../world/scenarios";
import { gripPull } from "../actors/gestures";
import { isHome } from "../sites/homes";
import { isUpper } from "../sites/upstairs";
import { moreLines } from "../sites/lessons";
import { officeActors } from "../render/menuScene";
import { sittersOf } from "../sites/sitters";
import { tokensOf } from "../rules/tokens";
import { CAMPERS, CAMPER_TRAITS, GRAVITY, LOLA_HAUNTS, SITE_OFFERS, WATER_SPOT, dampSimple, rand } from "./constants";
import type { GameNpc } from "./types";
import { System } from "./system";

/** Vecinos: aparecen, pasean, trabajan y conversan entre ellos. */
export class Townsfolk extends System {
  spawnNpcs() {
    const def = this.g.scenarioId ? getScenario(this.g.scenarioId) : undefined;
    if (def && this.g.level.lodge !== undefined) {
      for (const folk of LODGE_FOLK[this.g.level.lodge] ?? []) this.spawnLander({ ...folk, radius: 0 });
      const guest = this.g.level.lodge === HOME_MAIN && home.fixed ? homeGuest(Date.now() / 60000) : null;
      const seat = guest && this.g.nav?.nearestFree(HOME_GUEST_SPOT.x, HOME_GUEST_SPOT.z);
      if (guest && seat) {
        this.spawnLander({ ...guest, ...seat, radius: 0 });
        this.g.npcs[this.g.npcs.length - 1].lines = guest.lines;
      }
      return;
    }
    if (def && this.g.place === "tent") {
      if (this.g.level.furniture.some((f) => f.kind === "altar") && !this.g.quests.errand) this.spawnFlora(FLORA_HOST.x, FLORA_HOST.z);
      return;
    }
    if (def && this.g.place === "ancient") {
      this.spawnWalkers(ANCIENT_FOLK, ANCIENT_SPOTS);
      if (this.g.mate) this.g.company.spawnHelper(this.g.mate, this.g.player.x + 1.1, this.g.player.z + 0.4);
      return;
    }
    if (def && this.g.place === "cabin") {
      const anya = this.makeNpc({ id: "cabin-anya", roomId: 0, ...CABIN_HOST }, "campero", {
        role: "lider", name: "Anya", homeX: CABIN_HOST.x, homeZ: CABIN_HOST.z, homeRadius: 0.35,
      }, FOX_LOOKS.anya);
      anya.job = "Líder Campista";
      this.g.npcs.push(anya);
      return;
    }
    const site = this.g.siteDef;
    if (def && site) {
      // En la Sala de pruebas no entra nadie más que quien la rinde: el resto mira.
      const trial = trialLevel(this.g.level.wing) > 0;
      if (!trial) this.spawnCrew(def);
      const keeper = this.g.nav ? keeperIn(this.g.level, this.g.nav) : null;
      for (const { name, job, x, z, look, lines, roams } of [...site.folk, ...(site.out?.folk ?? []), ...(keeper ? [keeper] : [])].filter((f) => !this.g.cares.shut || BEACH_CREW.includes(f.name))) {
        const npc = this.makeNpc({ id: `site-${name}`, roomId: 0, x, z }, undefined, { role: "paseante", name, homeX: x, homeZ: z, homeRadius: 0.4 }, look);
        npc.job = job;
        npc.lines = this.g.cares.spilled && SPILL_LINES[name] ? [...SPILL_LINES[name]] : lines;
        npc.roams = this.g.cares.shut ? false : roams;
        npc.facing = Math.PI * 0.25;
        this.g.npcs.push(npc);
      }
      if (this.g.cares.shut) return;
      if (!this.g.level.wing) this.g.missions.spawnBrigade();
      if (this.g.level.wing === "cocina") this.g.seats.openKitchen();
      else if (!trial && this.g.level.wing && !isHome(this.g.level.wing) && !isUpper(this.g.level.wing)) for (const who of sittersOf(this.g.level, this.g.level.seed & 63)) this.g.seats.seatNpc(who);
      const spots = this.g.level.npcSpots;
      const count = Math.min(this.g.level.wing ? 9 : def.maxRabbits, site.visitors.length);
      for (let i = 0; i < count; i++) this.g.npcs.push(this.makeVisitor(spots[Math.floor((i * spots.length) / count)], i));
      return;
    }
    if (def) {
      this.g.company.spawnHelper("fox", -1.6, 3.4);
      this.g.company.spawnHelper("lola", LOLA_HAUNTS[0].x, LOLA_HAUNTS[0].z);
      if (this.g.mate === "anya") this.g.company.spawnHelper("anya", 1.4, 4.6);
      for (const folk of LAND_SPOTS) this.spawnLander(folk);
      this.g.missions.spawnBrigade();
      if (this.g.level.meadow) {
        this.spawnWalkers(TRAIL_FOLK, TRAIL_SPOTS);
        if (this.g.quests.errand) this.spawnFlora(GARDEN_HOST.x, GARDEN_HOST.z);
      }
      this.spawnWaterKids();
      this.g.kids = new KidRange(this.g.builder, this.g.levelGroup, (hit, x, z) => audio.sfx("thud", (hit ? 0.5 : 0.18) * this.g.hearing(x, z, 9)));
      this.spawnCrew(def);
      // Conejos campistas repartidos por todo el mapa (no solo los primeros).
      const total = this.g.level.npcSpots.length;
      const count = Math.min(def.maxRabbits, total);
      for (let i = 0; i < count; i++) {
        const spot = this.g.level.npcSpots[Math.floor((i * total) / count)];
        if (this.g.npcs.some((n) => n.id === spot.id)) continue;
        this.g.npcs.push(this.makeCamper(spot, def.costume, CAMPERS[i % CAMPERS.length]));
      }
      return;
    }
    if (this.g.demo && !this.g.backdrop.menu.fire) {
      this.spawnMenuOffice();
      return;
    }
    // Oficinistas: salen de la semilla del piso, así al recargar son los mismos.
    const cast = floorCast(eraOf(this.g.floor), this.g.level.seed, this.g.level.npcSpots.length);
    this.g.level.npcSpots.forEach((spot, i) => {
      const character = cast[i];
      const npc = this.makeNpc(spot, undefined, undefined, character.look);
      npc.name = character.name;
      npc.thanks = character.thanks;
      npc.job = character.job[0].toUpperCase() + character.job.slice(1);
      npc.lines = [...character.lines, ...(OFFICE_MORE[character.name] ?? [])];
      npc.smoker = character.look.gear.some((item) => item === "cigarette" || item === "cigar");
      if (character.carefree && !this.g.demo) { npc.carefree = true; npc.state = "safe"; npc.panicSign.visible = false; this.g.calm.initSafeOrbit(npc); }
      this.g.npcs.push(npc);
    });
  }

  /** Conejos fijos del centro seguro: bomberos, rescate, instructor y niños. */
  private spawnCrew(def: ScenarioDef) {
    const crew = this.g.siteDef?.crew;
    for (const [i, fixed] of def.center.rabbits.entries()) {
      // Playa cerrada: ni oleadas ni quien las organiza.
      if (this.g.cares.shut && fixed.role === "instructor") continue;
      // En las casas de los vecinos no hay cuadrilla: solo la familia.
      if (crew && !crew[i]) continue;
      const rabbit = crew ? { ...fixed, x: crew[i][0], z: crew[i][1] } : fixed;
      const spot = { id: rabbit.id, roomId: 0, x: rabbit.x, z: rabbit.z };
      this.g.npcs.push(this.makeNpc(spot, rabbit.costume, {
        role: rabbit.role,
        name: rabbit.name,
        homeX: rabbit.x,
        homeZ: rabbit.z,
        homeRadius: rabbit.role === "nino" ? 1.0 : Math.min(2.2, def.center.radius * 0.35),
        scale: rabbit.scale,
      }, rabbit.look));
    }
  }

  /** Cliente de paso de un mapa de trabajo: con nombre, aspecto y charla propios. */
  makeVisitor(spot: { id: string; roomId: number; x: number; z: number }, index: number): GameNpc {
    const { name, job, look, lines } = this.g.siteDef!.visitors[index];
    const npc = this.makeNpc(spot, undefined, undefined, look);
    npc.name = name;
    npc.job = job[0].toUpperCase() + job.slice(1);
    npc.lines = [...lines, ...moreLines(name)];
    return npc;
  }

  createSiteLife(): SiteLife {
    return new SiteLife({
      level: this.g.level, group: this.g.levelGroup, builder: this.g.builder, player: this.g.player,
      fires: () => this.g.fires,
      ignite: (spawn) => this.g.firefight.addFire(spawn, -0.3),
      reward: (text, note, x, z, points, seconds) => {
        // Una multa nunca deja en números rojos.
        this.g.scenarioPoints = Math.max(0, this.g.scenarioPoints + points);
        this.g.score = Math.max(0, this.g.score + points);
        if (this.g.scenarioWaveActive) this.g.scenarioTime += seconds;
        this.g.marks.emitPopup(text, x, 1.5, z, note, "score");
        this.g.saves.saveScenarioProgress();
      },
      toast: (text, kind) => this.g.callbacks.onToast(text, kind),
      mended: () => this.g.missions.enlist("mend"), call: () => this.g.phone.call(),
      sound: (name) => audio.sfx(name),
      flow: () => {
        const token = ({ gasolinera: "tapa", cocina: "gorro", servidores: "chip", fundidora: "lingote" } as const)[this.g.scenarioId as "cocina"];
        return token && this.g.purse.has(token) ? 0.5 : 1;
      },
      attend: (f) => {
        const npc = this.g.seats.attendantOf(f);
        return npc && { label: MENUS[npc.name] ? `Pedir a ${npc.name}` : `Hablar con ${npc.name}`, name: "Pedir", run: () => this.g.chats.talkToScenarioRabbit(npc) };
      },
      scene: (scene, at) => this.g.scenes.play(scene, at),
      lounge: (pose, f) => {
        if (!this.g.seats.siteLounge(pose, f)) return false;
        if (pose === "eat") this.g.seats.startMeal(SNACK_AT[f.kind] ?? "galleta", { from: { x: f.x, y: 1, z: f.z } });
        return true;
      },
      proofs: { has: (id) => this.g.proofs.found.has(id), add: (id) => { this.g.proofs.add(id); this.g.report.emitHud(); } },
    }, this.g.siteDef!.plan);
  }

  /** Quien pasea por la Pradera o por el bosque antiguo. */
  private spawnWalkers(folk: Record<string, { job: string; lines: string[] }>, spots: readonly WildFolk[]) {
    for (const { name, x, z } of spots) {
      const npc = this.makeNpc({ id: `wild-${name}`, roomId: 0, x, z }, undefined, { role: "paseante", name, homeX: x, homeZ: z, homeRadius: 0.55 }, WILD_LOOKS[name]);
      npc.job = folk[name].job;
      npc.lines = folk[name].lines;
      this.g.npcs.push(npc);
    }
  }

  /** Vecino de las afueras, en su puesto. */
  private spawnLander({ name, job, x, z, radius = 0.4, scale }: LandFolk) {
    const npc = this.makeNpc({ id: `land-${name}`, roomId: 0, x, z }, undefined, { role: "paseante", name, homeX: x, homeZ: z, homeRadius: radius, scale }, LAND_LOOKS[name]);
    npc.job = job;
    npc.lines = LAND_LINES[name];
    // En la cocina se mira a la olla; fuera, a quien llega.
    npc.facing = this.g.level.lodge === 1 ? Math.PI : Math.PI * 0.25;
    this.g.npcs.push(npc);
  }

  /** Charco y Remojo, a chorros en el centro: con ellos empieza la guerra de agua. */
  private waterPair: { a: GameNpc; b: GameNpc; clock: number } | null = null;
  private spawnWaterKids() {
    const spots = [WATER_SPOT, { x: WATER_SPOT.x + 1.9, z: WATER_SPOT.z + 0.2 }].map((p) => this.g.nav?.nearestFree(p.x, p.z) ?? p);
    const [a, b] = ["Charco", "Remojo"].map((name, i) => {
      this.spawnLander({ name, job: name === "Charco" ? "Capitán de la pandilla del agua" : "Ingeniero de trincheras", ...spots[i], radius: 0, scale: 0.86 });
      const npc = this.g.npcs[this.g.npcs.length - 1];
      const gun = new THREE.Group();
      const c = this.g.builder;
      c.box(gun, 0, 0, 0.06, 0.07, 0.09, 0.22, "#7bc142"); c.cylinder(gun, 0, 0.01, 0.2, 0.022, 0.1, "#ffd24a").rotation.x = Math.PI / 2;
      c.sphere(gun, 0, 0.075, 0.02, 0.055, "#a9e2f4"); c.box(gun, 0, -0.07, 0, 0.04, 0.1, 0.05, "#e2743d");
      gun.position.set(0.19, 0.38, 0.3);
      npc.rig.body.add(gun);
      npc.rig.holding = "right";
      return npc;
    });
    this.waterPair = { a, b, clock: 2 };
  }
  updateWaterKids(dt: number) {
    const pair = this.waterPair;
    if (!pair || this.g.place !== "camp" || this.g.scenarioWaveActive || !this.g.npcs.includes(pair.a)) return;
    pair.clock += dt;
    // Se turnan: un chorro cada uno, y a reír.
    const turn = pair.clock % 5;
    const [from, to] = turn < 2.5 ? [pair.a, pair.b] : [pair.b, pair.a];
    if (turn % 2.5 > 0.7 || Math.random() > dt * 40 || this.g.talk.dialogueNpc === from) return;
    const [dx, dz] = [to.x - from.x, to.z - from.z];
    const long = Math.hypot(dx, dz) || 1;
    const T = 0.42;
    this.g.water.spawn(from.x + (dx / long) * 0.45, 0.48, from.z + (dz / long) * 0.45, (dx * 0.75) / T + rand(-0.3, 0.3), -0.5 * GRAVITY * T + rand(-0.2, 0.3), (dz * 0.75) / T + rand(-0.3, 0.3), T, 0xbfe8f2, rand(0.06, 0.09), 0.13, 0.9);
  }

  /** Flora, o Momo con su vestido si el jugador ya es Flora. */
  private spawnFlora(x: number, z: number) {
    const cosplay = this.g.who === "flora";
    const npc = this.makeNpc({ id: "flora", roomId: 0, x, z }, undefined, { role: "paseante", name: cosplay ? "Momo" : "Flora", homeX: x, homeZ: z, homeRadius: 0.2 }, cosplay ? COSPLAY_LOOKS.flora : FLORA_LOOK);
    npc.job = cosplay ? "Disfrazado de Flora" : "Florista del sendero";
    npc.facing = Math.PI * 0.25;
    this.g.npcs.push(npc);
  }

  /** Campista con su nombre, su aspecto y el oficio del que habla. */
  makeCamper(spot: { id: string; roomId: number; x: number; z: number }, costume: RabbitCostume, index: number): GameNpc {
    const npc = this.makeNpc(spot, costume, undefined, CAMPER_CAST[index].look);
    npc.name = `Conejo ${CAMPER_CAST[index].name}`;
    npc.camperTrait = (index * 3 + 1) % CAMPER_TRAITS.length;
    return npc;
  }

  /** Crea un conejo (rig, señal de pánico y estado inicial) en un punto libre. */
  makeNpc(
    spot: { id: string; roomId: number; x: number; z: number },
    costume?: RabbitCostume,
    center?: { role: ScenarioRabbitRole; name: string; homeX: number; homeZ: number; homeRadius: number; scale?: number },
    look?: RabbitLook,
  ): GameNpc {
    const rig = createRabbit(this.g.mobile, { costume, look });
    rig.root.position.set(spot.x, 0, spot.z);
    if (center?.scale) rig.root.scale.setScalar(center.scale);
    rig.root.rotation.y = Math.random() * Math.PI * 2;
    const npc: GameNpc = {
      id: spot.id,
      spot: { x: spot.x, y: 0, z: spot.z, room: spot.roomId, roomName: "", objectName: "", furnitureId: "", fireType: "A" },
      rig,
      x: spot.x,
      z: spot.z,
      facing: Math.random() * Math.PI * 2,
      vx: 0,
      vz: 0,
      state: center ? "walk" : "panic",
      path: [],
      pathCursor: 0,
      button: Math.random() * 2,
      blink: Math.random() * 4 + 1.5,
      panicSign: makePanicSign(),
      coin: center && this.g.scenarioId && (tokensOf(center.name).length || SITE_OFFERS[center.name] || this.g.siteDef?.out?.care.some((set) => set.giver === center.name)) ? makeCoin(tokensOf(center.name)[0]?.color ?? "#c1452f") : null,
      seed: Math.random(),
      stuckTimer: 0,
      lastX: spot.x,
      lastZ: spot.z,
      safeAngle: 0,
      safeRadius: STAIRS_LAYOUT.orbitRadius,
      safeSpeed: 0.6,
      safeDir: 1,
      safePause: 0,
      safeMove: 0,
      role: center?.role ?? null,
      name: center?.name ?? "Conejo",
      homeX: center?.homeX ?? spot.x,
      homeZ: center?.homeZ ?? spot.z,
      homeRadius: center?.homeRadius ?? 0,
    };
    npc.panicSign.position.set(0, 1.25, 0);
    npc.panicSign.visible = !center;
    npc.rig.root.add(npc.panicSign);
    if (npc.coin) npc.rig.root.add(npc.coin);
    this.g.actorsGroup.add(rig.root);
    return npc;
  }

  /** Un día normal en la oficina: conejos y los animales de los próximos niveles. */
  private spawnMenuOffice() {
    const actors = officeActors(this.g.level, levelColliders(this.g.level), this.g.mobile ? 16 : 20);
    const looks = [...FUTURE_CAST.map((c) => ({ look: c.look, costume: c.costume })), ...OFFICE_CAST.map((c) => ({ look: c.look, costume: undefined }))];
    const order = pickCast(Math.floor(Math.random() * 1e6), Math.min(actors.length, looks.length), looks.length);
    order.forEach((pick, i) => {
      const actor = actors[i];
      const npc = this.makeNpc({ id: `portada-${i}`, roomId: 0, x: actor.x, z: actor.z }, looks[pick].costume, undefined, looks[pick].look);
      npc.state = "safe";
      npc.facing = actor.facing;
      npc.menu = actor;
      this.g.npcs.push(npc);
    });
  }

  /** Los personajes de la portada viven solos: el juego no se está simulando. */
  animateMenuNpc(npc: GameNpc, t: number, dt: number) {
    const actor = npc.menu;
    const clock = t + npc.seed * 60;
    npc.panicSign.visible = false;
    let walk = 0;
    if (actor?.path) {
      // Va, se para un momento y vuelve.
      const [a, b] = actor.path;
      const lap = (clock / 9) % 2;
      const k = Math.min(1, (lap % 1) * 1.6);
      const go = lap < 1 ? k : 1 - k;
      npc.x = a.x + (b.x - a.x) * go;
      npc.z = a.z + (b.z - a.z) * go;
      walk = k < 1 ? 0.75 : 0;
      const heading = Math.atan2(b.x - a.x, b.z - a.z) + (lap < 1 ? 0 : Math.PI);
      npc.facing = this.g.angleLerp(npc.facing, heading, dt * 8);
    }
    const act = actor?.act ?? (npc.role ? "talk" : "rest");
    const speaking = act === "talk" && Math.sin(clock * 0.55) > -0.2;
    npc.rig.root.position.set(npc.x, npc.y ?? 0, npc.z);
    npc.rig.root.rotation.y = npc.facing + (act === "rest" ? Math.sin(clock * 0.4) * 0.25 : 0);
    animateRabbit(npc.rig, "walk", false, walk, t + npc.seed * 9, dt, act === "work" && Math.sin(clock * 0.31) > -0.75 ? "work" : speaking ? "talk" : undefined,
      speaking ? Math.max(0, Math.sin(clock * 12) * 0.6 + Math.sin(clock * 7.1) * 0.4) : 0);
  }

  /** Los conejitos a salvo bailan dando vueltas alrededor de la escalera, sin pegarse a ella. */
  private updateSafeNpc(npc: GameNpc, dt: number) {
    if (this.g.crowd?.holds(npc)) return;
    const s = this.g.level.stairs;
    const cx = s.x + STAIRS_LAYOUT.orbitOffsetX;
    const cz = s.z;
    // Si te acercas de frente, se para a escucharte.
    const px = this.g.player.x - npc.x;
    const pz = this.g.player.z - npc.z;
    const dp = Math.hypot(px, pz);
    const ahead = dp > 0.01 ? -(px * Math.sin(this.g.player.facing) + pz * Math.cos(this.g.player.facing)) / dp : 1;
    if (dp < 1.75 && ahead > 0.4 && this.g.actionCooldown === 0) {
      npc.vx = dampSimple(npc.vx, 0, dt * 3);
      npc.vz = dampSimple(npc.vz, 0, dt * 3);
      npc.busy = false;
      if (!this.g.safeTalk || dp < Math.hypot(this.g.player.x - this.g.safeTalk.x, this.g.player.z - this.g.safeTalk.z)) this.g.safeTalk = npc;
      return;
    }
    npc.busy = false;
    if (this.g.tower.settled || npc.carefree && this.g.office) {
      npc.busy = this.g.office!.work(npc.id, npc, dt, npc.carefree ? CAREFREE_LIKES : undefined);
      return;
    }
    if (npc.safePause > 0) {
      npc.safePause -= dt;
      npc.vx = dampSimple(npc.vx, 0, dt);
      npc.vz = dampSimple(npc.vz, 0, dt);
      this.moveNpc(npc, dt);
      if (npc.safePause <= 0) npc.safeMove = 1.8 + npc.seed * 2.0;
      return;
    }
    npc.safeMove -= dt;
    if (npc.safeMove <= 0) {
      npc.safePause = 0.8 + npc.seed * 0.5;
      return;
    }
    npc.safeAngle += npc.safeDir * npc.safeSpeed * dt;
    const tx = cx + Math.cos(npc.safeAngle) * npc.safeRadius;
    const tz = cz + Math.sin(npc.safeAngle) * npc.safeRadius;
    const dx = tx - npc.x;
    const dz = tz - npc.z;
    const dist = Math.hypot(dx, dz);
    const wantVx = dist > 0.01 ? Math.min(1.45, dist * 3.2) * (dx / dist) : 0;
    const wantVz = dist > 0.01 ? Math.min(1.45, dist * 3.2) * (dz / dist) : 0;
    const k = 1 - Math.exp(-9 * dt);
    npc.vx += (wantVx - npc.vx) * k;
    npc.vz += (wantVz - npc.vz) * k;
    this.moveNpc(npc, dt);
  }

  private reachStairs(npc: GameNpc) {
    if (npc.state === "safe") return;
    npc.state = "safe";
    npc.vx = 0;
    npc.vz = 0;
    npc.facing = Math.PI * 0.25;
    this.g.calm.initSafeOrbit(npc);
    audio.sfx("pickup");
    buzz([15, 30, 20]);
    this.g.marks.emitPopup("+100", npc.x, 1.6, npc.z, `¡${npc.name} a salvo!`, "score");
    this.g.score += 100;
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(0.8, 2.5);
      this.g.puffs.spawn(npc.x, 0.4, npc.z, Math.cos(a) * sp, rand(1.2, 2.8), Math.sin(a) * sp, rand(0.8, 1.4), 0xa9e6b8, 0.2, 0.6, 0.7);
    }
    this.g.saves.checkpoint();
  }

  rescue(npc: GameNpc) {
    if (this.g.scenarioId) {
      this.g.waves.calmScenarioRabbit(npc, true);
      return;
    }
    npc.state = "walk";
    npc.panicSign.visible = false;
    npc.stuckTimer = 0;
    npc.lastX = npc.x;
    npc.lastZ = npc.z;
    const savedPoints = 80 + this.g.floor * 8 + (this.g.tower.calmed() - 1) * 15;
    this.g.score += savedPoints;
    this.g.rescuedCount = this.g.tower.calmed();
    const path = findPath(this.g.level, { x: npc.x, z: npc.z }, this.g.level.stairs, this.g.getActiveColliders());
    npc.path = path ?? [{ x: npc.x, z: npc.z }, { x: this.g.level.stairs.x, z: this.g.level.stairs.z }];
    npc.pathCursor = 1;
    npc.path[0] = { x: npc.x, z: npc.z };
    this.g.marks.emitPopup(`+${savedPoints}`, npc.x, 1.5, npc.z, npc.name, "score");
    audio.sfx("rescue");
    buzz([12, 18, 12]);
    this.g.saves.checkpoint();
  }

  get flightCrowd() { return this.g.flight instanceof Ending && this.g.flight.chapter.crowd; }
  /** Cada quien a su faena mientras no le hablen: solo cerca, que lejos no se ve. */
  workTrade(npc: GameNpc, free: boolean, t: number, dt: number) {
    if (npc.trade === undefined) {
      const verbs = npc.rig.holding === "none" && npc.seat === undefined && !this.g.seats.service?.owns(npc.name) ? tradeOf(npc.job) : null;
      npc.trade = verbs && new Trade(verbs, this.g.builder);
    }
    const { trade, habit } = npc;
    if (!trade) return;
    const far = Math.hypot(npc.x - this.g.player.x, npc.z - this.g.player.z);
    trade.step(dt, free && far < 14 && !habit?.gesture && !npc.errand && !this.attends(npc));
    if (habit) habit.working = !!trade.verb;
    const effect = trade.pose(npc.rig, t + npc.seed * 20, dt);
    if (effect && far < 9) this.g.seats.workFx(effect, npc.x, npc.z, npc.facing);
  }
  private updateHabits(dt: number) {
    this.g.hush -= dt;
    const alarm = this.g.scenarioWaveActive || this.g.scenarioTimedOut || !!this.g.duel || this.g.fires.length > 0;
    const everyone = [...this.g.npcs, ...this.g.rangers.map((ranger) => ranger.npc)];
    for (const npc of everyone) {
      const calm = !alarm && (npc.role !== null || npc.state === "safe" || !!this.g.scenarioId) && npc !== this.g.talk.dialogueNpc;
      if (!calm || npc.busy || !!this.g.camp?.active && (npc === this.g.guest || npc === this.g.company.buddy || this.g.helperOf(npc)?.ally.mode === "follow")) { npc.habit?.stop(); continue; }
      npc.habit ??= new Habit(plainName(npc.name));
      const distance = Math.hypot(npc.x - this.g.player.x, npc.z - this.g.player.z);
      const free = Math.hypot(npc.vx, npc.vz) < 0.9 && npc.errand?.stage !== "go" && npc.errand?.stage !== "back";
      const line = npc.habit.update(dt, distance, free);
      if (line && distance < 7.5) this.murmur(npc, line);
    }
  }

  /** Quien está a un paso de ti y podría hablarte se para y te mira: nadie se va a media frase. */
  attends(npc: GameNpc): boolean {
    if (!npc.role || npc.role === "zorro" || this.g.scenarioWaveActive || this.g.duel || this.g.demo || this.g.camp?.active || this.g.field.leads(npc)) return false;
    return Math.hypot(npc.x - this.g.player.x, npc.z - this.g.player.z) < (npc === this.g.promptNpc ? 2.4 : 1.75);
  }

  readonly acting = new Acting();
  private emote: { el: HTMLElement; left: number } | null = null;
  /** Lee lo que se dice ahora mismo y suelta el gesto que toca. */
  act(dt: number) {
    const lecture = this.g.tutorial && this.g.training.tutorialPhase === "talk";
    const text = this.g.talk.scenarioDialogue ? this.g.talk.dialogueFullText : lecture ? this.g.training.tutorialSpeechText : "";
    const revealed = this.g.talk.scenarioDialogue ? this.g.talk.dialogueRevealed : this.g.training.tutorialReveal;
    const feeling = this.acting.follow(text, revealed, dt);
    if (this.emote && ((this.emote.left -= dt) <= 0 || !text)) { this.emote.el.remove(); this.emote = null; }
    const who = this.g.talk.speakingActor;
    if (!who) return;
    const sign = feeling && EMOTES[feeling];
    if (sign && !this.emote) {
      const el = document.createElement("div");
      el.className = `npc-emote is-${feeling}`;
      el.setAttribute("aria-hidden", "true");
      el.innerHTML = "<b></b>";
      el.firstElementChild!.textContent = sign;
      this.g.overlay.appendChild(el);
      this.emote = { el, left: 1.15 };
    }
    if (this.emote) {
      const { rig } = who;
      const p = this.g.marks.project(who.x, rig.root.position.y + 1.2 * rig.root.scale.y, who.z);
      this.emote.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
    }
    // Quien escucha también reacciona: un respingo con los sustos.
    if (feeling === "surprise" || feeling === "alarm") this.g.startle = 0.45;
  }

  /** Un murmullo sobre la cabeza; de uno en uno, para que no sea un gallinero. */
  murmur(npc: GameNpc, text: string, force = false, time = 1.7 + text.length * 0.045) {
    if (!force && this.g.hush > 0 || this.g.talk.inDialogue || this.g.camp?.active || this.g.flight) return;
    this.g.hush = 3.4;
    const old = this.g.murmurs.findIndex((m) => m.npc === npc);
    if (old >= 0) this.g.murmurs.splice(old, 1)[0].el.remove();
    const el = document.createElement("div");
    el.className = "npc-say";
    el.textContent = chilean(text);
    this.g.overlay.appendChild(el);
    this.g.murmurs.push({ npc, el, left: time });
  }

  animateMurmurs(dt: number) {
    const quiet = this.g.talk.inDialogue || !!this.g.camp?.active;
    this.g.murmurs = this.g.murmurs.filter((m) => {
      m.left -= dt;
      if (m.left <= 0 || quiet) { m.el.remove(); return false; }
      const { npc } = m;
      const p = this.g.marks.project(npc.x, npc.rig.root.position.y + (1.32 * npc.rig.root.scale.y), npc.z);
      m.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`;
      m.el.style.opacity = String(Math.min(1, m.left / 0.35));
      return true;
    });
  }

  /** Recados de los campistas: ver a una amistad o ir a su rincón, y volver. */
  private runErrand(npc: GameNpc, dt: number): boolean {
    const errand = npc.errand;
    if (!errand) {
      // Lejos de casa tras un paseo o una oleada: vuelve por el camino, no en línea recta.
      if (npc.roams && this.g.fires.length === 0 && Math.hypot(npc.homeX - npc.x, npc.homeZ - npc.z) > 3) {
        const path = this.g.nav?.path(npc, { x: npc.homeX, z: npc.homeZ });
        if (path) { npc.errand = { path, cursor: 0, look: { x: npc.homeX, z: npc.homeZ }, stage: "back", left: 0, friend: null }; return true; }
      }
      npc.errandWait = (npc.errandWait ?? 4 + npc.seed * 30) - dt;
      if (npc.errandWait <= 0) {
        npc.errandWait = 14 + Math.random() * 26;
        if (this.g.npcs.filter((n) => n.errand).length < 3) npc.errand = this.planErrand(npc);
      }
      return false;
    }
    if (this.g.fires.length > 0) { npc.errand = null; return false; }
    if (errand.stage === "stay") {
      npc.vx = npc.vz = 0;
      npc.facing = this.g.angleLerp(npc.facing, Math.atan2(errand.look.x - npc.x, errand.look.z - npc.z), dt * 6);
      errand.left -= dt;
      if (errand.left > 0) return true;
      const way = this.g.nav?.path(npc, { x: npc.homeX, z: npc.homeZ });
      if (!way) { npc.errand = null; return true; }
      Object.assign(errand, { stage: "back", path: way, cursor: 0 });
      return true;
    }
    const to = errand.path[errand.cursor];
    if (to) {
      // Si te acercas, se para: a lo mejor quieres algo.
      const px = this.g.player.x - npc.x;
      const pz = this.g.player.z - npc.z;
      const dx = to.x - npc.x;
      const dz = to.z - npc.z;
      const d = Math.hypot(dx, dz);
      const pace = 1.25 + npc.rig.look.tempo * 0.25;
      if (Math.hypot(px, pz) < 2) {
        npc.vx = npc.vz = 0;
        npc.facing = this.g.angleLerp(npc.facing, Math.atan2(px, pz), dt * 8);
        return true;
      }
      if (d <= pace * dt) { npc.x = to.x; npc.z = to.z; errand.cursor++; return true; }
      npc.vx = (dx / d) * pace;
      npc.vz = (dz / d) * pace;
      npc.x += npc.vx * dt;
      npc.z += npc.vz * dt;
      return true;
    }
    npc.vx = npc.vz = 0;
    if (errand.stage === "back") { npc.errand = null; return true; }
    errand.stage = "stay";
    const friend = this.g.npcs.find((n) => n.id === errand.friend);
    if (!friend || Math.hypot(friend.x - npc.x, friend.z - npc.z) > 3) return true;
    // Se encuentran: uno dice, el otro contesta.
    const a = plainName(npc.name);
    const b = plainName(friend.name);
    const known = FRIENDS.find(([x, y]) => x === a && y === b);
    const [ask, reply] = known ? [known[2], known[3]] : SMALL_TALK[Math.floor(Math.random() * SMALL_TALK.length)];
    errand.look = { x: friend.x, z: friend.z };
    friend.errand = { path: [], cursor: 0, look: { x: npc.x, z: npc.z }, stage: "stay", left: errand.left, friend: npc.id };
    npc.habit?.play("chat");
    friend.habit?.play("nod");
    this.meeting = { npc: friend, text: reply, left: 1.9 };
    if (Math.hypot(npc.x - this.g.player.x, npc.z - this.g.player.z) < 9) this.murmur(npc, ask, true);
    return true;
  }

  private meeting: { npc: GameNpc; text: string; left: number } | null = null;

  private planErrand(npc: GameNpc): Errand | null {
    const name = plainName(npc.name);
    const buddies = FRIENDS.filter(([a]) => a === name).map(([, b]) => b);
    const idle = this.g.npcs.filter((n) => n !== npc && (!n.role || n.roams && n !== this.g.company.buddy) && !n.errand && n !== this.g.talk.dialogueNpc);
    const friend = Math.random() < 0.55
      ? idle.find((n) => buddies.includes(plainName(n.name))) ?? idle.filter((n) => Math.hypot(n.x - npc.x, n.z - npc.z) < 16)[0]
      : undefined;
    const kinds = HAUNTS[name] ?? [];
    const place = friend ? null : this.g.level.furniture
      .filter((f) => kinds.includes(f.kind) && Math.hypot(f.x - npc.x, f.z - npc.z) < 18 && Math.hypot(f.x - npc.x, f.z - npc.z) > 2)
      .sort(() => Math.random() - 0.5)[0];
    const goal = friend ?? place;
    if (!goal || !this.g.nav) return null;
    const reach = friend ? 1.05 : Math.max(place!.w, place!.d) / 2 + 0.65;
    const away = Math.atan2(npc.x - goal.x, npc.z - goal.z);
    const spot = this.g.nav.nearestFree(goal.x + Math.sin(away) * reach, goal.z + Math.cos(away) * reach);
    const path = spot && this.g.nav.path(npc, spot);
    if (!path) return null;
    return { path, cursor: 0, look: { x: goal.x, z: goal.z }, stage: "go", left: 6 + Math.random() * 6, friend: friend?.id ?? null };
  }

  updateNpcs(dt: number) {
    this.g.seats.service?.update(dt, this.g.seats.kitchenCalm, (name) => this.g.talk.dialogueNpc?.name === name && this.g.talk.scenarioDialogue !== null || this.g.seats.server?.npc.name === name);
    this.updateHabits(dt);
    this.g.crowd?.update(dt);
    if (this.meeting && (this.meeting.left -= dt) <= 0) {
      const { npc, text } = this.meeting;
      this.meeting = null;
      npc.habit?.play("laugh");
      if (this.g.npcs.includes(npc) && Math.hypot(npc.x - this.g.player.x, npc.z - this.g.player.z) < 9) this.murmur(npc, text, true);
    }
    this.g.safeTalk = null;
    let closest: GameNpc | null = null;
    let closestDist = Infinity;
    const speedPanic = 0.55;
    const speedWalk = 3.05;
    const colliders = this.g.getActiveColliders();

    for (const npc of this.g.npcs) {
      const talking = this.g.talk.dialogueNpc === npc && this.g.talk.scenarioDialogue !== null;
      if (npc.role) {
        // Conejo del centro seguro: pasea tranquilo, pero se queda quieto al hablar.
        if (npc.role === "zorro") {
          // Se mueve por su cuenta (foxAlly.ts).
        } else if ((npc.seat !== undefined || this.g.seats.service?.owns(npc.name)) && npc !== this.g.company.buddy) {
          // Está de servicio, o a la mesa (kitchenService.ts).
        } else if (this.g.field.leads(npc)) {
          // Lleva la otra punta de la camilla (fieldwork.ts).
        } else if (npc === this.g.company.buddy && !talking && !this.g.camp?.active && !this.g.scenarioWaveActive) {
          this.g.company.walkBuddy(npc, dt);
        } else if (npc.roams && !talking && npc !== this.g.company.buddy && !this.g.scenarioWaveActive && this.runErrand(npc, dt)) {
          // Va o está en lo suyo: ya se ha movido.
        } else if (talking || npc.habit?.still || npc === this.g.guest || npc === this.g.company.buddy || this.attends(npc)) {
          npc.vx = 0;
          npc.vz = 0;
        } else {
          const t = this.g.simTime + npc.seed * 100;
          const tx = npc.homeX + Math.cos(t * 0.45 + npc.seed * 7) * npc.homeRadius;
          const tz = npc.homeZ + Math.sin(t * 0.36 + npc.seed * 5) * npc.homeRadius * 0.75;
          const dx = tx - npc.x;
          const dz = tz - npc.z;
          const dist = Math.hypot(dx, dz);
          const speed = dist > 0.15 ? Math.min(0.85, dist * 1.8) : 0;
          npc.vx = dampSimple(npc.vx, dist > 0.001 ? (dx / dist) * speed : 0, dt);
          npc.vz = dampSimple(npc.vz, dist > 0.001 ? (dz / dist) * speed : 0, dt);
          this.moveNpc(npc, dt);
        }
        let distance = Math.hypot(this.g.player.x - npc.x, this.g.player.z - npc.z);
        // El zorro no tapa a los demás, y en plena faena no se le habla.
        if (npc.role === "zorro") {
          if (this.g.scenarioWaveActive) continue;
          if (this.g.pal?.npc === npc) distance += 0.7;
        }
        if (npc === this.g.company.buddy) distance += 0.7;
        if (distance < closestDist) {
          closest = npc;
          closestDist = distance;
        }
        continue;
      }
      if (npc.state === "safe") {
        this.updateSafeNpc(npc, dt);
        if (this.g.climbY > 0) this.g.safeTalk = null;
        continue;
      }
      if (npc.state === "walk") {
        // Check if within stairs arrival range (1.45 units)
        const distToStairs = Math.hypot(npc.x - this.g.level.stairs.x, npc.z - this.g.level.stairs.z);
        if (distToStairs < 1.45) {
          this.reachStairs(npc);
          continue;
        }

        let waypoint = npc.path[npc.pathCursor];
        if (!waypoint) {
          if (distToStairs < 2.5) {
            this.reachStairs(npc);
          } else {
            const repathed = findPath(this.g.level, { x: npc.x, z: npc.z }, this.g.level.stairs, colliders);
            if (repathed && repathed.length >= 2) {
              npc.path = repathed;
              npc.pathCursor = 1;
              waypoint = npc.path[1];
            } else {
              this.reachStairs(npc);
            }
          }
          if (!waypoint) continue;
        }

        // Shortcut: check if next waypoint is visible and clear, advance if so
        if (npc.pathCursor < npc.path.length - 1) {
          const nextWp = npc.path[npc.pathCursor + 1];
          if (Math.hypot(npc.x - waypoint.x, npc.z - waypoint.z) < 1.2 &&
              this.g.isClearPath(npc.x, npc.z, nextWp.x, nextWp.z, 0.30)) {
            npc.pathCursor++;
            waypoint = nextWp;
          }
        }

        const dx = waypoint.x - npc.x;
        const dz = waypoint.z - npc.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.45) {
          npc.pathCursor++;
          waypoint = npc.path[npc.pathCursor];
          if (!waypoint) {
            this.reachStairs(npc);
            continue;
          }
        }

        const blend = 1 - Math.exp(-12 * dt);
        npc.vx += (dx / Math.max(0.001, d) * speedWalk - npc.vx) * blend;
        npc.vz += (dz / Math.max(0.001, d) * speedWalk - npc.vz) * blend;

        // Stuck detection and recovery
        const distMoved = Math.hypot(npc.x - npc.lastX, npc.z - npc.lastZ);
        npc.lastX = npc.x;
        npc.lastZ = npc.z;
        if (distMoved < 0.01) {
          npc.stuckTimer += dt;
          if (npc.stuckTimer > 0.5) {
            // Repath from current position
            const repathed = findPath(this.g.level, { x: npc.x, z: npc.z }, this.g.level.stairs, colliders);
            if (repathed && repathed.length >= 2) {
              npc.path = repathed;
              npc.pathCursor = 1;
              npc.stuckTimer = 0;
            } else if (distToStairs < 3.0) {
              this.reachStairs(npc);
              continue;
            }
          }
        } else {
          npc.stuckTimer = Math.max(0, npc.stuckTimer - dt * 2);
        }
      } else if (this.g.scenarioId) {
        // En el escenario: tranquilos sin oleada, nerviosos durante una oleada.
        // Sin oleada, los campistas pasean, se paran a ratos y saludan al
        // acercarte; los niños son aún más inquietos.
        const calmWild = !this.g.scenarioWaveActive && !npc.role;
        const distPlayer = Math.hypot(this.g.player.x - npc.x, this.g.player.z - npc.z);
        const busy = calmWild && !talking && this.runErrand(npc, dt);
        if (busy) {
          // Va o está en lo suyo: ya se ha movido. Se le puede hablar igual.
          npc.lastX = Infinity;
        } else if (talking || (calmWild && (distPlayer < 2.8 || npc.habit?.still))) {
          npc.vx = dampSimple(npc.vx, 0, dt);
          npc.vz = dampSimple(npc.vz, 0, dt);
        } else {
          const t = this.g.simTime + npc.seed * 100;
          const cycle = Math.sin(t * 0.3 + npc.seed * 37);
          const wander = this.g.scenarioWaveActive ? 1.05 : cycle > 0.2 ? 0.62 : 0.04;
          const steerX = Math.cos(t * 0.55 + npc.seed * 21) * wander;
          const steerZ = Math.sin(t * 0.47 + npc.seed * 13) * wander;
          npc.vx = dampSimple(npc.vx, steerX, dt);
          npc.vz = dampSimple(npc.vz, steerZ, dt);
        }
      } else {
        if (npc !== this.g.calm.waking?.npc && this.g.crowd?.holds(npc)) continue; // un compañero ya le está hablando
        // panic in place, tiny scared shuffles with clear floor contact
        const t = this.g.simTime + npc.seed * 100;
        const steer = Math.sin(t * 0.7 + npc.seed) * 0.6;
        npc.vx = dampSimple(npc.vx, steer * speedPanic, dt);
        npc.vz = dampSimple(npc.vz, Math.cos(t * 0.5) * speedPanic * 0.55, dt);
      }
      if (npc === this.g.calm.waking?.npc) Object.assign(npc, gripPull(npc, this.g.player));
      if (npc.lastX === Infinity) npc.lastX = npc.x;
      else this.moveNpc(npc, dt);
      const distance = Math.hypot(this.g.player.x - npc.x, this.g.player.z - npc.z);
      if (npc.state === "panic" && npc !== this.g.calm.waking?.npc && distance < closestDist) {
        closest = npc;
        closestDist = distance;
      }
    }
    const near = RESCUE_RANGE * (closest?.role ? 1 : calmReach(this.g.upgrades.skills));
    this.g.promptNpc = closestDist < near && this.g.actionCooldown === 0 ? this.g.touch.hostWithin(near) ?? closest : null;
    const wildTalkable = !!this.g.scenarioId && !this.g.scenarioWaveActive;

    // Rabbit chatter based on proximity
    let nearestRabbit = Infinity;
    for (const npc of this.g.npcs) {
      if (npc.state === "panic" && npc !== this.g.talk.dialogueNpc && !(wildTalkable && !npc.role)) {
        const d = Math.hypot(this.g.player.x - npc.x, this.g.player.z - npc.z);
        if (d < nearestRabbit) nearestRabbit = d;
      }
    }
    if (nearestRabbit < 5) {
      this.g.rabbitChatterTimer -= dt;
      if (this.g.rabbitChatterTimer <= 0) {
        // Volume: louder when closer (1.0 when very close, 0.5 when at 5+ units)
        const rabbitVol = Math.max(0.5, 1.0 - nearestRabbit / 5);
        audio.sfx("rabbit-chatter", rabbitVol);
        this.g.rabbitChatterTimer = 2 + Math.random() * 3;
      }
    } else {
      this.g.rabbitChatterTimer = 0;
    }
  }

  moveNpc(npc: GameNpc, dt: number) {
    const r = 0.28;
    const nx = npc.x + npc.vx * dt;
    if (!this.g.blocked(nx, npc.z, r)) {
      npc.x = nx;
    } else {
      npc.vx = 0;
    }
    const nz = npc.z + npc.vz * dt;
    if (!this.g.blocked(npc.x, nz, r)) {
      npc.z = nz;
    } else {
      npc.vz = 0;
    }
  }
}
