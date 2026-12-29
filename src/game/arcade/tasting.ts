import * as THREE from "three";
import type { Builder } from "../render/builder";
import { createHero, HERO_CLOSE_UP, type HeroId, type HeroRig } from "../actors/hero";
import { biteHold, carry, cupHold, grasp, type Hold } from "../actors/grip";
import { cup, saucer } from "./cups";
import { animateRabbit, createRabbit, type RabbitRig } from "../actors/npc";
import type { RabbitLook } from "../actors/rabbitCast";
import type { Dish, Taste } from "./tastingLines";

/**
 * Degustación: al terminar una receta, quien la preparó la prueba en primer
 * plano. Monta su rincón lejos de la cocina, en la misma escena, y mueve al
 * personaje y lo que tiene en las patas. El minijuego decide cuándo empieza.
 */
const FAR = 80;
/** Segundos de cada sorbo o bocado y cuántos da antes de opinar. */
export const BITE = { first: 0.7, every: 1.35, span: 0.8, count: 3 };
export const TASTE_SPAN = BITE.first + BITE.every * BITE.count;
const LOOK: Record<Dish, { wall: string; dot: string; crumbs: readonly string[]; drink: boolean }> = {
  coffee: { wall: "#e2c79c", dot: "#eed9b4", crumbs: ["#fff3dc", "#c98a4a"], drink: true },
  matcha: { wall: "#cfe0b8", dot: "#dfebcd", crumbs: ["#cfe09a", "#f4a6b8"], drink: true },
  cocoa: { wall: "#e8c3a4", dot: "#f3d8c1", crumbs: ["#fff6e4", "#a4552a"], drink: true },
  herbal: { wall: "#dfe3c4", dot: "#ecefd8", crumbs: ["#f7c64f", "#6a9a48"], drink: true },
  soup: { wall: "#f0c9a0", dot: "#f7dcbd", crumbs: ["#ef8a33", "#7fb255"], drink: true },
  sandwich: { wall: "#bfdcd6", dot: "#d5e9e4", crumbs: ["#dca562", "#7fb255", "#d9402f"], drink: false },
};
export interface TastingStage {
  mobile: boolean;
  builder: Builder;
  heroId: HeroId;
  /** Une piezas quietas en una malla y se encarga de liberarla. */
  bake: (build: (g: THREE.Group) => void, parent?: THREE.Object3D) => THREE.Group;
  burst: (x: number, y: number, z: number, colors: readonly string[], count: number, speed?: number, size?: number, fall?: number) => void;
  sound: (bite: number) => void;
  /** La taza pintada a mano, para verla también en la mesa. */
  art?: THREE.Texture;
  /** Quien acompaña se sienta al lado con su propia taza. */
  pal?: RabbitLook | null;
}

const HOLD: Record<Dish, Hold> = { matcha: cupHold(0.2, 0.09), coffee: cupHold(0.155, 0.1), cocoa: cupHold(0.165, 0.1), herbal: cupHold(0.165, 0.1), soup: cupHold(0.22, 0.08), sandwich: { ...biteHold(0.19, 0.14, 0.02), half: 0.19 } };

export class Tasting {
  readonly rig: HeroRig;
  time = 0;
  private bites = 0;
  private lookUp = 0;
  /** Cuánto tiene ya entre las patas. */
  private grip = 1;
  private food: THREE.Group;
  /** Quien acompaña, si hay alguien. */
  readonly pal: RabbitRig | null = null;
  /** Está hablando ahora. */
  chat = 0;
  private far: number;
  private mouth: THREE.Vector3;

  constructor(private stage: TastingStage, scene: THREE.Object3D, private dish: Dish, private taste: Taste, layers: readonly string[] = []) {
    const { builder: b } = stage;
    const look = LOOK[dish];
    const room = new THREE.Group();
    room.position.x = FAR;
    scene.add(room);
    stage.bake((g) => {
      b.box(g, 0, 1.6, -1.7, 14, 8, 0.2, look.wall);
      for (let i = 0; i < 60; i++) b.sphere(g, -5.6 + (i % 12) + (Math.floor(i / 12) % 2) * 0.5, -0.4 + Math.floor(i / 12) * 0.85, -1.6, 0.1, look.dot, 1).scale.z = 0.02;
      // La mesa, con mantel y un plato que espera.
      b.soft(g, 0, 0.2, 1, 3.4, 0.12, 0.8, "#b98350", 0.04);
      b.soft(g, 0, 0.268, 1, 1.5, 0.016, 0.7, "#fffaf0", 0.008);
      saucer(b, g, 0, 0.276, 1, 0.3, "#fff6e4");
    }, room);
    this.rig = createHero(stage.mobile, stage.heroId);
    this.rig.root.scale.setScalar(HERO_CLOSE_UP);
    this.rig.marker.visible = false;
    this.rig.gear(false);
    // De tres cuartos: al beber, la taza no tapa la cara.
    this.rig.root.rotation.y = 0.5;
    room.add(this.rig.root);
    for (let i = 0; i < 6; i++) this.pose(0.8, 0.05, false, false);
    this.rig.root.updateMatrixWorld(true);
    // A cada cual, su altura: con orejas largas la cámara se aparta un poco.
    this.far = Math.max(1, new THREE.Box3().setFromObject(this.rig.body).max.y / 1.27);
    this.mouth = new THREE.Vector3(0, 0.71, 0.5);
    this.food = stage.bake((g) => this.serve(g, layers), room);
    if (stage.art) {
      const top = new THREE.Mesh(new THREE.CircleGeometry(dish === "matcha" ? 0.176 : dish === "coffee" ? 0.136 : 0.146, 36), new THREE.MeshBasicMaterial({ map: stage.art }));
      top.rotation.x = -Math.PI / 2; top.position.y = dish === "matcha" ? 0.066 : 0.074;
      this.food.add(top);
      this.trash.push(top.geometry, top.material);
    }
    if (stage.pal) {
      this.pal = createRabbit(stage.mobile, { look: stage.pal });
      this.pal.root.scale.setScalar(HERO_CLOSE_UP); this.pal.root.position.set(1.05, 0, 0.05); this.pal.root.rotation.y = -0.45;
      room.add(this.pal.root);
      stage.bake((g) => { cup(b, g, 0.8, 0.27, 0.95, 0.08, 0.14, 0.2, "#7fa06a", "#fff6e4"); }, room);
    }
  }

  private trash: Array<{ dispose: () => void }> = [];
  dispose() { this.rig.dispose(); this.pal?.dispose(); for (const t of this.trash) t.dispose(); }

  private serve(g: THREE.Group, layers: readonly string[]) {
    const { builder: b } = this.stage;
    if (this.dish === "coffee") {
      cup(b, g, 0, -0.13, 0, 0.09, 0.155, 0.23, "#d9604a", "#fff6e4");
      b.cylinder(g, 0, 0.065, 0, 0.138, 0.012, "#6b3f27"); b.sphere(g, 0, 0.073, 0, 0.06, "#fff3dc", 0.12);
      b.tube(g, [[0.14, 0.07, 0], [0.24, 0.07, 0], [0.24, -0.05, 0], [0.12, -0.07, 0]], 0.018, "#d9604a");
    } else if (this.dish === "cocoa" || this.dish === "herbal") {
      const mug = this.dish === "cocoa" ? "#5f8f8a" : "#e8b83f";
      cup(b, g, 0, -0.13, 0, 0.1, 0.165, 0.23, mug, "#fff6e4"); b.cylinder(g, 0, 0.065, 0, 0.148, 0.012, this.dish === "cocoa" ? "#6b3a24" : "#d9a24a");
      b.tube(g, [[0.15, 0.07, 0], [0.25, 0.07, 0], [0.25, -0.05, 0], [0.13, -0.07, 0]], 0.02, mug);
    } else if (this.dish === "matcha") {
      cup(b, g, 0, -0.11, 0, 0.1, 0.2, 0.2, "#f0b3bf", "#fff6ee");
      b.cylinder(g, 0, 0.055, 0, 0.178, 0.012, "#bcd383");
      if (!this.stage.art) for (let i = 0; i < 5; i++) b.sphere(g, Math.cos(i * 1.2566) * 0.035 + 0.05, 0.07, Math.sin(i * 1.2566) * 0.035, 0.028, "#f4a6b8", 0.4);
      if (!this.stage.art) b.sphere(g, 0.05, 0.078, 0, 0.016, "#f7c64f");
    } else if (this.dish === "soup") {
      cup(b, g, 0, -0.11, 0, 0.1, 0.22, 0.19, "#5f8f8a", "#fff6ee");
      b.cylinder(g, 0, 0.045, 0, 0.192, 0.012, "#e59a4c");
      ["#ef8a33", "#7fb255", "#f7c85a", "#d9402f", "#4f9a4a", "#ef8a33", "#fbe28a"].forEach((c, i) => b.sphere(g, Math.cos(i * 2.4) * 0.11, 0.055, Math.sin(i * 2.4) * 0.11, 0.03, c, 0.6));
    } else {
      const fill = layers.length ? layers : ["#7fb255"];
      const each = Math.min(0.045, 0.24 / fill.length);
      const high = each * fill.length;
      b.soft(g, 0, -high / 2 - 0.03, 0, 0.36, 0.06, 0.26, "#dca562", 0.02);
      fill.forEach((c, i) => b.soft(g, (i % 2 ? 1 : -1) * 0.008, -high / 2 + each * (i + 0.5), 0, 0.38 - (i % 3) * 0.02, each, 0.28, c, Math.min(0.015, each * 0.4)));
      b.soft(g, 0, high / 2 + 0.035, 0, 0.36, 0.07, 0.26, "#dca562", 0.03);
    }
  }

  /** Con bebida, la animación de comer va despacio: sorbos en vez de mordisquitos. */
  private pose(t: number, dt: number, eating: boolean, cheer: boolean) {
    this.rig.animate({ speed: 0, spraying: false, heat: false, cheer, blocked: false, dancing: false, eating }, eating && LOOK[this.dish].drink ? t * 0.12 : t, dt);
  }
  /** Ya lo ha probado y puede opinar. */
  get tasted() { return this.time >= TASTE_SPAN; }

  update(dt: number, camera: THREE.PerspectiveCamera) {
    this.time += dt;
    const { drink, crumbs } = LOOK[this.dish];
    const cheer = this.tasted && this.taste >= 2 && this.time < TASTE_SPAN + 2.2;
    // Tras opinar sigue comiendo, pero sin prisa. Lo flojo se queda en el plato.
    const idle = this.tasted && (this.taste === 0 || cheer);
    const every = this.tasted ? BITE.every * 2.2 : BITE.every;
    const since = this.tasted ? this.time - TASTE_SPAN - 2.2 : this.time - BITE.first;
    const k = idle || since < 0 ? 0 : Math.sin(Math.min(1, (since % every) / BITE.span) * Math.PI);
    const n = since < 0 || idle ? 0 : Math.floor(since / every) + 1 + (this.tasted ? BITE.count : 0);
    this.pose(this.time, dt, !cheer && !(this.tasted && this.taste === 0), cheer);
    // La cara manda: barbilla arriba para que el casco no tape los ojos, y lo servido por debajo de la nariz.
    this.lookUp += ((idle ? 0 : 0.34 + (drink ? k * 0.05 : 0)) - this.lookUp) * Math.min(1, dt * 9);
    this.rig.body.rotation.x -= this.lookUp;
    if (this.tasted && this.taste === 0) this.rig.root.rotation.y = 0.5 + Math.sin(Math.min(1.2, this.time - TASTE_SPAN) * 13) * 0.13 * Math.max(0, 1.2 - (this.time - TASTE_SPAN));
    if (k > 0.75 && n > this.bites) {
      this.bites = n;
      this.stage.sound(n);
      if (!drink) this.stage.burst(FAR, this.mouth.y, this.mouth.z + 0.1, crumbs, 9, 0.7, 0.022);
    }
    if (cheer && Math.random() < dt * 9) this.stage.burst(FAR + (Math.random() - 0.5) * 0.9, 1.1, 0.3, ["#f08a8a", "#ffd27a", ...crumbs], 1, 0.7, 0.03, 0.4);
    const down = idle;
    const rest = new THREE.Vector3(0, drink ? 0.42 : 0.4, 1);
    if (down) this.food.position.lerp(rest, Math.min(1, dt * 12));
    this.food.rotation.x += ((down ? 0 : drink ? -k * 0.6 : 0.25) - this.food.rotation.x) * Math.min(1, dt * 14);
    if (!down) { const hold = HOLD[this.dish]; carry(this.rig, this.food, hold, k, this.time < 0.05 ? 1 : Math.min(1, dt * 14)); this.grip = Math.min(1, this.grip + dt * 5); grasp(this.rig, this.food, hold, this.grip); }
    else this.grip = 0;
    // Un sándwich mordido es un sándwich más pequeño.
    if (!drink) this.food.scale.setScalar(Math.max(0.55, 1 - Math.min(this.bites, 6) * 0.075) * (idle ? 1 : 0.8));
    else this.food.scale.setScalar(this.food.scale.x + ((idle ? 1 : 0.78) - this.food.scale.x) * Math.min(1, dt * 9));
    if (this.pal) { this.chat = Math.max(0, this.chat - dt); animateRabbit(this.pal, "walk", false, 0, this.time, dt, this.chat > 0 ? "talk" : cheer ? "cheer" : undefined, this.chat > 0 ? 0.5 + Math.sin(this.time * 17) * 0.5 : 0); }
    const near = Math.min(1, this.time / 1.4);
    const back = (3.25 - (1 - (1 - near) ** 3) * 0.5) * this.far;
    // La pareja queda a la derecha: a la izquierda va lo que dicen.
    const mid = this.pal ? 0.12 : -0.3;
    camera.position.set(FAR + mid + Math.sin(this.time * 0.35) * 0.16, 1.02 * this.far, back + (this.pal ? 0.55 : 0));
    camera.lookAt(FAR + mid, 0.52 * this.far, 0);
  }
}
