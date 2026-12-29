import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { ActivityHud } from "../rules/campActivities";
import { Arcade, clamp, pick, plantTree, rand, type ArcadeHost } from "./stage";

/**
 * Felipito contra los drones de Nube Oscura, visto desde arriba. Dispara plumas
 * de luz sin parar; se vuela, se recogen plumas doradas para disparar más, y
 * quedan la voltereta (no le dan) y el grito (barre la pantalla). Cada sector
 * acaba con una nave nodriza y cambia el paisaje: bosque, tala y Fundidora.
 */
export const FALCON = { wide: 5.3, top: -5.6, low: 6, hearts: 4, rollTime: 0.5, rollRest: 1.5, cries: 3, feathers: 5, speed: 9.5, power: 4, sector: 34, radius: 0.3, every: 0.14 };
export const CRY = { reach: 11, damage: 14 };
export type Foe = "drone" | "dart" | "spy" | "crusher";
export const FOES: Record<Foe, { hp: number; r: number; points: number }> = {
  drone: { hp: 2, r: 0.5, points: 5 }, dart: { hp: 1, r: 0.42, points: 6 }, spy: { hp: 8, r: 0.7, points: 12 }, crusher: { hp: 18, r: 1.05, points: 25 },
};
/** Cada sector aguantan más. */
export const foeHp = (kind: Foe, sector: number) => Math.round(FOES[kind].hp * (1 + (sector - 1) * 0.35));
export const bossHp = (sector: number) => 110 + sector * 60;
/** Lo que puede salir a los `seconds` de empezar un sector. */
export const foesAt = (sector: number, seconds: number): Foe[] => ["drone", ...(sector > 1 || seconds > 6 ? ["dart" as const] : []), ...(sector > 1 || seconds > 13 ? ["spy" as const] : []), ...(sector > 1 && seconds > 6 || seconds > 22 ? ["crusher" as const] : [])];
export const waveGap = (sector: number) => Math.max(1.15, 2.7 - sector * 0.28);
/** Plumas de cada disparo: de una pareja a un abanico. */
export const volley = (power: number): Array<{ x: number; vx: number }> => [
  { x: -0.2, vx: 0 }, { x: 0.2, vx: 0 }, ...(power > 1 ? [{ x: 0, vx: 0 }] : []), ...(power > 2 ? [{ x: -0.45, vx: -2.6 }, { x: 0.45, vx: 2.6 }] : []), ...(power > 3 ? [{ x: -0.6, vx: -5.6 }, { x: 0.6, vx: 5.6 }] : []),
];
const LANDS = ["bosque del Forestal", "zona talada", "Fundidora de noche"] as const;
const SKY = ["#9fc9a4", "#d9b483", "#3b3550"] as const;

interface Enemy { kind: Foe; mesh: THREE.Group; x: number; z: number; hp: number; age: number; wait: number; hit: number; path: "sway" | "dive" | "hold" | "down"; vx: number; vz: number; phase: number }
interface Shot { x: number; z: number; vx: number; vz: number; big?: boolean }
interface Gift { kind: "feather" | "heart"; mesh: THREE.Group; x: number; z: number }
interface Boss { x: number; z: number; hp: number; full: number; age: number; wait: number; turn: number; hit: number }
const MINE = 110;
const THEIRS = 170;
const TILE = 40;

/** Halcón peregrino: lomo pizarra, pecho claro con motas, bigotera y patas amarillas. Mira a −z. */
export function buildFalcon(b: Builder) {
  const root = new THREE.Group();
  const [slate, dark, cream, gold] = ["#5d6c80", "#36404e", "#fbefd9", "#f0b13a"];
  const torso = b.sphere(root, 0, 0, 0.02, 0.24, slate, 0.88); torso.scale.z *= 1.75;
  const chest = b.sphere(root, 0, -0.055, -0.06, 0.215, cream, 0.86); chest.scale.z *= 1.6;
  for (let i = 0; i < 14; i++) { const [x, z] = [((i % 4) - 1.5) * 0.075, -0.26 + Math.floor(i / 4) * 0.12]; b.sphere(root, x, -0.215 + Math.abs(x) * 0.22 + Math.abs(z + 0.06) * 0.12, z, 0.022, "#8a6a4c", 0.5); }
  b.sphere(root, 0, 0.12, -0.4, 0.185, dark); b.sphere(root, 0, 0.06, -0.45, 0.15, cream, 0.85);
  for (const s of [-1, 1]) {
    b.sphere(root, s * 0.125, 0.045, -0.465, 0.05, dark, 1.6);
    b.sphere(root, s * 0.105, 0.15, -0.525, 0.052, gold); b.sphere(root, s * 0.108, 0.152, -0.553, 0.034, "#1d1712"); b.sphere(root, s * 0.118, 0.168, -0.58, 0.012, "#ffffff");
    const brow = b.soft(root, s * 0.105, 0.208, -0.53, 0.11, 0.028, 0.07, dark, 0.012); brow.rotation.z = s * 0.28;
    b.cylinder(root, s * 0.08, -0.2, 0.2, 0.024, 0.14, gold); for (const a of [-0.4, 0, 0.4]) { const toe = b.sphere(root, s * 0.08 + a * 0.08, -0.27, 0.16, 0.024, gold, 0.8); toe.scale.z *= 2; }
  }
  b.sphere(root, 0, 0.095, -0.575, 0.05, gold, 0.8);
  const beak = b.taper(root, 0, 0.065, -0.635, 0.046, 0.006, 0.12, "#3a3a40", 14); beak.rotation.x = -Math.PI / 2 - 0.55;
  // Cola en abanico con franja clara.
  for (let i = -2; i <= 2; i++) { const f = b.soft(root, i * 0.062, 0.01, 0.56, 0.085, 0.022, 0.44, i % 2 ? dark : slate, 0.01); f.rotation.y = i * 0.14; const tip = b.soft(root, i * 0.095, 0.012, 0.77, 0.08, 0.024, 0.05, cream, 0.01); tip.rotation.y = i * 0.14; }
  // Alas de dos tramos: brazo y mano, con plumas largas.
  const wings = [-1, 1].map((s) => {
    const arm = new THREE.Group(); arm.position.set(s * 0.17, 0.08, -0.08);
    const inner = b.sphere(arm, s * 0.24, 0, 0.02, 0.27, slate, 0.24); inner.scale.z *= 0.75;
    for (let i = 0; i < 4; i++) { const f = b.soft(arm, s * (0.1 + i * 0.11), -0.012, 0.23, 0.11, 0.018, 0.32, i % 2 ? slate : dark, 0.008); f.rotation.y = s * 0.08 * i; }
    const hand = new THREE.Group(); hand.position.set(s * 0.46, 0, -0.03); arm.add(hand);
    const outer = b.sphere(hand, s * 0.17, 0, 0.02, 0.2, slate, 0.22); outer.scale.z *= 0.62;
    for (let i = 0; i < 6; i++) { const f = b.soft(hand, s * (0.1 + i * 0.075), -0.01, 0.2 - i * 0.022, 0.075, 0.016, 0.42 - i * 0.02, i % 2 ? dark : "#4a5668", 0.007); f.rotation.y = s * (0.18 + i * 0.13); }
    root.add(arm);
    return { arm, hand, s };
  });
  return {
    root,
    /** `flap` en radianes; `fold` de 0 (abiertas) a 1 (plegadas). */
    pose: (flap: number, fold: number) => { for (const { arm, hand, s } of wings) { arm.rotation.set(0, -s * fold * 0.95, s * (0.1 + flap)); hand.rotation.set(0, -s * fold * 1.1, s * (flap * 0.8 - 0.06)); } },
  };
}

export class FalconFlight extends Arcade {
  readonly id = "falcon" as const;
  readonly keys = { ShiftLeft: "roll", KeyC: "roll" };
  private falcon: ReturnType<typeof buildFalcon>;
  private holder = new THREE.Group();
  private shade: THREE.Mesh;
  private x = 0;
  private z = 4.2;
  private vx = 0;
  private wide = FALCON.wide;
  private hearts = FALCON.hearts;
  private cries = 2;
  private plumes = 0;
  private power = 1;
  private roll = 0;
  private rollRest = 0;
  private side = 1;
  private safe = 1.5;
  private cool = 0;
  private screech = 0;
  private jolt = 0;
  private sector = 1;
  private clock = 0;
  private wave = 1.6;
  private breather = 0;
  private downed = 0;
  private score = 0;
  private enemies: Enemy[] = [];
  private boss: Boss | null = null;
  private bossMesh: THREE.Group;
  private rotors: THREE.Group;
  private mine: Shot[] = [];
  private theirs: Shot[] = [];
  private gifts: Gift[] = [];
  private mineMesh: THREE.InstancedMesh;
  private theirMesh: THREE.InstancedMesh;
  private ring: THREE.Mesh;
  private molds: Record<Foe | Gift["kind"], THREE.Group>;
  private pool = new Map<string, THREE.Group[]>();
  /** Dos losas de suelo que se turnan; cada una con sus tres paisajes. */
  private tiles: Array<{ z: number; lands: THREE.Group[] }> = [];
  private clouds: THREE.Group[] = [];
  private matrix = new THREE.Matrix4();
  private tint = new THREE.Color();

  constructor(host: ArcadeHost) {
    super(host, SKY[0], [26, 60]);
    this.frame = { v: 50, h: 34 };
    const { builder: b } = host;
    for (let k = 0; k < 2; k++) {
      const lands = [0, 1, 2].map((land) => this.bake((g) => this.landscape(g, land, k)));
      lands.forEach((g, i) => { g.visible = i === 0; });
      this.tiles.push({ z: -k * TILE, lands });
    }
    for (let i = 0; i < 6; i++) {
      const cloud = this.bake((g) => { for (let n = 0; n < 5; n++) b.sphere(g, (n - 2) * 1.1, 0, (n % 2) * 0.8, 1 + (n % 3) * 0.35, "#ffffff", 0.4); });
      cloud.traverse((o) => { if (o instanceof THREE.Mesh) { const m = o.material as THREE.MeshLambertMaterial; m.transparent = true; m.opacity = 0.92; } });
      cloud.position.set((i % 2 ? 1 : -1) * rand(10, 17), -3.4, rand(-16, 12));
      this.clouds.push(cloud);
    }
    const eye = (g: THREE.Group, x: number, y: number, z: number, r: number) => { b.sphere(g, x, y, z, r, "#2a1f38"); b.sphere(g, x, y + r * 0.45, z + r * 0.4, r * 0.62, "#ff5a4a"); b.sphere(g, x - r * 0.2, y + r * 0.95, z + r * 0.5, r * 0.18, "#ffe0d0"); };
    this.molds = {
      drone: this.mold((g) => { b.soft(g, 0, 0, 0, 0.5, 0.2, 0.62, "#4d4468", 0.08); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.box(g, sx * 0.3, 0, sz * 0.3, 0.42, 0.06, 0.09, "#352d4c").rotation.y = -sx * sz * 0.78; b.cylinder(g, sx * 0.46, 0.06, sz * 0.42, 0.22, 0.03, "#b9a8e8"); b.cylinder(g, sx * 0.46, 0.09, sz * 0.42, 0.05, 0.06, "#352d4c"); } eye(g, 0, 0.1, 0.12, 0.17); }),
      dart: this.mold((g) => { b.taper(g, 0, 0, 0.12, 0.2, 0.02, 0.9, "#c1452f", 6).rotation.x = Math.PI / 2; for (const s of [-1, 1]) { const w = b.soft(g, s * 0.26, 0, -0.18, 0.44, 0.06, 0.26, "#4d4468", 0.03); w.rotation.y = s * 0.5; } b.sphere(g, 0, 0.1, 0.05, 0.1, "#ffd84d"); b.sphere(g, 0, 0, -0.38, 0.13, "#ff9a3d"); }),
      spy: this.mold((g) => { b.sphere(g, 0, 0, 0, 0.66, "#5b5278", 0.6); b.hoop(g, 0, 0, 0, 0.7, 0.07, "#352d4c").rotation.x = Math.PI / 2; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.sphere(g, Math.cos(a) * 0.7, 0.05, Math.sin(a) * 0.7, 0.09, "#ffb03d"); } eye(g, 0, 0.3, 0.05, 0.3); }),
      crusher: this.mold((g) => { b.soft(g, 0, 0, 0, 1.7, 0.4, 1.4, "#443b5e", 0.12); b.soft(g, 0, 0.22, -0.1, 1, 0.2, 0.8, "#5b5278", 0.08); for (const s of [-1, 1]) { b.cylinder(g, s * 0.98, 0.04, 0, 0.42, 0.12, "#b9a8e8"); b.cylinder(g, s * 0.98, 0.12, 0, 0.1, 0.1, "#352d4c"); b.cylinder(g, s * 0.45, 0, 0.8, 0.1, 0.5, "#2a2438").rotation.x = Math.PI / 2; } for (let i = 0; i < 4; i++) b.box(g, -0.6 + i * 0.4, 0.21, 0.6, 0.22, 0.03, 0.12, i % 2 ? "#2a2438" : "#ffd84d", false); eye(g, 0, 0.34, 0.2, 0.26); }),
      feather: this.mold((g) => { const f = b.sphere(g, 0, 0, 0, 0.42, "#ffd24a", 0.3); f.scale.x *= 0.42; b.box(g, 0, 0.13, 0.12, 0.05, 0.03, 0.8, "#fff0b0"); b.hoop(g, 0, 0, 0, 0.56, 0.05, "#fff6d0").rotation.x = Math.PI / 2; }),
      heart: this.mold((g) => { for (const s of [-1, 1]) b.sphere(g, s * 0.17, 0, -0.1, 0.25, "#ff6f7f", 0.5); const tip = b.taper(g, 0, 0, 0.18, 0.36, 0.02, 0.5, "#ff6f7f", 14); tip.rotation.x = Math.PI / 2; tip.scale.z *= 0.6; b.hoop(g, 0, 0, 0, 0.56, 0.05, "#ffe6ea").rotation.x = Math.PI / 2; }),
    };
    // Nave nodriza: una nube de chatarra con la sonrisa de la casa.
    this.bossMesh = this.mold((g) => {
      for (const [x, z, r] of [[0, 0, 1.6], [-1.6, 0.1, 1.15], [1.6, 0.1, 1.15], [-0.8, -0.8, 1.1], [0.8, -0.8, 1.1], [-2.5, 0.3, 0.7], [2.5, 0.3, 0.7]]) b.sphere(g, x, 0, z, r, Math.abs(x) > 1 ? "#4d4468" : "#5b5278", 0.5);
      for (const s of [-1, 1]) { eye(g, s * 0.62, 0.62, 0.25, 0.32); b.cylinder(g, s * 1.7, 0.1, 1.15, 0.2, 0.9, "#2a2438").rotation.x = Math.PI / 2; b.sphere(g, s * 1.7, 0.1, 1.62, 0.19, "#ff9a3d"); }
      for (let i = -3; i <= 3; i++) b.sphere(g, i * 0.17, 0.72, 0.95 - i * i * 0.028, 0.075, "#f4f0e6");
    });
    this.rotors = this.mold((g) => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = i * 1.047; const blade = b.box(g, s * 2.5, 0.42, 0.3, 1.5, 0.03, 0.12, "#b9a8e8"); blade.rotation.y = a; } });
    this.bossMesh.add(this.rotors);
    this.scene.add(this.bossMesh);
    this.bossMesh.visible = false;
    this.falcon = buildFalcon(b);
    this.falcon.root.scale.setScalar(1.4);
    this.holder.add(this.falcon.root);
    this.scene.add(this.holder);
    const flat = (geometry: THREE.BufferGeometry, color: string, opacity: number) => { const m = new THREE.Mesh(this.keep(geometry), this.keep(new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }))); m.rotation.x = -Math.PI / 2; this.scene.add(m); return m; };
    this.shade = flat(new THREE.CircleGeometry(0.8, 20), "#20301f", 0.25);
    this.ring = flat(new THREE.RingGeometry(0.93, 1, 56), "#fff6d0", 0);
    const shots = (geometry: THREE.BufferGeometry, color: string, count: number) => { const m = new THREE.InstancedMesh(this.keep(geometry), this.keep(new THREE.MeshBasicMaterial({ color, fog: false })), count); m.frustumCulled = false; m.count = 0; this.scene.add(m); return m; };
    this.mineMesh = shots(new THREE.CapsuleGeometry(0.075, 0.5, 3, 6).rotateX(Math.PI / 2), "#c8fbff", MINE);
    this.theirMesh = shots(new THREE.SphereGeometry(0.22, 10, 8), "#ff3b2e", THEIRS);
    this.hint = "Vuela: Felipito dispara solo.";
    this.tell(host.heroName, "¡Drones de Nube Oscura! ¡Al bosque, ni una hélice!");
    this.draw(0);
  }

  private landscape(g: THREE.Group, land: number, k: number) {
    const { builder: b } = this.host;
    const y = -7;
    b.box(g, 0, y - 0.5, 0, 74, 1, TILE + 0.1, ["#7fa65a", "#b08e5c", "#3f3a4c"][land]);
    // Río: azul, turbio y, junto a la Fundidora, naranja.
    const river = (z: number) => Math.sin(z / TILE * Math.PI * 2) * 2.2;
    const long = TILE / 26;
    for (let i = 0; i < 26; i++) {
      const z = -TILE / 2 + (i + 0.5) * long;
      const turn = Math.atan2(river(z + 0.1) - river(z - 0.1), 0.2);
      // Tramos girados y solapados: la orilla sale curva, sin escalones.
      for (const [w, h, color] of [[4.4, 0.05, ["#e0cf98", "#9a7a4e", "#2d2a38"][land]], [3.2, 0.14, ["#5fb0d0", "#8fa694", "#e0763a"][land]]] as const) b.box(g, river(z) + 5, y + h, z, w, 0.06, long * 1.2, color, false).rotation.y = turn;
    }
    for (let i = 0; i < 130; i++) {
      const [x, z] = [rand(-32, 32), rand(-TILE / 2 + 1, TILE / 2 - 1)];
      if (Math.abs(x - river(z) - 5) < 3.2) continue;
      if (land === 0 || land === 1 && i % 6 === 0) plantTree(b, g, x, y, z, rand(0.9, 1.5), i + k);
      else if (land === 1) { b.cylinder(g, x, y + 0.18, z, 0.34, 0.36, "#7a5638"); b.cylinder(g, x, y + 0.38, z, 0.28, 0.04, "#e0b980"); if (i % 5 === 0) for (let n = 0; n < 3; n++) b.cylinder(g, x + 1.2, y + 0.24, z + n * 0.5, 0.22, 2.2, "#96673f").rotation.z = Math.PI / 2; }
      else if (i % 3 === 0) { const h = rand(1, 2.6); b.soft(g, x, y + h / 2, z, rand(1.6, 3), h, rand(1.6, 3), i % 2 ? "#57506a" : "#4a4459", 0.08); b.box(g, x, y + h + 0.03, z, 0.9, 0.06, 0.5, "#ffb03d", false); if (i % 2) b.taper(g, x + 0.5, y + h + 0.8, z, 0.34, 0.26, 1.6, "#6b6380", 10); }
    }
    if (land === 0) for (let i = 0; i < 3; i++) { const [x, z] = [-9 - i * 5, -12 + i * 11]; b.soft(g, x, y + 0.7, z, 3, 1.4, 2.2, "#b98350", 0.08); const r = b.taper(g, x, y + 1.9, z, 2.3, 0.3, 1.1, "#c1553b", 4); r.rotation.y = Math.PI / 4; b.box(g, x + 3.4, y + 0.04, z, 2.4, 0.06, 1.8, "#c9a86a", false); }
    if (land === 1) for (const [x, z] of [[-8, -6], [-13, 9], [14, 3]]) { b.soft(g, x, y + 0.6, z, 2.4, 0.8, 1.5, "#f0b93a", 0.1); b.soft(g, x - 0.5, y + 1.25, z, 0.9, 0.7, 1.1, "#4d4468", 0.08); for (const s of [-1, 1]) b.soft(g, x, y + 0.25, z + s * 0.8, 2.6, 0.5, 0.36, "#2f2b38", 0.1); b.box(g, x + 1.7, y + 0.6, z, 0.2, 0.9, 1.9, "#8f8aa0"); }
  }
  private mold(build: (g: THREE.Group) => void) { const m = this.bake(build); this.scene.remove(m); return m; }
  private take(kind: Foe | Gift["kind"]) { const mesh = this.pool.get(kind)?.pop() ?? this.molds[kind].clone(); this.scene.add(mesh); return mesh; }
  private stow(kind: string, mesh: THREE.Group) { this.scene.remove(mesh); const list = this.pool.get(kind) ?? []; list.push(mesh); this.pool.set(kind, list); }

  resize(aspect: number) {
    super.resize(aspect);
    // En pantallas anchas hay más cielo por el que moverse.
    this.wide = clamp(aspect * 5.4, 4.3, 8.4);
  }

  private spawn(kind: Foe, x: number, z: number, path: Enemy["path"], extra: Partial<Enemy> = {}) {
    this.enemies.push({ kind, mesh: this.take(kind), x, z, hp: foeHp(kind, this.sector), age: 0, wait: rand(0.8, 1.8), hit: 0, path, vx: 0, vz: 2.7 + this.sector * 0.2, phase: 0, ...extra });
  }
  private launch() {
    const kind = pick(foesAt(this.sector, this.clock));
    const w = this.wide - 0.6;
    if (kind === "drone") {
      const x = rand(-w * 0.6, w * 0.6);
      if (Math.random() < 0.5) for (let i = -2; i <= 2; i++) this.spawn("drone", clamp(x + i * 1.15, -w, w), -10 - Math.abs(i) * 0.8, "sway", { phase: x });
      else for (let i = 0; i < 6; i++) this.spawn("drone", x, -10 - i * 1.15, "sway", { phase: i * 0.5, vz: 3.2 });
    } else if (kind === "dart") for (let i = 0; i < 2 + Math.min(3, this.sector); i++) this.spawn("dart", rand(-w, w), -10 - i * 1.7, "dive");
    else if (kind === "spy") for (const s of [-1, 1]) this.spawn("spy", s * w * 0.62, -10, "hold");
    else this.spawn("crusher", rand(-w * 0.5, w * 0.5), -10.5, "down", { vz: 1.15 });
  }

  choose(id: string) { if (id === "roll" || id === "scope") this.dodge(); else if (id === "cry") this.cry(); }
  /** Botón principal, Espacio o A: el grito. Tocar la pantalla solo vuela. */
  tap() { if (this.over) super.tap(); else this.cry(); }
  private dodge() {
    if (this.over || this.rollRest > 0) return;
    this.roll = FALCON.rollTime;
    this.rollRest = FALCON.rollRest;
    this.side = Math.abs(this.vx) > 0.4 ? Math.sign(this.vx) : -this.side;
    this.host.nature("gust", 0.6);
    this.host.buzz(14);
  }
  private cry() {
    if (this.over || this.screech > 0) return;
    if (this.cries <= 0) { this.host.sfx("thud", 0.35); this.note("Sin voz: recoge plumas doradas.", false, 1); return; }
    this.cries--;
    this.screech = 0.8;
    this.jolt = 0.4;
    this.host.nature("chirp", 1); this.host.fx?.("boom", 0.8); this.host.buzz([20, 30, 60]);
    this.theirs = [];
    for (const e of [...this.enemies]) if (Math.hypot(e.x - this.x, e.z - this.z) < CRY.reach) this.wound(e, CRY.damage);
    if (this.boss) this.woundBoss(CRY.damage * 2);
    this.note("¡KIIIAAA!");
  }

  protected play(dt: number) {
    const { input } = this;
    if (input.pressed && !input.at && !this.over) this.cry();
    for (const key of ["roll", "rollRest", "safe", "screech", "jolt"] as const) this[key] = Math.max(0, this[key] - dt);
    if (!this.over) {
      const before = this.x;
      const dash = this.roll > 0 ? this.side * 7 * dt : 0;
      // El dedo arrastra uno a uno; palanca y teclas, a velocidad fija.
      this.x = clamp(this.x + clamp(input.move.x, -1, 1) * FALCON.speed * dt + input.drag.x * 16 + dash, -this.wide, this.wide);
      this.z = clamp(this.z - clamp(input.move.y, -1, 1) * FALCON.speed * 0.85 * dt + input.drag.y * 16, FALCON.top + 1.5, FALCON.low);
      this.vx += ((this.x - before) / Math.max(dt, 0.004) - this.vx) * Math.min(1, dt * 11);
      this.fire(dt);
      this.advance(dt);
    } else { this.vx *= 1 - Math.min(1, dt * 2); this.z = Math.min(9, this.z + dt * 0.8); }
    for (const e of [...this.enemies]) this.moveEnemy(e, dt);
    if (this.boss) this.moveBoss(this.boss, dt);
    this.moveShots(dt);
    this.moveGifts(dt);
    this.draw(dt);
  }
  private fire(dt: number) {
    if ((this.cool -= dt) > 0) return;
    this.cool = FALCON.every;
    for (const { x, vx } of volley(this.power)) if (this.mine.length < MINE) this.mine.push({ x: this.x + x, z: this.z - 0.7, vx, vz: -17 });
    this.host.fx?.("laser", 0.55);
  }
  /** Oleadas, nave nodriza, respiro y sector siguiente. */
  private advance(dt: number) {
    if (this.breather > 0) { if ((this.breather -= dt) <= 0) { this.sector++; this.clock = 0; this.wave = 1; this.note(`Sector ${this.sector}: ${LANDS[(this.sector - 1) % 3]}`, true, 2.2); this.host.bell(); } return; }
    if (this.boss) return;
    this.clock += dt;
    if (this.clock > 5) this.hint = null;
    if (this.clock < FALCON.sector) { if ((this.wave -= dt) <= 0) { this.launch(); this.wave = waveGap(this.sector); } return; }
    if (this.enemies.length) return;
    const hp = bossHp(this.sector);
    this.boss = { x: 0, z: -13, hp, full: hp, age: 0, wait: 2.4, turn: 0, hit: 0 };
    this.host.fx?.("alarm", 1);
    this.note("¡Nave nodriza a la vista!", false, 2.2);
  }

  private shootAt(x: number, z: number, speed: number, turn = 0) {
    const a = Math.atan2(this.x - x, this.z - z) + turn;
    this.shot(x, z, a, speed);
  }
  private shot(x: number, z: number, a: number, speed: number) { if (this.theirs.length < THEIRS) this.theirs.push({ x, z, vx: Math.sin(a) * speed, vz: Math.cos(a) * speed }); }

  private moveEnemy(e: Enemy, dt: number) {
    e.age += dt; e.wait -= dt; e.hit = Math.max(0, e.hit - dt);
    const speed = 4.2 + this.sector * 0.35;
    if (e.path === "sway") { e.z += e.vz * dt; e.x = clamp(e.x + Math.cos(e.age * 1.9 + e.phase) * 2.4 * dt, -this.wide, this.wide); if (e.wait <= 0 && e.z > -7 && e.z < 1) { e.wait = 99; if (Math.random() < 0.3 + this.sector * 0.08) this.shootAt(e.x, e.z, speed); } }
    else if (e.path === "dive") {
      if (e.z < -6.5) { e.z += 5 * dt; e.vx = 0; }
      else { if (!e.vx) { const a = Math.atan2(this.x - e.x, this.z - e.z); e.vx = Math.sin(a) * 8 || 0.001; e.vz = Math.max(4, Math.cos(a) * 8); } e.x += e.vx * dt; e.z += e.vz * dt; }
    } else if (e.path === "hold") {
      if (e.age > 9) e.z += 4 * dt; else e.z += (-4.6 + Math.sin(e.age * 1.4) * 0.5 - e.z) * Math.min(1, dt * 1.6);
      if (e.wait <= 0 && e.z > -7 && !this.over) { e.wait = 1.7; for (const t of [-0.16, 0, 0.16]) this.shootAt(e.x, e.z, speed, t); }
    } else { e.z += e.vz * dt; if (e.wait <= 0 && e.z > -8 && e.z < 3 && !this.over) { e.wait = 2.1; for (let i = -3; i <= 3; i++) this.shot(e.x, e.z + 0.8, i * 0.27, speed * 0.85); } }
    e.mesh.position.set(e.x, 0, e.z);
    e.mesh.rotation.set(0, e.path === "dive" && e.vx ? Math.atan2(e.vx, e.vz) : e.kind === "spy" ? e.age : 0, e.path === "sway" ? Math.cos(e.age * 1.9 + e.phase) * -0.3 : 0);
    e.mesh.scale.setScalar(e.hit > 0 ? 1.16 : 1);
    if (Math.hypot(e.x - this.x, e.z - this.z) < FOES[e.kind].r + FALCON.radius && this.hurt()) this.wound(e, 6);
    if (e.z > 10) this.remove(e);
  }
  private remove(e: Enemy) { const i = this.enemies.indexOf(e); if (i >= 0) { this.enemies.splice(i, 1); this.stow(e.kind, e.mesh); } }
  private wound(e: Enemy, damage: number) {
    e.hp -= damage; e.hit = 0.08;
    if (e.hp > 0) return;
    this.remove(e);
    this.downed++;
    this.score += FOES[e.kind].points;
    const big = e.kind === "crusher" || e.kind === "spy";
    this.burst(e.x, 0.3, e.z, ["#ffd84d", "#ff8a3d", "#5b5278", "#fff6e4"], big ? 20 : 9, big ? 5 : 3.4, big ? 0.2 : 0.13, 2);
    this.host.fx?.("blast", big ? 1 : 0.5);
    if (big) this.jolt = Math.max(this.jolt, 0.2);
    if (big || Math.random() < 0.13) this.gift(e.x, e.z, "feather");
  }
  private gift(x: number, z: number, kind: Gift["kind"]) { this.gifts.push({ kind, mesh: this.take(kind), x: clamp(x, -this.wide, this.wide), z }); }
  private moveGifts(dt: number) {
    this.gifts = this.gifts.filter((f) => {
      // Cerca, vuelan solas hacia Felipito.
      const d = Math.hypot(this.x - f.x, this.z - f.z);
      f.z += 2.3 * dt;
      if (d < 2.2 && !this.over) { f.x += (this.x - f.x) * dt * 6; f.z += (this.z - f.z) * dt * 6; }
      f.mesh.position.set(f.x, 0.1, f.z);
      f.mesh.rotation.y = Math.sin(this.time * 3) * 0.5;
      const got = d < 0.95 && !this.over;
      if (got) this.collect(f);
      if (got || f.z > 10) { this.stow(f.kind, f.mesh); return false; }
      return true;
    });
  }
  private collect(f: Gift) {
    this.burst(f.x, 0.3, f.z, ["#ffd24a", "#fff0b0"], 8, 2.4);
    this.host.sfx("pickup", 0.6);
    if (f.kind === "heart") { this.hearts = Math.min(FALCON.hearts + 1, this.hearts + 1); this.note("¡Una vida más!"); return; }
    this.plumes++;
    if (this.power < FALCON.power && this.plumes % 2 === 0) { this.power++; this.note(this.power === FALCON.power ? "¡Plumaje al máximo!" : "¡Más plumas!"); }
    if (this.plumes % FALCON.feathers === 0 && this.cries < FALCON.cries) { this.cries++; this.host.bell(); }
  }

  private moveBoss(boss: Boss, dt: number) {
    boss.age += dt; boss.hit = Math.max(0, boss.hit - dt);
    boss.z += (-4.7 - boss.z) * Math.min(1, dt * 1.4);
    boss.x = Math.sin(boss.age * 0.6) * (this.wide - 2.4);
    if (!this.over && (boss.wait -= dt) <= 0) {
      const angry = boss.hp < boss.full * 0.45;
      const speed = 3.9 + this.sector * 0.3;
      const mood = Math.floor(boss.age / 4.5) % 3;
      if (mood === 0) { boss.wait = angry ? 0.75 : 1.05; for (let i = -4; i <= 4; i++) this.shot(boss.x, boss.z + 1.4, i * 0.24 + (boss.turn % 2) * 0.12, speed); }
      else if (mood === 1) { boss.wait = angry ? 0.11 : 0.16; this.shot(boss.x, boss.z + 0.6, Math.sin(boss.turn * 0.34) * 1.15, speed); }
      else { boss.wait = angry ? 0.42 : 0.6; for (const s of [-1, 1]) this.shootAt(boss.x + s * 1.7, boss.z + 1.5, speed * 1.25); }
      boss.turn++;
    }
    if (Math.abs(boss.x - this.x) < 2.6 && Math.abs(boss.z - this.z) < 1.5) this.hurt();
    this.bossMesh.visible = true;
    this.bossMesh.position.set(boss.x, 0, boss.z);
    this.bossMesh.rotation.z = Math.cos(boss.age * 0.6) * -0.1;
    this.bossMesh.scale.setScalar(boss.hit > 0 ? 1.03 : 1);
    this.rotors.rotation.y = Math.sin(this.time * 40) * 0.06;
  }
  private woundBoss(damage: number) {
    const { boss } = this;
    if (!boss) return;
    boss.hp -= damage; boss.hit = 0.06;
    if (boss.hp > 0) return;
    this.boss = null;
    this.bossMesh.visible = false;
    this.theirs = [];
    this.downed++;
    this.score += 100;
    this.breather = 3;
    this.jolt = 0.7;
    for (let i = 0; i < 5; i++) this.burst(boss.x + rand(-2, 2), 0.4, boss.z + rand(-1, 1), ["#ffd84d", "#ff8a3d", "#5b5278", "#fff6e4"], 14, 6, 0.24, 2);
    this.host.fx?.("boom", 1); this.host.buzz([60, 40, 120]);
    this.note(`¡Sector ${this.sector} limpio!`, true, 2.4);
    this.gift(boss.x, boss.z, "heart"); this.gift(boss.x + 1, boss.z, "feather"); this.gift(boss.x - 1, boss.z, "feather");
  }

  private moveShots(dt: number) {
    const { boss } = this;
    this.mine = this.mine.filter((s) => {
      s.x += s.vx * dt; s.z += s.vz * dt;
      if (boss && this.boss && boss.z > -8 && ((s.x - boss.x) / 2.9) ** 2 + ((s.z - boss.z) / 1.35) ** 2 < 1) { this.woundBoss(1); return false; }
      const e = this.enemies.find((o) => o.z > -8.6 && Math.hypot(o.x - s.x, o.z - s.z) < FOES[o.kind].r + 0.16);
      if (e) { this.wound(e, 1); return false; }
      return s.z > -9.5;
    });
    this.theirs = this.theirs.filter((s) => {
      s.x += s.vx * dt; s.z += s.vz * dt;
      if (Math.hypot(s.x - this.x, s.z - this.z) < 0.17 + FALCON.radius && this.hurt()) return false;
      return s.z < 9.5 && s.z > -12 && Math.abs(s.x) < this.wide + 5;
    });
  }
  /** Devuelve true si de verdad le ha dado. */
  private hurt(): boolean {
    if (this.over || this.safe > 0 || this.roll > 0) return false;
    this.hearts--;
    this.safe = 1.8;
    this.jolt = 0.5;
    this.power = Math.max(1, this.power - 1);
    this.host.fx?.("blast", 0.9); this.host.buzz([40, 40, 80]);
    this.burst(this.x, 0.3, this.z, ["#5d6c80", "#fbefd9", "#ff8a3d"], 14, 3.4, 0.13, 2);
    if (this.hearts > 0) { this.note(this.hearts === 1 ? "¡Última vida!" : "¡Ay! Con cuidado.", false); return true; }
    const total = this.score + (this.sector - 1) * 50;
    const record = this.host.keep(this.id, total);
    this.finish(`${total} puntos: sector ${this.sector} y ${this.downed} máquinas fuera.${record && total ? " ¡Récord del Forestal!" : ""}`, total >= 200);
    this.tell(this.host.heroName, this.sector > 1 ? "¡El bosque te debe una, Felipito!" : "Descansa las alas. Volveremos.");
    return true;
  }

  private draw(dt: number) {
    const { holder, falcon, camera } = this;
    const theme = (this.sector - 1 + (this.breather > 0 && this.breather < 1.5 ? 1 : 0)) % 3;
    const speed = 7;
    for (const tile of this.tiles) {
      tile.z += speed * dt;
      // La losa que sale por abajo vuelve por arriba con el paisaje de ahora.
      if (tile.z > TILE * 0.9) { tile.z -= TILE * 2; tile.lands.forEach((g, i) => { g.visible = i === theme; }); }
      for (const g of tile.lands) g.position.z = tile.z;
    }
    const sky = this.scene.background as THREE.Color;
    sky.lerp(this.tint.set(SKY[theme]), Math.min(1, dt * 0.8));
    (this.scene.fog as THREE.Fog).color.copy(sky);
    for (const cloud of this.clouds) { cloud.position.z += speed * 1.5 * dt; if (cloud.position.z > 13) cloud.position.set(Math.sign(cloud.position.x) * rand(10, 17), -3.4, -19); }
    holder.position.set(this.x, 0, this.z);
    const spin = this.roll > 0 ? (1 - this.roll / FALCON.rollTime) * Math.PI * 2 * -this.side : 0;
    holder.rotation.set(0, clamp(-this.vx * 0.03, -0.35, 0.35), clamp(-this.vx * 0.035, -0.32, 0.32) + spin);
    falcon.pose(Math.sin(this.time * 9) * 0.22 - 0.02, this.roll > 0 ? 0.8 : 0.12);
    holder.visible = this.over || this.safe <= 0 || Math.floor(this.time * 14) % 2 === 0;
    this.shade.position.set(this.x + 1.2, -6.4, this.z + 1);
    this.ring.visible = this.screech > 0;
    if (this.screech > 0) { const k = 1 - this.screech / 0.8; this.ring.position.set(this.x, 0.3, this.z); this.ring.scale.setScalar(0.6 + k * CRY.reach); (this.ring.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.95; }
    const lay = (mesh: THREE.InstancedMesh, list: Shot[], pulse: number) => { list.forEach((s, i) => { this.matrix.makeScale(pulse, pulse, pulse).setPosition(s.x, 0.05, s.z); mesh.setMatrixAt(i, this.matrix); }); mesh.count = list.length; mesh.instanceMatrix.needsUpdate = true; };
    lay(this.mineMesh, this.mine, 1);
    lay(this.theirMesh, this.theirs, 1 + Math.sin(this.time * 18) * 0.14);
    const j = this.jolt * 0.4;
    camera.position.set(this.x * 0.12 + rand(-j, j), 17, 3.4 + rand(-j, j));
    camera.lookAt(this.x * 0.12, 0, 0.1);
  }
  protected meter() { return this.boss ? { value: Math.max(0, this.boss.hp / this.boss.full), from: 0, to: 0, label: "Nave nodriza" } : null; }
  hud(): ActivityHud {
    const hud = super.hud();
    return this.over ? hud : { ...hud, view: "world", pad: [
      { id: "cry", icon: "cry", label: "Grito", at: "e", count: this.cries, key: "␣" },
      { id: "roll", icon: "roll", label: "Voltereta", at: "s", rest: this.rollRest / FALCON.rollRest, key: "⇧" },
    ] };
  }
  protected stats() {
    return [{ label: "Vidas", value: "♥".repeat(Math.max(0, this.hearts)) || "0" }, { label: "Sector", value: String(this.sector) }, { label: "Puntos", value: String(this.score) }];
  }
  dispose() { this.mineMesh.dispose(); this.theirMesh.dispose(); super.dispose(); }
}
