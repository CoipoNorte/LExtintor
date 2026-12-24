import * as THREE from "three";
import { FEAST_BITES } from "./landLines";
import type { ActivityHud, CampHost, CampPose } from "./campActivities";
import type { FurnitureDef } from "./level";
import type { NavPoint } from "./navgrid";
import { shownStatues, STATUES } from "./haloStatues";
import { altarSlot } from "./trailFurniture";
import { CLOUD_ALONE, CLOUD_PAL, CLOUDS, PADDLE_LINES, PICNIC_ALONE, PICNIC_BITES, PICNIC_GUEST, PICNIC_PAL } from "./trailLines";

/**
 * Ratos de recreo del sendero que se hacen a pie: pícnic, paletas, nubes y la
 * mesa de las tallas. CampLife pone los personajes en su sitio y cada uno
 * lleva su escena.
 */
export interface ActInput { pressed: boolean; held: boolean; drag: { x: number; y: number }; move: { x: number; y: number } }
export interface ActKit {
  host: CampHost;
  eye: THREE.PerspectiveCamera;
  props: THREE.Group;
  mesh: (parent: THREE.Object3D, geometry: THREE.BufferGeometry, color: string, basic?: boolean) => THREE.Mesh;
  /** Comenta quien acompaña. */
  pal: (text: string) => void;
  me: (text: string) => void;
  talking: () => boolean;
  cheer: (text: string) => void;
  note: (text: string | null, good?: boolean) => void;
  close: () => void;
}
export interface Act {
  firstPerson: boolean;
  /** Radianes que gira la mirada al arrastrar una pantalla entera; sin él no hay giroscopio. */
  readonly gaze?: number;
  closeness: number;
  focus: NavPoint | null;
  /** Altura del personaje y de quien acompaña. */
  lift: number;
  update(dt: number, input: ActInput): void;
  hud(): Partial<ActivityHud>;
  pose(): Partial<CampPose>;
  palPose(): "sit" | "cheer" | "work" | undefined;
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const from = <T,>(list: readonly T[], turn: number) => list[turn % list.length];

/** Dónde se coloca cada uno alrededor del objeto antes de empezar. */
export function actPlaces(item: FurnitureDef) {
  const { x, z } = item;
  if (item.kind === "blanket") return { me: { x: x - 0.62, z: z + 0.5, facing: 0.75 }, pal: { x: x + 0.72, z: z + 0.5, facing: -0.1 } };
  if (item.kind === "court") return { me: { x: x - 1.7, z, facing: Math.PI / 2 }, pal: { x: x + 1.7, z, facing: -Math.PI / 2 } };
  if (item.kind === "quilt") return { me: { x: x - 0.45, z: z + 0.72, facing: 0 }, pal: { x: x + 0.45, z: z + 0.72, facing: 0 } };
  return { me: { x, z: z + 1.35, facing: Math.PI }, pal: { x: x + 1.1, z: z + 1.4, facing: Math.PI } };
}

export class Picnic implements Act {
  firstPerson = false; closeness = 0.44;
  readonly lift: number;
  focus: NavPoint;
  private time = 0;
  private bite = 0;
  private eating = 0;
  private wait = 1.6;
  private turn = Math.floor(Math.random() * 3);
  private food: THREE.Group | null = null;
  private toast = 0;
  /** Lo de la cesta, y lo que se haya ido dejando en el mantel. */
  private readonly menu: ReadonlyArray<{ id: string; name: string; line: string }>;
  constructor(private kit: ActKit, private item: FurnitureDef) {
    this.focus = { x: item.x, z: item.z + 0.3 };
    this.lift = item.kind === "picnic" ? 0.4 : 0.07;
    this.menu = [...(kit.host.feast?.on(item) ?? []).map((kind) => FEAST_BITES[kind]), ...PICNIC_BITES];
  }
  private get lines() { const pal = this.kit.host.pal(); return pal ? PICNIC_PAL[pal.name] ?? PICNIC_GUEST : null; }
  update(dt: number, input: ActInput) {
    const { kit } = this;
    this.time += dt;
    this.eating = Math.max(0, this.eating - dt);
    this.toast = Math.max(0, this.toast - dt);
    if (this.food) {
      const { player } = kit.host;
      this.food.position.set(player.x + Math.sin(player.facing) * 0.54, 0.53 + this.lift + Math.sin(this.time * 9) * 0.015, player.z + Math.cos(player.facing) * 0.54);
      this.food.scale.setScalar(0.35 + 0.65 * Math.min(1, this.eating / 1.1));
      if (this.eating === 0) { this.food.removeFromParent(); this.food = null; }
    }
    // Se conversa entre bocado y bocado, sin prisa.
    if (!kit.talking() && (this.wait -= dt) <= 0) {
      this.wait = 5;
      if (this.lines) kit.pal(from(this.lines, this.turn++)); else kit.me(from(PICNIC_ALONE, this.turn++));
    }
    if (!input.pressed || this.eating > 0 || this.time < 0.4) return;
    if (this.bite >= this.menu.length) { kit.host.feast?.clear(this.item); kit.cheer("Todo recogido: el prado, como estaba."); kit.close(); return; }
    const { id, line } = this.menu[this.bite++];
    this.eating = 1.7;
    this.wait = 3.2;
    this.food = new THREE.Group();
    const add = (geometry: THREE.BufferGeometry, color: string, x = 0, y = 0) => { kit.mesh(this.food!, geometry, color).position.set(x, y, 0); };
    if (id === "tarta") { add(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 3), "#e3b06a"); add(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 3), "#5f4a8a", 0, 0.045); }
    else if (id === "uvas") for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(0.045, 10, 8), "#7a5ea8", ((i % 3) - 1) * 0.06 * (i < 3 ? 1 : 0.6), i < 3 ? 0 : -0.07);
    else if (id === "sandia") { add(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 16, 1, false, 0, Math.PI), "#e8564a"); add(new THREE.CylinderGeometry(0.17, 0.17, 0.045, 16, 1, false, 0, Math.PI), "#6f9c4e"); }
    else if (id === "fruta") { add(new THREE.SphereGeometry(0.11, 16, 12), "#d9483b"); add(new THREE.CylinderGeometry(0.01, 0.01, 0.07, 6), "#6b4a30", 0, 0.13); add(new THREE.SphereGeometry(0.035, 8, 6), "#7fae55", 0.05, 0.13); }
    else if (id === "zanahoria") { add(new THREE.CylinderGeometry(0.07, 0.015, 0.34, 12), "#ef8a33"); for (const x of [-0.04, 0, 0.04]) add(new THREE.CylinderGeometry(0.006, 0.022, 0.16, 6), "#6fa04a", x, 0.24); }
    else if (id === "sandwich") for (const [y, w, h, color] of [[-0.05, 0.24, 0.05, "#e0b070"], [-0.015, 0.26, 0.022, "#8fbf5a"], [0.01, 0.24, 0.025, "#d9483b"], [0.05, 0.24, 0.055, "#e8bd80"]] as const) add(new THREE.BoxGeometry(w, h, 0.2), color, 0, y);
    else if (id === "vino") { add(new THREE.CylinderGeometry(0.065, 0.03, 0.11, 14), "#dfeef2", 0, 0.06); add(new THREE.CylinderGeometry(0.058, 0.034, 0.07, 14), "#8a3f5f", 0, 0.05); add(new THREE.CylinderGeometry(0.01, 0.01, 0.1, 8), "#dfeef2", 0, -0.04); add(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 14), "#dfeef2", 0, -0.09); this.toast = 1.7; kit.host.audio.office("bowl", 0.35); }
    else { add(new THREE.CylinderGeometry(0.075, 0.055, 0.1, 14), "#fffaf0"); add(new THREE.CylinderGeometry(0.066, 0.066, 0.01, 14), "#8fb56b", 0, 0.05); this.toast = 1.7; kit.host.audio.office("bowl", 0.35); }
    kit.props.add(this.food);
    kit.host.audio.sfx("eat", 0.6);
    kit.me(line);
  }
  hud() {
    const next = this.menu[this.bite];
    return { action: this.eating > 0 ? null : next ? next.id === "vino" ? this.kit.host.pal() ? "Brindar con vino" : "Un sorbo de vino" : next.id === "te" ? this.kit.host.pal() ? "Brindar con té" : "Tomar té" : `Probar ${next.name.toLowerCase()}` : "Recoger", leave: "Levantarse" };
  }
  pose() { return { sit: true, eating: this.eating > 0 && !this.toast, hold: this.toast > 0 }; }
  palPose() { return this.toast > 0.4 ? "cheer" as const : "sit" as const; }
}

/**
 * Paletas: solo hay que colocarse. La paleta golpea sola al llegar la pelota,
 * mejor cuanto más centrada, y el mando dirige el tiro. Gana quien llega a cinco.
 */
export const PADDLE = { deep: 1.7, wide: 1.15, reach: 0.62, sweet: 0.24, speed: 2.8, pal: 1.75, goal: 5, serve: 1.45, quick: 0.78 };
/** Segundos que tarda la pelota en cruzar, según lo largo que vaya el peloteo. */
export const paddleSpan = (rally: number, sweet = false) => Math.max(PADDLE.quick, PADDLE.serve - rally * 0.03) * (sweet ? 0.84 : 1);
export class Paddles implements Act {
  firstPerson = false; closeness = 0.36; lift = 0;
  focus: NavPoint;
  private rally = 0;
  private best: number;
  private toMe = true;
  private k = -0.6;
  private span = PADDLE.serve;
  private swing = 0;
  private palSwing = 0;
  private dead = 0;
  private ball: THREE.Mesh;
  private rackets: THREE.Group[] = [];
  /** De dónde sale y adónde va la pelota, a lo ancho de la pista. */
  private lane = 0;
  private aim = 0;
  private me = 0;
  private them = 0;
  private over = false;
  private stride = 0;
  private moved = false;
  private turn = Math.floor(Math.random() * 3);
  constructor(private kit: ActKit, private item: FurnitureDef) {
    this.focus = { x: item.x, z: item.z };
    this.best = kit.host.trail?.best("paddles") ?? 0;
    this.ball = kit.mesh(kit.props, new THREE.SphereGeometry(0.085, 14, 12), "#f7e04f");
    for (const color of ["#d9483b", "#5f93b0"]) {
      const racket = new THREE.Group();
      const face = kit.mesh(racket, new THREE.CylinderGeometry(0.19, 0.19, 0.03, 22), color);
      face.rotation.x = Math.PI / 2;
      face.position.y = 0.3;
      kit.mesh(racket, new THREE.TorusGeometry(0.19, 0.018, 8, 22), "#e0c08c").position.y = 0.3;
      kit.mesh(racket, new THREE.CylinderGeometry(0.025, 0.028, 0.2, 10), "#a87a4b").position.y = 0.05;
      kit.props.add(racket);
      this.rackets.push(racket);
    }
  }
  update(dt: number, input: ActInput) {
    const { kit, item } = this;
    const { host } = kit;
    const pal = host.pal();
    this.swing = Math.max(0, this.swing - dt * 3.2);
    this.palSwing = Math.max(0, this.palSwing - dt * 3.2);
    this.walk(dt, input.move);
    if (this.over) {
      if (input.pressed && (this.dead -= 1) < 0) { this.over = false; this.me = this.them = 0; this.serve(); }
    } else if (this.dead > 0) {
      this.dead -= dt;
      this.ball.position.y = Math.max(0.09, this.ball.position.y - dt * 2.4);
      if (this.dead <= 0) this.serve();
    } else {
      const before = this.k;
      this.k += dt / this.span;
      const k = clamp(this.k, 0, 1.12);
      const [x0, x1] = this.toMe ? [item.x + 1.4, item.x - 1.4] : [item.x - 1.4, item.x + 1.4];
      this.ball.position.set(x0 + (x1 - x0) * k, 0.82 + Math.sin(Math.min(1, k) * Math.PI) * 0.72 - Math.max(0, k - 1) * 2, item.z + this.lane + (this.aim - this.lane) * Math.min(1, k));
      if (before < 0 && this.k >= 0) { this.palSwing = 1; host.audio.sfx("thud", 0.4); }
      if (this.k >= 1) {
        const body = this.toMe ? host.player : pal ?? { z: item.z + this.aim };
        const gap = body.z - item.z - this.aim;
        if (Math.abs(gap) > PADDLE.reach) this.score(!this.toMe);
        else if (this.toMe) this.hit(gap, input.move);
        else this.answer();
      }
    }
    // El rival corre, pero no vuela: un tiro lejos de él es medio punto.
    if (pal) {
      const goal = item.z + (this.toMe || this.over || this.dead > 0 ? 0 : this.aim);
      pal.z += clamp(goal - pal.z, -PADDLE.pal * dt, PADDLE.pal * dt);
      this.pose3d(this.rackets[1], pal, this.palSwing);
    }
    this.pose3d(this.rackets[0], host.player, this.swing);
    this.rackets[1].visible = !!pal;
  }
  /** El joystick manda en pantalla: se pasa a la pista según la cámara. */
  private court(move: { x: number; y: number }) {
    const { cameraDir } = this.kit.host;
    const size = Math.hypot(cameraDir.x, cameraDir.z) || 1;
    return { x: (cameraDir.z * move.x - cameraDir.x * move.y) / size, z: (-cameraDir.x * move.x - cameraDir.z * move.y) / size };
  }
  private walk(dt: number, move: { x: number; y: number }) {
    const { host } = this.kit;
    const to = this.court(move);
    const pace = Math.hypot(to.x, to.z);
    this.stride += (pace - this.stride) * Math.min(1, dt * 12);
    if (pace > 0.2) this.moved = true;
    host.player.x = clamp(host.player.x + to.x * PADDLE.speed * dt, this.item.x - PADDLE.deep - 0.35, this.item.x - PADDLE.deep + 0.5);
    host.player.z = clamp(host.player.z + to.z * PADDLE.speed * dt, this.item.z - PADDLE.wide - 0.15, this.item.z + PADDLE.wide + 0.15);
  }
  private pose3d(racket: THREE.Group, body: { x: number; z: number; facing: number }, swing: number) {
    const f = { x: Math.sin(body.facing), z: Math.cos(body.facing) };
    const reach = 0.3 + Math.sin(swing * Math.PI) * 0.22;
    // Siempre en la pata que da a la cámara.
    racket.position.set(body.x + f.x * reach, 0.5, body.z + f.z * reach + 0.24);
    racket.rotation.set(0, body.facing, 0);
    racket.rotateX(-0.35 + Math.sin(swing * Math.PI) * 1.1);
  }
  private serve() {
    this.k = -0.35;
    this.toMe = true;
    this.rally = this.dead = 0;
    this.lane = 0;
    this.aim = (Math.random() - 0.5) * 0.8;
    this.span = PADDLE.serve;
    this.kit.note(null);
  }
  private send(aim: number, sweet: boolean) {
    this.k = 0;
    this.lane = this.aim;
    this.aim = clamp(aim, -PADDLE.wide, PADDLE.wide);
    this.span = paddleSpan(this.rally, sweet);
  }
  private hit(gap: number, move: { x: number; y: number }) {
    const { host } = this.kit;
    const sweet = Math.abs(gap) < PADDLE.sweet;
    const tilt = this.court(move).z;
    this.rally++;
    this.swing = 1;
    this.toMe = false;
    // Con el mando se elige el lado; sin él, sale según dónde pegue la pelota.
    this.send(Math.abs(tilt) > 0.25 ? Math.sign(tilt) * (0.6 + Math.abs(tilt) * 0.5) : -gap * 1.4 + (Math.random() - 0.5) * 0.5, sweet);
    host.audio.sfx(sweet ? "hit" : "thud", 0.65);
    navigator.vibrate?.(sweet ? 22 : 10);
    for (let i = 0; i < (sweet ? 11 : 4); i++) host.confetti.spawn(this.ball.position.x, 0.9, this.ball.position.z, 1 + i * 0.1, 1 + i * 0.2, (i % 5 - 2) * 0.5, 0.5, sweet ? 0xffc65c : 0xfff3c4, 0.06, 0.02, 2);
    if (this.rally % 10 === 0) { this.kit.pal(from(PADDLE_LINES.good, this.turn++)); this.kit.note(`¡${this.rally} seguidas!`); }
    else if (sweet) this.kit.note("¡Golpe perfecto!"); else this.kit.note(null);
  }
  private answer() {
    this.palSwing = 1;
    this.toMe = true;
    this.kit.host.audio.sfx("thud", 0.55);
    // Lejos de quien juega, pero siempre donde da tiempo a llegar.
    const at = this.kit.host.player.z - this.item.z;
    const far = Math.min(1.5, paddleSpan(this.rally) * PADDLE.speed * 0.62);
    this.send(at + (Math.random() * 2 - 1) * far, false);
  }
  private score(mine: boolean) {
    const { kit } = this;
    if (mine) this.me++; else this.them++;
    this.dead = 1.6;
    const record = this.rally > this.best;
    if (record) { this.best = this.rally; kit.host.trail?.keep("paddles", this.rally); }
    kit.host.audio.sfx(mine ? "cheese" : "thud", mine ? 0.7 : 0.3);
    const name = kit.host.pal()?.name ?? "tu rival";
    if (Math.max(this.me, this.them) >= PADDLE.goal) {
      this.over = true;
      this.dead = 0;
      kit.note(mine ? `¡Partido para ti! ${this.me} a ${this.them}` : `Gana ${name}: ${this.them} a ${this.me}. ¿Revancha?`, mine);
      kit.host.audio.sfx(mine ? "clear" : "rescue", 0.7);
      return;
    }
    kit.note(`${mine ? "¡Punto!" : `Punto de ${name}.`}${record && this.rally > 3 ? ` ${this.rally} golpes: ¡vuestro mejor peloteo!` : ""}`, mine);
    if (this.turn++ % 2 === 0 && !kit.talking()) kit.pal(from(PADDLE_LINES.drop, this.turn));
  }
  hud(): Partial<ActivityHud> {
    const name = this.kit.host.pal()?.name ?? "Rival";
    return {
      stick: true, leave: "Dejarlo", hint: this.over ? "Toca para la revancha." : !this.moved ? "Muévete hacia la pelota: la paleta golpea sola." : null,
      stats: [{ label: "Tú", value: String(this.me) }, { label: name, value: String(this.them) }, { label: "Peloteo", value: String(this.rally) }, { label: "Mejor", value: String(this.best) }],
    };
  }
  pose() { return { hold: true, walk: this.stride > 0.15 ? 0.7 * this.stride : 0 }; }
  palPose() { return "work" as const; }
}

/** Formas de las nubes: bolas en el plano, [x, y, radio]. */
const PUFFS: Record<string, Array<[number, number, number]>> = {
  conejo: [[0, 0, 1.3], [1.5, 0.35, 0.95], [1.3, 1.7, 0.42], [1.2, 2.45, 0.36], [2, 1.75, 0.42], [2.25, 2.5, 0.38], [2.4, 3.1, 0.3], [-1.35, 0.15, 0.55], [-0.6, -0.6, 0.8], [0.9, -0.7, 0.7]],
  queso: [[-1.8, -0.5, 0.75], [-0.6, -0.4, 0.95], [0.7, -0.4, 1], [1.9, -0.4, 0.9], [0.4, 0.6, 0.85], [1.5, 0.8, 0.95], [2, 1.7, 0.6], [-0.7, 0.3, 0.6]],
  pez: [[-1, 0, 0.95], [0, 0.05, 1.15], [1.1, 0, 0.9], [-2.1, 0.6, 0.55], [-2.6, 1.05, 0.45], [-2.1, -0.6, 0.55], [-2.6, -1.05, 0.45], [0.1, 1.15, 0.5], [1.9, -0.05, 0.45]],
  corazon: [[-0.9, 0.7, 0.95], [0.9, 0.75, 0.95], [0, 0, 1.05], [-0.6, -0.4, 0.75], [0.6, -0.35, 0.75], [0, -1.05, 0.65], [0.05, -1.7, 0.35]],
  caracol: [[0, 0.5, 1.4], [-0.3, 1.1, 0.8], [-1.6, -0.7, 0.45], [-0.7, -0.75, 0.55], [0.4, -0.75, 0.6], [1.5, -0.6, 0.6], [2.2, 0.1, 0.55], [2.5, 0.9, 0.22], [2.05, 0.95, 0.22], [2.6, 1.3, 0.22]],
  tetera: [[0, 0, 1.4], [0, 1.4, 0.5], [0, 1.9, 0.28], [1.6, 0.2, 0.5], [2.1, 0.75, 0.38], [2.5, 1.2, 0.3], [-1.6, 0.6, 0.36], [-1.95, 0, 0.34], [-1.6, -0.55, 0.36], [2.9, 2.1, 0.35], [3.3, 2.7, 0.45]],
  extintor: [[0, -1.4, 0.85], [0, -0.5, 0.9], [0, 0.4, 0.88], [0, 1.2, 0.65], [0, 1.9, 0.36], [0.65, 2.1, 0.3], [1.2, 1.8, 0.28], [1.45, 1.2, 0.26], [1.5, 0.6, 0.26], [-0.55, 2.2, 0.28]],
};
export class CloudWatch implements Act {
  closeness = 0.4; lift = 0.34; focus: NavPoint;
  private time = 0;
  private yaw = 0;
  private pitch = 1.02;
  private clouds: Array<{ id: number; group: THREE.Group; yaw: number; pitch: number; seen: number }> = [];
  private spotted = 0;
  private quiet = 4;
  private turn = Math.floor(Math.random() * 3);
  constructor(private kit: ActKit, private item: FurnitureDef) {
    this.focus = { x: item.x, z: item.z };
    const night = kit.host.isNight();
    const geometry = new THREE.IcosahedronGeometry(1, 2);
    const holder = kit.mesh(kit.props, geometry, "#ffffff");
    holder.visible = false;
    const material = holder.material as THREE.MeshLambertMaterial;
    material.color.set(night ? "#8f9cc8" : "#ffffff");
    material.emissive.set(night ? "#2c3560" : "#dfe6ec");
    material.fog = false;
    const order = CLOUDS.map((_, i) => i).sort(() => Math.random() - 0.5);
    order.forEach((id, i) => {
      const group = new THREE.Group();
      for (const [x, y, r] of PUFFS[CLOUDS[id].id]) { const puff = new THREE.Mesh(geometry, material); puff.position.set(x, y, 0); puff.scale.set(r, r, r * 0.6); group.add(puff); }
      kit.props.add(group);
      this.clouds.push({ id, group, yaw: (i - 3) * 0.62, pitch: 0.74 + (i % 2) * 0.42, seen: 0 });
    });
  }
  /** Primero se tumba; después se mira con sus ojos. */
  readonly gaze = 1.1;
  get firstPerson() { return this.time > 1.7; }
  private direction(yaw: number, pitch: number) { return new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); }
  update(dt: number, input: ActInput) {
    const { kit, item } = this;
    const before = this.firstPerson;
    this.time += dt;
    if (!before && this.firstPerson) kit.host.fade();
    if (this.firstPerson) {
      this.yaw += -input.drag.x * 1.1 + input.move.x * dt * 0.7;
      this.pitch = clamp(this.pitch + input.drag.y * 1.1 + input.move.y * dt * 0.6, 0.5, 1.3);
    }
    const at = new THREE.Vector3(item.x - 0.45, 0.5, item.z - 0.5);
    kit.eye.fov = 48;
    kit.eye.position.copy(at);
    kit.eye.lookAt(at.clone().add(this.direction(this.yaw, this.pitch)));
    for (const cloud of this.clouds) {
      cloud.yaw += dt * 0.012;
      // El cielo no se acaba: lo que sale por un lado vuelve por el otro.
      cloud.yaw = this.yaw + Math.atan2(Math.sin(cloud.yaw - this.yaw), Math.cos(cloud.yaw - this.yaw));
      cloud.group.position.copy(at).addScaledVector(this.direction(cloud.yaw, cloud.pitch), 26);
      cloud.group.lookAt(at);
      cloud.group.scale.setScalar(1.15 + Math.sin(this.time * 0.5 + cloud.id) * 0.03 + Math.max(0, cloud.seen) * 0.12);
      cloud.seen = Math.max(0, cloud.seen - dt);
    }
    if (!kit.talking() && (this.quiet -= dt) <= 0) {
      this.quiet = 9;
      const pal = kit.host.pal();
      if (pal) kit.pal(from(CLOUD_PAL[pal.name] ?? CLOUD_ALONE, this.turn++)); else kit.me(from(CLOUD_ALONE, this.turn++));
    }
    if (input.pressed && this.firstPerson) this.guess();
  }
  /** La nube que se está mirando: se dice en voz alta a qué se parece. */
  private guess() {
    const { kit } = this;
    const dir = this.direction(this.yaw, this.pitch);
    const near = this.clouds.map((cloud) => ({ cloud, a: dir.angleTo(this.direction(cloud.yaw, cloud.pitch)) })).sort((a, b) => a.a - b.a)[0];
    if (near.a > 0.3 || near.cloud.seen > 0) return;
    near.cloud.seen = 1.4;
    this.spotted++;
    this.quiet = 7;
    const { me, pal } = CLOUDS[near.cloud.id];
    if (kit.host.pal() && this.spotted % 2 === 0) kit.pal(pal); else kit.me(me);
    kit.host.audio.sfx("pickup", 0.35);
  }
  hud(): Partial<ActivityHud> {
    return this.firstPerson ? { view: "bow", hint: this.time < 9 && !this.spotted ? "Arrastra para mirar el cielo." : null, action: "¿Qué ves?", leave: "Levantarse" } : { leave: "Levantarse" };
  }
  pose() { return { lie: true, hidden: this.firstPerson }; }
  palPose() { return undefined; }
}

/** La mesa de Flora, talla a talla. */
export class AltarLook implements Act {
  firstPerson = true; closeness = 0; lift = 0; focus = null;
  private list: number[];
  private at = 0;
  private look = new THREE.Vector3();
  private fresh = true;
  private steady = false;
  constructor(private kit: ActKit, private item: FurnitureDef) {
    this.list = shownStatues(kit.host.trail?.statues() ?? new Set());
    this.look.copy(this.spot);
    if (!this.list.length) kit.me("Una mesa preciosa, con sitio para muchas cosas y nada encima. Alguien la está guardando.");
  }
  private get spot() {
    const slot = this.list.length ? altarSlot(this.list[this.at]) : { x: 0, y: 0.7, z: 0 };
    return new THREE.Vector3(this.item.x + slot.x, slot.y + 0.26, this.item.z + slot.z);
  }
  update(dt: number, input: ActInput) {
    const { kit } = this;
    const goal = this.spot;
    this.look.lerp(goal, Math.min(1, dt * 5));
    const far = this.list.length ? 1.15 : 2.1;
    kit.eye.fov = 40;
    kit.eye.position.set(this.look.x * 0.94 + this.item.x * 0.06, this.look.y + 0.3, this.look.z + far);
    kit.eye.lookAt(this.look);
    if (!this.list.length) return;
    kit.host.fx.glow(goal.x, goal.y, goal.z - 0.12, 0.9, 0.34 + Math.sin(performance.now() / 400) * 0.06);
    if (Math.abs(input.move.x) < 0.25) this.steady = true;
    const step = input.pressed ? 1 : this.steady && Math.abs(input.move.x) > 0.5 ? Math.sign(input.move.x) : 0;
    if (step) { this.steady = false; this.at = (this.at + step + this.list.length) % this.list.length; this.fresh = true; kit.host.audio.sfx("click", 0.5); }
    if (this.fresh) { this.fresh = false; const { name, legend } = STATUES[this.list[this.at]]; kit.host.audio.office("bowl", 0.2); kit.host.tell(name, legend); }
  }
  hud(): Partial<ActivityHud> {
    return { view: "bow", action: this.list.length > 1 ? "Siguiente" : null, leave: "Volver", stats: [{ label: "Tallas", value: `${this.list.length}/${STATUES.length}` }] };
  }
  pose() { return { hidden: true }; }
  palPose() { return undefined; }
}
