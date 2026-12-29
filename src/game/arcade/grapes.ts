import * as THREE from "three";
import { createHero, HERO_CLOSE_UP, type HeroRig } from "../actors/hero";
import { animateRabbit, createRabbit, type RabbitRig } from "../actors/npc";
import { WINE } from "../dialogue/landLines";
import { LAND_LOOKS } from "../actors/rabbitCast";
import { Arcade, clamp, pick, plantTree, rand, type ArcadeHost } from "./stage";

/**
 * Lluvia de uvas: Parra vendimia sin mirar y lo lanza todo por los aires. Con
 * una canasta enorme hay que estar debajo cuando cae. Las reglas van aparte
 * del dibujo para poder probarlas.
 */
export type Grape = "red" | "white" | "gold" | "junk";
export const GRAPES = { seconds: 45, half: 3.3, speed: 5.4, flight: 1.75, reach: 0.72, basket: 10, /** Altura de la boca de la canasta, por encima de las orejas. */ rim: 2.12, goal: WINE.bunches, /** Ratos en los que Parra vuelca la carreta. */ rushes: [[15, 20], [31, 36]] as const };
export const inRush = (time: number) => GRAPES.rushes.some(([from, to]) => time >= from && time < to);
export const GRAPE_POINTS: Record<Grape, number> = { red: 1, white: 2, gold: 5, junk: 0 };
export interface Toss { kind: Grape; x: number; wait: number }

/** Qué sale volando y dónde cae. Lo bueno siempre está al alcance de quien corre. */
export function nextToss(last: number, time: number, random = Math.random): Toss {
  const level = clamp(time / GRAPES.seconds, 0, 1);
  const rush = inRush(time);
  const wait = rush ? 0.4 : 1.2 - level * 0.52 + random() * 0.16;
  const dice = random();
  const kind: Grape = dice < 0.06 ? "gold" : dice < 0.28 ? "white" : dice < 0.4 + level * 0.1 && time > 5 && !rush ? "junk" : "red";
  const far = GRAPES.speed * wait * 0.72;
  return { kind, wait, x: clamp(last + (random() * 2 - 1) * far, -GRAPES.half, GRAPES.half) };
}

interface Flying { kind: Grape; junk: number; mesh: THREE.Group; shadow: THREE.Mesh; from: THREE.Vector3; x: number; t: number; spin: number }
const JUNK = ["¡Eso era su bota!", "¡Eso era el sombrero!", "¡Eso era la merienda!"];

export class GrapeCatch extends Arcade {
  readonly id = "grapes" as const;
  private x = 0;
  private left = GRAPES.seconds;
  private wait = 1.4;
  private last = 0;
  private caught = 0;
  private points = 0;
  private streak = 0;
  private stun = 0;
  private rush = false;
  private flying: Flying[] = [];
  private hero: HeroRig;
  private parra: RabbitRig;
  private parraX = 0;
  private toss = 0;
  private basket = new THREE.Group();
  private load: THREE.Group;
  private fill = 0;
  private dark: THREE.MeshBasicMaterial;
  private disc: THREE.CircleGeometry;

  constructor(host: ArcadeHost) {
    super(host, "#cfe3ea", [22, 58]);
    this.frame = { v: 42, h: 42 };
    const { builder: b } = host;
    this.bake((g) => {
      b.box(g, 0, -0.5, -12, 90, 1, 44, "#8fa85a");
      b.box(g, 0, 0.005, 0.1, 9.2, 0.03, 2.6, "#c0a06c");
      for (let i = 0; i < 9; i++) b.sphere(g, -32 + i * 8, -2.4, -34, rand(6, 9), i % 2 ? "#a9bf7f" : "#96b070", 0.7);
      // Hileras de vides a los dos lados y al fondo.
      for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) {
        const [x, z] = [-14 + i * 3.5, -6.4 - r * 3];
        b.cylinder(g, x, 0.7, z, 0.06, 1.4, "#7a5638"); b.box(g, x + 1.75, 1.25, z, 3.5, 0.03, 0.03, "#8a6242", false);
        for (let k = 0; k < 4; k++) b.sphere(g, x + k * 0.9, 1.15 + (k % 2) * 0.22, z, 0.44, k % 2 ? "#6f9a4c" : "#86ad58", 0.8);
        for (const k of [0.4, 1.7, 2.8]) { b.sphere(g, x + k, 0.72, z + 0.3, 0.13, "#7a4f9c", 1.2); b.sphere(g, x + k, 0.54, z + 0.3, 0.08, "#8f63b0"); }
      }
      for (let i = 0; i < 12; i++) plantTree(b, g, -22 + i * 4, 0, -21 - (i % 3), 1.6 + (i % 3) * 0.3, i);
      // Carreta desde la que lanza Parra.
      b.soft(g, 0, 0.72, -3.7, 3.4, 0.16, 1.3, "#a9794c", 0.04);
      for (const z of [-3.1, -4.3]) b.soft(g, 0, 1, z, 3.4, 0.34, 0.08, "#c0905e", 0.03);
      for (const s of [-1, 1]) { b.hoop(g, s * 1.25, 0.42, -2.98, 0.38, 0.06, "#6d5138"); b.cylinder(g, s * 1.25, 0.42, -2.98, 0.1, 0.1, "#6d5138").rotation.x = Math.PI / 2; }
      for (let i = 0; i < 16; i++) b.sphere(g, -1.4 + (i % 8) * 0.4, 0.95 + (i % 3) * 0.08, -3.5 - (i > 7 ? 0.45 : 0), 0.2, i % 3 ? "#7a4f9c" : "#b9cf6a");
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { b.taper(g, s * (4.9 + i * 0.9), 0.45, -1.4 - i * 0.8, 0.4, 0.34, 0.9, "#8a5f3d", 14); b.cylinder(g, s * (4.9 + i * 0.9), 0.62, -1.4 - i * 0.8, 0.41, 0.06, "#4a3a2e"); }
    });
    this.hero = createHero(host.mobile, host.heroId);
    this.keep(this.hero);
    this.hero.root.scale.setScalar(HERO_CLOSE_UP);
    this.hero.marker.visible = false;
    this.hero.gear(false);
    this.scene.add(this.hero.root);
    this.parra = createRabbit(host.mobile, { look: LAND_LOOKS.Parra });
    this.keep(this.parra);
    this.parra.root.position.set(0, 0.82, -3.7);
    this.scene.add(this.parra.root);
    this.bake((g) => {
      b.taper(g, 0, 0, 0, 0.5, 0.74, 0.62, "#c0905e", 18); b.cylinder(g, 0, 0.32, 0, 0.77, 0.09, "#a9794c"); b.cylinder(g, 0, -0.04, 0, 0.65, 0.06, "#a9794c"); b.cylinder(g, 0, 0.34, 0, 0.64, 0.06, "#6b4a30");
    }, this.basket);
    this.load = this.bake((g) => { for (let i = 0; i < 22; i++) { const a = i * 2.4; const r = Math.sqrt(i / 22) * 0.56; b.sphere(g, Math.cos(a) * r, 0.42 + (1 - r) * 0.18, Math.sin(a) * r, 0.15, i % 4 ? "#7a4f9c" : "#b9cf6a"); } }, this.basket);
    this.load.scale.setScalar(0.001);
    this.scene.add(this.basket);
    this.dark = this.keep(new THREE.MeshBasicMaterial({ color: "#3a2c21", transparent: true, opacity: 0.3, depthWrite: false }));
    this.disc = this.keep(new THREE.CircleGeometry(0.42, 20));
    this.disc.rotateX(-Math.PI / 2);
    this.hint = "Corre a los lados: la sombra avisa de dónde cae.";
    this.talk("¿Listo? Yo voy lanzando. No miro, ¿eh? ¡No miro!");
  }

  /** Parra habla siempre: es quien arma este lío. */
  private talk(text: string) { this.tell("Parra", text); }

  private bunch(kind: Grape, junk: number) {
    const { builder: b } = this.host;
    const g = new THREE.Group();
    this.scene.add(g);
    this.bake((o) => {
      if (kind !== "junk") {
        const [c, d] = kind === "red" ? ["#7a4f9c", "#9468b8"] : kind === "white" ? ["#b9cf6a", "#d3e28e"] : ["#f7c93d", "#ffe48a"];
        for (const [row, n, r] of [[0, 6, 0.21], [1, 5, 0.17], [2, 3, 0.1], [3, 1, 0]] as const) for (let i = 0; i < n; i++) { const a = i / n * 6.28 + row; b.sphere(o, Math.cos(a) * r, 0.2 - row * 0.17, Math.sin(a) * r, 0.125, (i + row) % 3 ? c : d); }
        b.cylinder(o, 0, 0.38, 0, 0.022, 0.18, "#7a5638"); const leaf = b.sphere(o, 0.13, 0.36, 0, 0.15, "#7ba352", 0.25); leaf.rotation.z = -0.4;
      } else if (junk === 0) { b.soft(o, 0, 0.12, 0, 0.24, 0.42, 0.24, "#8a5a38", 0.07); b.soft(o, 0.12, -0.12, 0, 0.5, 0.2, 0.25, "#7a4a2c", 0.08); b.soft(o, 0.12, -0.24, 0, 0.52, 0.06, 0.27, "#3a2c21", 0.02); }
      else if (junk === 1) { b.cylinder(o, 0, 0, 0, 0.44, 0.05, "#e2b75e"); b.sphere(o, 0, 0.08, 0, 0.25, "#d8a94e", 0.9); b.cylinder(o, 0, 0.06, 0, 0.262, 0.07, "#c9574a"); }
      else { b.soft(o, 0, -0.06, 0, 0.5, 0.09, 0.4, "#e8bd80", 0.03); b.soft(o, 0, 0, 0, 0.54, 0.05, 0.42, "#8fbf5a", 0.02); b.soft(o, 0, 0.05, 0, 0.5, 0.05, 0.4, "#f7d774", 0.01); b.soft(o, 0, 0.12, 0, 0.5, 0.1, 0.4, "#e0b070", 0.04); }
    }, g);
    return g;
  }

  private launch() {
    const next = nextToss(this.last, this.time);
    this.wait = next.wait;
    this.last = next.x;
    this.toss = 0.5;
    const junk = Math.floor(rand(0, 3));
    const mesh = this.bunch(next.kind, junk);
    const shadow = new THREE.Mesh(this.disc, this.dark);
    shadow.position.set(next.x, 0.03, 0.1);
    this.scene.add(shadow);
    this.flying.push({ kind: next.kind, junk, mesh, shadow, from: new THREE.Vector3(this.parraX, 1.9, -3.7), x: next.x, t: 0, spin: rand(-5, 5) });
    this.host.nature("flutter", 0.35);
    if (!this.rush && Math.random() < 0.16) this.talk(pick(["¡Va otra! O dos. No he contado.", "¡Uy! Esa iba para el otro lado.", "¿Lo tienes? ¡Pues toma!", "Mi abuela las bajaba con escalera. Qué lentitud.", "¡Al cielo! Ya bajarán."]));
  }

  protected play(dt: number) {
    const { input, host } = this;
    this.stun = Math.max(0, this.stun - dt);
    const old = this.x;
    if (!this.over) {
      this.left = Math.max(0, this.left - dt);
      if (this.left > GRAPES.flight * 0.6 && (this.wait -= dt) <= 0) this.launch();
      if (inRush(this.time) !== this.rush) {
        this.rush = !this.rush;
        if (this.rush) { this.wait = 0; host.sfx("boom", 0.4); host.buzz([20, 40, 20]); this.note("¡Vuelca la carreta!", true, 1.6); this.talk(pick(["¡Voy a acabar antes! ¡Toda de golpe!", "¡Se me ha ido la carreta! ¡Corre!"])); }
      }
      const speed = GRAPES.speed * (this.stun > 0 ? 0.35 : 1);
      this.x = clamp(this.x + input.move.x * speed * dt + input.drag.x * 9 * (this.stun > 0 ? 0.35 : 1), -GRAPES.half, GRAPES.half);
      if (this.time > 6) this.hint = null;
    }
    const pace = (this.x - old) / Math.max(dt, 0.001);
    this.hero.root.position.set(this.x, 0, 0);
    this.hero.root.rotation.y += (clamp(pace * 0.16, -0.9, 0.9) - this.hero.root.rotation.y) * Math.min(1, dt * 12);
    this.hero.animate({ speed: Math.min(1, Math.abs(pace) / 4), spraying: false, heat: this.stun > 0, cheer: true, blocked: false, dancing: false }, this.time, dt);
    this.fill += (Math.min(1, (this.caught % GRAPES.basket) / GRAPES.basket) - this.fill) * Math.min(1, dt * 8);
    this.load.scale.setScalar(Math.max(0.001, this.fill));
    this.basket.position.set(this.x, 1.7 + Math.abs(Math.sin(this.time * 9)) * Math.min(0.05, Math.abs(pace) * 0.01), 0.1);
    this.basket.rotation.z = clamp(-pace * 0.03, -0.18, 0.18);
    // Parra va y viene por la carreta, de espaldas a lo que hace.
    this.toss = Math.max(0, this.toss - dt);
    this.parraX = Math.sin(this.time * 0.9) * 1.1 + (this.rush ? Math.sin(this.time * 34) * 0.05 : 0);
    this.parra.root.position.x = this.parraX;
    this.parra.root.rotation.y = Math.sin(this.time * 0.7) * 1.3;
    animateRabbit(this.parra, "walk", false, this.toss > 0 ? 0 : 0.5, this.time, dt, this.toss > 0 ? "cheer" : undefined);
    this.camera.position.set(this.x * 0.14, 3.7, 9.6);
    this.camera.lookAt(this.x * 0.1, 2.25, -0.6);
    this.flying = this.flying.filter((f) => this.fall(f, dt));
    if (!this.over && this.left === 0 && !this.flying.length) this.end();
    else if (!this.over && this.left <= 5 && this.left > 0 && Math.ceil(this.left) !== Math.ceil(this.left + dt)) host.sfx("thud", 0.35);
  }

  private fall(f: Flying, dt: number) {
    f.t += dt / GRAPES.flight;
    const k = f.t;
    f.mesh.position.set(f.from.x + (f.x - f.from.x) * k, f.from.y + (GRAPES.rim - f.from.y) * k + Math.sin(Math.min(1, k) * Math.PI) * 4.9, f.from.z + (0.1 - f.from.z) * k);
    f.mesh.rotation.set(k * f.spin, 0, k * f.spin * 0.7);
    f.shadow.scale.setScalar(0.35 + Math.min(1, k) * 0.75);
    if (k < 1) return true;
    f.shadow.removeFromParent();
    f.mesh.removeFromParent();
    if (Math.abs(f.x - this.x) < GRAPES.reach) this.take(f); else this.splat(f);
    return false;
  }

  private take(f: Flying) {
    const { host } = this;
    if (f.kind === "junk") {
      this.streak = 0;
      this.stun = 0.9;
      host.sfx("thud", 0.7);
      host.buzz(40);
      this.note(JUNK[f.junk], false);
      this.talk(pick(["¡Ah, ahí estaba! Llevo buscándolo desde el lunes.", "Eso no es uva, ¿no? Me había parecido rara."]));
      return;
    }
    this.streak++;
    this.caught++;
    const bonus = 1 + Math.min(2, Math.floor(this.streak / 6));
    this.points += GRAPE_POINTS[f.kind] * bonus;
    host.sfx(f.kind === "gold" ? "cheese" : "pickup", 0.5);
    host.buzz(f.kind === "gold" ? 24 : 9);
    this.burst(this.x, 2.2, 0.2, f.kind === "gold" ? ["#f7c93d", "#fff3da"] : f.kind === "white" ? ["#d3e28e", "#7ba352"] : ["#9468b8", "#7ba352"], 8, 1.6, 0.07);
    if (this.caught % GRAPES.basket === 0) { this.points += 5; host.sfx("clear", 0.5); this.note("¡Canasta llena! +5"); }
    else if (this.streak % 6 === 0 && bonus <= 3) this.note(`¡${this.streak} seguidas! Puntos ×${bonus}`);
    else if (f.kind === "gold") this.note("¡Racimo dorado!");
  }
  private splat(f: Flying) {
    if (f.kind === "junk") { this.host.sfx("thud", 0.25); return; }
    this.streak = 0;
    this.host.sfx("splash", 0.35);
    this.burst(f.x, 0.2, 0.5, f.kind === "white" ? ["#b9cf6a"] : f.kind === "gold" ? ["#f7c93d"] : ["#7a4f9c"], 12, 1.8, 0.08);
  }

  private end() {
    const { points, caught } = this;
    const record = this.host.keep("grapes", points);
    const good = caught >= GRAPES.goal;
    this.host.reward?.("grapes", caught);
    this.finish(`${caught} racimos, ${points} puntos.${record ? " ¡Récord del viñedo!" : ""}`, good);
    this.talk(good ? "¿Ves qué fácil? Pásate a verme, que te has ganado una botella." : `Se han caído unos poquitos. Con ${GRAPES.goal} racimos hay botella. ¿Otra ronda?`);
  }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Racimos", value: `${this.caught}/${GRAPES.goal}` }, { label: "Puntos", value: String(this.points) }]; }
}
