import * as THREE from "three";
import type { ExtinguisherType } from "../rules/extinguishers";
import { EXTINGUISHER_NAMES, canExtinguish, idealExtinguisherForFireType } from "../rules/extinguishers";
import { HELPER_LOOKS } from "../actors/rabbitCast";
import { animateRabbit, createRabbit, type RabbitRig } from "../actors/npc";
import { audio } from "../audio/audio";
import { buildExtinguisher, extinguisherSign } from "../furniture/extinguisherModel";
import type { ActiveFire } from "./types";
import { System } from "./system";

/** Tiempos en segundos y distancias en metros. */
export const AID = { near: 6, own: 8, wait: 0.9, open: 0.35, rise: 0.4, show: 1.5, sink: 0.4, take: 0.95, tired: 45, mission: 14 } as const;
/** Lo que dice quien asoma con el extintor, y quien termina apagando el foco. */
export const HANDOVER = ["¿Buscabas esto? Siempre es el otro.", "Tipo correcto, puerta a puerta.", "Lo tenía al lado de las zanahorias.", "Firma aquí. Es broma. ¡Corre!"] as const;
export const SHRUG = ["Otro más. Ya voy yo.", "Martes. Los martes arde esto.", "Deja, deja. Tengo la mano hecha.", "Tercer foco del día. Todavía no almuerzo."] as const;

interface Gift { type: ExtinguisherType; fire: ActiveFire; x: number; z: number; time: number; phase: "open" | "rise" | "show" | "sink" | "left"; rig: RabbitRig | null; hole: THREE.Group; tool: THREE.Group; sign: THREE.Mesh }

/**
 * Focos que no castigan a quien pasea. Si se llega sin el extintor que sirve,
 * alguien lo saca de un agujero; y si nadie lo apaga, lo apaga el barrio.
 */
export class FireAid extends System {
  gift: Gift | null = null;
  private linger = 0;
  private turn = 0;
  private ages = new Map<string, number>();

  /** Paseo sin reloj: ni oleada, ni reto, ni la Reserva ardiendo. */
  private get strolling() {
    const { g } = this;
    return !!g.scenarioId && !g.demo && !g.tutorial && !g.scenarioWaveActive && !g.scenarioTimedOut && !g.duel && !g.trips.drill && !g.reserve.blaze;
  }
  update(dt: number) {
    const { g } = this;
    this.move(dt);
    if (!this.strolling) { this.ages.clear(); this.linger = 0; if (this.gift) this.clear(); return; }
    this.neighbours(dt);
    const fire = this.unfit();
    this.linger = fire ? this.linger + dt : 0;
    if (fire && !this.gift && this.linger > AID.wait && !g.talk.inDialogue && !g.arcade) this.offer(fire);
  }
  /** El foco cercano que lo que se lleva en las manos no apaga. */
  private unfit(): ActiveFire | null {
    const { g } = this, { x, z } = g.player;
    const near = g.fires.map((f) => ({ f, d: Math.hypot(f.spawn.x - x, f.spawn.z - z) })).filter(({ d }) => d < AID.near).sort((a, b) => a.d - b.d);
    if (!near.length || near.some(({ f }) => canExtinguish(f.fireType, g.extinguisherType))) return null;
    // Con uno que sirva a la vista no hace falta ayuda.
    const { f } = near[0], own = !!g.site && g.level.extinguisherStations.some((s) => s.extinguisher !== "X" && canExtinguish(f.fireType, s.extinguisher) && Math.hypot(s.x - x, s.z - z) < AID.own);
    return own ? null : f;
  }
  /** Saca del suelo el extintor que hace falta. Devuelve dónde quedó. */
  offer(fire: ActiveFire): Gift | null {
    const { g } = this, { player } = g, { spawn } = fire;
    if (!this.strolling) return null;
    if (this.gift) { if (canExtinguish(fire.fireType, this.gift.type)) return this.gift; this.clear(); }
    // Al lado de quien juega y del lado contrario al fuego.
    const away = Math.atan2(player.x - spawn.x, player.z - spawn.z);
    const at = [0.9, -0.9, 0.3, 1.6, -1.6, 2.4, -2.4].flatMap((turn) => [1.5, 2.1].map((r) => ({ x: player.x + Math.sin(away + turn) * r, z: player.z + Math.cos(away + turn) * r })))
      .find((p) => !g.blocked(p.x, p.z, 0.45) && g.fires.every((f) => Math.hypot(f.spawn.x - p.x, f.spawn.z - p.z) > 2.2) && g.npcs.every((n) => Math.hypot(n.x - p.x, n.z - p.z) > 0.8));
    if (!at) return null;
    const type = idealExtinguisherForFireType(fire.fireType), rig = createRabbit(g.mobile, { costume: "overol", look: HELPER_LOOKS[this.turn % HELPER_LOOKS.length] });
    rig.root.position.set(at.x, -1.1, at.z);
    rig.root.rotation.y = Math.atan2(player.x - at.x, player.z - at.z);
    const hole = g.waves.makeScenarioHole(at.x, at.z), tool = new THREE.Group();
    hole.scale.setScalar(0.01);
    buildExtinguisher(g.builder, tool, type);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), new THREE.MeshBasicMaterial({ map: extinguisherSign(type), transparent: true, side: THREE.DoubleSide }));
    sign.position.y = 1.14; sign.visible = false; tool.add(sign);
    tool.position.set(at.x, -1.6, at.z);
    g.actorsGroup.add(rig.root); g.levelGroup.add(hole, tool);
    this.gift = { type, fire, ...at, time: 0, phase: "open", rig, hole, tool, sign };
    audio.sfx("rubble", 0.4);
    return this.gift;
  }
  private move(dt: number) {
    const { gift, g } = this;
    if (!gift) return;
    gift.time += dt;
    const k = (span: number) => Math.min(1, gift.time / span), next = (phase: Gift["phase"]) => { gift.phase = phase; gift.time = 0; }, soft = (v: number) => v * v * (3 - 2 * v);
    const { rig, tool, sign } = gift;
    if (gift.phase === "open") { gift.hole.scale.setScalar(Math.max(0.01, soft(k(AID.open)))); if (k(AID.open) >= 1) next("rise"); }
    else if (gift.phase === "rise") {
      const up = soft(k(AID.rise));
      if (rig) rig.root.position.y = -1.1 * (1 - up);
      // Lo trae en alto, como quien saca un conejo del sombrero, pero al revés.
      tool.position.y = -1.6 + 2.7 * up;
      if (k(AID.rise) >= 1) { next("show"); audio.sfx("pickup", 0.6); g.marks.emitPopup(EXTINGUISHER_NAMES[gift.type], gift.x, 2.3, gift.z, HANDOVER[this.turn++ % HANDOVER.length], "info"); }
    } else if (gift.phase === "show") {
      tool.position.y = 1.1 + Math.sin(gift.time * 9) * 0.04;
      if (k(AID.show) >= 1) next("sink");
    } else if (gift.phase === "sink") {
      const down = soft(k(AID.sink));
      if (rig) rig.root.position.y = -1.1 * down;
      tool.position.y = 1.1 * (1 - down);
      gift.hole.scale.setScalar(Math.max(0.01, 1 - down * 0.99));
      if (k(AID.sink) >= 1) { this.retire(); gift.hole.visible = false; sign.visible = true; next("left"); }
    } else sign.rotation.y = g.camera3d.chasing ? Math.atan2(g.viewCam.eye.position.x - gift.x, g.viewCam.eye.position.z - gift.z) : Math.PI / 4;
    if (gift.rig) animateRabbit(gift.rig, "walk", false, 0, g.simTime, dt, gift.phase === "show" ? "cheer" : undefined);
    // Se toma al pasar por encima: ni un botón más.
    if (gift.phase !== "open" && gift.phase !== "rise" && Math.hypot(g.player.x - gift.x, g.player.z - gift.z) < AID.take + (gift.phase === "left" ? 0 : 0.5)) {
      if (g.extinguisherType !== gift.type) g.holster.setExtinguisher(gift.type);
      this.clear(); return;
    }
    if (gift.phase === "left" && !g.fires.some((f) => canExtinguish(f.fireType, gift.type))) this.clear();
  }
  /** Lo que lleva rato ardiendo lo apaga alguien, con la calma de la costumbre. */
  private neighbours(dt: number) {
    const { g } = this, limit = g.missions.engaged ? AID.mission : AID.tired;
    for (const id of [...this.ages.keys()]) if (!g.fires.some((f) => f.id === id)) this.ages.delete(id);
    for (const fire of g.fires) {
      const age = (this.ages.get(fire.id) ?? 0) + dt;
      this.ages.set(fire.id, age);
      // Con quien juega ya encima echando agua, nadie se mete.
      if (age < limit || fire.hit > 0 || g.scenarioHelpers.some((h) => h.fireId === fire.id && h.phase !== "return")) continue;
      this.ages.set(fire.id, age - 12);
      g.incidents?.relieve();
      g.waves.spawnScenarioHelper(fire);
      if (Math.hypot(fire.spawn.x - g.player.x, fire.spawn.z - g.player.z) < 14) g.marks.emitPopup("Bah.", fire.spawn.x, 2.4, fire.spawn.z, SHRUG[this.turn++ % SHRUG.length], "info");
    }
  }
  private retire() { const { gift } = this; if (!gift?.rig) return; this.g.actorsGroup.remove(gift.rig.root); gift.rig.dispose(); gift.rig = null; }
  clear() {
    const { gift } = this;
    this.linger = 0;
    if (!gift) return;
    this.retire();
    gift.hole.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
    const paint = gift.sign.material as THREE.MeshBasicMaterial; paint.map?.dispose(); paint.dispose(); gift.sign.geometry.dispose();
    this.g.levelGroup.remove(gift.hole, gift.tool);
    this.gift = null;
  }
}
