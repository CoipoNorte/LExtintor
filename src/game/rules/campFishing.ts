import * as THREE from "three";
import { DERBY_LINES } from "../dialogue/trailLines";
import { type CampCore, clamp, rand } from "./campCore";
import { CATCHES, drawCatch, type Haulage, kilos, loadCatches, storeCatches } from "./catch";

/** Margen para tirar de la caña tras el chapoteo. */
export const BITE_WINDOW = 0.85;
/** Segundos para sacar una pieza grande. */
export const REEL_TIME = 4;
/** Segundos de una competencia de pesca. */
export const DERBY_SECONDS = 60;
const sentence = (text: string) => text[0].toUpperCase() + text.slice(1);

/** Pescar con caña, a solas o en competencia. */
export class CampFishing {
  cast: "throw" | "wait" | "bite" | "reel" | "rest" = "throw";
  /** Lo que ha picado y los tirones que faltan para sacarlo. */
  hooked: Haulage | null = null;
  tugs = 0;
  readonly found = loadCatches();
  biteAt = 0;
  twitchAt = 0;
  bobber: THREE.Mesh | null = null;
  line: THREE.Line | null = null;
  food: THREE.Group | null = null;
  stick: THREE.Mesh | null = null;
  derby: { left: number; me: number; them: number; next: number; over: boolean } | null = null;

  constructor(private camp: CampCore) {}
  clear() { this.hooked = null; this.food = null; this.stick = null; this.bobber = null; this.line = null; }

  forward() {
    const { rot } = this.camp.spot!.item;
    return { x: Math.sin(rot), z: Math.cos(rot) };
  }

  startFishing() {
    const { x, z } = this.camp.spot!;
    const f = this.forward();
    // Al lado de la caña apoyada, mirando al agua.
    const side = this.camp.host.blocked(x + 0.65, z - f.z * 0.15, 0.24) ? -0.65 : 0.65;
    const facing = Math.atan2(f.x, f.z);
    this.camp.walkTo({ x: x + side, z: z - f.z * 0.1, facing }, { x: x - side * 1.2, z: z - f.z * 0.35, facing }, () => this.castOff());
  }

  castOff() {
    this.stick = this.camp.mesh(this.camp.props, new THREE.CylinderGeometry(0.01, 0.022, 1, 6), "#a8714a");
    this.bobber = this.camp.mesh(this.camp.props, new THREE.SphereGeometry(0.07, 12, 10), "#e2543f");
    const cap = this.camp.mesh(this.bobber, new THREE.SphereGeometry(0.055, 12, 10), "#fff8ea");
    cap.position.y = 0.045;
    const geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const material = new THREE.LineBasicMaterial({ color: "#fff8ea" });
    this.camp.trash.push(geometry, material);
    this.line = new THREE.Line(geometry, material);
    this.line.frustumCulled = false;
    this.camp.props.add(this.line);
    this.throwLine();
  }

  throwLine() {
    this.food?.removeFromParent();
    this.food = null;
    this.cast = "throw";
    this.camp.result = null;
    this.camp.set("fish");
    if (!this.derby) this.camp.care("fishStart");
    this.camp.host.audio.sfx("bow", 0.4);
  }

  fish(dt: number) {
    this.race(dt);
    if (!this.camp.phase) return;
    const { host } = this.camp;
    const { player } = host;
    const f = this.forward();
    const pull = this.cast === "bite" || this.cast === "reel" ? Math.sin(this.camp.time * 40) * 0.05 : 0;
    const hand = new THREE.Vector3(player.x + f.x * 0.26, 0.5, player.z + f.z * 0.26);
    const tip = new THREE.Vector3(player.x + f.x * 1.2, (this.cast === "bite" || this.cast === "reel" ? 1.12 : 1.36) + pull, player.z + f.z * 1.2);
    const float = { x: player.x + f.x * (this.camp.spot!.z > 15 ? 1.45 : 2.35), z: player.z + f.z * (this.camp.spot!.z > 15 ? 1.45 : 2.35) };
    const { bobber } = this;
    if (!bobber || !this.stick || !this.line) return;
    let y = 0.13 + Math.sin(this.camp.time * 2.6) * 0.018;
    if (this.cast === "throw") {
      const k = clamp(this.camp.time / 0.55, 0, 1);
      bobber.position.set(tip.x + (float.x - tip.x) * k, tip.y + (0.13 - tip.y) * k + Math.sin(k * Math.PI) * 0.6, tip.z + (float.z - tip.z) * k);
      if (k >= 1) {
        host.audio.sfx("splash", 0.3);
        host.ripple(float.x, float.z, 0.6);
        this.cast = "wait";
        this.camp.time = 0;
        this.biteAt = rand(1.8, 5.4);
        this.twitchAt = rand(0.8, this.biteAt - 0.7);
      }
    } else if (this.cast === "wait") {
      const twitch = this.camp.time - this.twitchAt;
      if (twitch > 0 && twitch < 0.25) {
        y -= 0.03;
        if (twitch - dt <= 0) host.ripple(float.x, float.z, 0.4);
      }
      bobber.position.set(float.x, y, float.z);
      if (this.camp.pressed) this.miss("Demasiado pronto. Espera al chapoteo.");
      else if (this.camp.time >= this.biteAt) {
        this.cast = "bite";
        this.camp.time = 0;
        host.audio.sfx("splash", 1);
        navigator.vibrate?.([30, 20, 30]);
        for (let i = 0; i < 3; i++) host.ripple(float.x + rand(-0.15, 0.15), float.z + rand(-0.12, 0.12), rand(0.7, 1.2));
        this.splash(float.x, float.z, 26);
      }
    } else if (this.cast === "bite") {
      bobber.position.set(float.x + Math.sin(this.camp.time * 34) * 0.04, 0.05, float.z);
      if (Math.random() < dt * 30) this.splash(float.x, float.z, 2);
      if (this.camp.pressed) {
        this.hooked = drawCatch();
        this.tugs = this.hooked.prize.tugs ?? 0;
        if (!this.tugs) this.land(float);
        else { this.cast = "reel"; this.camp.time = 0; host.audio.sfx("splash", 0.9); navigator.vibrate?.(60); }
      }
      else if (this.camp.time > BITE_WINDOW) this.miss("¡Se escapó! Toca justo cuando chapotee.");
    } else if (this.cast === "reel") {
      // Pieza grande: tirones seguidos antes de que se canse la caña.
      bobber.position.set(float.x + Math.sin(this.camp.time * 9) * 0.32, 0.04, float.z + Math.cos(this.camp.time * 7) * 0.2);
      if (Math.random() < dt * 40) this.splash(bobber.position.x, bobber.position.z, 2);
      if (this.camp.pressed) { this.tugs--; host.audio.sfx("splash", 0.5); navigator.vibrate?.(12); this.splash(bobber.position.x, bobber.position.z, 7); }
      if (this.tugs <= 0) this.land(float);
      else if (this.camp.time > REEL_TIME) this.miss("¡Se soltó! Era enorme. Lo juro.");
    } else {
      const k = clamp(this.camp.time / 0.7, 0, 1);
      if (this.food) {
        this.food.position.set(float.x + (player.x - float.x) * k, 0.1 + k * 2.15 + Math.sin(k * Math.PI) * 0.7, float.z + (player.z - float.z) * k);
        this.food.rotation.y += dt * 3;
      }
      bobber.position.set(tip.x, tip.y - 0.35, tip.z);
      if (!this.derby?.over && (this.camp.time > 1 && this.camp.pressed || this.camp.time > (this.derby ? 1.5 : this.food ? 5.5 : 2.2))) this.throwLine();
    }
    this.camp.span(this.stick, hand, tip);
    const points = this.line.geometry.attributes.position as THREE.BufferAttribute;
    points.setXYZ(0, tip.x, tip.y, tip.z);
    points.setXYZ(1, bobber.position.x, bobber.position.y + 0.06, bobber.position.z);
    points.needsUpdate = true;
  }

  splash(x: number, z: number, count: number) {
    for (let i = 0; i < count; i++) this.camp.host.water.spawn(x + rand(-0.12, 0.12), 0.12, z + rand(-0.12, 0.12), rand(-0.9, 0.9), rand(1.4, 3), rand(-0.9, 0.9), 0.75, i % 2 ? 0xe9fbff : 0xbfe8f2, 0.1, 0.06, 0.9);
  }

  land(from: { x: number; z: number }) {
    this.cast = "rest";
    this.camp.time = 0;
    const { prize, kg } = this.hooked ?? drawCatch();
    this.hooked = null;
    this.food = new THREE.Group();
    prize.build(this.camp.host.builder, this.food);
    this.food.scale.setScalar(1.55);
    this.camp.props.add(this.food);
    this.splash(from.x, from.z, 18);
    const fresh = !this.found.has(prize.id);
    if (fresh) { this.found.add(prize.id); storeCatches(this.found); }
    if (this.derby) {
      this.derby.me += kg;
      this.camp.result = { text: `¡${sentence(prize.name)}! ${kilos(kg)}`, tone: "good" };
      this.camp.host.audio.sfx("cheese");
      return;
    }
    this.camp.celebrate(`¡Pescaste ${prize.name}! ${kilos(kg)}${fresh ? ` · Nuevo: ${this.found.size} de ${CATCHES.length}` : ""}`, "fishGood");
    if (fresh || !this.camp.host.pal()) this.camp.comment(this.camp.host.heroName(), prize.line);
  }

  miss(text: string) {
    this.cast = "rest";
    this.camp.time = 0;
    this.hooked = null;
    this.camp.result = { text, tone: "soft" };
    this.camp.host.audio.sfx("splash", 0.25);
    if (!this.derby) this.camp.say("fishMiss");
  }

  /** Competencia de pesca: un minuto y gana quien saque más peso. */
  race(dt: number) {
    const { derby, camp: { host } } = this;
    if (!derby) return;
    if (derby.over) { if (this.camp.time > 1 && this.camp.pressed) this.camp.finish(); return; }
    derby.left = Math.max(0, derby.left - dt);
    const friend = host.pal();
    if ((derby.next -= dt) <= 0 && derby.left > 0) {
      derby.next = rand(6.5, 11.5);
      derby.them += drawCatch().kg;
      if (friend) { this.splash(friend.x + this.forward().x * 1.6, friend.z + this.forward().z * 1.6, 14); host.audio.sfx("splash", 0.4); }
    }
    if (derby.left > 0) return;
    derby.over = true;
    this.cast = "rest";
    this.camp.time = 0;
    const [me, them] = [Math.round(derby.me * 10), Math.round(derby.them * 10)];
    const kind = me > them ? "win" : me < them ? "lose" : "tie";
    if (me) host.trail?.keep("derby", me / 10);
    this.camp.result = { text: `${kilos(derby.me)} contra ${kilos(derby.them)}. ${kind === "win" ? "¡Ganas la competencia!" : kind === "lose" ? `Gana ${friend?.name ?? "el río"}.` : "¡Empate!"}`, tone: kind === "lose" ? "soft" : "good" };
    host.audio.sfx(kind === "win" ? "clear" : "rescue", 0.7);
    if (kind === "win") this.camp.joy = 3;
    if (friend) this.camp.comment(friend.name, this.camp.next(`derby-${kind}`, DERBY_LINES[kind]));
  }
}
