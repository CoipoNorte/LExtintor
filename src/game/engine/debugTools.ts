import * as THREE from "three";
import type { RabbitLook } from "../actors/rabbitCast";
import type { StageModel } from "../render/modelCatalog";
import type { GearId } from "../rules/brigade";
import type { ScenarioId } from "../world/scenarios";
import { CHAPTERS, chapter, reach, rewind } from "../dialogue/story";
import { CLOSED, loseReserve, type Season as ReserveSeason } from "../sites/reserveState";
import { estates } from "../rules/estate";
import { markZone } from "../save/storage";
import type { FireType } from "../rules/extinguishers";
import type { SpawnPoint } from "../world/levelTypes";
import type { WeatherId } from "../world/climate";
import { CROSSING, MEADOW_Z } from "../world/campLands";
import { DANGER_RADIUS } from "../rules/balance";
import { DUEL_LEVELS } from "../dialogue/campLines";
import { TOKEN_IDS } from "../rules/tokens";
import { TOP_FLOOR } from "../tower/tower";
import { SEASONS, SEASON_DAYS, WEATHER, type Season } from "../world/climate";
import { clearLine } from "../world/geometry";
import { getScenario } from "../world/scenarios";
import { sceneOf } from "../render/menuScene";
import { siteOf } from "../sites";
import { MAX_FIRES, clamp, spreadDelayForFireCount } from "./constants";
import { System } from "./system";

/** Atajos para probar. No se usan al jugar. */
export class DebugTools extends System {
  debugWeather(id: WeatherId | null) { this.g.skyForced = id ? WEATHER[id] : null; this.g.skyFx?.aim(this.g.underSky ? this.g.weather : null, 0, true); this.g.light.applyLight(); this.g.report.emitHud(); }
  debugHours(hours: number) { this.g.climate.skip(hours); this.g.lastWeather = null; this.g.light.followClock(true); this.g.report.emitHud(); }
  /** Historia: 1, un capítulo más; 0, como la primera vez. */
  debugStory(step: 0 | 1) { if (step) reach(CHAPTERS[Math.min(CHAPTERS.length - 1, CHAPTERS.indexOf(chapter()) + 1)]); else rewind(); }
  /** Da una zona por descubierta y ayudada. */
  debugSettle(id: ScenarioId) { markZone(id); estates.note({ kind: "fire", zone: id, n: 1 }); estates.note({ kind: "play", zone: id }); this.g.triumph.look(); }
  debugSeason(season: Season) { const now = this.g.climate.now; this.debugHours(((SEASONS.indexOf(season) - SEASONS.indexOf(now.season) + 4) % 4) * SEASON_DAYS * 24); }
  debugCoins(count: number) { if (count > 0) this.g.coins.add(count); else this.g.coins.spend(this.g.coins.left); this.g.report.emitHud(); }
  debugGear(id: GearId) { this.g.missions.squad.upgrade(id); }
  debugMission() { const { squad } = this.g.missions, zone = this.g.scenarioId, now = zone && squad.mission(zone); if (!zone || !now) return; squad.accept(zone); for (let i = 0; i < now.goal; i++) squad.note(zone, now.duty, now.want ?? `prueba-${i}`); this.g.report.emitHud(); }
  debugReserve(season: ReserveSeason) { loseReserve(season === "green" ? 0 : Date.now() - (season === "regrow" ? CLOSED * 1000 + 500 : 0)); }
  debugLolaMap() { this.g.lolaMap.unlock(); this.g.report.emitHud(); }

  /** Aspecto prestado: se juega con la pinta de cualquier vecino. */
  disguise: RabbitLook | null = null;
  debugWear(look: RabbitLook | null) { this.disguise = look; this.g.redress(); }
  /** Modelos del inspector puestos en el mapa; se van al cambiar de lugar. */
  private brought: StageModel[] = [];
  debugBring(build: (mobile: boolean) => StageModel) {
    const { player } = this.g, model = build(this.g.mobile), far = Math.max(1.4, new THREE.Box3().setFromObject(model.object).getSize(new THREE.Vector3()).x / 2 + 0.8);
    model.object.position.set(player.x + Math.sin(player.facing) * far, 0, player.z + Math.cos(player.facing) * far);
    model.object.userData.dynamic = true;
    this.g.levelGroup.add(model.object); this.brought.push(model);
  }
  debugClearBrought() { for (const model of this.brought) { model.object.removeFromParent(); model.dispose(); } this.brought = []; }
  drawBrought(t: number, dt: number) {
    if (!this.brought.length) return;
    this.brought = this.brought.filter((model) => model.object.parent === this.g.levelGroup || (model.dispose(), false));
    for (const model of this.brought) model.update("idle", t, dt);
  }

  // ===================================================================== debug
  /** Debug: salta al piso indicado (1-30). Solo en el Edificio. */
  debugJumpToFloor(floor: number): boolean {
    if (this.g.demo || this.g.tutorial || this.g.scenarioId || this.g.trips.visit) return false;
    const wasPaused = this.g.paused;
    this.g.phase = "playing";
    this.g.world.buildLevel(clamp(Math.round(floor), 1, TOP_FLOOR), false);
    this.g.paused = wasPaused;
    this.g.saves.checkpoint();
    return true;
  }

  /** Debug: tiempo que queda para la propagación, o para que acabe la oleada. */
  debugSetTime(seconds: number): void {
    if (this.g.demo || this.g.tutorial) return;
    if (this.g.scenarioId) this.g.scenarioTime = Math.max(1, seconds);
    else this.g.spreadRemaining = clamp(seconds, 0, this.g.spreadTotal);
    this.g.report.emitHud();
  }

  /** Debug: prende el sitio libre más cercano al jugador. Devuelve qué pasó, para contarlo. */
  debugSpawnFire(fireType: FireType): { ok: boolean; message: string } {
    if (this.g.demo || this.g.tutorial || this.g.phase !== "playing") return { ok: false, message: "Aquí no se pueden generar focos." };
    if (this.g.fires.length >= MAX_FIRES) return { ok: false, message: `Ya hay ${MAX_FIRES} focos: es el máximo.` };
    const { x, z } = this.g.player;
    const distance = (s: SpawnPoint) => Math.hypot(s.x - x, s.z - z);
    const free = this.g.level.spawns.filter((s) => !this.g.fires.some((f) => f.id === s.furnitureId));
    // Cerca, pero no encima; y antes a la vista que al otro lado de un muro.
    const cost = (s: SpawnPoint) => distance(s) + (distance(s) < DANGER_RADIUS + 0.3 ? 8 : 0) + (clearLine(this.g.level.walls, x, z, s.x, s.z) ? 0 : 5);
    const spawn = free.sort((a, b) => cost(a) - cost(b))[0];
    if (!spawn) return { ok: false, message: this.g.place !== this.g.home ? "En la casona no hay focos: sal al campamento." : "No queda ningún sitio libre." };
    const type = this.g.scenarioId ? spawn.fireType : fireType;
    this.g.firefight.addFire({ ...spawn, fireType: type }, 0);
    if (!this.g.scenarioId) {
      this.g.cleared = false;
      this.g.floorClearInfo = null;
      this.g.spreadRemaining = spreadDelayForFireCount(this.g.fires.length);
      this.g.rooms.updateStairState();
      this.g.saves.checkpoint();
    }
    this.g.report.emitHud();
    return { ok: true, message: `Foco ${type} a ${distance(spawn).toFixed(1)} m de ti.` };
  }

  /** Debug: deja el campamento en calma, listo para una oleada o un desafío. */
  debugCalmCamp() {
    this.g.talk.closeScenarioDialogue();
    if (this.g.camp?.active) this.g.camp.finish();
    if (this.g.place !== this.g.home) this.g.trips.changePlace("camp");
    if (this.g.scenarioWaveActive) this.g.site?.rest();
    this.g.duel = null;
    this.g.fires = [];
    this.g.scenarioWaveActive = false;
    this.g.scenarioTimedOut = false;
    for (const helper of this.g.scenarioHelpers) {
      this.g.actorsGroup.remove(helper.rig.root);
      helper.rig.dispose();
    }
    this.g.scenarioHelpers = [];
    this.g.actionCooldown = 0.5;
  }

  /** Debug: apaga todo y, si se pide, tranquiliza a todo el mundo. */
  debugCalm(people: boolean) {
    if (this.g.demo || this.g.tutorial) return;
    for (const fire of [...this.g.fires]) this.g.firefight.extinguishFire(fire);
    this.g.panic = 0;
    if (people) for (const npc of this.g.npcs) if (npc.state === "panic") { npc.state = "safe"; npc.panicSign.visible = false; }
    this.g.rooms.updateStairState();
    this.g.report.emitHud();
  }
  /** Cualquier interior del mapa actual, para probarlo sin andar hasta allí. */
  get debugWings(): Array<{ id: string; name: string }> { return Object.entries((this.g.scenarioId && siteOf(this.g.scenarioId)?.wings) || {}).map(([id, wing]) => ({ id, name: wing.name })); }
  debugWing(id: string | null) { if (this.g.scenarioId && siteOf(this.g.scenarioId)) this.g.trips.changePlace("site", null, id); }
  debugTravel(place: "camp" | "cabin" | "meadow") {
    if (!this.g.scenarioId || this.g.site || this.g.place === place) return;
    this.debugCalmCamp();
    if (place === "cabin") this.g.trips.travel(place);
    if (place !== "meadow") return;
    Object.assign(this.g.player, { x: CROSSING.x, z: MEADOW_Z + 2, vx: 0, vz: 0, facing: 0 });
    this.g.viewCam.reset(0);
    const near = this.g.pal && this.g.nav?.nearestFree(1.2, MEADOW_Z + 2.4);
    if (near) Object.assign(this.g.pal!.npc, near);
    this.g.camera3d.updateCamera(0, true);
  }
  /** Monta de nuevo el sitio en que se está, para que se vea lo que se acaba de cambiar. */
  debugRemount() {
    const { g } = this;
    if (!g.scenarioId || g.scenarioWaveActive || g.fires.length || g.demo) return;
    const { x, z } = g.player;
    if (g.place === "site") g.trips.changePlace("site", null, g.level.wing ?? null); else if (g.place === "camp") g.trips.changePlace("camp");
    else return;
    Object.assign(g.player, { x, z }); g.camera3d.updateCamera(0, true);
  }
  debugNight() { this.g.day.sleep(); this.g.light.followClock(true); }
  /** Debug: emblemas de todas las clases, para probar las tiendas. */
  debugTokens(count: number) { for (const id of TOKEN_IDS) this.g.purse.earn(id, count); this.g.coins.add(count * 5); this.g.report.emitHud(); }

  debugStartWave(size: number) {
    const def = this.g.scenarioId ? getScenario(this.g.scenarioId) : undefined;
    if (!def) return;
    this.debugCalmCamp();
    for (const { ally } of this.g.helpers) if (ally.mode === "rival") ally.setMode("roam");
    this.g.waves.beginScenarioWave(def, size);
    this.g.report.emitHud();
  }

  debugStartDuel(levelId: string) {
    const level = DUEL_LEVELS.find((item) => item.id === levelId);
    if (!level || !this.g.scenarioId || this.g.site) return;
    this.debugCalmCamp();
    this.g.duels.startDuel(level);
  }

  /** Fondo de la portada: un rincón vivo, distinto en cada visita. */
  /** Enseña una portada concreta: para revisarlas. */
  debugMenu(id: string) { this.g.phase = "menu"; this.g.buildMenu(sceneOf(id)); }
}
