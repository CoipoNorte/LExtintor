import * as THREE from "three";
import type { audio as Audio } from "../audio/audio";
import { Bubbles } from "../render/bubbles";
import type { Builder } from "../render/builder";
import type { FxLayer } from "../render/fx";
import { clearLine, type Rect } from "./geometry";
import { EVIL_FREE, EVIL_GONE, EVIL_NAME, EVIL_TALK, LAB_CAGE_GOAL, LAB_FOUND, LAB_GOAL, LAB_HINT, LAB_ROOMS, type LabCrew } from "../dialogue/labLines";
import type { LevelDef, RoomDef } from "./levelTypes";
import { mergeSolid } from "../render/mergeSolid";
import { animateRabbit, createRabbit, type RabbitRig } from "../actors/npc";
import type { ParticlePool } from "../render/particles";
import { BASE_LOOK } from "../actors/rabbitCast";
import { animateRat, createRat, type RatRig } from "../actors/rat";
import type { QuestOption } from "../rules/trailQuests";
import { LAB_DEPTH, LAB_DOOR_HALF, LAB_GLASS_HALF, LAB_WALL_LOW } from "./tutorial";

/**
 * Laboratorio secreto del tutorial: un pasillo paralelo, igual de largo, al otro
 * lado de los espejos. No existe hasta que se empuja la pared frente a la salida.
 */
export interface LabSpeaker { x: number; z: number; name: string; job: string; role: null; rig: Pick<RabbitRig, "root" | "look"> }
export interface LabHost {
  level: LevelDef;
  builder: Builder;
  group: THREE.Group;
  mobile: boolean;
  audio: typeof Audio;
  fx: FxLayer;
  puffs: ParticlePool;
  water: ParticlePool;
  embers: ParticlePool;
  confetti: ParticlePool;
  player: { x: number; z: number };
  toast: (text: string) => void;
  talk: (who: LabSpeaker, text: string, options?: Array<{ id: string; label: string }>) => void;
  /** Con quién se está hablando y con cuánta voz. */
  speaking: () => { who: unknown; energy: number };
  shake: (power: number) => void;
  opened: (walls: Rect[]) => void;
  unlock: () => void;
}
interface Actor extends LabSpeaker { rig: RabbitRig; room: number; seed: number; line: number; crew: LabCrew }
type Cage = "shut" | "lift" | "static" | "gone";

const WALL = 0.28;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const NEON = ["#5fe0d2", "#ffd05c", "#c98a5a", "#ff7ac0", "#8fb8ff", "#7be08a"];

/** Medidas del pasillo secreto, a partir de las salas del tutorial. */
export function labPlan(level: LevelDef) {
  const rooms = level.rooms;
  const z0 = rooms[0].z1;
  const z1 = z0 + LAB_DEPTH;
  const cz = (z0 + z1) / 2;
  const mid = (r: RoomDef) => (r.x0 + r.x1) / 2;
  const x0 = rooms[0].x0;
  const x1 = rooms[rooms.length - 1].x1;
  const walls: Rect[] = [
    { x: (x0 + x1) / 2, z: z1, w: x1 - x0 + 0.3, d: 0.3 },
    { x: x0, z: cz, w: 0.3, d: LAB_DEPTH },
    { x: x1, z: cz, w: 0.3, d: LAB_DEPTH },
  ];
  // Tabiques con un hueco ancho en medio: es un pasillo, no seis cuartos cerrados.
  const gap = 1.15;
  for (const room of rooms.slice(1)) {
    const len = LAB_DEPTH / 2 - gap;
    for (const side of [-1, 1]) walls.push({ x: room.x0, z: cz + side * (gap + len / 2), w: WALL, d: len });
  }
  const machines: Rect[] = rooms.map((room, i) => i === 0
    ? { x: mid(room) - 1.35, z: cz, w: 2.1, d: 2.1 }
    : i === 3 ? { x: mid(room) - 2.3, z: z0 + 0.95, w: 0.9, d: 0.7 }
    : { x: mid(room) - 1.35, z: z0 + 1.05, w: [0, 1.1, 2, 0, 1.7, 1.5][i], d: [0, 0.8, 0.9, 0, 0.9, 1.5][i] });
  // Plano del Extintor X sobre su caballete.
  machines.push({ x: mid(rooms[1]) + 1.5, z: z0 + 0.8, w: 2.2, d: 0.35 });
  const crew = rooms.flatMap((room, i) => i === 0
    ? [{ room: 0, x: mid(room) + 1.9, z: cz - 1.7 }, { room: 0, x: mid(room) + 2.1, z: cz + 1.75 }]
    : i === 3 ? [{ room: 3, x: mid(room) - 1.15, z: cz + 0.35 }, { room: 3, x: mid(room) + 1.2, z: cz - 0.55 }]
    : [{ room: i, x: mid(room) - 2.75, z: z0 + 2.05 }, { room: i, x: mid(room) + 1.6, z: z1 - 1.0 }]);
  const door = { x: level.stairs.x, z: z0 };
  return { x0, x1, z0, z1, cz, walls, machines, crew, door, cage: machines[0] };
}

export class SecretLab {
  open = false;
  private plan: ReturnType<typeof labPlan>;
  private rooms: THREE.Group[] = [];
  private actors: Actor[] = [];
  private trash: Array<{ dispose: () => void }> = [];
  private panel: THREE.Mesh;
  private glass: THREE.MeshBasicMaterial;
  private bubbles: Bubbles;
  private boost = LAB_ROOMS.map(() => 0);
  private time = 0;
  private sinceOpen = 0;
  private hinted = -20;
  private spins: Array<{ part: THREE.Object3D; room: number; axis: "x" | "y"; speed: number }> = [];
  private tiles: THREE.MeshBasicMaterial[] = [];
  private sheets: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number; left: number; seed: number }> = [];
  private bars: THREE.Group | null = null;
  private evil: RatRig;
  private evilSpot: { x: number; z: number };
  private cage: Cage = "shut";
  private cageTime = 0;
  private noise: { sprite: THREE.Sprite; ctx: CanvasRenderingContext2D; data: ImageData; texture: THREE.CanvasTexture };

  constructor(private host: LabHost) {
    this.plan = labPlan(host.level);
    this.bubbles = new Bubbles(host.group);
    this.glass = this.own(new THREE.MeshBasicMaterial({ color: "#cfe4ea", transparent: true, opacity: 0.94, depthWrite: false, side: THREE.DoubleSide }));
    this.panel = this.buildMirrors();
    this.evilSpot = { x: this.plan.cage.x, z: this.plan.cage.z };
    host.level.rooms.forEach((room, i) => this.buildRoom(room, i));
    this.evil = createRat(host.mobile, "mono");
    this.evil.marker.visible = false;
    this.evil.root.position.set(this.evilSpot.x, 0.1, this.evilSpot.z);
    this.rooms[0].add(this.evil.root);
    this.noise = this.buildNoise();
    this.buildCrew();
  }

  get message(): string | null {
    if (!this.open || this.host.player.z < this.plan.z0) return null;
    return this.cage === "gone" ? EVIL_GONE : this.host.player.x < this.host.level.rooms[2].x0 ? LAB_CAGE_GOAL : LAB_GOAL;
  }
  get cageState() { return this.cage; }
  /** Hasta dónde se puede andar hacia el sur. */
  get south() { return this.open ? this.plan.z1 : null; }
  /** El plano ampliado, cuando ya se conoce el secreto. */
  get map() {
    if (!this.open) return null;
    const { z0, z1, walls } = this.plan;
    return {
      rooms: this.host.level.rooms.map((r, i) => ({ id: 100 + i, name: LAB_ROOMS[i].name, x0: r.x0, x1: r.x1, z0, z1, rug: "#8fb4b8" })),
      walls,
    };
  }

  /** ¿Está el jugador junto a la pared que suena a hueco? */
  private get atWall() {
    const { player } = this.host;
    const { door } = this.plan;
    return !this.open && Math.abs(player.x - door.x) < 1.5 && player.z > door.z - 1.35;
  }

  // ------------------------------------------------------------------ construir
  private own<T extends { dispose: () => void }>(item: T): T { this.trash.push(item); return item; }

  private glow(parent: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, color: string) {
    const mesh = new THREE.Mesh(this.host.builder.unitBox, this.host.builder.mat(color, { basic: true }));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.userData.dynamic = true;
    parent.add(mesh);
    return mesh;
  }

  /** Une todo lo que no se mueve de un grupo en una sola malla. */
  private bake(group: THREE.Group) {
    group.updateMatrixWorld(true);
    const solid: THREE.Mesh[] = [];
    group.traverse((o) => {
      for (let p: THREE.Object3D | null = o; p && p !== group; p = p.parent) if (p.userData.dynamic) return;
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshLambertMaterial) solid.push(o);
    });
    for (const mesh of solid) mesh.removeFromParent();
    const merged = mergeSolid(solid);
    if (!merged) return;
    const mesh = new THREE.Mesh(this.own(merged), this.own(new THREE.MeshLambertMaterial({ vertexColors: true })));
    mesh.castShadow = !this.host.mobile;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  /** Espejos por un lado, cristal por el otro. También la puerta disimulada. */
  private buildMirrors(): THREE.Mesh {
    const { builder: b, group, level } = this.host;
    const { z0, door } = this.plan;
    const frame = new THREE.Group();
    const top = 1.02;
    const tall = top - LAB_WALL_LOW - 0.08;
    const y = LAB_WALL_LOW + 0.08 + tall / 2;
    const shine = this.own(new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }));
    for (const room of level.rooms.slice(0, -1)) {
      const x = (room.x0 + room.x1) / 2;
      const pane = new THREE.Mesh(b.unitPlane, this.glass);
      pane.position.set(x, y, z0);
      pane.scale.set(LAB_GLASS_HALF * 2, tall, 1);
      pane.renderOrder = 2;
      group.add(pane);
      for (const [dx, w] of [[-1.5, 0.2], [-1.15, 0.08], [1.2, 0.14]]) {
        const streak = new THREE.Mesh(b.unitPlane, shine);
        streak.position.set(x + dx, y, z0 + 0.012);
        streak.scale.set(w, tall * 0.8, 1);
        streak.rotation.z = -0.32;
        streak.renderOrder = 3;
        group.add(streak);
      }
      b.box(frame, x, top + 0.02, z0, LAB_GLASS_HALF * 2 + 0.1, 0.09, 0.2, "#7f9ba1");
      for (const side of [-1, 1]) b.box(frame, x + side * LAB_GLASS_HALF, y, z0, 0.1, tall + 0.1, 0.22, "#7f9ba1");
    }
    group.add(frame);
    this.bake(frame);
    // La hoja se parece al resto de la pared; solo la delata una rendija.
    const panel = new THREE.Mesh(b.unitBox, b.mat(level.palette.wall));
    panel.position.set(door.x, 0.5, door.z);
    panel.scale.set(LAB_DOOR_HALF * 2 - 0.03, 1, 0.28);
    panel.castShadow = !this.host.mobile;
    group.add(panel);
    const lid = new THREE.Mesh(b.unitBox, b.mat(level.palette.wallTrim));
    lid.position.y = 0.54;
    lid.scale.set(1, 0.08, 1.2);
    panel.add(lid);
    return panel;
  }

  private buildRoom(room: RoomDef, index: number) {
    const { builder: b, group: world, level } = this.host;
    const { z0, z1, cz, walls } = this.plan;
    const g = new THREE.Group();
    g.visible = false;
    world.add(g);
    this.rooms[index] = g;
    const w = room.x1 - room.x0;
    const cx = (room.x0 + room.x1) / 2;
    const neon = NEON[index];
    // Suelo oscuro con baldosas, para que se note que es otro sitio.
    b.box(g, cx, -0.28, cz + 0.3, w + (index === 0 || index === level.rooms.length - 1 ? 0.6 : 0), 0.55, LAB_DEPTH + 0.6, "#2c3b43", false);
    b.flat(g, cx, 0.012, cz, w, LAB_DEPTH, "#40555e");
    for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) {
      b.flat(g, room.x0 + (i + 0.5) * (w / 8), 0.018, z0 + (j + 0.5) * (LAB_DEPTH / 6), w / 8 - 0.05, LAB_DEPTH / 6 - 0.05, (i + j) % 2 ? "#4b636c" : "#526c75");
    }
    // Muros de esta sala: el tabique izquierdo, los extremos y su trozo de fondo.
    b.box(g, cx, 0.24, z1, w, 0.48, 0.3, "#5e7d86");
    b.box(g, cx, 0.5, z1, w, 0.06, 0.36, "#86a7ae");
    for (const wall of walls.slice(1)) {
      if (Math.abs(wall.x - room.x0) > 0.01 && !(index === level.rooms.length - 1 && Math.abs(wall.x - room.x1) < 0.01)) continue;
      b.box(g, wall.x, 0.5, wall.z, wall.w, 1, wall.d, "#5e7d86");
      b.box(g, wall.x, 1.04, wall.z, wall.w + 0.06, 0.08, wall.d + 0.06, "#86a7ae");
    }
    // Neón al pie de los espejos, cables por el suelo y tubos de muestras.
    this.glow(g, cx, 0.05, z0 + 0.2, w - 0.6, 0.045, 0.045, neon);
    this.glow(g, cx, 0.4, z1 - 0.17, w - 1.2, 0.05, 0.03, neon);
    for (const [dx, h] of [[3.05, 0.72], [2.7, 0.56]]) {
      b.cylinder(g, cx + dx, 0.07, z1 - 0.5, 0.15, 0.14, "#2f3f47");
      const tube = new THREE.Mesh(b.unitCylinder, b.mat(neon, { transparent: true, opacity: 0.62 }));
      tube.position.set(cx + dx, 0.14 + h / 2, z1 - 0.5);
      tube.scale.set(0.22, h, 0.22);
      g.add(tube);
      b.cylinder(g, cx + dx, 0.17 + h, z1 - 0.5, 0.13, 0.06, "#c5d6d8");
    }
    const at = this.plan.machines[index];
    [this.buildCage, this.buildCheese, this.buildCoffee, this.buildDisco, this.buildPrinter, this.buildCauldron][index].call(this, b, g, at);
    if (index === 1) this.buildBlueprint(b, g, this.plan.machines[6]);
    this.bake(g);
  }

  private button(b: Builder, g: THREE.Group, x: number, z: number) {
    b.cylinder(g, x, 0.25, z, 0.09, 0.5, "#33454d");
    b.soft(g, x, 0.53, z, 0.3, 0.1, 0.3, "#d9e4e5", 0.03);
    b.cylinder(g, x, 0.61, z, 0.09, 0.08, "#e2493b");
  }

  private buildCauldron(b: Builder, g: THREE.Group, at: Rect) {
    b.taper(g, at.x, 0.45, at.z, 0.42, 0.68, 0.74, "#3a4a58", 18);
    for (const a of [0.5, 2.6, 4.7]) b.cylinder(g, at.x + Math.cos(a) * 0.36, 0.08, at.z + Math.sin(a) * 0.36, 0.07, 0.18, "#26323b");
    b.hoop(g, at.x, 0.83, at.z, 0.68, 0.06, "#6c8494").rotation.x = Math.PI / 2;
    b.cylinder(g, at.x, 0.8, at.z, 0.63, 0.05, "#74e0a0");
    const spoon = new THREE.Group();
    spoon.position.set(at.x, 0.85, at.z);
    spoon.userData.dynamic = true;
    b.cylinder(spoon, 0.24, 0.32, 0, 0.035, 0.8, "#b98f61").rotation.z = -0.3;
    g.add(spoon);
    this.spins.push({ part: spoon, room: 5, axis: "y", speed: 1.6 });
    // Alambique con tubos y matraces.
    b.soft(g, at.x + 1.35, 0.3, at.z - 0.35, 0.9, 0.6, 0.5, "#7d98a0", 0.04);
    for (const [dx, color, h] of [[-0.28, "#ff8fb0", 0.24], [0, "#ffd86b", 0.32], [0.28, "#8fc8ff", 0.2]] as const) {
      b.sphere(g, at.x + 1.35 + dx, 0.7, at.z - 0.35, 0.11, color);
      b.cylinder(g, at.x + 1.35 + dx, 0.72 + h / 2, at.z - 0.35, 0.035, h, "#e8f2f3");
    }
    this.button(b, g, at.x + 1.05, at.z + 0.65);
  }

  private buildPrinter(b: Builder, g: THREE.Group, at: Rect) {
    b.soft(g, at.x, 0.42, at.z, 1.6, 0.8, 0.8, "#d7dfe0", 0.06);
    b.soft(g, at.x, 0.92, at.z - 0.1, 1.2, 0.24, 0.55, "#8aa0a8", 0.05);
    b.box(g, at.x, 0.86, at.z + 0.34, 1.0, 0.07, 0.14, "#26323b");
    b.taper(g, at.x + 0.3, 1.22, at.z - 0.12, 0.1, 0.24, 0.4, "#5b7680", 12);
    b.taper(g, at.x - 0.35, 1.18, at.z - 0.12, 0.1, 0.2, 0.32, "#5b7680", 12);
    for (const [i, color] of ["#ff7a6b", "#ffd05c", "#7be08a"].entries()) this.glow(g, at.x - 0.55 + i * 0.14, 0.62, at.z + 0.41, 0.08, 0.08, 0.03, color);
    const paper = this.own(new THREE.MeshLambertMaterial({ color: "#fffaf0", side: THREE.DoubleSide }));
    for (let i = 0; i < 22; i++) {
      const mesh = new THREE.Mesh(b.unitPlane, paper);
      mesh.scale.set(0.28, 0.2, 1);
      mesh.visible = false;
      mesh.userData.dynamic = true;
      g.add(mesh);
      this.sheets.push({ mesh, vx: 0, vy: 0, vz: 0, left: 0, seed: i * 1.9 });
    }
    // Montañas de informes.
    for (const [dx, dz, n] of [[1.35, 0.1, 7], [1.7, 0.75, 4], [-1.35, 0.9, 5], [4, 2.6, 6]]) for (let i = 0; i < n; i++) {
      b.box(g, at.x + dx + ((i * 7) % 3) * 0.02, 0.04 + i * 0.05, at.z + dz, 0.36, 0.045, 0.28, i % 2 ? "#fffaf0" : "#e9e2d0").rotation.y = ((i * 13) % 7) * 0.09;
    }
    for (let i = 0; i < 14; i++) b.flat(g, at.x - 1.6 + ((i * 1.73) % 6), 0.024 + i * 0.0004, at.z + 0.8 + ((i * 0.97) % 3), 0.26, 0.19, "#f5efe0").rotation.z = i;
    this.button(b, g, at.x + 0.6, at.z + 0.85);
  }

  private buildDisco(b: Builder, g: THREE.Group, at: Rect) {
    const { cz } = this.plan;
    const cx = at.x + 2.3;
    const hues = ["#ff7ac0", "#5fe0d2", "#ffd05c", "#8f8bff"];
    this.tiles = hues.map((color) => this.own(new THREE.MeshBasicMaterial({ color })));
    b.box(g, cx, 0.022, cz, 4.3, 0.03, 3.2, "#26323b", false);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
      const tile = new THREE.Mesh(b.unitPlane, this.tiles[(i * 3 + j * 2 + ((i * j) % 2)) % 4]);
      tile.rotation.x = -Math.PI / 2;
      tile.position.set(cx - 1.75 + i * 0.7, 0.045, cz - 1.17 + j * 0.78);
      tile.scale.set(0.64, 0.72, 1);
      g.add(tile);
    }
    // Cabina con platos, altavoces y la bola en su brazo.
    b.soft(g, at.x, 0.36, at.z, 0.9, 0.72, 0.6, "#4b3b63", 0.05);
    for (const dx of [-0.2, 0.2]) { b.cylinder(g, at.x + dx, 0.74, at.z, 0.16, 0.03, "#1f1a26"); b.cylinder(g, at.x + dx, 0.76, at.z, 0.05, 0.02, "#ff7ac0"); }
    for (const x of [cx + 2.3, cx + 2.85]) {
      b.soft(g, x, 0.5, at.z - 0.15, 0.46, 1, 0.42, "#2a2733", 0.04);
      for (const [y, r] of [[0.68, 0.14], [0.3, 0.17]]) { const cone = b.cylinder(g, x, y, at.z + 0.07, r, 0.05, "#6b6480"); cone.rotation.x = Math.PI / 2; }
    }
    const ball = new THREE.Mesh(this.own(new THREE.IcosahedronGeometry(0.3, 2)), this.own(new THREE.MeshPhongMaterial({ color: "#dfe9f2", specular: "#ffffff", shininess: 90, flatShading: true })));
    ball.position.set(cx, 2.15, cz);
    ball.userData.dynamic = true;
    g.add(ball);
    b.cylinder(g, cx, 2.75, cz, 0.012, 0.65, "#c5d6d8", false);
    this.spins.push({ part: ball, room: 3, axis: "y", speed: 0.9 });
    this.button(b, g, at.x + 0.85, at.z + 0.15);
  }

  private buildCoffee(b: Builder, g: THREE.Group, at: Rect) {
    b.soft(g, at.x, 0.2, at.z, 1.9, 0.4, 0.85, "#8c3b2e", 0.05);
    b.cylinder(g, at.x - 0.45, 0.85, at.z, 0.36, 0.95, "#c9d4d6");
    b.sphere(g, at.x - 0.45, 1.33, at.z, 0.36, "#c9d4d6", 0.6);
    b.cylinder(g, at.x - 0.45, 1.6, at.z, 0.05, 0.16, "#d8b25a");
    b.soft(g, at.x + 0.4, 0.75, at.z, 0.7, 0.75, 0.6, "#b04a38", 0.06);
    b.cylinder(g, at.x + 0.4, 0.95, at.z + 0.32, 0.13, 0.04, "#fff7e6").rotation.x = Math.PI / 2;
    for (const [x, y] of [[-0.5, 0.75], [0.2, 0.62], [0.6, 0.62]]) { const spout = b.cylinder(g, at.x + x, y, at.z + 0.45, 0.045, 0.26, "#d8b25a"); spout.rotation.x = 0.9; }
    // La taza gigante espera al otro lado, por si acierta.
    const mug = { x: at.x + 2.9, z: at.z + 0.35 };
    b.taper(g, mug.x, 0.3, mug.z, 0.36, 0.46, 0.6, "#f7f1e4", 18);
    b.cylinder(g, mug.x, 0.59, mug.z, 0.4, 0.04, "#6b3f26");
    b.hoop(g, mug.x + 0.5, 0.32, mug.z, 0.16, 0.045, "#f7f1e4");
    for (let i = 0; i < 9; i++) b.taper(g, at.x - 0.4 + ((i * 1.9) % 4.6), 0.026 + i * 0.0005, at.z + 1 + ((i * 0.83) % 2.6), 0.2, 0.2, 0.004, "#6b4430", 12);
    this.button(b, g, at.x + 0.75, at.z + 0.85);
  }

  private buildCheese(b: Builder, g: THREE.Group, at: Rect) {
    // Un queso en su campana, con anillos de energía.
    b.taper(g, at.x, 0.22, at.z, 0.55, 0.45, 0.44, "#33454d", 16);
    b.cylinder(g, at.x, 0.46, at.z, 0.47, 0.05, "#d8b25a");
    const cheese = new THREE.Group();
    cheese.position.set(at.x, 0.8, at.z);
    cheese.userData.dynamic = true;
    b.gable(cheese, 0, -0.14, 0, 0.5, 0.3, 0.3, "#ffc93d");
    for (const [x, y, z] of [[-0.05, -0.02, 0.16], [0.09, -0.07, 0.16], [0, -0.05, -0.16]]) b.sphere(cheese, x, y, z, 0.045, "#d99a1d");
    g.add(cheese);
    this.spins.push({ part: cheese, room: 1, axis: "y", speed: 0.8 });
    for (const [i, r] of [0.46, 0.54].entries()) {
      const ring = new THREE.Group();
      ring.position.set(at.x, 0.82, at.z);
      ring.rotation.x = i ? 1.1 : 1.9;
      ring.userData.dynamic = true;
      const mesh = new THREE.Mesh(this.own(new THREE.TorusGeometry(r, 0.016, 6, 28, 5)), b.mat(i ? "#ffe9a0" : "#5fe0d2", { basic: true }));
      ring.add(mesh);
      g.add(ring);
      this.spins.push({ part: ring, room: 1, axis: "y", speed: i ? -1.7 : 2.2 });
    }
    // Prototipo del Extintor X en su peana.
    const px = at.x + 1.35;
    b.soft(g, px, 0.18, at.z, 0.5, 0.36, 0.5, "#7d98a0", 0.04);
    b.cylinder(g, px, 0.62, at.z, 0.14, 0.5, "#f4bd35");
    b.sphere(g, px, 0.87, at.z, 0.14, "#f4bd35", 0.6);
    b.cylinder(g, px, 0.98, at.z, 0.05, 0.08, "#2c2b29");
    b.box(g, px + 0.07, 1.04, at.z, 0.2, 0.035, 0.05, "#2c2b29");
    for (const [a, y] of [[0.3, 0.52], [0.9, 0.7], [-0.2, 0.74], [1.4, 0.5]]) b.sphere(g, px + Math.sin(a) * 0.135, y, at.z + Math.cos(a) * 0.135, 0.035, "#c98a18");
    this.button(b, g, at.x + 0.62, at.z + 0.8);
  }

  /** Plano dibujado a tiza azul: el Extintor X y de dónde saca la fuerza. */
  private buildBlueprint(b: Builder, g: THREE.Group, at: Rect) {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 400;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#1f4e86";
    c.fillRect(0, 0, 640, 400);
    c.strokeStyle = "rgba(255,255,255,.16)";
    for (let i = 0; i <= 640; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 400); c.moveTo(0, i); c.lineTo(640, i); c.stroke(); }
    c.strokeStyle = c.fillStyle = "#f2f8ff";
    c.lineWidth = 5;
    c.strokeRect(14, 14, 612, 372);
    c.strokeRect(112, 128, 96, 206);
    c.beginPath(); c.arc(160, 128, 48, Math.PI, 0); c.moveTo(146, 80); c.lineTo(146, 60); c.lineTo(214, 48); c.moveTo(174, 80); c.lineTo(174, 62); c.stroke();
    c.beginPath(); c.moveTo(208, 110); c.bezierCurveTo(262, 110, 236, 210, 262, 236); c.stroke();
    for (const [x, y, r] of [[138, 172, 12], [180, 200, 15], [142, 246, 16], [182, 284, 11]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); }
    c.beginPath(); c.moveTo(400, 250); c.lineTo(548, 250); c.lineTo(548, 190); c.lineTo(400, 236); c.closePath(); c.stroke();
    for (const [x, y, r] of [[452, 238, 7], [500, 228, 10], [528, 238, 6]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); }
    c.beginPath(); c.moveTo(384, 226); c.lineTo(292, 226); c.lineTo(310, 214); c.moveTo(292, 226); c.lineTo(310, 238); c.stroke();
    c.textAlign = "center";
    c.font = "800 44px 'Trebuchet MS', sans-serif";
    c.fillText("EXTINTOR X", 432, 84);
    c.font = "700 26px 'Trebuchet MS', sans-serif";
    c.fillText("A + B + C + D + K", 432, 124);
    c.fillText("QUESO = FUERZA²", 440, 312);
    const texture = this.own(new THREE.CanvasTexture(canvas));
    texture.colorSpace = THREE.SRGBColorSpace;
    const sheet = new THREE.Mesh(b.unitPlane, this.own(new THREE.MeshBasicMaterial({ map: texture })));
    sheet.position.set(at.x, 1.02, at.z + 0.07);
    sheet.rotation.x = -0.14;
    sheet.scale.set(2, 1.25, 1);
    g.add(sheet);
    b.box(g, at.x, 1.02, at.z, 2.12, 1.36, 0.06, "#8a6242").rotation.x = -0.14;
    for (const side of [-1, 1]) b.box(g, at.x + side * 0.85, 0.3, at.z + 0.02, 0.07, 0.6, 0.07, "#6d4b30");
  }

  private buildCage(b: Builder, g: THREE.Group, at: Rect) {
    const half = at.w / 2;
    b.soft(g, at.x, 0.05, at.z, at.w + 0.25, 0.1, at.d + 0.25, "#26323b", 0.03);
    // Franjas de peligro alrededor.
    for (let i = 0; i < 9; i++) for (const side of [-1, 1]) b.flat(g, at.x - half - 0.1 + i * 0.29, 0.03, at.z + side * (half + 0.3), 0.15, 0.2, i % 2 ? "#26323b" : "#ffd05c");
    const bars = new THREE.Group();
    bars.position.set(at.x, 0.1, at.z);
    bars.userData.dynamic = true;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const k = -half + (i * at.w) / (n - 1);
      for (const side of [-1, 1]) {
        b.cylinder(bars, k, 0.75, side * half, 0.028, 1.5, "#aebcc2");
        if (i && i < n - 1) b.cylinder(bars, side * half, 0.75, k, 0.028, 1.5, "#aebcc2");
      }
    }
    for (const side of [-1, 1]) {
      b.box(bars, 0, 1.5, side * half, at.w + 0.1, 0.08, 0.1, "#6d808a");
      b.box(bars, side * half, 1.5, 0, 0.1, 0.08, at.d + 0.1, "#6d808a");
    }
    g.add(bars);
    this.bars = bars;
    // Televisor viejo sin señal: de ahí salió.
    const tv = { x: at.x + 0.2, z: this.plan.z0 + 0.6 };
    b.soft(g, tv.x, 0.24, tv.z, 0.7, 0.48, 0.4, "#5b4636", 0.04);
    b.soft(g, tv.x, 0.76, tv.z, 0.78, 0.56, 0.42, "#6f5642", 0.07);
    this.glow(g, tv.x - 0.06, 0.78, tv.z + 0.22, 0.5, 0.38, 0.02, "#cfd4d6");
    for (const side of [-1, 1]) b.cylinder(g, tv.x + side * 0.12, 1.2, tv.z, 0.012, 0.4, "#aebcc2").rotation.z = -side * 0.5;
  }

  private buildNoise() {
    const canvas = document.createElement("canvas");
    canvas.width = 24;
    canvas.height = 32;
    const ctx = canvas.getContext("2d")!;
    const texture = this.own(new THREE.CanvasTexture(canvas));
    texture.magFilter = texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    const sprite = new THREE.Sprite(this.own(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false })));
    sprite.position.set(this.evilSpot.x, 0.75, this.evilSpot.z);
    sprite.scale.set(1.15, 1.5, 1);
    sprite.renderOrder = 12;
    sprite.visible = false;
    this.rooms[0].add(sprite);
    return { sprite, ctx, data: ctx.createImageData(24, 32), texture };
  }

  /** `k`: cuánta nieve de televisor, de 0 a 1. */
  private snow(k: number) {
    const { sprite, ctx, data, texture } = this.noise;
    sprite.visible = k > 0.02;
    if (!sprite.visible) return;
    for (let i = 0; i < data.data.length; i += 4) {
      const x = ((i / 4) % 24) / 11.5 - 1;
      const y = Math.floor(i / 96) / 15.5 - 1;
      const v = Math.random() * 255;
      data.data[i] = data.data[i + 1] = data.data[i + 2] = v;
      data.data[i + 3] = x * x + y * y < 1 && Math.random() < k ? 255 : 0;
    }
    ctx.putImageData(data, 0, 0);
    texture.needsUpdate = true;
  }

  private buildCrew() {
    const { host } = this;
    const seen = LAB_ROOMS.map(() => 0);
    for (const spot of this.plan.crew) {
      const crew = LAB_ROOMS[spot.room].crew[seen[spot.room]++];
      const rig = createRabbit(host.mobile, { look: crew.look });
      rig.root.position.set(spot.x, 0, spot.z);
      this.rooms[spot.room].add(rig.root);
      this.actors.push({ ...spot, name: crew.name, job: crew.job, role: null, rig, crew, line: 0, seed: this.actors.length * 1.37 });
    }
  }

  // ------------------------------------------------------------------ jugar
  push() {
    if (this.open) return;
    const { host, plan } = this;
    this.open = true;
    this.sinceOpen = 0;
    host.audio.sfx("rubble", 0.8);
    host.shake(0.6);
    host.toast(LAB_FOUND);
    for (let i = 0; i < 16; i++) host.puffs.spawn(plan.door.x + rand(-0.8, 0.8), rand(0.1, 0.8), plan.door.z + rand(-0.2, 0.3), rand(-0.6, 0.6), rand(0.3, 1), rand(0, 0.8), rand(0.6, 1.2), 0xd9e4e5, 0.25, 0.8, 0.6);
    host.opened([
      ...plan.walls.map((w) => ({ ...w, w: w.w + 0.12, d: w.d + 0.12 })),
      ...plan.machines,
      ...plan.crew.map((c) => ({ x: c.x, z: c.z, w: 0.34, d: 0.34 })),
    ]);
  }

  /** Abre la jaula: sube, se despide y se deshace en estática. */
  free() {
    if (this.cage !== "shut") return;
    this.cage = "lift";
    this.cageTime = 0;
    this.host.audio.sfx("rubble", 0.5);
    this.host.toast(EVIL_FREE);
  }

  private get evilSpeaker(): LabSpeaker {
    return { ...this.evilSpot, name: EVIL_NAME, job: "Momo en blanco y negro", role: null, rig: { root: this.evil.root, look: BASE_LOOK } };
  }

  private press(room: number) {
    const { host } = this;
    this.boost[room] = 5;
    host.toast(LAB_ROOMS[room].react);
    host.audio.sfx("click", 1);
    if (room === 5) host.audio.office("bubbles");
    else if (room === 4) host.audio.office("page");
    else if (room === 3) host.audio.office("disco");
    else if (room === 2) host.audio.sfx("splash", 0.7);
    else host.audio.office("bowl");
  }

  /** `ready`: la clase ha terminado y se puede curiosear. */
  options(ready: boolean): QuestOption[] {
    const { host: { player }, plan } = this;
    if (!ready) return [];
    if (!this.open) return this.atWall ? [{ id: "lab-door", label: "Empujar la pared", ...plan.door, run: () => this.push() }] : [];
    if (player.z < plan.z0) return [];
    const list: Array<QuestOption & { far: number }> = [];
    const add = (x: number, z: number, reach: number, id: string, label: string, run: () => void) => {
      const far = Math.hypot(player.x - x, player.z - z);
      if (far < reach && clearLine(plan.walls, player.x, player.z, x, z)) list.push({ id, label, x, z, run, far });
    };
    for (const actor of this.actors) add(actor.x, actor.z, 1.35, `lab-${actor.name}`, `Hablar con ${actor.name}`, () => {
      this.host.talk(actor, actor.crew.lines[actor.line++ % actor.crew.lines.length]);
    });
    LAB_ROOMS.forEach((info, room) => {
      const at = this.buttonAt(room);
      if (room) add(at.x, at.z, 0.95, `lab-button-${room}`, info.button, () => this.press(room));
    });
    if (this.cage === "shut") add(plan.cage.x, plan.cage.z, 2, "lab-cage", LAB_ROOMS[0].button, () => {
      this.host.talk(this.evilSpeaker, EVIL_TALK, [{ id: "lab:free", label: "Abrir la jaula" }, { id: "close", label: "Mejor no" }]);
    });
    return list.sort((a, b) => a.far - b.far).map(({ far: _far, ...option }) => option);
  }

  /** El botón rojo de cada máquina. */
  buttonAt(room: number): { x: number; z: number } {
    const m = this.plan.machines[room];
    const [dx, dz] = [[0, 0], [0.62, 0.8], [0.75, 0.85], [0.85, 0.15], [0.6, 0.85], [1.05, 0.65]][room];
    return { x: m.x + dx, z: m.z + dz };
  }

  // ------------------------------------------------------------------ cada fotograma
  update(dt: number, t: number, ready: boolean) {
    const { host, plan } = this;
    this.time += dt;
    if (!this.open) {
      if (!ready) return;
      host.fx.glow(plan.door.x, 0.06, plan.door.z - 0.3, 1.5, 0.22 + Math.sin(t * 2) * 0.08, true);
      if (this.atWall && this.time - this.hinted > 12) {
        this.hinted = this.time;
        host.toast(LAB_HINT);
        host.audio.sfx("thud", 0.5);
      }
      return;
    }
    this.sinceOpen += dt;
    const k = Math.min(1, this.sinceOpen / 0.9);
    this.panel.position.y = 0.5 - 1.12 * k * k;
    this.panel.visible = k < 1;
    this.glass.opacity = 0.94 - 0.74 * Math.min(1, this.sinceOpen / 1.6);
    // Las luces se encienden de la puerta hacia el fondo.
    this.rooms.forEach((group, i) => {
      if (group.visible || this.sinceOpen < 0.15 + (this.rooms.length - 1 - i) * 0.28) return;
      group.visible = true;
      host.audio.sfx("click", 0.6);
    });
    this.boost = this.boost.map((left) => Math.max(0, left - dt));
    for (const { part, room, axis, speed } of this.spins) part.rotation[axis] += dt * speed * (this.boost[room] ? 4 : 1);
    this.bubbles.update(dt);
    this.animateCrew(dt, t);
    this.animateMachines(dt, t);
    this.animateEvil(dt, t);
  }

  private near(room: number, reach = 9) {
    const r = this.host.level.rooms[room];
    return Math.abs(this.host.player.x - (r.x0 + r.x1) / 2) < reach;
  }

  private animateCrew(dt: number, t: number) {
    const { player, speaking } = this.host;
    const { who, energy } = speaking();
    for (const actor of this.actors) {
      const show = this.near(actor.room, 13);
      actor.rig.root.visible = show;
      if (!show) continue;
      const talking = who === actor;
      const close = Math.hypot(player.x - actor.x, player.z - actor.z) < 2.4;
      const machine = this.plan.machines[actor.room];
      const face = talking || close ? Math.atan2(player.x - actor.x, player.z - actor.z) : actor.room === 3 ? 0.78 + Math.sin(t + actor.seed) * 0.6 : Math.atan2(machine.x - actor.x, machine.z - actor.z);
      const turn = Math.atan2(Math.sin(face - actor.rig.root.rotation.y), Math.cos(face - actor.rig.root.rotation.y));
      actor.rig.root.rotation.y += turn * Math.min(1, dt * 7);
      const boosted = this.boost[actor.room] > 0;
      const action = talking ? "talk" : actor.room === 3 ? "dance" : boosted ? "cheer" : Math.sin(t * 0.7 + actor.seed * 3) > 0.1 && !close ? "work" : undefined;
      animateRabbit(actor.rig, "walk", false, 0, t + actor.seed, dt, action, talking ? energy : 0);
    }
  }

  private animateMachines(dt: number, t: number) {
    const { puffs, water, embers, fx } = this.host;
    const { machines, cz } = this.plan;
    const often = (rate: number) => Math.random() < dt * rate;
    if (this.near(5) && often(this.boost[5] ? 9 : 1.6)) this.bubbles.emit(machines[5].x + rand(-0.4, 0.4), 0.9, machines[5].z + rand(-0.4, 0.4), true);
    if (this.near(4) && often(this.boost[4] ? 26 : 2.2)) {
      const m = machines[4];
      const sheet = this.sheets.find((s) => s.left <= 0);
      if (sheet) {
        sheet.mesh.position.set(m.x + (Math.random() < 0.5 ? 0.3 : -0.35), 1.45, m.z - 0.1);
        Object.assign(sheet, { vx: rand(-1, 1.7), vy: rand(1.6, 3), vz: rand(0.5, 1.7), left: rand(3, 5) });
      }
    }
    // Hojas que salen disparadas y bajan planeando.
    for (const s of this.sheets) {
      s.left -= dt;
      const { mesh } = s;
      mesh.visible = s.left > 0;
      if (!mesh.visible || mesh.position.y <= 0.04) continue;
      s.vy = Math.max(-0.75, s.vy - 5 * dt);
      const sway = s.vy < 0 ? Math.sin(t * 5 + s.seed) * 0.5 : 0;
      mesh.position.x += (s.vx * (s.vy > 0 ? 1 : 0.4) + sway) * dt;
      mesh.position.z = Math.min(this.plan.z1 - 0.3, mesh.position.z + s.vz * (s.vy > 0 ? 1 : 0.4) * dt);
      mesh.position.y = Math.max(0.035, mesh.position.y + s.vy * dt);
      const flat = mesh.position.y <= 0.04;
      mesh.rotation.set(-Math.PI / 2 + (flat ? 0 : Math.sin(t * 6 + s.seed) * 0.6), flat ? 0 : Math.cos(t * 5 + s.seed) * 0.5, s.seed);
    }
    if (this.near(3)) {
      const wave = Math.floor(t * (this.boost[3] ? 7 : 2.6));
      const hues = [0xff7ac0, 0x5fe0d2, 0xffd05c, 0x8f8bff];
      this.tiles.forEach((tile, i) => tile.color.setHex(hues[(i + wave) % 4]).multiplyScalar(0.72 + 0.28 * Math.abs(Math.sin(t * 5 + i))));
      const cx = machines[3].x + 2.3;
      for (let i = 0; i < 6; i++) {
        const a = t * (this.boost[3] ? 1.8 : 0.6) + i * 1.047;
        fx.glow(cx + Math.cos(a) * (1.4 + (i % 2) * 0.9), 0.07, cz + Math.sin(a) * (1 + (i % 2) * 0.5), 0.75, 0.5, true);
      }
      fx.glow(cx, 2.15, cz, 1.3, 0.3);
    }
    if (this.near(2)) {
      const m = machines[2];
      const pour = this.boost[2] > 0 || t % 5 < 1.5;
      if (pour) for (const [dx, vx] of [[-0.5, 3.7], [0.2, 2.95], [0.6, this.boost[2] ? -1.6 : 2.5]]) {
        if (Math.random() < Math.min(1, dt * 45)) water.spawn(m.x + dx, 0.85, m.z + 0.55, vx + rand(-0.15, 0.15), rand(3.7, 4.1), rand(-0.3, 0), 0.85, Math.random() < 0.5 ? 0x7a4a2c : 0x9a633d, 0.11, 0.07);
      }
      if (often(4)) puffs.spawn(m.x - 0.45, 1.75, m.z, rand(-0.1, 0.1), 0.7, rand(-0.1, 0.1), 1.1, 0xffffff, 0.16, 0.5, 0.5);
    }
    if (this.near(1)) {
      const m = machines[1];
      const power = this.boost[1] ? 1 : 0.35;
      fx.glow(m.x, 0.82, m.z, 1.5 + power, 0.25 + power * 0.35 + Math.sin(t * 4) * 0.06);
      if (often(power * 22)) { const a = Math.random() * 6.28; embers.spawn(m.x + Math.cos(a) * 0.4, 0.8, m.z + Math.sin(a) * 0.4, Math.cos(a) * 0.5, rand(0.5, 1.4), Math.sin(a) * 0.5, rand(0.6, 1.1), 0xffd86b, 0.09, 0.02); }
    }
  }

  private animateEvil(dt: number, t: number) {
    const { host, evil } = this;
    if (this.cage === "gone") {
      if (this.noise.sprite.visible) this.snow(0);
      return;
    }
    this.cageTime += dt;
    const { root } = evil;
    const { x, z } = this.evilSpot;
    const talking = (host.speaking().who as { name?: string } | null)?.name === EVIL_NAME;
    const turn = Math.atan2(host.player.x - x, host.player.z - z);
    root.rotation.y += Math.atan2(Math.sin(turn - root.rotation.y), Math.cos(turn - root.rotation.y)) * Math.min(1, dt * 4);
    animateRat(evil, { speed: 0, spraying: false, heat: false, cheer: this.cage === "lift", blocked: false, dancing: false }, t, dt);
    if (talking) evil.head.rotation.x += Math.sin(t * 16) * 0.05;
    // De vez en cuando pierde la señal.
    let glitch = Math.sin(t * 1.9) > 0.93 ? 0.35 : 0;
    if (this.cage === "lift") {
      const k = Math.min(1, this.cageTime / 1.1);
      if (this.bars) this.bars.position.y = 0.1 + k * k * 3.2;
      if (this.bars && k >= 1) this.bars.visible = false;
      if (this.cageTime > 2.6) { this.cage = "static"; this.cageTime = 0; host.audio.sfx("sizzle"); }
    } else if (this.cage === "static") {
      glitch = Math.min(1, 0.3 + this.cageTime * 0.5);
      if (Math.random() < dt * 9) host.audio.sfx("click", rand(0.3, 0.9));
      root.visible = Math.random() > this.cageTime * 0.45;
      if (this.cageTime > 2.2) {
        this.cage = "gone";
        root.visible = false;
        this.snow(0);
        host.audio.sfx("pow", 0.6);
        for (let i = 0; i < 26; i++) host.confetti.spawn(x + rand(-0.3, 0.3), rand(0.2, 1.2), z + rand(-0.3, 0.3), rand(-2, 2), rand(1, 4), rand(-2, 2), rand(0.6, 1.2), i % 2 ? 0xffffff : 0x1a1a1a, 0.1, 0.05);
        host.unlock();
        return;
      }
    }
    root.position.set(x + (glitch ? rand(-0.08, 0.08) * (1 + glitch) : 0), 0.1, z);
    root.scale.set(1.28 * (glitch ? rand(0.86, 1.16) : 1), 1.28, 1.28);
    this.snow(glitch * 0.75);
  }

  dispose() {
    for (const { rig } of this.actors) rig.dispose();
    this.evil.dispose();
    this.bubbles.dispose();
    for (const item of this.trash) item.dispose();
  }
}
