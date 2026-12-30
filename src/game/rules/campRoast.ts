import * as THREE from "three";
import type { HeroKind } from "../actors/hero";
import { type CampCore, clamp, rand, turnTo } from "./campCore";

export const TREAT: Record<HeroKind, { roast: string; the: string }> = {
  mouse: { roast: "queso", the: "El queso" },
  rabbit: { roast: "zanahoria", the: "La zanahoria" },
  fox: { roast: "malvavisco", the: "El malvavisco" },
};
/** Margen, en segundos, para sacar la comida tras el «¡bum!» del humo. */
export const ROAST_WINDOW = 0.85;
export const roastResult = (heat: number, boom: number) => heat < boom ? "raw" as const : heat <= boom + ROAST_WINDOW ? "perfect" as const : "burnt" as const;
const GOLD = new THREE.Color("#b8691f");
const CHAR = new THREE.Color("#241b17");

/** Asar en la fogata o en la parrilla: se baja al fuego y se saca con el «¡bum!». */
export class CampRoast {
  heat = 0;
  boom = 0;
  boomed = false;
  food: THREE.Group | null = null;
  stick: THREE.Mesh | null = null;
  tints: Array<{ material: THREE.MeshLambertMaterial; raw: THREE.Color }> = [];
  smoke = 0;
  /** Inclinación del palo de asar: arriba mientras se espera, abajo sobre el fuego. */
  tilt = 0;

  constructor(private camp: CampCore) {}
  clear() { this.tints = []; this.food = null; this.stick = null; }

  startRoast() {
    const { x, z, kind } = this.camp.spot!;
    const front = Math.atan2(this.camp.host.cameraDir.x, this.camp.host.cameraDir.z);
    // En la parrilla, siempre por delante; en la fogata, de lado a la cámara.
    const { rot } = this.camp.spot!.item;
    const at = this.camp.beside(x, z, kind === "grill" ? 1.16 : 1.1, kind === "grill" ? rot : front + 1.95);
    const other = this.camp.beside(x, z, 1.3, kind === "grill" ? rot + 1.1 : front - 1.95);
    this.camp.walkTo({ ...at, facing: Math.atan2(x - at.x, z - at.z) }, { ...other, facing: Math.atan2(x - other.x, z - other.z) }, () => this.lightRoast(kind === "fire", front));
  }

  lightRoast(fire: boolean, front: number) {
    const { x, z } = this.camp.spot!;
    this.food = new THREE.Group();
    this.stick = this.camp.mesh(this.camp.props, new THREE.CylinderGeometry(0.014, 0.018, 1, 6), "#a8794f");
    this.newFood();
    if (fire) {
      // El cubo de agua, siempre a mano.
      const spot = this.camp.beside(x, z, 0.95, front + 0.5);
      const bucket = this.camp.mesh(this.camp.props, new THREE.CylinderGeometry(0.13, 0.1, 0.22, 14), "#5f8fb0");
      bucket.position.set(spot.x, 0.12, spot.z);
      const water = this.camp.mesh(bucket, new THREE.CylinderGeometry(0.115, 0.115, 0.01, 14), "#bfe8f5", true);
      water.position.y = 0.107;
    }
    this.camp.care("roast");
  }

  newFood() {
    const { host } = this.camp;
    this.food?.removeFromParent();
    if (host.heroKind() === "fox") {
      this.food = new THREE.Group();
      this.camp.mesh(this.food, new THREE.CapsuleGeometry(0.085, 0.06, 5, 14), "#fff8ee");
      this.camp.props.add(this.food);
    } else {
      this.food = this.treat();
      this.food.scale.setScalar(0.62);
    }
    this.tints = [];
    this.food.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        const material = o.material as THREE.MeshLambertMaterial;
        this.tints.push({ material, raw: material.color.clone() });
      }
    });
    this.heat = 0;
    this.tilt = 1;
    this.boom = rand(1.9, 4.2);
    this.boomed = false;
    this.camp.result = null;
    this.camp.set("roast");
  }

  roast(dt: number) {
    const { host } = this.camp;
    const { x, z, kind } = this.camp.spot!;
    const { player } = host;
    const top = kind === "grill" ? 1.05 : 0.8;
    if (this.camp.phase === "taste") {
      const near = new THREE.Vector3(player.x + Math.sin(player.facing) * 0.3, 0.72, player.z + Math.cos(player.facing) * 0.3);
      if (this.food) {
        this.food.position.lerp(near, Math.min(1, dt * 9));
        this.food.visible = this.camp.time < 1.25 || this.camp.result?.tone !== "good";
      }
      if (this.stick) this.stick.visible = false;
      if (this.camp.time > 1.2 && this.camp.pressed) this.newFood();
      return;
    }
    if (!this.food || !this.stick) return;
    this.stick.visible = true;
    const cooking = this.camp.held && this.camp.time > 0.35;
    // Un palo de largo fijo que gira en las manos: baja al fuego y vuelve a subir.
    player.facing = turnTo(player.facing, Math.atan2(x - player.x, z - player.z), dt * 14);
    const fx = Math.sin(player.facing);
    const fz = Math.cos(player.facing);
    const hand = new THREE.Vector3(player.x + fx * 0.3, 0.5, player.z + fz * 0.3);
    const reach = Math.hypot(x - hand.x, z - hand.z);
    const down = Math.atan2(top - hand.y, reach);
    const long = Math.hypot(reach, top - hand.y);
    this.tilt += ((cooking ? 0 : 1) - this.tilt) * Math.min(1, dt * 9);
    const angle = down + this.tilt * 0.62 + (cooking ? 0 : Math.sin(this.camp.time * 2) * 0.02);
    const tip = new THREE.Vector3(hand.x + fx * Math.cos(angle) * long, hand.y + Math.sin(angle) * long, hand.z + fz * Math.cos(angle) * long);
    this.food.position.copy(tip);
    this.food.rotation.y += dt * (cooking ? 1.6 : 0.4);
    const grip = new THREE.Vector3(hand.x - fx * Math.cos(angle) * 0.22, hand.y - Math.sin(angle) * 0.22, hand.z - fz * Math.cos(angle) * 0.22);
    this.camp.span(this.stick, grip, tip);
    if (cooking) {
      this.heat += dt;
      this.smoke -= dt;
      if (this.smoke <= 0) {
        this.smoke = 0.3 - Math.min(0.16, (this.heat / this.boom) * 0.16);
        host.puffs.spawn(x + rand(-0.06, 0.06), top + 0.1, z + rand(-0.06, 0.06), rand(-0.1, 0.1), rand(0.6, 0.9), rand(-0.1, 0.1), 1.1, this.heat > this.boom + ROAST_WINDOW ? 0x3a322d : 0xd8d2c8, 0.09, 0.32, 0.5);
      }
      if (!this.boomed && this.heat >= this.boom) {
        this.boomed = true;
        host.audio.sfx("boom");
        navigator.vibrate?.(35);
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * Math.PI * 2;
          host.puffs.spawn(x, top + 0.12, z, Math.cos(a) * 1.5, rand(0.5, 1.7), Math.sin(a) * 1.5, rand(0.7, 1.1), i % 3 ? 0xfff3d6 : 0xffc96b, 0.24, 0.75, 0.9);
        }
      }
    }
    // Se dora poco a poco; si te pasas, carbón.
    const golden = clamp(this.heat / this.boom, 0, 1);
    const char = clamp((this.heat - this.boom - ROAST_WINDOW * 0.6) / 1.1, 0, 1);
    for (const { material, raw } of this.tints) material.color.copy(raw).lerp(GOLD, golden * 0.5).lerp(CHAR, char * 0.88);
    const over = this.heat > this.boom + 2.1;
    if ((this.camp.released && this.heat > 0.3) || over) this.judgeRoast();
    else if (this.camp.released) this.heat = 0;
  }

  judgeRoast() {
    const { the } = TREAT[this.camp.host.heroKind()];
    const outcome = roastResult(this.heat, this.boom);
    this.camp.set("taste");
    if (outcome === "perfect") this.camp.celebrate("¡En su punto! Crujiente por fuera, tierno por dentro.", "roastGood");
    else {
      this.camp.host.audio.sfx("eat", 0.6);
      this.camp.result = { tone: "soft", text: outcome === "raw" ? `${the} sigue frío. Espera al ¡bum! del humo.` : `${the} parece carbón. ¡Más rápido la próxima!` };
      this.camp.say(outcome === "raw" ? "roastRaw" : "roastBurnt");
    }
  }

  treat(): THREE.Group {
    const group = new THREE.Group();
    this.camp.host.buildTreat(group);
    group.traverse((o) => { if (o instanceof THREE.Mesh) this.camp.trash.push(o.geometry, o.material as THREE.Material); });
    this.camp.props.add(group);
    return group;
  }
}
