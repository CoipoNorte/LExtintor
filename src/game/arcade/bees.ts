import * as THREE from "three";
import { sideLean } from "../gyro";
import { Arcade, clamp, pick, PETALS, plantTree, rand, type ArcadeHost } from "./stage";
import { buildBee } from "./critters";

/**
 * Abeja saltarina: rebota sola de flor en flor y solo hay que llevarla de lado
 * a lado. Las reglas van aparte del dibujo para poder probarlas.
 */
export type Bloom = "flower" | "bud" | "dandelion" | "drift";
export interface Pad { x: number; y: number; kind: Bloom; used: boolean; seed: number }
export const BEE = { gravity: 11, hop: 7.4, leap: 11.4, half: 2.7, speed: 5.2, /** Miel para el vuelo dorado, cuánto dura y a qué ritmo sube. */ honey: 18, glide: 1.5, climb: 9.5, /** Margen para clavar el centro. */ centre: 0.2 };
/** Néctar de una flor: clavar el centro da dos más. */
export const nectarOf = (kind: Bloom, off: number) => (kind === "bud" ? 3 : 1) + (Math.abs(off) <= BEE.centre ? 2 : 0);
/** Altura que alcanza un rebote normal: ninguna flor puede quedar más lejos. */
export const HOP_HEIGHT = (BEE.hop * BEE.hop) / (2 * BEE.gravity);

/** Siguiente flor por encima de `last`: más separadas y más raras según se sube. */
export function nextPad(last: { x: number; y: number }, random = Math.random): Pad {
  const level = Math.min(1, last.y / 90);
  const gap = HOP_HEIGHT * (0.42 + 0.3 * level + random() * 0.16);
  const x = clamp(last.x + (random() * 2 - 1) * (2 + level * 1.3), -BEE.half + 0.35, BEE.half - 0.35);
  const dice = random();
  const kind: Bloom = last.y < 4 ? "flower" : dice < 0.12 ? "bud" : dice < 0.2 + level * 0.25 ? "dandelion" : dice < 0.34 + level * 0.4 ? "drift" : "flower";
  return { x, y: last.y + gap, kind, used: false, seed: random() * 6.28 };
}

export class BeeHop extends Arcade {
  readonly id = "bees" as const;
  private bee: ReturnType<typeof buildBee>;
  private at = { x: 0, y: 0.6, vy: BEE.hop };
  private pads: Array<Pad & { mesh: THREE.Group; /** Ya dio su néctar. */ tasted?: boolean }> = [];
  private last: Pad = { x: 0, y: 0, kind: "flower", used: false, seed: 0 };
  private top = 0;
  private view = 2.4;
  private nectar = 0;
  private honey = 0;
  private glide = 0;
  private told = 0;
  private hills: THREE.Group;
  private clouds: THREE.Group[] = [];

  constructor(host: ArcadeHost) {
    super(host, "#bfe3ee", [26, 60]);
    this.frame = { v: 40, h: 32 };
    const { builder: b } = host;
    this.hills = this.bake((g) => {
      b.box(g, 0, -1.4, -4, 60, 2, 16, "#7a9650");
      for (let i = 0; i < 9; i++) b.sphere(g, -20 + i * 5, -1.6, -13, rand(3, 4.6), i % 2 ? "#8bb060" : "#7ba352", 0.7);
      for (let i = 0; i < 16; i++) plantTree(b, g, -15 + i * 2, -0.5, -7 - (i % 4), 1 + (i % 3) * 0.3, i);
      for (let i = 0; i < 40; i++) { const x = rand(-7, 7); const z = rand(-3, 2.2); b.cylinder(g, x, -0.25, z, 0.02, 0.4, "#5f8f49"); b.sphere(g, x, -0.03, z, 0.09, PETALS[i % 6], 0.6); }
    });
    for (let i = 0; i < 5; i++) this.clouds.push(this.bake((g) => { for (const [x, y, r] of [[0, 0, 0.9], [0.9, -0.1, 0.65], [-0.9, -0.12, 0.6], [0.3, 0.35, 0.6]]) b.sphere(g, x, y, 0, r, "#fbfdfb", 0.75); }));
    this.clouds.forEach((c, i) => c.position.set(rand(-5, 5), 5 + i * 4.4, -9 - (i % 3)));
    this.bee = buildBee(b);
    this.scene.add(this.bee.root);
    this.addPad(this.last);
    while (this.last.y < 12) this.grow();
    this.camera.position.set(0, this.view, 11.5);
    const steer = host.beeSteer ?? "drag";
    this.hint = steer === "touch" ? "Mantén pulsado el lado al que quieras ir." : steer === "tilt" ? "Inclina el teléfono a los lados." : "Llévala a los lados: arrastra o usa las flechas.";
    this.hint += " El centro de la flor da más miel.";
    if (steer === "tilt") window.addEventListener("deviceorientation", this.onLean, true);
    this.say("Las abejas no se pierden: se orientan por el sol. Tú, por las flores.");
  }

  /** Inclinación del teléfono hacia la derecha, de −1 a 1. */
  private lean = 0;
  private readonly onLean = (event: DeviceOrientationEvent) => {
    if (event.beta == null || event.gamma == null) return;
    const lean = clamp(sideLean(event.beta, event.gamma, window.screen.orientation?.angle ?? 0) / 0.36, -1, 1);
    this.lean = Math.abs(lean) < 0.08 ? 0 : lean;
  };
  dispose() {
    window.removeEventListener("deviceorientation", this.onLean, true);
    super.dispose();
  }
  /** Hacia dónde se la lleva, de −1 a 1. Las flechas valen siempre. */
  private get steer() {
    const { input, host } = this;
    const push = host.beeSteer === "touch" && input.held && input.at ? Math.sign(input.at.x) : host.beeSteer === "tilt" ? this.lean : 0;
    return clamp(input.move.x + push, -1, 1);
  }

  private addPad(pad: Pad) {
    const { builder: b } = this.host;
    const color = PETALS[Math.floor(pad.seed * 3) % 6];
    const mesh = this.bake((g) => {
      b.taper(g, 0, -0.5, 0, 0.03, 0.035, 0.9, "#5f8f49", 6);
      const leaf = b.sphere(g, 0.2, -0.45, 0, 0.16, "#7ba352", 0.3); leaf.rotation.z = 0.5;
      if (pad.kind === "dandelion") {
        b.sphere(g, 0, -0.05, 0, 0.11, "#c9b78e");
        for (let i = 0; i < 34; i++) { const a = i * 2.4; const y = 1 - (i / 33) * 1.7; const r = Math.sqrt(Math.max(0, 1 - y * y)); b.sphere(g, Math.cos(a) * r * 0.36, y * 0.26 - 0.02, Math.sin(a) * r * 0.36, 0.055, "#fffdf6"); }
      } else if (pad.kind === "bud") {
        for (let i = 0; i < 7; i++) { const a = i * 0.9; const p = b.sphere(g, Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3, 0.2, i % 2 ? "#f7a13c" : "#f7c445", 0.8); p.scale.x = 0.3; }
        b.sphere(g, 0, 0.05, 0, 0.24, "#d9483b", 0.6); b.sphere(g, 0, 0.14, 0, 0.13, "#ffd766", 0.7);
      } else {
        for (let i = 0; i < 9; i++) { const a = i * 0.698; const p = b.sphere(g, Math.cos(a) * 0.42, -0.02, Math.sin(a) * 0.42, 0.2, color, 0.3); p.rotation.y = -a; p.scale.x = 0.52; }
        b.sphere(g, 0, 0.02, 0, 0.25, color === "#f7cf6b" ? "#c9703f" : "#f7c64f", 0.42);
        if (pad.kind === "drift") for (const s of [-1, 1]) { const wing = b.sphere(g, s * 0.7, 0.02, 0, 0.2, "#e9f6ef", 0.2); wing.scale.x = 0.5; }
      }
    });
    mesh.position.set(pad.x, pad.y, 0);
    this.pads.push(Object.assign(pad, { mesh }));
  }
  private grow() { const pad = nextPad(this.last); this.last = pad; this.addPad(pad); }

  protected play(dt: number) {
    const { at, input, host } = this;
    this.bee.flap(Math.sin(this.time * 60) * 0.7);
    for (const pad of this.pads) {
      if (pad.kind === "drift") pad.x = clamp(pad.x + Math.cos(this.time * 1.1 + pad.seed) * dt * 1.15, -BEE.half, BEE.half);
      pad.mesh.position.x = pad.x;
      pad.mesh.rotation.z = Math.sin(this.time * 1.7 + pad.seed) * 0.05;
      if (pad.used && pad.kind === "dandelion") pad.mesh.scale.multiplyScalar(Math.max(0, 1 - dt * 9));
    }
    if (this.over) {
      at.y -= dt * 2;
      this.bee.root.visible = false;
      return;
    }
    const { steer } = this;
    at.x += steer * BEE.speed * dt + (host.beeSteer === "touch" || host.beeSteer === "tilt" ? 0 : input.drag.x * 8);
    // Sale por un lado y entra por el otro.
    if (at.x > BEE.half + 0.3) at.x = -BEE.half - 0.3;
    if (at.x < -BEE.half - 0.3) at.x = BEE.half + 0.3;
    const before = at.y;
    if (this.glide > 0) {
      // Vuelo dorado: sube sola y deja polen; al acabar, un último impulso.
      this.glide = Math.max(0, this.glide - dt);
      at.vy = this.glide > 0 ? BEE.climb : BEE.hop;
      this.burst(at.x, at.y - 0.2, 0, ["#f7c93d", "#fff3b8"], 1, 0.8, 0.07, 3);
    } else at.vy -= BEE.gravity * dt;
    at.y += at.vy * dt;
    if (at.vy < 0) for (const pad of this.pads) {
      const y = pad.y + 0.42;
      if (pad.used || before < y || at.y > y || Math.abs(pad.x - at.x) > 0.72) continue;
      at.y = y;
      at.vy = pad.kind === "bud" ? BEE.leap : BEE.hop;
      if (!pad.tasted) {
        pad.tasted = true;
        const gain = nectarOf(pad.kind, pad.x - at.x);
        this.nectar += gain;
        this.honey += gain;
        if (Math.abs(pad.x - at.x) <= BEE.centre) this.note("¡En el centro! +2", true, 0.7);
      }
      if (pad.kind === "dandelion") { pad.used = true; this.burst(pad.x, pad.y, 0.2, ["#fffdf6"], 14, 1.4, 0.05, 1); }
      else this.burst(at.x, pad.y + 0.1, 0.2, ["#f7cf6b", "#ffe9a8"], 5, 1.2, 0.045, 4);
      host.sfx(pad.kind === "bud" ? "cheese" : "pickup", pad.kind === "bud" ? 0.7 : 0.35);
      host.buzz(pad.kind === "bud" ? 25 : 8);
      if (this.honey >= BEE.honey) {
        this.honey = 0;
        this.glide = BEE.glide;
        host.sfx("clear", 0.6);
        host.buzz([15, 30, 15]);
        this.note("¡Vuelo dorado!", true, 1.4);
      }
      break;
    }
    this.top = Math.max(this.top, at.y);
    this.view += (Math.max(2.4, this.top + 0.5) - this.view) * Math.min(1, dt * 5);
    this.camera.position.set(0, this.view, 11.5);
    this.camera.lookAt(0, this.view, 0);
    this.hills.position.y = this.view * 0.12;
    for (const c of this.clouds) { c.position.x += dt * 0.12; if (c.position.x > 9) c.position.x = -9; if (c.position.y < this.view - 9) c.position.y += 22; }
    while (this.last.y < this.view + 9) this.grow();
    for (const pad of this.pads) if (pad.y < this.view - 7) { pad.mesh.removeFromParent(); pad.mesh.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); }
    this.pads = this.pads.filter((pad) => pad.y >= this.view - 7);
    const { root } = this.bee;
    root.position.set(at.x, at.y + 0.05, 0.1);
    root.rotation.set(0, steer * 0.5, -clamp(steer * 0.25, -0.3, 0.3));
    const s = clamp(at.vy / 9, -0.3, 0.8);
    root.scale.set(1 - s * 0.12, 1 + s * 0.16, 1 - s * 0.12);
    const metres = this.height;
    if (this.time > 5) this.hint = null;
    if (metres >= this.told + 25) { this.told += 25; this.note(`¡${this.told} metros!`); this.say(pick(["¡Desde ahí arriba ya se ve el lago!", "Ni las mariposas suben tanto.", "¡Zum, zum! Vas mejor que yo."])); }
    if (at.y < this.view - 5.6) this.end();
  }
  private get height() { return Math.max(0, Math.round(this.top * 1.2)); }

  private end() {
    const record = this.host.keep("bees", this.height);
    this.host.nature("flutter", 1);
    this.finish(`${this.height} metros y ${this.nectar} de néctar.${record ? " ¡Tu mejor vuelo!" : ""}`, record || this.height >= 40);
    this.say(this.height >= 40 ? "Con ese néctar hay miel para todo el campamento." : "Cayó en blandito. La hierba está para eso. ¿Otra?");
  }
  protected meter() { return { value: this.glide > 0 ? this.glide / BEE.glide : this.honey / BEE.honey, from: 0, to: 0, label: this.glide > 0 ? "¡Vuelo dorado!" : "Miel" }; }
  protected stats() { return [{ label: "Altura", value: `${this.height} m` }, { label: "Néctar", value: String(this.nectar) }, { label: "Mejor", value: `${this.host.best.bees ?? 0} m` }]; }
}
