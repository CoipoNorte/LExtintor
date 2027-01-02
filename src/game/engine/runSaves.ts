import { coinsText } from "../actors/wardrobe";
import type { ExtinguisherStation } from "../world/levelTypes";
import type { RunSave } from "../save/progress";
import type { ScenarioId } from "../world/scenarios";
import { EXTINGUISHER_ORDER } from "../rules/extinguishers";
import { findPath, levelColliders, xStationForLevel } from "../world/levelShape";
import { GENERATOR_VERSION, generateLevel } from "../world/level";
import { blocksPoint } from "../world/geometry";
import { loadAllModeProgress, loadModeProgress, saveModeProgress } from "../save/modeProgress";
import { validSave } from "../save/progress";
import { System } from "./system";

/** Guardar y recuperar la partida. */
export class RunSaves extends System {
  /** Entrada al modo en curso, y si ya se leyó lo que tenía guardado. */
  modeEntry = { ready: false };
  /** Carga los puntos y mejoras guardados del modo. */
  async loadScenarioProgress(id: ScenarioId) {
    const entry = { ready: false };
    this.modeEntry = entry;
    for (let left = 3; ; left--) {
      try {
        const progress = await loadModeProgress(id);
        if (this.modeEntry !== entry || this.g.scenarioId !== id) return;
        // Lo ganado mientras se leía se suma a lo guardado.
        this.g.scenarioPoints += progress?.points ?? 0;
        break;
      } catch {
        if (this.modeEntry !== entry || this.g.scenarioId !== id) return;
        if (left <= 0) { this.g.callbacks.onToast("No se pudieron leer tus puntos: lo que ganes ahora no se guardará.", "info"); return; }
        await new Promise((resolve) => window.setTimeout(resolve, 600));
      }
    }
    entry.ready = true;
    if (this.g.scenarioPoints) this.saveScenarioProgress();
    await this.moveOldUpgrades();
    this.g.report.emitHud();
  }

  /** El Control Contra Focos de antes, tres niveles por zona, pasa una sola vez al control de focos de ahora. */
  async moveOldUpgrades() {
    try { const all = await loadAllModeProgress(); this.g.upgrades.skills.inherit(all.reduce((sum, p) => sum + (p.upgradeLevel || 0), 0)); this.cashPoints(all.reduce((sum, p) => sum + (p.points || 0), 0)); } catch { /* si falla la lectura, se intenta la próxima vez */ }
  }

  /** Los puntos ahorrados de antes, cuando pagaban los extintores, se cambian una sola vez. Como marca, quedan igual. */
  private cashPoints(points: number) {
    const coins = this.g.upgrades.skills.cashIn(points);
    if (!coins) return;
    this.g.coins.add(coins);
    this.g.callbacks.onToast(`Ahora todo se mejora con monedas. Por tus puntos ahorrados: +${coinsText(coins)}.`, "good");
  }
  /** Guarda los puntos y mejoras del modo actual. */
  saveScenarioProgress() {
    // Sin haber leído lo anterior, guardar lo borraría.
    if (!this.g.scenarioId || !this.modeEntry.ready) return;
    void saveModeProgress({
      id: this.g.scenarioId,
      points: this.g.scenarioPoints,
      upgradeLevel: 0,
      updatedAt: Date.now(),
    });
  }

  getSnapshot(): RunSave | null {
    if (this.g.trips.visit || this.g.demo || this.g.tutorial || this.g.scenarioId || this.g.gameOverSent || (this.g.phase !== "playing" && this.g.phase !== "floorclear")) return null;
    return {
      version: 1, generatorVersion: GENERATOR_VERSION, runId: this.g.runId,
      savedAt: Date.now(), phase: this.g.phase, floor: this.g.floor, seed: this.g.level.seed,
      score: this.g.score, panic: this.g.panic, elapsed: this.g.elapsed,
      extinguished: this.g.extinguished, streak: this.g.streak, lastExtinguish: this.g.lastExtinguish,
      initialFires: this.g.initialFires, spreadTotal: this.g.spreadTotal,
      spreadRemaining: Math.max(0, this.g.spreadRemaining),
      player: { x: this.g.player.x, z: this.g.player.z, facing: this.g.player.facing },
      fires: this.g.fires.map((f) => ({ id: f.id, hp: f.hp, maxHp: f.maxHp, age: f.age, seed: f.seed })),
      npcs: this.g.npcs.map((n) => ({ id: n.id, x: n.x, z: n.z, state: n.state })),
      debris: this.g.debris.map((d) => ({ id: d.id, cleared: d.cleared, progress: d.progress })),
      extinguisher: this.g.extinguisherType, xUsed: this.g.xUsed,
      stations: this.g.level.extinguisherStations.map((st) => ({ id: st.id, extinguisher: st.extinguisher })),
      cleared: this.g.cleared, floorClear: this.g.floorClearInfo ? { ...this.g.floorClearInfo } : null,
    };
  }

  /** Cada extintor donde se dejó. Si lo guardado no cuadra, vale el reparto del piso. */
  private restoreStations(save: RunSave, posts: readonly ExtinguisherStation[]) {
    if (!save.stations) return;
    const saved = save.stations.flatMap(({ id, extinguisher }) => { const post = posts.find((p) => p.id === id); return post ? [{ ...post, extinguisher }] : []; });
    // El Tipo X pudo ganarse o apagarse entre medias: se arregla después.
    const all = [...saved.map((st) => st.extinguisher), save.extinguisher ?? "ABC"].filter((type) => type !== "X");
    if (saved.length !== save.stations.length || new Set(all).size !== all.length || all.length !== EXTINGUISHER_ORDER.length) return;
    this.g.extinguisherType = save.extinguisher ?? "ABC";
    this.g.level.extinguisherStations = saved;
    this.g.holster.syncXStation();
  }

  checkpoint() {
    const snapshot = this.getSnapshot();
    if (!snapshot) return;
    this.g.lastCheckpoint = performance.now();
    this.g.callbacks.onCheckpoint(snapshot);
  }

  restoreRun(save: RunSave): boolean {
    if (!validSave(save)) return false;
    const level = generateLevel(save.floor, save.seed);
    if (save.fires.some((f) => !level.spawns.some((s) => s.furnitureId === f.id))) return false;
    // Never throw away a whole run over a position: if the saved spot is now
    // occupied, drop Momo back at the floor entrance and keep everything else.
    const spotBlocked = blocksPoint(levelColliders(level), save.player.x, save.player.z);
    if (spotBlocked) save = { ...save, player: { ...level.playerStart, facing: save.player.facing } };
    this.g.trips.visit = null;
    this.g.controls.resetInput();
    const posts = [...level.extinguisherStations, xStationForLevel(level)];
    if (save.extinguisher) this.g.extinguisherType = save.extinguisher === "X" && !this.g.holster.xAvailable() ? "ABC" : save.extinguisher;
    this.g.world.buildLevel(save.floor, false, level);
    this.restoreStations(save, posts);
    this.g.runId = save.runId;
    this.g.phase = save.phase;
    this.g.paused = false;
    this.g.score = save.score;
    this.g.panic = save.panic;
    this.g.elapsed = save.elapsed;
    this.g.extinguished = save.extinguished;
    this.g.xUsed = save.xUsed === true;
    this.g.streak = save.streak;
    this.g.lastExtinguish = save.lastExtinguish;
    this.g.initialFires = save.initialFires;
    this.g.spreadTotal = save.spreadTotal;
    this.g.spreadRemaining = save.spreadRemaining;
    this.g.player = { ...save.player, vx: 0, vz: 0 };
    this.g.fires = [];
    for (const f of save.fires) {
      const spawn = level.spawns.find((s) => s.furnitureId === f.id)!;
      this.g.firefight.addFire(spawn, f.age);
      Object.assign(this.g.fires[this.g.fires.length - 1], f);
    }
    if (save.npcs && save.npcs.length === this.g.npcs.length) {
      const byId = new Map(this.g.npcs.map((n) => [n.id, n]));
      for (const saved of save.npcs) {
        const npc = byId.get(saved.id);
        if (!npc) continue;
        npc.x = saved.x; npc.z = saved.z; npc.state = saved.state;
        npc.rig.root.position.set(saved.x, 0, saved.z);
        npc.panicSign.visible = saved.state === "panic";
        if (saved.state === "walk") {
          const path = findPath(level, { x: saved.x, z: saved.z }, level.stairs, this.g.getActiveColliders());
          if (path) { npc.path = path; npc.pathCursor = 1; }
        }
        npc.stuckTimer = 0;
        npc.lastX = saved.x;
        npc.lastZ = saved.z;
        if (saved.state === "safe") this.g.calm.initSafeOrbit(npc);
      }
      this.g.rescuedCount = this.g.tower.calmed();
    }
    if (save.debris) {
      const byId = new Map(this.g.debris.map((d) => [d.id, d]));
      for (const saved of save.debris) {
        const entity = byId.get(saved.id);
        if (!entity) continue;
        entity.progress = saved.progress;
        if (saved.cleared) {
          entity.cleared = true;
          this.g.levelGroup.remove(entity.group);
        }
      }
    }
    this.g.holster.setExtinguisher(this.g.extinguisherType);
    this.g.cleared = save.cleared;
    this.g.floorClearInfo = save.floorClear ? { ...save.floorClear } : null;
    this.g.rooms.updateStairState();
    this.g.world.emitLevelInfo();
    this.g.camera3d.updateCamera(0, true);
    this.g.pacer.reset(performance.now());
    this.g.report.emitHud();
    this.checkpoint();
    return true;
  }
}
