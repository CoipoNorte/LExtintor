import * as THREE from "three";
import { flameShape } from "./looks";
import type { ActivityHud } from "../rules/campActivities";
import { createHero, HERO_CLOSE_UP, type HeroRig } from "../actors/hero";
import { Arcade, clamp, pick, type ArcadeHost } from "./stage";

/**
 * La forja de Fragua: calentar, martillar, templar y entregar. El color del
 * hierro lo dice todo: en frío se agrieta, al rojo se deja y en blanco se quema.
 */
export const FORGE = { seconds: 90, bonus: 6, slots: 5, heat: 0.2, blow: 0.1, cool: 0.04, chill: 0.03, swing: 0.24, burn: 1.05, low: 0.5, high: 0.92, move: 0.32 } as const;
export type Place = "fire" | "anvil" | "tub";
export type HeatBand = "cold" | "good" | "white";
export const band = (heat: number): HeatBand => (heat < FORGE.low ? "cold" : heat > FORGE.high ? "white" : "good");
/** Casilla de la pieza bajo el martillo, con la palanca de −1 a 1. */
export const slotAt = (x: number) => clamp(Math.round((x + 1) / 2 * (FORGE.slots - 1)), 0, FORGE.slots - 1);

export interface Design { name: string; pay: number; bumps: readonly number[]; /** Largo hacia el fondo y desvío de cada casilla ya terminada. */ shape: ReadonlyArray<readonly [d: number, z: number]> }
export const DESIGNS: readonly Design[] = [
  { name: "Palanca", pay: 14, bumps: [1, 0, 1, 0, 1], shape: [[0.3, 0.08], [0.18, 0], [0.18, 0], [0.18, 0], [0.3, -0.08]] },
  { name: "Herradura", pay: 16, bumps: [1, 1, 0, 1, 1], shape: [[0.2, 0.24], [0.24, 0.05], [0.26, -0.1], [0.24, 0.05], [0.2, 0.24]] },
  { name: "Llave de boca", pay: 20, bumps: [2, 0, 1, 0, 2], shape: [[0.46, 0], [0.2, 0], [0.18, 0], [0.2, 0], [0.46, 0]] },
  { name: "Pala", pay: 22, bumps: [2, 1, 1, 0, 1], shape: [[0.62, 0], [0.56, 0], [0.18, 0], [0.16, 0], [0.3, 0]] },
  { name: "Hacha de bombero", pay: 28, bumps: [3, 1, 1, 1, 1], shape: [[0.8, 0.06], [0.44, 0], [0.18, 0], [0.18, 0], [0.24, 0]] },
  { name: "Campana de alarma", pay: 32, bumps: [2, 2, 1, 2, 2], shape: [[0.5, 0], [0.66, 0], [0.76, 0], [0.66, 0], [0.5, 0]] },
];
/** Lo que se cobra: calidad al cuadrado, para que cuidar la pieza compense. */
export const payFor = (pay: number, quality: number, streak: number) => Math.round(pay * (quality / 100) ** 2 * (1 + Math.min(4, streak) * 0.15));

const SPOT: Record<Place, [number, number, number]> = { fire: [-2.7, 1.08, 0], anvil: [0, 1.13, 0.1], tub: [2.7, 0.86, 0.1] };
const STEP = 0.32;
const COLORS = [[0, "#565b65"], [0.3, "#7a3a34"], [0.5, "#c22a12"], [0.72, "#ea4a10"], [0.92, "#f58a1c"], [1.1, "#fff3c4"]] as const;
const [low, high] = [new THREE.Color(), new THREE.Color()];
export function heatColor(heat: number, out = new THREE.Color()): THREE.Color {
  const i = Math.max(1, COLORS.findIndex(([at]) => at >= heat));
  const [a, b] = heat >= 1.1 ? [COLORS[COLORS.length - 2], COLORS[COLORS.length - 1]] : [COLORS[i - 1], COLORS[i]];
  return out.copy(low.set(a[1])).lerp(high.set(b[1]), clamp((heat - a[0]) / (b[0] - a[0]), 0, 1));
}

export class ForgeWork extends Arcade {
  readonly id = "forge" as const;
  readonly keys = { KeyQ: "fire", KeyE: "tub", KeyF: "give", Space: "hammer" };
  readonly padKeys = { y: "give", lb: "fire" } as const;
  design: Design = DESIGNS[0];
  bumps: number[] = [];
  heat = 0.1;
  quality = 100;
  place: Place = "fire";
  tempered = false;
  left: number = FORGE.seconds;
  hammer = 0;
  private from: Place = "fire";
  private travel = 0;
  private wait = 0;
  private cooldown = 0;
  private swing = 0;
  private struck = true;
  private score = 0;
  private made = 0;
  private streak = 0;
  private blaze = 0;
  private burnt = 0;
  private bar = new THREE.Group();
  private parts: Array<{ mesh: THREE.Mesh; mark: THREE.Mesh }> = [];
  private iron: THREE.MeshLambertMaterial;
  private tool: THREE.Group;
  private flames: THREE.Mesh[] = [];
  private ring: THREE.Mesh;
  private hero: HeroRig;

  constructor(host: ArcadeHost) {
    super(host, "#2b2230", [16, 34]);
    this.frame = { v: 33, h: 45 };
    this.shadeAt(0, 0, 6);
    const { builder: b } = host;
    this.bake((g) => {
      b.box(g, 0, -0.1, 0, 22, 0.2, 14, "#5b4a48");
      for (let i = 0; i < 22; i++) b.box(g, (i % 11 - 5) * 1.6 + (i > 10 ? 0.8 : 0), 0.012, i > 10 ? 2.4 : 1.1, 1.5, 0.02, 1.2, i % 3 ? "#65524e" : "#524340", false);
      b.box(g, 0, 2.6, -3.2, 22, 5.4, 0.3, "#5d3f3a");
      for (let k = 0; k < 9; k++) for (let i = 0; i < 15; i++) if ((i * 7 + k * 5) % 4) b.box(g, (i - 7) * 1.05 + (k % 2) * 0.5, 0.35 + k * 0.52, -3.03, 0.96, 0.44, 0.04, ["#7a4b41", "#8a5448", "#6d433b"][(i + k) % 3], false);
      // Fogón, con su campana.
      b.soft(g, -2.7, 0.46, -0.1, 2.3, 0.92, 1.8, "#9a4f3a", 0.08); b.box(g, -2.7, 0.93, -0.1, 2.36, 0.1, 1.86, "#3f444d");
      b.cylinder(g, -2.7, 0.97, -0.1, 0.78, 0.06, "#2a2c32"); for (let i = 0; i < 20; i++) b.sphere(g, -2.7 + Math.cos(i * 2.4) * (0.15 + (i % 5) * 0.13), 1, -0.1 + Math.sin(i * 2.4) * (0.15 + (i % 5) * 0.12), 0.11, ["#ff8a2a", "#4a2c28", "#d9481f", "#ffd35a"][i % 4], 0.8);
      b.taper(g, -2.7, 2.7, -1.3, 1.5, 0.5, 1.1, "#3f444d", 4).rotation.y = Math.PI / 4; b.cylinder(g, -2.7, 4.2, -1.3, 0.36, 2.2, "#565b65");
      b.box(g, 0, 0.21, -1, 5.4, 0.42, 0.9, "#6d4a2a");
      // Yunque.
      b.cylinder(g, 0, 0.28, 0.1, 0.52, 0.56, "#7a4f30"); b.hoop(g, 0, 0.4, 0.1, 0.53, 0.035, "#3f444d").rotation.x = Math.PI / 2;
      b.soft(g, 0, 0.64, 0.1, 1.15, 0.18, 0.66, "#4a505b", 0.04); b.soft(g, 0, 0.79, 0.1, 0.7, 0.18, 0.44, "#4a505b", 0.04); b.soft(g, 0, 0.97, 0.1, 1.75, 0.22, 0.6, "#67707c", 0.04); b.taper(g, -1.08, 0.97, 0.1, 0.15, 0.03, 0.5, "#67707c", 12).rotation.z = Math.PI / 2;
      // Tina de templar.
      b.taper(g, 2.7, 0.4, 0.1, 0.86, 1, 0.8, "#8a5a36", 18); for (const y of [0.2, 0.62]) b.hoop(g, 2.7, y, 0.1, 0.91 + y * 0.14, 0.035, "#3f444d").rotation.x = Math.PI / 2;
      b.cylinder(g, 2.7, 0.8, 0.1, 0.92, 0.05, "#4f9fbe"); b.cylinder(g, 2.55, 0.83, 0.25, 0.4, 0.02, "#8fd3ea");
      // Pared: herramientas, ventanuco, extintor D y arena.
      b.box(g, 0.4, 2.5, -2.95, 3.4, 0.12, 0.12, "#7a4f30"); for (let i = 0; i < 6; i++) { const x = -1 + i * 0.56; b.cylinder(g, x, 2.06, -2.9, 0.035, 0.75, "#8a5a36"); b.soft(g, x, 1.72, -2.88, i % 2 ? 0.3 : 0.16, 0.18, 0.14, "#a9b2bb", 0.03); }
      b.box(g, 3.6, 2.7, -2.98, 1.7, 1.2, 0.06, "#e8894a", false); b.box(g, 3.6, 2.7, -2.93, 0.08, 1.2, 0.05, "#3f2a28"); b.box(g, 3.6, 2.7, -2.93, 1.7, 0.08, 0.05, "#3f2a28");
      b.cylinder(g, 4.9, 0.5, -2, 0.22, 0.9, "#f0c419"); b.sphere(g, 4.9, 0.96, -2, 0.21, "#f0c419"); b.box(g, 4.9, 0.55, -1.78, 0.2, 0.24, 0.02, "#2a2c32", false); b.cylinder(g, 4.9, 1.2, -2, 0.05, 0.14, "#2a2c32");
      b.soft(g, -5.2, 0.4, -1.6, 1.3, 0.8, 0.9, "#c9483a", 0.05); b.soft(g, -5.2, 0.84, -1.6, 1.1, 0.12, 0.7, "#e6cf9a", 0.05);
      for (const [x, z, s] of [[5.4, -0.4, 1], [6.1, 0.4, 0.8], [-5.8, 0.4, 0.9]]) { b.box(g, x, 0.4 * s, z, 0.9 * s, 0.8 * s, 0.9 * s, "#a0713f"); b.box(g, x, 0.4 * s, z + 0.46 * s, 0.94 * s, 0.1, 0.02, "#6d4a2a", false); }
    });
    const fire = this.keep(flameShape(0.26, 0.95));
    for (const [i, color] of ["#ffb0a0", "#ffffff", "#fff0c8", "#ffd8c0", "#ffffff"].entries()) {
      const mesh = new THREE.Mesh(fire, this.keep(new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity: 0.92 })));
      mesh.position.set(-2.7 + (i - 2) * 0.27, 1.3, -0.4 + (i % 2) * 0.12);
      this.flames.push(mesh); this.scene.add(mesh);
    }
    const lamp = new THREE.PointLight(0xff8a3a, 14, 9, 1.6);
    lamp.position.set(-2.4, 2.1, 0.8);
    this.scene.add(lamp);
    this.iron = this.keep(new THREE.MeshLambertMaterial({ color: "#565b65" }));
    const block = this.keep(new THREE.BoxGeometry(1, 1, 1));
    const dot = this.keep(new THREE.OctahedronGeometry(0.085, 0));
    const dotMat = this.keep(new THREE.MeshBasicMaterial({ color: "#fff6e4" }));
    for (let i = 0; i < FORGE.slots; i++) {
      const mesh = new THREE.Mesh(block, this.iron);
      mesh.castShadow = !host.mobile;
      const mark = new THREE.Mesh(dot, dotMat);
      this.bar.add(mesh, mark);
      this.parts.push({ mesh, mark });
    }
    this.scene.add(this.bar);
    this.tool = this.bake((g) => { b.soft(g, 0, 0, 0, 0.24, 0.26, 0.42, "#c3cbd3", 0.04); b.cylinder(g, 0, 0.03, -0.62, 0.045, 1, "#a0713f").rotation.x = Math.PI / 2; b.hoop(g, 0, 0.03, -0.2, 0.06, 0.02, "#f0c419"); });
    this.ring = new THREE.Mesh(this.keep(new THREE.RingGeometry(0.15, 0.2, 24).rotateX(-Math.PI / 2)), this.keep(new THREE.MeshBasicMaterial({ color: "#5ff0a0", transparent: true, opacity: 0.9, depthTest: false })));
    this.ring.renderOrder = 5;
    this.scene.add(this.ring);
    this.hero = createHero(host.mobile, host.heroId);
    this.keep(this.hero);
    this.hero.gear(false);
    this.hero.marker.visible = false;
    this.hero.root.scale.setScalar(HERO_CLOSE_UP * 1.25);
    this.hero.root.position.set(0, 0.42, -0.95);
    this.scene.add(this.hero.root);
    this.camera.position.set(0, 4.6, 7.4);
    this.camera.lookAt(0, 1.05, -0.2);
    this.next();
    this.tell("Fragua", "Careta puesta. Al rojo naranja, martillo. En frío, ni lo mires. Y al agua, solo cuando esté lista.");
  }

  get ready() { return this.bumps.every((n) => n <= 0); }
  private next() {
    // Cada pieza abre un encargo más difícil.
    const pool = DESIGNS.slice(Math.max(0, Math.min(this.made - 1, 2)), Math.min(DESIGNS.length, 1 + this.made));
    let design = pick(pool);
    if (design === this.design && pool.length > 1) design = pool[(pool.indexOf(design) + 1) % pool.length];
    this.design = design;
    this.bumps = [...design.bumps];
    this.heat = 0.1; this.quality = 100; this.tempered = false; this.burnt = 0;
    this.go("fire");
  }
  private go(place: Place) {
    if (this.place === place) return;
    this.from = this.place; this.place = place; this.travel = FORGE.move;
    this.host.sfx("click", 0.4);
  }
  private hurt(amount: number, text: string) {
    this.quality = Math.max(0, this.quality - amount);
    this.host.sfx("thud", 0.6); this.host.buzz(35);
    this.note(text, false, 1.1);
  }

  choose(id: string) {
    if (this.over || this.wait > 0 || this.travel > 0) return;
    if (id === "fire") {
      if (this.tempered) { this.note("Ya está templada. Entrégala.", false); return; }
      if (this.place !== "fire") { this.go("fire"); return; }
      this.heat += FORGE.blow; this.blaze = 1;
      this.host.nature("gust", 0.5);
      this.burst(-2.7, 1.2, 0, ["#ff8a2a", "#ffd35a"], 6, 1.6, 0.05, -1);
    } else if (id === "hammer") {
      if (this.tempered) { this.note("Ya está templada. Entrégala.", false); return; }
      if (this.place !== "anvil") { this.go("anvil"); return; }
      if (this.cooldown > 0) return;
      this.cooldown = this.swing = FORGE.swing; this.struck = false;
    } else if (id === "tub") {
      if (this.tempered || this.place === "tub") return;
      if (!this.ready) { this.note("Aún le falta martillo.", false); return; }
      this.go("tub");
    } else if (id === "give") this.give();
  }
  private strike() {
    this.struck = true;
    const slot = slotAt(this.hammer);
    const x = (slot - 2) * STEP;
    const state = band(this.heat);
    const spark = state === "cold" ? ["#a9b2bb"] : ["#ffd35a", "#ff8a2a", "#fffbe8"];
    this.burst(x, 1.32, 0.2, spark, state === "cold" ? 4 : 14, 2.8, 0.05);
    this.host.sfx("hit", state === "cold" ? 0.35 : 0.75);
    this.host.buzz(14);
    if (state === "cold") { this.hurt(14, "¡Frío! Se agrieta. Vuelve al fuego."); return; }
    if (this.bumps[slot] <= 0) { this.hurt(8, "Ahí ya estaba bien."); return; }
    this.bumps[slot] -= 1;
    if (state === "white") this.hurt(6, "Demasiado blando: salpica.");
    this.heat = Math.max(0, this.heat - FORGE.chill);
    if (this.ready) { this.host.bell(); this.note("¡Buena forma! A templar.", true, 1.2); }
  }
  private quench() {
    const state = band(this.heat);
    this.tempered = true;
    this.host.sfx("splash", 0.8); this.host.nature("gust", 0.4);
    this.burst(2.7, 1.1, 0.1, ["#ffffff", "#dbe8ee", "#a8d8e8"], 26, 1.8, 0.14, -2);
    if (state === "good") this.note("¡Temple perfecto! Entrégala.", true, 1.3);
    else this.hurt(25, state === "cold" ? "Templada en frío: queda blanda." : "Al blanco se raja en el agua.");
    this.heat = 0.05;
  }
  private give() {
    if (!this.tempered) { this.note(this.ready ? "Primero, al agua." : "Aún no está lista.", false); return; }
    const good = this.quality >= 70;
    const won = payFor(this.design.pay, this.quality, this.streak);
    this.streak = good ? this.streak + 1 : 0;
    this.score += won; this.left += good ? Math.max(0, FORGE.bonus - this.made) : 0; this.made += 1;
    this.host.sfx(good ? "rescue" : "pickup", 0.7); this.host.buzz(20);
    this.burst(2.7, 1.2, 0.2, ["#ffd24a", "#fff6e4", "#7ed957"], 16, 2.6);
    this.note(`${this.design.name}: ${Math.round(this.quality)} %. +${won}${this.streak > 1 ? `, racha ×${this.streak}` : ""}`, good, 1.5);
    this.wait = 0.55;
  }

  protected play(dt: number) {
    const { input } = this;
    if (!this.over) {
      if (this.wait > 0) { if ((this.wait -= dt) <= 0) this.next(); }
      else {
        if (input.pressed) this.choose(this.tempered ? "give" : this.ready ? "tub" : this.place === "fire" && this.heat < 0.75 ? "fire" : "hammer");
        this.work(dt);
      }
      this.hammer += (clamp(input.move.x, -1, 1) - this.hammer) * Math.min(1, dt * 14);
      if ((this.left -= dt) <= 0) this.end();
    }
    this.draw(dt);
  }
  private work(dt: number) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.swing > 0) { this.swing -= dt; if (!this.struck && this.swing < FORGE.swing * 0.5) this.strike(); }
    if (this.travel > 0) { this.travel -= dt; if (this.travel <= 0 && this.place === "tub") this.quench(); return; }
    if (this.tempered) { this.hint = "Entrega la pieza."; return; }
    // El fogón calienta más deprisa según pasan los encargos.
    if (this.place === "fire") this.heat = Math.min(1.25, this.heat + FORGE.heat * (1 + Math.min(6, this.made) * 0.07) * dt);
    else this.heat = Math.max(0.05, this.heat - FORGE.cool * (1 + Math.min(6, this.made) * 0.08) * dt);
    if (this.heat > FORGE.burn) {
      this.quality = Math.max(0, this.quality - 14 * dt);
      if ((this.burnt -= dt) <= 0) { this.burnt = 1.3; this.host.sfx("thud", 0.4); this.burst(SPOT[this.place][0], 1.3, 0.2, ["#fffbe8", "#ffd35a"], 14, 3, 0.05); this.note("¡Se quema! Sácala del fuego.", false, 1); }
    }
    const state = band(this.heat);
    this.hint = this.place === "fire" ? (state === "cold" ? "Dale al fuelle hasta el naranja." : state === "good" ? (this.ready ? "¡Al agua!" : "¡Al yunque!") : "¡Se va a quemar!")
      : this.ready ? (state === "good" ? "¡Al agua, ahora!" : state === "cold" ? "Se enfrió: caliéntala antes de templar." : "Espera un poco y al agua.")
      : state === "cold" ? "Se enfrió: vuelve al fuego." : "Martilla donde hay una marca.";
  }
  private end() {
    this.left = 0;
    const record = this.host.keep(this.id, this.score);
    const good = this.score >= 60;
    this.finish(`${this.made} ${this.made === 1 ? "pieza" : "piezas"}, ${this.score} puntos.${record && this.score ? " ¡Récord!" : ""}`, good);
    this.tell("Fragua", good ? pick(["Eso es hierro con carácter. Como yo, pero más barato.", "Buen oído. El martillo te hacía caso."]) : pick(["Mira el color, no el reloj. El hierro no lleva reloj.", "Naranja, martillo. Naranja, agua. No hay más secreto."]));
  }

  private draw(dt: number) {
    const { bar, hero, tool } = this;
    const k = this.travel > 0 ? 1 - this.travel / FORGE.move : 1;
    const a = SPOT[this.from], c = SPOT[this.place];
    bar.position.set(a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k + Math.sin(k * Math.PI) * 0.7, a[2] + (c[2] - a[2]) * k);
    bar.visible = this.wait <= 0;
    heatColor(this.heat, this.iron.color);
    this.iron.emissive.copy(this.iron.color).multiplyScalar(clamp((this.heat - 0.3) * 0.75, 0, 0.7));
    this.parts.forEach(({ mesh, mark }, i) => {
      const need = Math.max(0, this.bumps[i]);
      const total = this.design.bumps[i];
      const done = total ? 1 - need / total : this.ready ? 1 : 0.35;
      const [d, z] = this.design.shape[i];
      const x = (i - 2) * STEP;
      const tall = 0.13 + need * 0.12;
      mesh.scale.set(STEP * 1.02, tall, 0.3 + (d - 0.3) * done);
      mesh.position.set(x, tall / 2, z * done);
      mark.visible = need > 0 && !this.tempered;
      mark.position.set(x, tall + 0.18 + Math.sin(this.time * 6 + i) * 0.03, 0.05);
      mark.scale.setScalar(0.8 + need * 0.25);
    });
    this.blaze = Math.max(0, this.blaze - dt * 2);
    this.flames.forEach((f, i) => { const s = 0.75 + Math.sin(this.time * (9 + i) + i * 2) * 0.2 + this.blaze * 0.7; f.scale.set(0.9 + this.blaze * 0.3, s, 0.9); f.position.y = 1 + s * 0.4; });
    const slot = slotAt(this.hammer);
    const x = (slot - 2) * STEP;
    const at = this.place === "anvil" && !this.over && !this.tempered;
    const lift = this.swing > 0 ? Math.abs(this.swing / FORGE.swing - 0.5) * 2 : 1;
    const top = SPOT.anvil[1] + 0.13 + Math.max(0, this.bumps[slot]) * 0.12;
    tool.position.x += ((at ? x : 1.15) - tool.position.x) * Math.min(1, dt * 22);
    tool.position.y = at ? top + 0.12 + lift * 0.62 : 1.25;
    tool.position.z = 0.12;
    tool.rotation.x = at ? -lift * 0.75 : 0;
    this.ring.visible = at && this.travel <= 0;
    this.ring.position.set(x, top + 0.02, 0.12);
    (this.ring.material as THREE.MeshBasicMaterial).color.set(band(this.heat) === "cold" ? "#8fb8d8" : this.bumps[slot] > 0 ? "#5ff0a0" : "#ff5a4a");
    const stand = { fire: -1.6, anvil: 0, tub: 1.6 }[this.place];
    const step = stand - hero.root.position.x;
    hero.root.position.x += step * Math.min(1, dt * 9);
    hero.root.rotation.y = clamp(step * 0.9, -0.9, 0.9);
    hero.animate({ speed: Math.min(1, Math.abs(step)), spraying: this.swing > 0 || this.blaze > 0.3, heat: false, cheer: this.over && this.score >= 60, blocked: false, dancing: false } as Parameters<HeroRig["animate"]>[0], this.time, dt);
  }

  protected meter() { return { value: clamp(this.heat / 1.25, 0, 1), from: FORGE.low / 1.25, to: FORGE.high / 1.25, label: "Calor" }; }
  hud(): ActivityHud {
    const hud = super.hud();
    if (this.over) return hud;
    const rest = this.travel > 0 ? this.travel / FORGE.move : 0;
    const good = band(this.heat) === "good";
    return { ...hud, stick: true, pad: [
      { id: "fire", icon: "flame", label: this.place === "fire" ? "Fuelle" : "Al fuego", at: "w", key: "Q", rest, on: this.place === "fire" },
      { id: "hammer", icon: "hammer", label: "Martillo", at: "s", key: "Espacio", rest, on: this.place === "anvil" },
      { id: "tub", icon: "tub", label: "Templar", at: "e", key: "E", rest, on: this.ready && !this.tempered && good },
      { id: "give", icon: "hand", label: "Entregar", at: "n", key: "F", on: this.tempered },
    ] };
  }
  protected stats() { return [{ label: "Encargo", value: this.design.name }, { label: "Calidad", value: `${Math.round(this.quality)} %` }, { label: "Tiempo", value: String(Math.ceil(this.left)) }, { label: "Puntos", value: String(this.score) }]; }
}
