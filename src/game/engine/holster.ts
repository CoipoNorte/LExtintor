import * as THREE from "three";
import { envelope, SWAP_TIME, swapFlight } from "../actors/gestures";
import { audio } from "../audio/audio";
import { buildExtinguisher } from "../furniture/extinguisherModel";
import { mergeSolid } from "../render/mergeSolid";
import { EXTINGUISHER_NAMES, type ExtinguisherType } from "../rules/extinguishers";
import { xStationForLevel } from "../world/levelShape";
import type { ExtinguisherStation } from "../world/levelTypes";
import { getScenario } from "../world/scenarios";
import { clamp, EXTINGUISHER_SFX_MAP } from "./constants";
import { System } from "./system";

/** Extintores a mano: el soporte del piso, cambiar uno por otro con su gesto y el Tipo X. */
export class Holster extends System {
  /** Cambio de extintor a la vista: el viejo va al soporte y el nuevo, a la espalda. */
  swapping: { t: number; x: number; z: number; models: [THREE.Object3D, THREE.Object3D]; placed: boolean } | null = null;
  swapModels = new Map<ExtinguisherType, THREE.Object3D>();
  xUnlocked = false;
  xEnabled = false;
  /** Extintores del piso: grupo aparte, porque cambian de sitio. */
  rack: { group: THREE.Group; junk: Array<{ dispose: () => void }>; signs: THREE.Object3D[] } | null = null;

  clearRack() {
    if (!this.rack) return;
    const { group, junk, signs } = this.rack;
    this.g.world.signs = this.g.world.signs.filter((sign) => !signs.includes(sign));
    group.removeFromParent();
    for (const item of junk) item.dispose();
    this.rack = null;
  }

  /** Vuelve a montar los extintores del piso tal como están ahora. */
  refreshRack() {
    this.clearRack();
    if (!this.g.swaps) return;
    const before = this.g.world.signs.length;
    const group = new THREE.Group();
    const junk: Array<{ dispose: () => void }> = [];
    this.g.world.buildExtinguisherStations(group, this.g.level.extinguisherStations, junk);
    // Las piezas lisas de todos, en una sola malla.
    group.updateMatrixWorld(true);
    const solid: THREE.Mesh[] = [];
    group.traverse((o) => { if (o instanceof THREE.Mesh && !o.userData.dynamic && o.material instanceof THREE.MeshLambertMaterial) solid.push(o); });
    const merged = mergeSolid(solid);
    for (const mesh of solid) mesh.removeFromParent();
    if (merged) {
      const material = new THREE.MeshLambertMaterial({ vertexColors: true });
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = mesh.receiveShadow = !this.g.mobile;
      group.add(mesh);
      junk.push(merged, material);
    }
    this.g.levelGroup.add(group);
    this.rack = { group, junk, signs: this.g.world.signs.slice(before) };
  }

  /** Cambia de extintor (tecla secundaria B por defecto, botón táctil o mando). */
  cycleExtinguisher() {
    if (this.g.phase !== "playing" || this.g.paused) return;
    // En supervivencia el extintor está fijado al del escenario.
    if (this.g.scenarioId && !this.g.site) return;
    // Se coge el del sitio y el que llevabas se queda ahí.
    const station = this.nearbyStation();
    if (station && station.extinguisher !== this.g.extinguisherType) {
      const left = this.g.extinguisherType;
      this.g.extinguisherType = station.extinguisher;
      this.startSwap(station, left);
      if (this.g.swaps) {
        station.extinguisher = left;
        this.g.world.emitLevelInfo();
        this.g.callbacks.onToast(`Llevas el ${EXTINGUISHER_NAMES[this.g.extinguisherType]}. Aquí queda el ${EXTINGUISHER_NAMES[left]}.`, "info");
        this.g.saves.checkpoint();
      }
    }
    this.g.rig.setExtinguisher(this.g.extinguisherType);
    audio.init(); audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[this.g.extinguisherType]); audio.playSwitch();
    this.g.switchAnim = this.swapping ? 0 : 1;
    this.g.marks.emitPopup(EXTINGUISHER_NAMES[this.g.extinguisherType], this.g.player.x, 1.5, this.g.player.z, undefined, "info");
    this.g.report.emitHud();
  }

  setExtinguisher(type: ExtinguisherType) {
    // Venga de donde venga, no puede haber dos iguales: el que se deja ocupa su sitio.
    const twin = this.g.swaps && type !== this.g.extinguisherType ? this.g.level?.extinguisherStations.find((st) => st.extinguisher === type) : undefined;
    if (twin) { twin.extinguisher = this.g.extinguisherType; this.refreshRack(); this.g.world.emitLevelInfo(); }
    this.g.extinguisherType = type;
    this.g.rig.setExtinguisher(type);
    audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[type]); audio.playSwitch();
    this.g.switchAnim = 1;
    this.g.report.emitHud();
  }

  /** El Tipo X está en juego: se ganó al terminar y el jugador lo tiene activado. */
  xAvailable(): boolean {
    return this.xUnlocked && this.xEnabled;
  }

  /** Fija si se ganó el Tipo X y si se quiere usar. Surte efecto en el acto, también a mitad de piso. */
  setX(unlocked: boolean, enabled: boolean) {
    this.xUnlocked = unlocked;
    this.xEnabled = enabled;
    this.syncXStation();
    this.g.world.emitLevelInfo();
    this.g.report.emitHud();
  }

  /** Pone o retira la estación del Tipo X y quita el extintor de las manos si ya no toca. */
  syncXStation() {
    if (!this.g.level) return;
    const { level } = this.g;
    const hand = (type: ExtinguisherType) => { this.g.extinguisherType = type; this.g.rig.setExtinguisher(type); audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[type]); };
    if (this.g.swaps && this.xAvailable()) {
      if (this.g.extinguisherType !== "X" && !level.extinguisherStations.some((st) => st.extinguisher === "X")) level.extinguisherStations = [...level.extinguisherStations, xStationForLevel(level)];
    } else if (this.g.swaps) {
      // Fuera el Tipo X, esté donde esté. Lo que ocupaba su puesto vuelve a manos o al hueco que deja.
      const post = level.extinguisherStations.find((st) => st.id === "station-X" && st.extinguisher !== "X");
      const holder = level.extinguisherStations.find((st) => st.extinguisher === "X");
      if (this.g.extinguisherType === "X") hand(post?.extinguisher ?? "ABC");
      else if (post && holder) holder.extinguisher = post.extinguisher;
      level.extinguisherStations = level.extinguisherStations.filter((st) => st.id !== "station-X" && st.extinguisher !== "X" && st.extinguisher !== this.g.extinguisherType);
    } else {
      level.extinguisherStations = level.extinguisherStations.filter((st) => st.extinguisher !== "X");
      if (this.g.extinguisherType === "X" && !this.xAvailable()) hand((this.g.scenarioId && getScenario(this.g.scenarioId)?.extinguisher) || "ABC");
    }
    this.refreshRack();
  }

  markXUsed() {
    if (this.g.xUsed || this.g.tutorial || this.g.extinguisherType !== "X") return;
    this.g.xUsed = true;
    this.g.callbacks.onToast("Usaste el Tipo X: este turno no contará para los récords.", "info");
  }

  /** Extintor al alcance, en la misma sala. */
  nearbyStation(): ExtinguisherStation | null {
    const { x, z } = this.g.player;
    const room = this.g.level.rooms.find((r) => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1);
    let best: ExtinguisherStation | null = null;
    let reach = 2;
    for (const st of this.g.level.extinguisherStations) {
      if (room && st.room !== room.id || st.extinguisher === "X" && !this.xAvailable()) continue;
      const d = Math.hypot(st.x - x, st.z - z);
      if (d < reach) { reach = d; best = st; }
    }
    return best;
  }

  /** Extintor al alcance que se puede coger: no vale el mismo que ya se lleva. */
  isNearExtinguisher(): boolean {
    const station = this.g.scenarioId && !this.g.site ? null : this.nearbyStation();
    return !!station && station.extinguisher !== this.g.extinguisherType;
  }

  /** Junto a otro extintor empieza a contar; lejos, solo se le echa un vistazo al que se lleva. */
  pressSwap() {
    if (this.g.homes.ghost) { if (!this.g.talk.inDialogue && !this.g.paused) this.g.homes.turnGhost(); return; }
    if (this.isNearExtinguisher()) this.g.swapHeld = this.g.swapQueued = true;
    else this.cycleExtinguisher();
  }

  /** El extintor nuevo ya funciona: esto es solo lo que se ve. */
  startSwap(station: ExtinguisherStation, left: ExtinguisherType) {
    this.finishSwap();
    const model = (type: ExtinguisherType) => {
      let made = this.swapModels.get(type);
      if (!made) this.swapModels.set(type, made = buildExtinguisher(this.g.builder, new THREE.Group(), type));
      return made;
    };
    this.swapping = { t: 0, x: station.x, z: station.z, models: [model(left), model(station.extinguisher)], placed: false };
    this.g.rig.gear(false);
  }

  /** Deja a la vista el soporte tal como está de verdad. */
  placeSwap() {
    if (!this.swapping || this.swapping.placed) return;
    this.swapping.placed = true;
    if (this.g.swaps) this.refreshRack();
  }

  finishSwap() {
    if (!this.swapping) return;
    this.placeSwap();
    for (const model of this.swapping.models) model.removeFromParent();
    this.swapping = null;
    this.g.rig.gear(!this.g.quests.armed);
  }

  animateSwap(dt: number) {
    const { swapping } = this;
    if (!swapping) return;
    swapping.t += dt;
    const k = swapping.t / SWAP_TIME;
    // Si ya está rociando, el gesto sobra.
    if (k >= 1 || this.g.spraying) { this.finishSwap(); return; }
    if (k >= 0.5) this.placeSwap();
    const { rig, player } = this.g;
    const grip = envelope(k);
    let turn = Math.atan2(swapping.x - player.x, swapping.z - player.z) - rig.root.rotation.y;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    rig.body.rotation.y += clamp(turn, -0.9, 0.9) * grip * 0.7;
    rig.arm.rotation.set(-1.5 * grip, 0, -0.12 * grip);
    rig.armL.rotation.set(-1.25 * grip, 0, 0.2 * grip);
    const back = rig.back.getWorldPosition(this.g.tmpV);
    const at = swapFlight(k, { x: back.x, y: back.y - 0.2, z: back.z }, { x: swapping.x, y: 0, z: swapping.z });
    const [old, fresh] = swapping.models;
    const [shown, hidden] = at.fresh ? [fresh, old] : [old, fresh];
    hidden.removeFromParent();
    if (shown.parent !== this.g.actorsGroup) this.g.actorsGroup.add(shown);
    shown.position.set(at.x, at.y, at.z);
    shown.scale.setScalar(at.scale);
  }
}
