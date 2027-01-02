import { waveSizes, zoneEase } from "../rules/zoneLevel";
import * as THREE from "three";
import type { ScenarioDef } from "../world/scenarios";
import { CAMPER_CAST, HELPER_LOOKS, type RabbitLook } from "../actors/rabbitCast";
import { LEAVE_TIME } from "../actors/gestures";
import { SCENARIO_CALM_BONUS_TIME } from "../rules/balance";
import { animateRabbit, createRabbit } from "../actors/npc";
import { audio } from "../audio/audio";
import { buzz } from "../input/pad";
import { getScenario } from "../world/scenarios";
import { northEdge, southEdge } from "../world/levelShape";
import { CAMPERS, clamp, rand } from "./constants";
import type { ActiveFire, GameNpc, ScenarioDialogueOption } from "./types";
import { INSTRUCTOR_CHAT } from "../dialogue/moreLines";
import { calmTime } from "../rules/trades";
import { has } from "../rules/unlocks";
import { System } from "./system";

/** Control de focos de cada zona: oleadas, ayudantes y mejoras. */
export class Waves extends System {
  spawnScenarioRabbit(def: ScenarioDef) {
    const busy = new Set(this.g.npcs.map((npc) => npc.id));
    const free = this.g.level.npcSpots.filter((spot) =>
      !busy.has(spot.id) && Math.hypot(spot.x - this.g.player.x, spot.z - this.g.player.z) > 4.5,
    );
    if (!free.length) return;
    const spot = free[Math.floor(Math.random() * free.length)];
    // Llega alguien que no esté ya en el campamento: nunca hay dos iguales.
    const present = new Set(this.g.npcs.map((n) => n.name));
    const visitors = this.g.siteDef?.visitors;
    if (visitors) {
      const next = visitors.map((_, i) => i).filter((i) => !present.has(visitors[i].name));
      if (next.length) this.g.npcs.push(this.g.people.makeVisitor(spot, next[Math.floor(Math.random() * next.length)]));
      return;
    }
    const absent = CAMPERS.filter((i) => !present.has(`Conejo ${CAMPER_CAST[i].name}`));
    const index = absent.length ? absent[Math.floor(Math.random() * absent.length)] : 0;
    this.g.npcs.push(this.g.people.makeCamper(spot, def.costume, index));
    audio.sfx("rabbit-chatter", 0.4);
  }

  spawnScenarioFire() {
    const active = new Set(this.g.fires.map((f) => f.id));
    const free = this.g.level.spawns.filter((spawn) => !active.has(spawn.furnitureId) && (this.g.site?.allows(spawn) ?? true) && !!spawn.out === this.g.waveOut);
    const away = free.filter((spawn) => Math.hypot(spawn.x - this.g.player.x, spawn.z - this.g.player.z) > 2.6);
    let pool = away.length ? away : free;
    if (!pool.length) return;
    // Fuera hay mucho terreno: el siguiente foco sale entre los más cercanos.
    if (this.g.waveOut || this.g.stage.raid) pool = [...pool].sort((a, b) => Math.hypot(a.x - this.g.player.x, a.z - this.g.player.z) - Math.hypot(b.x - this.g.player.x, b.z - this.g.player.z)).slice(0, 5);
    const spawn = pool[Math.floor(Math.random() * pool.length)];
    this.g.firefight.addFire(spawn, -0.7);
    audio.sfx("spread", 0.55);
  }

  /** Calmar un conejo en un escenario: se va de la escena y deja puntos. */
  calmScenarioRabbit(npc: GameNpc, runs = false) {
    this.g.npcs = this.g.npcs.filter((n) => n !== npc);
    if (runs) {
      npc.panicSign.visible = false;
      this.g.calm.leaving.push({ npc, left: LEAVE_TIME, way: Math.atan2(npc.x - this.g.player.x, npc.z - this.g.player.z) });
    } else {
      this.g.actorsGroup.remove(npc.rig.root);
      npc.rig.dispose();
    }
    const by = this.g.helperName;
    if (this.g.duel) (by ? this.g.duel.them : this.g.duel.me).rabbits += 1;
    if (this.g.helperScores) this.g.scenarioCalmed += 1;
    this.g.rescuedCount = this.g.scenarioCalmed;
    const bonus = SCENARIO_CALM_BONUS_TIME + calmTime(this.g.upgrades.skills);
    this.g.scenarioTime += bonus;
    const points = 90 + Math.round(this.g.scenarioIntensity * 25);
    if (this.g.helperScores) {
      this.g.score += points;
      this.g.marks.emitPopup(`+${points}`, npc.x, 1.55, npc.z, by ? `Con ${by}` : this.g.duel ? "¡Calmado!" : `¡Calmado! +${bonus} s`, "score");
    } else this.g.marks.emitPopup(by ?? "", npc.x, 1.55, npc.z, "calmó a un conejo", "danger");
    audio.sfx("rescue");
    buzz([12, 18, 12]);
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(0.7, 2.2);
      this.g.puffs.spawn(npc.x, 0.4, npc.z, Math.cos(a) * sp, rand(1.0, 2.4), Math.sin(a) * sp, rand(0.7, 1.2), 0xa9e6b8, 0.18, 0.5, 0.6);
    }
    this.g.scenarioRabbitTimer = Math.min(this.g.scenarioRabbitTimer, 8 + Math.random() * 6);
    this.g.report.emitHud();
  }

  openWaveMenu(npc: GameNpc) {
    // Antes de la práctica del Forestal, quien dirige los focos solo conversa.
    if (!has("oleadas")) { this.g.talk.openScenarioDialogue(npc, npc.name, this.g.chats.nextLine("inst-chat", this.g.site?.plan.lessons ?? INSTRUCTOR_CHAT), [{ id: "inst-chat", label: "Cuéntame más" }, { id: "close", label: "¡Hasta luego!" }]); return; }
    const options: ScenarioDialogueOption[] = [
      ...(this.g.level.spawns.some((s) => !s.out) ? [{ id: "wave-yes", label: this.g.level.outside ? "Sí, aquí al lado" : "Sí" }] : []),
      ...(this.g.level.spawns.some((s) => s.out) ? [{ id: "wave-out", label: this.g.level.spawns.every((s) => s.out) ? "Sí" : "Sí, en los alrededores" }] : []),
      { id: "inst-chat", label: "Hablar" },
      { id: "wave-no", label: "No" },
    ];
    this.g.talk.openScenarioDialogue(
      npc,
      npc.name,
      this.g.site
        ? `${this.g.chats.nextLine("site-open", [this.g.site.plan.open, "¿Diste la ronda? Cada descuido corregido es un foco menos en la oleada."])} ¿Empezamos una oleada?`
        : "¿Quieres iniciar una oleada de focos? Puedes elegir de 10, 20, 30 o 40 focos.",
      options,
    );
  }

  openWaveSizeMenu(npc: GameNpc, def: ScenarioDef) {
    const options: ScenarioDialogueOption[] = waveSizes(def.id, def.waves).map((size) => ({
      id: `wave:${size}`,
      label: `${size} focos`,
    }));
    options.push({ id: "wave-no", label: "No" });
    this.g.talk.openScenarioDialogue(npc, npc.name, "Elige el tamaño de la oleada.", options);
  }

  startScenarioWave(def: ScenarioDef, npc: GameNpc, size: number) {
    if (this.g.scenarioTimedOut) return;
    this.beginScenarioWave(def, size);
    const spared = size - this.g.scenarioRemaining;
    this.g.talk.openScenarioDialogue(
      npc,
      npc.name,
      this.g.site
        ? `¡Oleada ${this.g.scenarioWave + 1}! ${spared ? `Serán ${this.g.scenarioRemaining} focos: tu ronda evitó ${spared}. ` : `Serán ${this.g.scenarioRemaining} focos. `}${this.g.waveOut ? "Arde el pasto, la leña y algún cuadro eléctrico: mira la letra y sigue las flechas." : this.g.site.plan.first ?? "Primero, la parada de emergencia."} Después, el extintor que toque: hay varios repartidos.`
        : `¡Oleada ${this.g.scenarioWave + 1} de ${size} focos! Aparecerán en tandas. Apágalos todos antes de que se acabe el tiempo.`);
  }

  beginScenarioWave(def: ScenarioDef, size: number) {
    const waveNumber = this.g.scenarioWave + 1;
    this.g.scenarioWaveActive = true;
    this.g.camp?.douse();
    if (this.g.site) size = this.g.site.begin(size, this.g.waveOut);
    this.g.scenarioRemaining = size;
    this.g.scenarioSpawnTimer = 0.4;
    this.g.scenarioRabbitTimer = 12 + Math.random() * 6;
    this.g.scenarioTime = def.startTime + 20 + (this.g.waveOut ? 25 : 0) + (this.g.purse.has("araucaria") ? 20 : 0);
    this.g.scenarioTimedOut = false;
    this.g.scenarioIntensity = clamp(1 + this.g.scenarioWave * 0.6, 1, 5);
    this.g.scenarioTick = -1;
    audio.sfx("clear", 0.45);
    this.g.callbacks.onToast(`¡OLEADA ${waveNumber}! ${size} FOCOS · ¡A TRABAJAR!`, "fire");
  }

  makeScenarioHole(x: number, z: number): THREE.Group {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    const discGeo = new THREE.CircleGeometry(0.44, 22);
    const discMat = new THREE.MeshBasicMaterial({ color: 0x120b07, transparent: true, opacity: 0.96, depthWrite: false });
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.037;
    disc.renderOrder = 5;
    const rimGeo = new THREE.TorusGeometry(0.44, 0.075, 8, 22);
    const rimMat = new THREE.MeshToonMaterial({ color: 0x6e4b2c });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.03;
    group.add(disc, rim);
    return group;
  }

  spawnScenarioHelper(fire: ActiveFire, look?: RabbitLook) {
    const angle = Math.atan2(-fire.spawn.z, -fire.spawn.x) + (Math.random() - 0.5) * 0.8;
    const hx = clamp(fire.spawn.x + Math.cos(angle) * 1.9, -this.g.level.width / 2 + 1.4, this.g.level.width / 2 - 1.4);
    const hz = clamp(fire.spawn.z + Math.sin(angle) * 1.9, northEdge(this.g.level) + 1.4, southEdge(this.g.level) - 1.4);
    const rig = createRabbit(this.g.mobile, { costume: "overol", look: look ?? HELPER_LOOKS[this.g.scenarioHelpers.length % HELPER_LOOKS.length] });
    rig.root.position.set(hx, -1.1, hz);
    this.g.actorsGroup.add(rig.root);
    const hole = this.makeScenarioHole(hx, hz);
    hole.scale.setScalar(0.01);
    this.g.levelGroup.add(hole);
    this.g.scenarioHelpers.push({
      rig,
      x: hx,
      z: hz,
      facing: 0,
      holeX: hx,
      holeZ: hz,
      targetX: fire.spawn.x,
      targetZ: fire.spawn.z,
      fireId: fire.id,
      phase: "open",
      timer: 0,
      seed: Math.random(),
      hole,
    });
    audio.sfx("rubble", 0.4);
  }

  private finishScenarioTimeout() {
    if (this.g.stage.rescued()) return;
    this.g.scenarioTimedOut = false;
    this.g.callbacks.onToast("LOS CONEJOS BOMBEROS APAGARON LOS FOCOS · LA OLEADA NO CUENTA", "info");
    const instructor = this.g.npcs.find((n) => n.role === "instructor") ?? null;
    if (instructor && !this.g.talk.scenarioDialogue && Math.hypot(instructor.x - this.g.player.x, instructor.z - this.g.player.z) < 5) {
      this.g.talk.openScenarioDialogue(
        instructor,
        instructor.name,
        "Esta vez no se pudo. Mis conejos bomberos apagaron los focos. La oleada no cuenta; habla conmigo cuando quieras intentarlo otra vez.",
      );
    }
    this.g.report.emitHud();
  }

  private updateScenarioHelpers(dt: number) {
    if (!this.g.scenarioHelpers.length) return;
    for (let i = this.g.scenarioHelpers.length - 1; i >= 0; i--) {
      const h = this.g.scenarioHelpers[i];
      h.timer += dt;
      const t = this.g.simTime + h.seed * 10;
      let y = 0;
      let moving = false;
      if (h.phase === "open") {
        const k = Math.min(1, h.timer / 0.35);
        const c1 = 1.70158;
        const c3 = c1 + 1;
        const s = k >= 1 ? 1 : 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
        h.hole.scale.setScalar(Math.max(0.01, s));
        y = -1.1;
        if (k >= 1) {
          h.phase = "rise";
          h.timer = 0;
        }
      } else if (h.phase === "rise") {
        const k = Math.min(1, h.timer / 0.4);
        const ease = k * k * (3 - 2 * k);
        y = -1.1 * (1 - ease);
        h.facing = Math.atan2(h.targetX - h.x, h.targetZ - h.z);
        if (k >= 1) {
          y = 0;
          h.phase = "toFire";
          h.timer = 0;
        }
      } else if (h.phase === "toFire") {
        const dx = h.targetX - h.x;
        const dz = h.targetZ - h.z;
        const dist = Math.hypot(dx, dz);
        h.facing = Math.atan2(dx, dz);
        if (dist > 0.95) {
          const step = Math.min(dist, 3.1 * dt);
          h.x += (dx / dist) * step;
          h.z += (dz / dist) * step;
          moving = true;
        } else {
          h.phase = "spray";
          h.timer = 0;
        }
      } else if (h.phase === "spray") {
        h.facing = Math.atan2(h.targetX - h.x, h.targetZ - h.z);
        if (Math.random() < dt * 18) {
          this.g.puffs.spawn(h.targetX + rand(-0.3, 0.3), 0.4 + rand(0, 0.8), h.targetZ + rand(-0.3, 0.3), rand(-0.2, 0.2), rand(0.5, 1.2), rand(-0.2, 0.2), rand(0.5, 0.9), 0xf6f4ee, 0.25, 0.9, 0.6);
        }
        if (h.timer >= 0.9) {
          const idx = this.g.fires.findIndex((f) => f.id === h.fireId);
          if (idx >= 0) {
            const [fire] = this.g.fires.splice(idx, 1);
            fire.dying = 0.5;
            this.g.dyingFires.push(fire);
            for (let k = 0; k < 12; k++) {
              const a = Math.random() * Math.PI * 2;
              const sp = rand(0.6, 1.8);
              this.g.puffs.spawn(fire.spawn.x, 0.4 + rand(0, 0.8), fire.spawn.z, Math.cos(a) * sp, rand(0.8, 2), Math.sin(a) * sp, rand(0.6, 1.1), 0xf6f4ee, 0.25, 0.9, 0.6);
            }
            { const heard = this.g.hearing(h.x, h.z, 6); if (heard > 0) audio.sfx("sizzle", 0.5 * heard); }
          }
          h.phase = "return";
          h.timer = 0;
        }
      } else if (h.phase === "return") {
        const dx = h.holeX - h.x;
        const dz = h.holeZ - h.z;
        const dist = Math.hypot(dx, dz);
        h.facing = Math.atan2(dx, dz);
        if (dist > 0.12) {
          const step = Math.min(dist, 3.2 * dt);
          h.x += (dx / dist) * step;
          h.z += (dz / dist) * step;
          moving = true;
        } else {
          h.phase = "sink";
          h.timer = 0;
        }
      } else if (h.phase === "sink") {
        const k = Math.min(1, h.timer / 0.4);
        const ease = k * k * (3 - 2 * k);
        y = -1.1 * ease;
        if (k >= 1) {
          h.phase = "close";
          h.timer = 0;
        }
      } else if (h.phase === "close") {
        const k = Math.min(1, h.timer / 0.3);
        h.hole.scale.setScalar(Math.max(0.01, 1 - k));
        y = -1.1;
        if (k >= 1) {
          this.g.actorsGroup.remove(h.rig.root);
          h.rig.dispose();
          this.g.levelGroup.remove(h.hole);
          h.hole.traverse((o) => {
            if (o instanceof THREE.Mesh) {
              o.geometry.dispose();
              if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
              else o.material.dispose();
            }
          });
          this.g.scenarioHelpers.splice(i, 1);
          if (!this.g.scenarioHelpers.length && this.g.scenarioTimedOut) this.finishScenarioTimeout();
          continue;
        }
      }
      h.rig.root.position.set(h.x, y, h.z);
      h.rig.root.rotation.y = h.facing;
      animateRabbit(h.rig, moving ? "walk" : "safe", false, moving ? 1 : 0, t, dt);
    }
  }

  /** Cuánto falta para que prenda uno más aunque no se haya apagado ninguno. */
  private surge = 20;
  private timeoutScenarioWave(def: ScenarioDef, why = "SE ACABÓ EL TIEMPO") {
    this.g.scenarioTime = 0;
    this.g.scenarioWaveActive = false;
    this.g.scenarioRemaining = 0;
    this.g.site?.rest();
    const active = [...this.g.fires];
    audio.sfx("thud", 0.6);
    if (!active.length) {
      this.g.callbacks.onToast(`${why} · LA OLEADA NO CUENTA`, "fire");
      this.g.report.emitHud();
      return;
    }
    for (const fire of active) this.spawnScenarioHelper(fire);
    this.g.scenarioTimedOut = true;
    this.g.callbacks.onToast(`¡${why}! ${def.fireType === "A" ? "LOS CONEJOS BOMBEROS APAGAN LOS FOCOS" : "LA OLEADA NO CUENTA"}`, "fire");
    this.g.report.emitHud();
  }

  updateScenario(dt: number) {
    const def = getScenario(this.g.scenarioId!);
    if (!def) return;
    this.g.company.updateHelpers(dt);
    if (this.g.place !== this.g.home) return;
    this.g.roads.traffic?.update(dt);
    this.g.mishaps.update(dt);
    this.g.aid.update(dt);
    this.g.roadside.update(dt);
    this.g.rivers.update(dt); this.g.picnicKit.update(dt, this.g.simTime);
    this.g.dump.update(dt);
    this.g.gadgets.update(dt);
    if (this.g.trial.update(dt)) { this.updateScenarioHelpers(dt); return; }
    this.g.cares.updateSpill(dt);
    this.g.cares.updateDelivery(dt);
    if (this.g.scenarioId === "reserva") this.g.reserve.updateReserve(dt);
    if (this.g.reserve.blaze) { this.updateScenarioHelpers(dt); return; }
    this.g.shows.updateGag(dt);
    this.g.shows.updateTale(dt);
    this.g.shows.updateMoment(dt);
    this.g.site?.update(dt);
    this.g.trips.updateDrill(dt);
    if (this.g.duel) {
      this.g.duels.updateDuel(dt);
      return;
    }
    this.updateScenarioHelpers(dt);
    if (this.g.stage.raid) { this.g.stage.updateRaid(dt); return; }
    // Conejos campistas: se reponen hasta el máximo también entre oleadas.
    const wildCount = this.g.npcs.filter((npc) => !npc.role).length;
    this.g.scenarioRabbitTimer -= dt;
    if (this.g.scenarioRabbitTimer <= 0 && wildCount < def.maxRabbits && !this.g.cares.shut) {
      this.spawnScenarioRabbit(def);
      this.g.scenarioRabbitTimer = 8 + Math.random() * 8;
    }
    // Entre oleadas el campamento está en calma: el tiempo no corre.
    if (!this.g.scenarioWaveActive) {
      this.g.scenarioTick = -1;
      if (this.g.scenarioTime > 0) this.g.scenarioTime = 0;
      return;
    }
    this.g.scenarioTime -= dt;
    if (this.g.scenarioTime <= 0) {
      this.timeoutScenarioWave(def);
      return;
    }
    this.g.scenarioIntensity = clamp(1 + this.g.scenarioWave * 0.6 + Math.min(1.4, this.g.fires.length * 0.2), 1, 5);
    this.g.scenarioSpawnTimer -= dt;
    // El calor también gana: demasiados focos a la vez y hay que retirarse.
    const { limit } = this.g.upgrades.skills;
    if (this.g.fires.length >= limit) { this.timeoutScenarioWave(def, `DEMASIADO CALOR: ${limit} FOCOS A LA VEZ`); return; }
    // Siempre hay unos pocos ardiendo; si se tarda, cada tanto prende uno más.
    this.surge = this.g.fires.length ? this.surge - dt : 0;
    const target = Math.min(limit - 2, Math.max(1, def.maxFires - 1 + zoneEase(this.g.scenarioId).fires + Math.floor(this.g.scenarioWave / 2))), push = this.g.fires.length >= target && this.surge <= 0;
    if (push || this.g.fires.length < target) this.surge = Math.max(9, 24 - this.g.scenarioWave * 2) / this.g.fireWeather;
    if (this.g.scenarioRemaining > 0 && (push || this.g.fires.length < target)) {
      if (this.g.scenarioSpawnTimer <= 0) {
        this.spawnScenarioFire();
        this.g.scenarioRemaining -= 1;
        this.g.scenarioSpawnTimer = Math.max(0.3, (0.85 - this.g.scenarioWave * 0.07) / this.g.fireWeather);
      }
    } else {
      this.g.scenarioSpawnTimer = Math.max(this.g.scenarioSpawnTimer, 0.35);
    }

    // Oleada superada: todos los focos apagados y ninguno pendiente.
    if (this.g.scenarioRemaining <= 0 && this.g.fires.length === 0) {
      const clearedWave = this.g.scenarioWave + 1;
      this.g.scenarioWave = clearedWave;
      this.g.scenarioWaveActive = false;
      this.g.course.note({ kind: "wave", id: this.g.scenarioId ?? undefined });
      this.g.stage.roots.cleared();
      const reward = 80 + 40 * clearedWave;
      this.g.scenarioPoints += reward;
      this.g.score += reward;
      this.g.saves.saveScenarioProgress();
      this.g.cheer = 1;
      this.g.marks.emitPopup(`+${reward}`, this.g.player.x, 1.8, this.g.player.z, `OLEADA ${clearedWave} SUPERADA`, "score");
      this.g.callbacks.onToast(`¡OLEADA ${clearedWave} SUPERADA! +${reward} PUNTOS PARA EL BOMBERO`, "good");
      audio.sfx("clear", 0.75);
      buzz([20, 40, 20]);
      this.g.burstConfetti(this.g.player.x, 1.2, this.g.player.z, 28);
      const instructor = this.g.npcs.find((n) => n.role === "instructor") ?? null;
      const report = this.g.site?.finish();
      if (report && !this.g.talk.scenarioDialogue) this.g.talk.openScenarioDialogue(null, "Conejo Instructor", `¡Oleada ${clearedWave} superada! ${report}`);
      else if (!this.g.talk.scenarioDialogue && instructor && Math.hypot(instructor.x - this.g.player.x, instructor.z - this.g.player.z) < 5) {
        this.g.talk.openScenarioDialogue(
          instructor,
          instructor.name,
          `¡Oleada ${clearedWave} superada! Ganas ${reward} puntos. Descansa, canjea mejoras con el Conejo Bombero y habla conmigo para la siguiente oleada.`);
      }
      this.g.report.emitHud();
      return;
    }

    const whole = Math.ceil(this.g.scenarioTime);
    if (whole <= 5 && whole !== this.g.scenarioTick) {
      this.g.scenarioTick = whole;
      audio.sfx("thud", 0.55);
    }
  }
}
