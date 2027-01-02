import type { SpawnPoint } from "../world/levelTypes";
import { DANGER_RADIUS, SPRAY_RANGE } from "../rules/balance";
import { DRILL_FINE } from "../rules/drill";
import { SLOWER } from "../rules/skills";
import { WRONG_AGAIN, WRONG_JOKES } from "../sites/moments";
import { audio } from "../audio/audio";
import { buzz } from "../input/pad";
import { canExtinguish, idealExtinguisherForFireType, misuseOf } from "../rules/extinguishers";
import { clearLine } from "../world/geometry";
import { fireCoins, paysCoins } from "../rules/casino";
import { getScenario } from "../world/scenarios";
import { GRAVITY, clamp, liquidDropColors, rand, sprayAgent, spreadDelayForFireCount } from "./constants";
import type { ActiveFire } from "./types";
import { System } from "./system";

/** El fuego: nace, se propaga, quema y se apaga. */
export class Firefight extends System {
  // ===================================================================== fires
  /** Dónde arde al empezar un piso: el foco de entrada y, si se puede, uno por sala. */
  firstSpots(count: number): SpawnPoint[] {
    const byId = new Map(this.g.level.spawns.map((s) => [s.furnitureId, s]));
    const chosen: SpawnPoint[] = [];
    const first = byId.get(this.g.level.firstSpawnId);
    if (first) chosen.push(first);
    const candidates = this.g.level.spawns.filter((s) => s.furnitureId !== this.g.level.firstSpawnId);
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    const usedRooms = new Set(chosen.map((s) => s.room));
    candidates.sort((a, b) => {
      const pa = (a.room >= 0 ? 0 : 1) + (usedRooms.has(a.room) ? 1 : 0);
      const pb = (b.room >= 0 ? 0 : 1) + (usedRooms.has(b.room) ? 1 : 0);
      return pa - pb;
    });
    for (const spawn of candidates) {
      if (chosen.length >= count) break;
      if (usedRooms.has(spawn.room)) continue;
      chosen.push(spawn);
      usedRooms.add(spawn.room);
    }
    for (const spawn of candidates) {
      if (chosen.length >= count) break;
      if (!chosen.includes(spawn)) chosen.push(spawn);
    }
    return chosen;
  }

  addFire(spawn: SpawnPoint, age = 0) {
    // En la visita de mantenimiento no arde nada, nunca.
    if (this.g.trips.visit) return;
    if (this.g.fires.some((f) => f.id === spawn.furnitureId)) return;
    const maxHp = this.g.scenarioId
      ? Math.round(80 + this.g.scenarioIntensity * 32)
      : 100 + (this.g.floor - 1) * 10;
    this.g.fires.push({
      id: spawn.furnitureId,
      spawn,
      fireType: spawn.fireType ?? "A",
      hp: maxHp,
      maxHp,
      age,
      dying: 0,
      hit: 0,
      seed: Math.random(),
      smokeAcc: Math.random() * 0.2,
      emberAcc: 0,
    });
  }

  

  extinguishFire(fire: ActiveFire) {
    // Verify if extinguisher can put out this fire type; if not, spread fire instead
    const canPutOut = canExtinguish(fire.fireType, this.g.extinguisherType);
    if (!canPutOut) {
      if (this.g.tutorial) {
        // En el tutorial no se propaga el fuego: solo avisa y deja intentar otro.
        this.g.marks.emitPopup("¡EXTINTOR EQUIVOCADO!", fire.spawn.x, fire.spawn.y + 1.1, fire.spawn.z, "PRUEBA OTRO", "danger");
        this.g.callbacks.onToast("¡EXTINTOR EQUIVOCADO! PRUEBA CON OTRO", "fire");
        audio.sfx("thud");
        return;
      }
      if (this.g.trips.drill) {
        this.g.trips.drill.fine();
        this.g.marks.emitPopup(`−${DRILL_FINE} s`, fire.spawn.x, fire.spawn.y + 1.1, fire.spawn.z, "Extintor equivocado", "danger");
        audio.sfx("thud");
        return;
      }
      // Wrong extinguisher: spread the fire and add penalty (no HP decrease)
      this.spreadFire();
      this.g.panic = Math.min(100, this.g.panic + 15);
      this.g.spreadRemaining = Math.min(this.g.spreadTotal, this.g.spreadRemaining + 3);
      this.g.shake = Math.max(this.g.shake, 0.4);
      this.g.zoomPunch = 1.5;
      this.g.marks.emitPopup("¡ERROR! EXTINTOR EQUIVOCADO: EL FUEGO SE EXTIENDE", fire.spawn.x, fire.spawn.y + 1.1, fire.spawn.z, "¡FUEGO MÁS GRANDE!", "danger");
      if (this.g.extinguisherType === "A" && fire.fireType === "B") {
        // El agua sobre combustible B solo lo esparce: riesgo mayor.
        this.addPuddle(fire.spawn.x, fire.spawn.z, 1.2);
        this.g.panic = Math.min(100, this.g.panic + 10);
        this.g.spreadRemaining = Math.min(this.g.spreadTotal, this.g.spreadRemaining + 4);
      }
      this.g.callbacks.onToast("¡EXTINTOR EQUIVOCADO! EL FUEGO SE EXTIENDE RÁPIDO", "fire");
      this.g.saves.checkpoint();
      return;
    }
    const byScientist = this.g.training.scientistExtinguish;
    const by = this.g.helperName;
    if (this.g.duel) (by ? this.g.duel.them : this.g.duel.me).fires += 1;
    this.g.fires = this.g.fires.filter((f) => f !== fire);
    // En Supervivencia no hay escalera: dejar el claro sin focos no abre salida.
    if (this.g.fires.length === 0 && !this.g.scenarioId) this.g.cleared = !this.g.tutorial || this.g.training.tutorialDone;
    fire.dying = 0.5;
    this.g.dyingFires.push(fire);
    const { x, y, z } = fire.spawn;
    if (!this.g.tutorial && !this.g.trips.visit) {
      // Apagar paga en todas partes; en la planta noble, más.
      const coins = !this.g.scenarioId && paysCoins(this.g.floor) ? fireCoins() : 1;
      this.g.coins.add(coins);
      this.g.coinFx.toss(x, y, z, coins);
      this.g.shops.jot({ kind: "fire" });
      this.g.missions.enlist("fire", fire.fireType);
      if (canExtinguish(fire.fireType, this.g.extinguisherType) && this.g.extinguisherType === idealExtinguisherForFireType(fire.fireType)) this.g.missions.enlist("ideal");
    }
    if (by && !this.g.helperScores) {
      this.g.marks.emitPopup(by, x, y + 1.1, z, "apagó este foco", "danger");
    } else if (!byScientist) {
      if (this.g.elapsed - this.g.lastExtinguish < 5.5) this.g.streak = Math.min(this.g.streak + 1, 5);
      else this.g.streak = 1;
      this.g.lastExtinguish = this.g.elapsed;
      // Bonus: +50% points if using ideal extinguisher for this fire type
      const isIdeal = canExtinguish(fire.fireType, this.g.extinguisherType) && this.g.extinguisherType === idealExtinguisherForFireType(fire.fireType);
      const basePoints = Math.round((120 + this.g.floor * 22) * this.g.streak);
      const points = isIdeal ? Math.round(basePoints * 1.5) : basePoints;
      this.g.score += points;
      this.g.extinguished += 1;
      if (this.g.scenarioId && !this.g.duel && !this.g.trips.drill && !this.g.stage.raid) {
        const bonus = (getScenario(this.g.scenarioId)?.bonusTime ?? 15) + (this.g.waveOut ? 8 : 0) + this.g.missions.squad.bonus("clock");
        this.g.scenarioTime += bonus;
        this.g.marks.emitPopup(`+${bonus} s`, x, y + 1.7, z, "tiempo extra", "info");
      }
      this.g.panic = Math.max(0, this.g.panic - 7);
      this.g.spreadRemaining = Math.min(this.g.spreadTotal, this.g.spreadRemaining + 1.5);
      this.g.shake = Math.max(this.g.shake, 0.22);
      this.g.zoomPunch = 1;
      this.g.marks.emitPopup(`+${points}`, x, y + 1.1, z, by ? `Con ${by}` : this.g.streak > 1 ? `Combo ×${this.g.streak}` : isIdeal ? "¡Extintor ideal!" : "¡Apagado!", "score");
    } else {
      this.g.marks.emitPopup("¡APAGADO!", x, y + 1.1, z, this.g.who === "scientist" ? "por Momo" : "por el Profesor Mara", "info");
    }
    // Efectos de rociado y residuo según el tipo de extintor usado
    switch (this.g.extinguisherType) {
      case "A": {
        // Agua: gotas, vapor, charco
        for (let i = 0; i < 26; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = rand(0.4, 1.4);
          this.g.puffs.spawn(x, y + rand(0.2, 0.7), z, Math.cos(a) * r, rand(1, 2.6), Math.sin(a) * r, rand(0.9, 1.6), 0x9fd6e6, rand(0.35, 0.5), rand(1.1, 1.7), 0.75);
        }
        for (let i = 0; i < 22; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = rand(1.2, 3.4);
          this.g.water.spawn(x, y + 0.3, z, Math.cos(a) * sp, rand(2, 4.5), Math.sin(a) * sp, 1.2, 0xbfe8f2, 0.13, 0.07, 0.95);
        }
        this.addPuddle(x, z, 1.0);
        this.g.scorches.push({ x, z, r: rand(1.2, 1.6), seed: Math.random(), type: "water" });
        break;
      }
      case "B": {
        // Espuma AFFF: capa jabonosa con gotas de espuma
        for (let i = 0; i < 22; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = rand(0.3, 1.0);
          this.g.puffs.spawn(x, y + rand(0.1, 0.5), z, Math.cos(a) * r, rand(0.6, 1.6), Math.sin(a) * r, rand(0.6, 1.1), 0xe8f4f8, rand(0.2, 0.4), rand(0.8, 1.2), 0.7);
        }
        for (let i = 0; i < 14; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = rand(0.8, 2.4);
          this.g.water.spawn(x, y + 0.25, z, Math.cos(a) * sp, rand(1.2, 3), Math.sin(a) * sp, 1, 0xe8f4f8, 0.11, 0.06, 0.9);
        }
        this.g.scorches.push({ x, z, r: rand(1.0, 1.5), seed: Math.random(), type: "foam" });
        this.addPuddle(x, z, 0.7, 0xe8f4f8);
        break;
      }
      case "ABC": {
        // Polvo quimico seco blanco
        for (let i = 0; i < 26; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = rand(0.3, 1.2);
          this.g.puffs.spawn(x, y + rand(0.1, 0.5), z, Math.cos(a) * r, rand(0.5, 1.8), Math.sin(a) * r, rand(0.7, 1.3), 0xf5f5f5, rand(0.25, 0.45), rand(0.9, 1.3), 0.7);
        }
        for (let i = 0; i < 18; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = rand(0.8, 2.5);
          this.g.puffs.spawn(x, y + 0.2, z, Math.cos(a) * sp, rand(1, 3), Math.sin(a) * sp, rand(0.5, 1.1), 0xdddddd, rand(0.15, 0.3), rand(0.7, 1.1), 0.6);
        }
        this.g.scorches.push({ x, z, r: rand(1.0, 1.4), seed: Math.random(), type: "powder" });
        break;
      }
      case "BC": {
        // CO2/gas: nube que desplaza oxígeno, sin residuo húmedo, apenas niebla
        for (let i = 0; i < 20; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = rand(0.5, 1.6);
          this.g.puffs.spawn(x, y + rand(0.1, 0.4), z, Math.cos(a) * r, rand(0.8, 2), Math.sin(a) * r, rand(0.3, 0.9), 0xa0a0a0, rand(0.1, 0.25), rand(0.5, 0.8), 0.5);
        }
        // Sin puddle, sin scorch húmedo: decal ligero de polvo fino
        this.g.scorches.push({ x, z, r: rand(0.8, 1.2), seed: Math.random(), type: "co2" });
        break;
      }
      case "D": {
        // Polvo metálico fino: particulas grises oscuras, residuo polvoriento oscuro
        for (let i = 0; i < 22; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = rand(0.3, 0.9);
          this.g.puffs.spawn(x, y + rand(0.1, 0.4), z, Math.cos(a) * r, rand(0.5, 1.4), Math.sin(a) * r, rand(0.5, 1.1), 0x3b3832, rand(0.15, 0.35), rand(0.7, 1.0), 0.6);
        }
        // Decal polvo metálico oscuro
        this.g.scorches.push({ x, z, r: rand(1.0, 1.4), seed: Math.random(), type: "dust" });
        break;
      }
      case "K": {
        // Químico húmedo: espuma jabonosa blanca, residuo espumoso húmedo
        for (let i = 0; i < 24; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = rand(0.3, 0.9);
          this.g.puffs.spawn(x, y + rand(0.1, 0.5), z, Math.cos(a) * r, rand(0.5, 1.5), Math.sin(a) * r, rand(0.5, 1.2), 0xffe0b2, rand(0.2, 0.45), rand(0.8, 1.1), 0.65);
        }
        for (let i = 0; i < 14; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = rand(0.8, 2.4);
          this.g.water.spawn(x, y + 0.25, z, Math.cos(a) * sp, rand(1.2, 3), Math.sin(a) * sp, 1, 0xffd9b5, 0.11, 0.06, 0.9);
        }
        // Decal espuma jabonosa (modo puddle con color cálido)
        this.addPuddle(x, z, 0.8, 0xffe0b2);
        this.g.scorches.push({ x, z, r: rand(1.2, 1.7), seed: Math.random(), type: "wetChemical" });
        break;
      }
      case "X": {
        // Tipo X: queso derretido amarillo universal para cualquier clase de fuego.
        for (let i = 0; i < 28; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = rand(0.3, 1.2);
          this.g.puffs.spawn(x, y + rand(0.1, 0.6), z, Math.cos(a) * r, rand(0.6, 1.8), Math.sin(a) * r, rand(0.6, 1.2), i % 3 === 0 ? 0xffe27a : 0xf7c948, rand(0.2, 0.4), rand(0.8, 1.2), 0.7);
        }
        for (let i = 0; i < 14; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = rand(0.8, 2.4);
          this.g.water.spawn(x, y + 0.25, z, Math.cos(a) * sp, rand(1.2, 3), Math.sin(a) * sp, 1, i % 2 ? 0xffd84d : 0xf2b632, 0.11, 0.06, 0.9);
        }
        this.addPuddle(x, z, 0.75, 0xffd84d);
        this.g.scorches.push({ x, z, r: rand(1.1, 1.5), seed: Math.random(), type: "powder" });
        break;
      }
    }
    // Efectos residuales según el agente usado (sin duplicar steam genérico)
    if (this.g.extinguisherType === "A") {
      // Gotas finas de vapor residual por agua
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = rand(0.3, 0.6);
        this.g.puffs.spawn(x, y + rand(0.1, 0.3), z, Math.cos(a) * r, rand(0.3, 0.6), Math.sin(a) * r, rand(0.3, 0.6), 0xd9d6cf, rand(0.1, 0.2), rand(0.5, 0.8), 0.5);
      }
    } else if (this.g.extinguisherType === "BC") {
      // Ningún residuo húmedo: partículas finas de polvo/aire para CO2
      for (let i = 0; i < 8; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = rand(0.3, 0.6);
        this.g.puffs.spawn(x, y + rand(0.1, 0.3), z, Math.cos(a) * r, rand(0.2, 0.5), Math.sin(a) * r, rand(0.2, 0.4), 0xa0a0a0, rand(0.05, 0.15), rand(0.4, 0.6), 0.3);
      }
    } else if (this.g.extinguisherType === "D") {
      // Partículas grises finas de polvo metálico residual
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = rand(0.2, 0.5);
        this.g.puffs.spawn(x, y + rand(0.1, 0.3), z, Math.cos(a) * r, rand(0.2, 0.5), Math.sin(a) * r, rand(0.2, 0.4), 0x3b3832, rand(0.08, 0.2), rand(0.5, 0.7), 0.4);
      }
    } else if (this.g.extinguisherType === "K") {
      // Gotas suaves cálidas para químico húmedo
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = rand(0.3, 0.6);
        this.g.puffs.spawn(x, y + rand(0.1, 0.3), z, Math.cos(a) * r, rand(0.3, 0.6), Math.sin(a) * r, rand(0.3, 0.6), 0xffd1a8, rand(0.1, 0.2), rand(0.5, 0.8), 0.5);
      }
    } else if (this.g.extinguisherType === "ABC") {
      // Polvo blanco muy fino residual
      for (let i = 0; i < 8; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = rand(0.2, 0.5);
        this.g.puffs.spawn(x, y + rand(0.1, 0.3), z, Math.cos(a) * r, rand(0.2, 0.5), Math.sin(a) * r, rand(0.2, 0.4), 0xf5f5f5, rand(0.05, 0.15), rand(0.4, 0.6), 0.3);
      }
    }
    if (this.g.tutorial) this.g.training.handleTutorialFireOut();
    this.g.saves.checkpoint();
  }

  spreadFire() {
    const active = new Set(this.g.fires.map((f) => f.id));
    const activeRooms = new Set(this.g.fires.map((f) => f.spawn.room));
    let candidates = this.g.level.spawns.filter((s) => !active.has(s.furnitureId));
    if (candidates.length === 0) {
      this.g.panic = Math.min(100, this.g.panic + 10);
      this.g.spreadRemaining = 5;
      return;
    }
    const crossRoom = candidates.filter((s) => !activeRooms.has(s.room));
    if (crossRoom.length > 2) candidates = crossRoom;
    const spawn = candidates[Math.floor(Math.random() * candidates.length)];
    // fly a trail of embers from the closest burning spot
    let source: ActiveFire | null = null;
    let best = Infinity;
    for (const f of this.g.fires) {
      const d = Math.hypot(f.spawn.x - spawn.x, f.spawn.z - spawn.z);
      if (d < best) {
        best = d;
        source = f;
      }
    }
    if (source) {
      const sx = source.spawn.x;
      const sy = source.spawn.y + 1;
      const sz = source.spawn.z;
      const peak = 2.2 + best * 0.12;
      for (let i = 0; i <= 26; i++) {
        const t = i / 26;
        const px = sx + (spawn.x - sx) * t;
        const pz = sz + (spawn.z - sz) * t;
        const py = sy + (spawn.y + 0.4 - sy) * t + Math.sin(t * Math.PI) * peak;
        this.g.embers.spawn(px, py, pz, rand(-0.3, 0.3), rand(0.1, 0.8), rand(-0.3, 0.3), 0.5 + t * 0.6, t > 0.5 ? 0xffd27a : 0xff7a3c, 0.16, 0.04, 1);
      }
    }
    this.addFire(spawn, -0.45);
    this.g.panic = Math.min(100, this.g.panic + 9);
    this.g.shake = Math.max(this.g.shake, 0.55);
    this.g.zoomPunch = 0.8;
    audio.sfx("spread");
    buzz([40, 30, 60]);
    this.g.callbacks.onToast(
      `¡PROPAGACIÓN! ARDE ${spawn.room >= 0 ? spawn.roomName.toUpperCase() : "EL PASILLO"}`,
      "fire"
    );
    this.g.spreadRemaining = spreadDelayForFireCount(this.g.fires.length);
    this.g.saves.checkpoint();
  }

  addPuddle(x: number, z: number, target: number, color = 0x9fd6e6) {
    for (const p of this.g.puddles) {
      if (Math.hypot(p.x - x, p.z - z) < p.r * 0.6) {
        p.target = Math.min(1.5, Math.max(p.target, target) + 0.02);
        p.life = 12;
        p.color = color;
        return;
      }
    }
    this.g.puddles.push({ x, z, r: 0.1, target, life: 12, seed: Math.random(), color });
    if (this.g.puddles.length > 22) this.g.puddles.shift();
  }

  /** Test hook: exercise the targeting rules without running a full frame. */
  updateCombatForTest(dt: number) {
    this.updateCombat(dt);
  }

  /** Hasta dónde llega el chorro: crece con el control de focos. */
  get reach() { return SPRAY_RANGE * this.g.upgrades.skills.reach; }
  updateCombat(dt: number) {
    if (this.g.training.playerFallPhase !== "none" || (this.g.duel !== null && this.g.duel.countdown > 0)) {
      this.g.spraying = false;
      audio.spray(false);
      this.g.targetFire = null;
      this.g.targetInRange = false;
      return;
    }
    let target: ActiveFire | null = null;
    let best = Infinity;
    for (const fire of this.g.fires) {
      if (fire.age < 0) continue;
      const d = Math.hypot(this.g.player.x - fire.spawn.x, this.g.player.z - fire.spawn.z);
      if (!clearLine(this.g.level.walls, this.g.player.x, this.g.player.z, fire.spawn.x, fire.spawn.z)) continue;
      if (d < best) {
        best = d;
        target = fire;
      }
    }
    this.g.targetFire = target;
    this.g.targetInRange = !!target && best <= this.reach;
    this.g.nearHeat = best < DANGER_RADIUS;
    const wants = this.g.sprayHeld || this.g.sprayButton || this.g.pad.x || this.g.pad.rt || this.g.auto.wants;
    // Con la pala en la pata no hay extintor: el mismo botón cava.
    if (this.g.quests.armed) {
      if (wants && !this.g.shovelHeld) this.g.quests.strike();
      this.g.shovelHeld = wants;
      this.g.spraying = false;
      audio.spray(false);
      return;
    }
    if (!wants || this.g.nearHeat) {
      this.g.spraying = false;
      this.g.bloom?.dry();
      audio.spray(false);
      return;
    }
    this.g.spraying = true;
    // Con agua y sin foco a tiro, el chorro busca una raíz sedienta o una fogata encendida.
    this.soakAt = null;
    if (this.g.extinguisherType === "A" && !(target && best <= this.reach)) {
      const { x, z, facing } = this.g.player;
      const fire = this.g.camp?.litNear(x, z, facing);
      const tree = fire ? null : this.g.larder.aim(x, z, facing);
      if (fire) { this.soakAt = { x: fire.x, y: 0.3, z: fire.z }; this.g.camp!.wet(fire, dt); }
      else if (tree) { this.soakAt = { x: tree.x, y: 0.12, z: tree.z }; this.g.larder.water(tree, dt); }
      if (this.soakAt) this.g.player.facing = this.g.angleLerp(facing, Math.atan2(this.soakAt.x - x, this.soakAt.z - z), dt * 8);
    }
    // Agua tranquila sobre el pasto: al rato, algo brota.
    const still = !this.soakAt && Math.hypot(this.g.player.vx, this.g.player.vz) < 0.25 && !(target && best <= this.reach);
    if (this.g.bloom && this.g.extinguisherType === "A" && still) {
      const x = this.g.player.x + Math.sin(this.g.player.facing) * 1.7;
      const z = this.g.player.z + Math.cos(this.g.player.facing) * 1.7;
      if (this.g.surfaces?.at(x, z) === "grass" && !this.g.blocked(x, z, 0.3)) this.g.bloom.water(x, z, dt);
    } else this.g.bloom?.dry();
    this.g.holster.markXUsed();
    audio.spray(true);
    if (target && this.g.targetInRange) {
      const fireType = target.fireType;
      const canPutOut = canExtinguish(fireType, this.g.extinguisherType);
      const face = Math.atan2(target.spawn.x - this.g.player.x, target.spawn.z - this.g.player.z);
      this.g.player.facing = this.g.angleLerp(this.g.player.facing, face, dt * 12);
      if (canPutOut) {
        // Los focos de verdad cuestan; los de duelos y simulacros son de práctica, y el gran incendio lleva su propia cuenta.
        const slow = this.g.duel || this.g.trips.drill || this.g.reserve.blaze || this.g.demo ? 1 : SLOWER;
        target.hp -= ((56 + this.g.floor * 4.5) / slow) * this.g.upgrades.skills.speed(this.g.extinguisherType) * dt;
        target.hit = 1;
        if (target.hp <= 0) this.extinguishFire(target);
      } else if (this.g.simTime - this.g.lastWrongExtinguisherAt > 1.6) {
        // Extintor equivocado: el HP no baja. Aviso con límite de frecuencia.
        this.g.lastWrongExtinguisherAt = this.g.simTime;
        this.suffer(target);
      }
    }
  }

  /** Lo que ocurre de verdad con el extintor equivocado. Insistir enciende otro foco. */
  private suffer(fire: ActiveFire) {
    const { effect, title, lesson, spreads } = misuseOf(this.g.extinguisherType, fire.fireType);
    this.g.site?.wrong();
    const { x, y, z } = fire.spawn;
    this.g.misuse = this.g.misuse.fire === fire.id ? { fire: fire.id, count: this.g.misuse.count + 1 } : { fire: fire.id, count: 1 };
    // Nunca falta quien opine.
    const critic = this.g.npcs.filter((n) => n.role && Math.hypot(n.x - x, n.z - z) < 11).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    if (critic) { const pool = this.g.misuse.count > 1 ? WRONG_AGAIN : WRONG_JOKES; this.g.people.murmur(critic, pool[Math.floor(Math.random() * pool.length)], true); }
    this.g.marks.emitPopup(title, x, y + 1.35, z, `Fuego ${fire.fireType}: usa ${idealExtinguisherForFireType(fire.fireType)}`, "danger");
    this.g.callbacks.onToast(lesson, "fire");
    buzz(20);
    const ring = (count: number, run: (cos: number, sin: number, i: number) => void) => {
      for (let i = 0; i < count; i++) { const a = Math.random() * Math.PI * 2; run(Math.cos(a), Math.sin(a), i); }
    };
    if (effect === "shock") {
      ring(34, (c, s, i) => this.g.embers.spawn(x + c * 0.2, y + rand(0.1, 0.7), z + s * 0.2, c * rand(1.5, 5), rand(1, 5), s * rand(1.5, 5), rand(0.3, 0.8), i % 3 ? 0x9fe4ff : 0xfff6b0, 0.11, 0.02, 5));
      audio.sfx("hit", 0.9);
      this.g.shake = Math.max(this.g.shake, 0.5);
      // Calambrazo: se retrocede un paso.
      const back = Math.hypot(this.g.player.x - x, this.g.player.z - z) || 1;
      this.g.motion.tryMove(((this.g.player.x - x) / back) * 0.3, ((this.g.player.z - z) / back) * 0.3);
    } else if (effect === "blast" || effect === "boil") {
      ring(effect === "blast" ? 40 : 28, (c, s, i) => this.g.embers.spawn(x, y + 0.3, z, c * rand(1, 4), rand(2, 6.5), s * rand(1, 4), rand(0.5, 1.2), effect === "blast" ? (i % 2 ? 0xffffff : 0xffe9a0) : (i % 2 ? 0xff8a2c : 0xffd05c), 0.2, 0.04, 5));
      ring(12, (c, s) => this.g.puffs.spawn(x, y + 0.4, z, c * 1.3, rand(1, 2.6), s * 1.3, rand(0.8, 1.5), 0xfdf6e8, 0.4, 1.3, 0.8));
      audio.sfx("boom", 0.9);
      this.g.shake = Math.max(this.g.shake, 0.7);
      fire.hp = Math.min(fire.maxHp * 1.25, fire.hp + fire.maxHp * 0.2);
    } else if (effect === "splash") {
      ring(18, (c, s) => this.g.embers.spawn(x, y + 0.2, z, c * rand(1.5, 3.5), rand(0.8, 2.4), s * rand(1.5, 3.5), rand(0.4, 0.8), 0xff9a3c, 0.15, 0.03, 5));
      this.addPuddle(x, z, 1.3, 0xffb35c);
      audio.sfx("splash", 0.7);
    } else if (effect === "rekindle") {
      ring(8, (c, s) => this.g.puffs.spawn(x, y + 0.3, z, c * 0.6, rand(0.4, 1), s * 0.6, 0.9, 0xeef6fa, 0.3, 0.8, 0.8));
      fire.hp = Math.min(fire.maxHp, fire.hp + fire.maxHp * 0.1);
    }
    if (this.g.tutorial || this.g.scenarioId) return;
    this.g.panic = Math.min(100, this.g.panic + (effect === "useless" ? 2 : 5));
    if (!spreads || this.g.misuse.count < 2 || this.g.fires.length >= this.g.upgrades.skills.limit) return;
    // Segundo aviso sin cambiar de extintor: prende el mueble más cercano.
    const burning = new Set(this.g.fires.map((f) => f.id));
    const next = this.g.level.spawns.filter((spawn) => !burning.has(spawn.furnitureId))
      .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    if (!next) return;
    this.g.misuse.count = 0;
    this.addFire(next, -0.45);
    audio.sfx("spread");
    this.g.marks.emitPopup("¡Nuevo foco!", next.x, next.y + 1.2, next.z, undefined, "danger");
    this.g.saves.checkpoint();
  }

  /** Dónde cae el chorro cuando riega una raíz o apaga una fogata. */
  soakAt: { x: number; y: number; z: number } | null = null;
  emitWater(dt: number) {
    const tip = this.g.rig.nozzleTip.getWorldPosition(this.g.tmpV);
    const target = this.g.tmpV2;
    const locked = this.g.targetFire && this.g.targetInRange;
    if (!locked && this.soakAt) target.set(this.soakAt.x, this.soakAt.y, this.soakAt.z);
    else if (locked && this.g.targetFire) {
      target.set(this.g.targetFire.spawn.x, this.g.targetFire.spawn.y + 0.35, this.g.targetFire.spawn.z);
    } else {
      target.set(
        this.g.player.x + Math.sin(this.g.player.facing) * (this.reach * 0.8),
        0.02,
        this.g.player.z + Math.cos(this.g.player.facing) * (this.reach * 0.8)
      );
      if (!clearLine(this.g.level.walls, tip.x, tip.z, target.x, target.z)) {
        let clearDistance = 0;
        let blockedDistance = 1;
        const dx = target.x - tip.x;
        const dz = target.z - tip.z;
        for (let i = 0; i < 7; i++) {
          const middle = (clearDistance + blockedDistance) / 2;
          if (clearLine(this.g.level.walls, tip.x, tip.z, tip.x + dx * middle, tip.z + dz * middle)) clearDistance = middle;
          else blockedDistance = middle;
        }
        target.set(tip.x + dx * clearDistance, 0.5, tip.z + dz * clearDistance);
      }
    }
    const dx = target.x - tip.x;
    const dy = target.y - tip.y;
    const dz = target.z - tip.z;
    const dist = Math.hypot(dx, dz);
    const T = clamp(dist / 7.2, 0.16, 0.7);
    // Tasa de partículas por agente: A=agua ABC=espuma BC=CO2 D=polvo K=químico
    const rate = this.g.mobile ? 150 : 210;
    this.g.sprayAccum += dt * rate;
    while (this.g.sprayAccum >= 1) {
      this.g.sprayAccum -= 1;
      const j = 1 + rand(-0.05, 0.05);
      const tt = T * j;
      const vx = dx / tt + rand(-0.25, 0.25);
      const vz = dz / tt + rand(-0.25, 0.25);
      const vy = dy / tt - 0.5 * GRAVITY * tt + rand(-0.2, 0.2);
      const c = Math.random();
      // Color y tipo de partícula por extintor
      let color: number;
      let pool: typeof this.g.water;
      switch (this.g.extinguisherType) {
        case "A": { // Agua azul clara
          color = c > 0.66 ? 0xe9fbff : 0xbfe8f2;
          pool = this.g.water;
          break;
        }
        case "ABC": { // Polvo blanco
          color = 0xf5f5f5;
          pool = this.g.puffs;
          break;
        }
        case "BC": { // CO2 gris
          color = 0xa0a0a0;
          pool = this.g.puffs;
          break;
        }
        case "D": { // Polvo metálico oscuro
          color = 0x3b3832;
          pool = this.g.puffs;
          break;
        }
        case "K": { // Químico húmedo: gotas cálidas
          color = Math.random() > 0.5 ? 0xffd9b5 : 0xffe7cc;
          pool = this.g.water;
          break;
        }
        case "B": { // Espuma AFFF: gotas de espuma
          color = Math.random() > 0.5 ? 0xe8f4f8 : 0xd4edf5;
          pool = this.g.water;
          break;
        }
        case "X": { // Queso derretido amarillo: gotas espesas doradas
          color = Math.random() > 0.5 ? 0xffd84d : 0xf2b632;
          pool = this.g.water;
          break;
        }
        default: {
          color = c > 0.66 ? 0xe9fbff : c > 0.33 ? 0xbfe8f2 : 0x8fd3ea;
          pool = this.g.water;
      }
      }
      const spawnPool = pool === this.g.water ? this.g.water : this.g.puffs;
      spawnPool.spawn(
        tip.x + rand(-0.02, 0.02),
        tip.y + rand(-0.02, 0.02),
        tip.z + rand(-0.02, 0.02),
        vx,
        vy,
        vz,
        locked ? T + 0.03 : T + 0.04,
        color,
        rand(0.08, 0.11),
        rand(0.16, 0.22),
        0.92
      );
    }
    // splash at impact + nozzle mist
    this.g.splashAccum += dt;
    if (this.g.splashAccum > 0.03) {
      this.g.splashAccum = 0;
      if (locked) {
        const agent = sprayAgent(this.g.extinguisherType);
        if (this.g.extinguisherType === "X") {
          // Salpicadura de queso derretido amarillo.
          for (let i = 0; i < 2; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = rand(0.8, 2.2);
            this.g.water.spawn(target.x, target.y, target.z, Math.cos(a) * sp, rand(1.5, 3.2), Math.sin(a) * sp, 1, Math.random() > 0.5 ? 0xffd84d : 0xf2b632, 0.07, 0.04, 0.9);
          }
        } else if (agent !== "gas") {
          for (let i = 0; i < 2; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = rand(0.8, 2.2);
            if (agent === "liquid") {
              const [c1, c2] = liquidDropColors(this.g.extinguisherType);
              const splashColor = Math.random() > 0.5 ? c1 : c2;
              this.g.water.spawn(target.x, target.y, target.z, Math.cos(a) * sp, rand(1.5, 3.2), Math.sin(a) * sp, 1, splashColor, 0.07, 0.04, 0.9);
            } else {
              // Polvo: nube de partículas, nunca gotas de agua.
              const powderColor = this.g.extinguisherType === "D" ? 0x3b3832 : 0xf5f5f5;
              this.g.puffs.spawn(target.x, target.y, target.z, Math.cos(a) * sp * 0.6, rand(0.5, 1.3), Math.sin(a) * sp * 0.6, rand(0.5, 1.0), powderColor, rand(0.15, 0.3), rand(0.6, 1.0), 0.7);
            }
          }
        }
      }
      // Partículas de pulverización por agente
      let mistColor: number;
      switch (this.g.extinguisherType) {
        case "A": mistColor = 0xbfe8f2; break;
        case "ABC": mistColor = 0xf5f5f5; break;
        case "BC": mistColor = 0xa0a0a0; break;
        case "D": mistColor = 0x3b3832; break;
        case "K": mistColor = 0xffd9b5; break;
        case "B": mistColor = 0xe8f4f8; break; // espuma AFFF
        case "X": mistColor = 0xffd84d; break; // queso derretido
        default: mistColor = 0xbfe8f2; break;
      }
      this.g.puffs.spawn(tip.x, tip.y, tip.z, dx * 0.15, 0.25, dz * 0.15, 0.45, mistColor, 0.08, 0.32, 0.35);
    }
  }
}
