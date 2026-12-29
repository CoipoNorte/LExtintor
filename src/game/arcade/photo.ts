import * as THREE from "three";
import type { Builder } from "../render/builder";
import { BIRD_KINDS, PHOTO_SCENE, type BirdHome, type BirdKind, type Zone } from "../dialogue/fieldLines";
import { sculptBird, type BirdRig } from "./chileBirds";
import { Arcade, clamp, pick, PETALS, plantTree, rand, type ArcadeHost } from "./stage";

/** Foto de un ave: hay que centrarla en el visor y disparar cuando se posa. */
export const LENS = { /** Desvío máximo del centro, en radianes. */ reach: 0.085, yaw: 0.62, up: 0.34, down: -0.24, /** Medio lado de la foto, en radianes. */ half: 0.17 };
export const inFrame = (yaw: number, pitch: number, bird: { yaw: number; pitch: number }) => Math.hypot(yaw - bird.yaw, pitch - bird.pitch) < LENS.reach;
type Spot = [x: number, y: number, z: number];
/** Cada especie posa donde vive: nada de cóndores en una ramita. */
const PERCHES: Record<BirdHome, Spot[]> = {
  branch: [[-3.1, 2.9, -8], [-1.1, 1.35, -7], [1, 3.3, -8.4], [2.9, 2, -7.4], [0.1, 0.75, -6.2], [3.9, 3.6, -9]],
  trunk: [[-3.2, 1.5, -7.4], [-3.2, 2.9, -7.4], [-0.3, 2.1, -8], [-0.3, 3.4, -8], [2.7, 1.3, -7.2], [2.7, 2.7, -7.2]],
  ground: [[-3, 0.34, -7.8], [-1.2, 0.06, -6.6], [0.6, 0.5, -8.4], [2.3, 0.06, -6.9], [3.6, 0.42, -8.8], [-0.2, 0.06, -9.2]],
  water: [[-3.1, 0, -8.2], [-1.3, 0, -7], [0.7, 0, -8.6], [2.4, 0, -7.3], [3.7, 0, -9], [-0.3, 0, -9.8]],
};
const TRUNK = 0.3;
const LAND: Record<Zone, { sky: string; floor: string; hills: [string, string]; snow: string }> = {
  norte: { sky: "#cfe4ee", floor: "#cdb48a", hills: ["#a98468", "#8f6f5e"], snow: "#f6f1ea" },
  centro: { sky: "#cfe3d2", floor: "#9dbb66", hills: ["#8fa3a0", "#7f9a7a"], snow: "#fbf9f4" },
  sur: { sky: "#cddfe2", floor: "#7f9f5c", hills: ["#7d9a9c", "#5f8468"], snow: "#ffffff" },
};

/** El cóndor, en lo alto: sin árboles y con la nieve cerca. */
const PEAKS = { sky: "#bcd8ea", floor: "#a39c88", hills: ["#8b8f96", "#6f747d"] as [string, string], snow: "#ffffff" };
const landOf = ({ name, zone }: BirdKind) => (name === "Cóndor" ? PEAKS : LAND[zone]);

function scenery(b: Builder, g: THREE.Group, kind: BirdKind) {
  const { zone, home } = kind;
  const land = landOf(kind);
  const bare = zone === "norte" || land === PEAKS;
  b.box(g, 0, -0.5, -14, 90, 1, 50, land.floor);
  // Cordillera nevada al fondo; en el norte, conos de volcán.
  for (let i = 0; i < 9; i++) {
    const [x, h, z] = [-22 + i * 5.5, 5 + (i * 37 % 5) * 1.1, -25 - (i % 3) * 3];
    b.taper(g, x, h / 2 - 0.4, z, h * (zone === "norte" ? 1.25 : 0.95), h * 0.12, h, land.hills[i % 2], zone === "norte" ? 16 : 6);
    b.taper(g, x, h * 0.86 - 0.4, z, h * (zone === "norte" ? 0.38 : 0.28) , h * 0.1, h * 0.3, land.snow, zone === "norte" ? 16 : 6);
  }
  if (bare) for (let i = 0; i < 26; i++) {
    // Paja brava y piedras del altiplano.
    const [x, z] = [rand(-9, 9), rand(-15, -9.8)];
    if (i % 4) for (let k = 0; k < 6; k++) b.taper(g, x + Math.cos(k) * 0.12, 0.24, z + Math.sin(k) * 0.12, 0.03, 0.004, 0.55, k % 2 ? "#c9a94e" : "#ddc06a", 5).rotation.set(Math.sin(k) * 0.35, 0, -Math.cos(k) * 0.35);
    else b.sphere(g, x, 0.1, z, rand(0.2, 0.45), "#9c8672", 0.6);
  }
  else for (let i = 0; i < 20; i++) plantTree(b, g, -15 + i * 1.6, 0, -13 - (i % 4) * 1.7, 1.5 + (i % 5) * 0.25, zone === "sur" && i % 2 ? 3 : i);
  if (home === "water") {
    b.box(g, 0, 0.005, -9, 16, 0.02, 7.4, zone === "norte" ? "#a9cfd6" : "#7fb4c4");
    for (let i = 0; i < 14; i++) b.box(g, rand(-7, 7), 0.018, rand(-12, -6), rand(0.4, 1.3), 0.006, 0.03, "#dff0f2");
    if (zone === "norte") for (let i = 0; i < 9; i++) b.sphere(g, -7.6 + i * 1.9, 0, -12.5 - (i % 2) * 0.4, 0.8, "#f7f3ea", 0.12);
    else for (let i = 0; i < 40; i++) { const x = rand(-8, 8); const h = rand(0.7, 1.3); const z = -12.3 - rand(0, 0.8); b.cylinder(g, x, h / 2, z, 0.02, h, "#7d9a4a"); if (i % 2) b.cylinder(g, x, h, z, 0.05, 0.24, "#7a5030"); }
  }
  for (const [x, y, z] of PERCHES[home]) {
    if (home === "ground") {
      if (y < 0.1) continue;
      // Piedra ancha y plana donde pararse.
      b.sphere(g, x, y * 0.42, z, 0.85, zone === "norte" ? "#a08a76" : "#9a9c94", y * 0.68);
      b.sphere(g, x + 0.7, 0.05, z + 0.35, 0.3, "#8b8d86", 0.6);
    } else if (home === "trunk") {
      if (y < 2) { b.taper(g, x + TRUNK, 3.2, z, TRUNK * 1.12, TRUNK * 0.9, 7, "#6d4d36", 14); for (let k = 0; k < 16; k++) b.box(g, x + TRUNK + Math.sin(k * 1.9) * TRUNK * 0.9, 0.5 + k * 0.36, z + Math.abs(Math.cos(k * 1.9)) * TRUNK * 0.98, 0.05, 0.3, 0.04, k % 2 ? "#5b3e2b" : "#80604a"); b.sphere(g, x + TRUNK, 0.1, z, 0.6, "#6f8f4c", 0.4); }
      else if (x === -0.3 && y < 3) b.taper(g, x + TRUNK, 3.2, z, TRUNK * 1.12, TRUNK * 0.9, 7, "#75543c", 14);
    } else if (home === "branch") {
      if (y < 1) { b.cylinder(g, x, y / 2, z, 0.34, y, "#8a6240"); b.cylinder(g, x, y, z, 0.31, 0.03, "#dcb580"); continue; }
      // Cada rama sale de su propio tronco.
      const side = x < 0 ? -1 : 1;
      b.taper(g, x + side * 1.15, 3, z - 0.35, 0.22, 0.14, 6, "#7a5638", 9);
      const branch = b.taper(g, x + side * 0.3, y - 0.07, z - 0.1, 0.075, 0.035, 1.9, "#8a6240", 7); branch.rotation.z = side * (Math.PI / 2 - 0.1);
      for (let k = 0; k < 4; k++) b.sphere(g, x + side * (1.1 + Math.cos(k * 1.6) * 0.6), 5.7 + (k % 2) * 0.4, z - 0.7, 0.95, k % 2 ? "#7fa857" : "#6f9a4c", 0.86);
      b.sphere(g, x - side * 0.62, y + 0.1, z - 0.1, 0.13, "#8bb060", 0.6);
    }
  }
  if (!bare && home !== "water") for (let i = 0; i < 40; i++) { const x = rand(-7, 7); const z = rand(-11, -4.6); const h = rand(0.12, 0.34); b.cylinder(g, x, h / 2, z, 0.015, h, "#5f8f3f"); b.sphere(g, x, h, z, 0.05, PETALS[i % 6], 0.6); }
}

export class BirdPhoto extends Arcade {
  readonly id = "photo" as const;
  private bird: BirdRig;
  private readonly species;
  private readonly spots: Spot[];
  private readonly big: number;
  private readonly middle = new THREE.Vector3();
  private yaw = 0.3;
  private pitch = 0;
  private at = 1;
  private to = 1;
  private hop = 1;
  private rest = 2.4;
  private glare = 0;
  private shots = 0;
  private travel = 0;
  private queued = false;
  private white: THREE.MeshBasicMaterial;
  private marks: THREE.Mesh[] = [];
  private line: THREE.MeshBasicMaterial;

  constructor(host: ArcadeHost) {
    const kind = BIRD_KINDS[host.subject ?? 0];
    super(host, landOf(kind).sky, [16, 52]);
    this.frame = { v: 30, h: 27 };
    this.species = kind;
    this.spots = PERCHES[kind.home];
    const { builder: b } = host;
    this.bake((g) => scenery(b, g, kind));
    this.bird = this.keep(sculptBird(kind.name));
    // Las proporciones son las reales; solo se ajusta la distancia para que llene la foto.
    const size = this.bird.box.getSize(new THREE.Vector3());
    this.big = (kind.home === "branch" || kind.home === "trunk" ? 1.45 : 1.65) / Math.max(size.x, size.y);
    this.bird.box.getCenter(this.middle);
    this.bird.root.scale.setScalar(this.big);
    this.scene.add(this.bird.root, this.camera);
    // Esquinas del visor, pegadas a la cámara: lo de dentro es lo que sale en la foto.
    const line = this.line = this.keep(new THREE.MeshBasicMaterial({ color: "#fffdf4", depthTest: false, transparent: true, opacity: 0.92 }));
    const bar = this.keep(new THREE.PlaneGeometry(1, 1));
    const edge = Math.tan(LENS.half);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const [w, h] of [[0.045, 0.006], [0.006, 0.045]]) {
      const m = new THREE.Mesh(bar, line); m.scale.set(w, h, 1); m.renderOrder = 20;
      m.position.set(sx * (edge - (w > h ? w / 2 : 0)), sy * (edge - (h > w ? h / 2 : 0)), -1); this.camera.add(m); this.marks.push(m);
    }
    this.white = this.keep(new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthTest: false }));
    const veil = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(6, 6)), this.white); veil.position.z = -1; veil.renderOrder = 21; this.camera.add(veil); this.marks.push(veil);
    this.hint = "Arrastra hasta que el marco se ponga verde y toca.";
    this.say(pick(PHOTO_SCENE), true);
  }

  private get gaze() {
    this.bird.root.updateMatrixWorld();
    const p = this.bird.root.localToWorld(this.middle.clone());
    const dx = p.x - this.camera.position.x;
    const dz = this.camera.position.z - p.z;
    return { yaw: Math.atan2(-dx, dz), pitch: Math.atan2(p.y - this.camera.position.y, Math.hypot(dx, dz)) };
  }
  get settled() { return this.hop >= 1; }
  /** Botón: disparar; con la foto hecha, no hay otra partida. */
  tap() { if (!this.over) this.queued = true; }
  hud() { const hud = super.hud(); return this.over ? { ...hud, action: null, leave: "Guardar la foto" } : hud; }
  protected action() { return "Hacer la foto"; }

  protected play(dt: number) {
    const { input } = this;
    this.camera.position.set(Math.sin(this.time * 0.8) * 0.02, 1.45 + Math.sin(this.time * 1.4) * 0.012, 0);
    if (!this.over) {
      this.yaw = clamp(this.yaw - input.drag.x * 0.5 - input.move.x * dt * 0.42, -LENS.yaw, LENS.yaw);
      this.pitch = clamp(this.pitch - input.drag.y * 0.5 + input.move.y * dt * 0.34, LENS.down, LENS.up);
      if (input.pressed) this.travel = 0;
      this.travel += Math.hypot(input.drag.x, input.drag.y);
      if (input.released && this.travel < 0.025 || this.queued) this.shoot();
    }
    this.queued = false;
    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
    this.moveBird(dt);
    // Verde: si disparas ahora, sale.
    this.line.color.set(!this.over && this.settled && inFrame(this.yaw, this.pitch, this.gaze) ? "#7fe08a" : "#fffdf4");
    this.glare = Math.max(0, this.glare - dt * 2.6);
    this.white.opacity = this.glare * 0.9;
  }

  private moveBird(dt: number) {
    const { root, flap, stand } = this.bird;
    const { home, name } = this.species;
    const { spots, big } = this;
    // Suris y chucaos van a pie; los cisnes, nadando.
    const swims = name === "Cisne de cuello negro";
    const walks = name === "Suri" || name === "Chucao" || home === "water";
    if (this.hop < 1) this.hop = Math.min(1, this.hop + dt / (walks ? 1.5 : 0.75));
    else if (!this.over && (this.rest -= dt) <= 0) {
      this.at = this.to;
      while (this.to === this.at) this.to = Math.floor(Math.random() * spots.length);
      this.hop = 0;
      this.rest = rand(2.1, 3.6);
      if (!walks) this.host.nature("flutter", 0.4);
    }
    const [a, b] = [spots[this.at], spots[this.to]];
    const k = this.hop * this.hop * (3 - 2 * this.hop);
    const moving = this.hop < 1;
    const flying = moving && !walks;
    const breath = moving ? 0 : Math.abs(Math.sin(this.time * 2.2)) * 0.012;
    const x = a[0] + (b[0] - a[0]) * k;
    const z = a[2] + (b[2] - a[2]) * k;
    let y = a[1] + (b[1] - a[1]) * k + breath;
    if (flying) y += Math.sin(k * Math.PI) * (home === "ground" ? 0.9 : 0.5);
    else if (moving && !swims) y += Math.abs(Math.sin(this.time * 13)) * 0.05;
    if (home === "trunk" && !flying) {
      // Cuelga del costado del tronco, de perfil a la cámara.
      const knock = Math.sin(this.time * 1.1) > 0.35 ? Math.max(0, Math.sin(this.time * 24)) * 0.09 : 0;
      root.position.set(x - stand * big - 0.02, y, z + 0.06);
      root.rotation.set(0, 0.28, 1.36 - knock, "YXZ");
      flap(null);
      return;
    }
    // En el agua, el cisne flota con las patas hundidas; el flamenco la pisa.
    root.position.set(x, y + (swims ? 0.07 * big + Math.sin(this.time * 1.7) * 0.012 : stand * big), z);
    const peck = !moving && home !== "branch" ? Math.max(0, Math.sin(this.time * 0.9) - 0.75) * 0.5 : 0;
    // Mira hacia +x: posada, tres cuartos hacia la cámara.
    root.rotation.set(0, moving ? Math.atan2(-(b[2] - a[2]), b[0] - a[0]) : -0.72 + Math.sin(this.time * 0.9) * 0.3, flying ? 0.12 : -peck, "YXZ");
    // Las planeadoras apenas aletean.
    flap(flying ? Math.sin(this.time * (name === "Cóndor" ? 9 : name === "Picaflor gigante" ? 60 : this.species.cm > 40 ? 17 : 34)) * (name === "Cóndor" ? 0.4 : 0.85) : null);
    if (!moving && Math.random() < dt * 0.25) this.host.nature("chirp", 0.35);
  }

  private shoot() {
    if (this.glare > 0.3) return;
    this.shots++;
    this.host.sfx("click", 0.9);
    this.host.buzz(14);
    const good = inFrame(this.yaw, this.pitch, this.gaze) && this.settled;
    if (good) {
      // La copia se saca sin visor ni destello.
      for (const m of this.marks) m.visible = false;
      this.host.shot?.(this.scene, this.camera, Math.tan(LENS.half) / Math.tan((this.camera.fov * Math.PI) / 360), BIRD_KINDS.indexOf(this.species));
      for (const m of this.marks) m.visible = true;
    }
    // Con la copia en la mano el juego se detiene: el destello no debe quedarse detrás.
    this.glare = good ? 0.3 : 1;
    if (!inFrame(this.yaw, this.pitch, this.gaze)) { this.note(pick(["Una rama preciosa.", "Un cielo muy bien enfocado.", "Casi: solo salió la cola."]), false, 1.4); return; }
    if (!this.settled) { this.note("Salió movida. Espera a que se pose.", false, 1.5); return; }
    this.hint = null;
    this.host.reward?.("photo", 1);
    this.finish(`${this.species.name}. ¡Foto para el álbum!`, true);
    this.say(this.species.fact, true);
    this.burst(this.bird.root.position.x, this.bird.root.position.y, this.bird.root.position.z, PETALS, 14, 1.3, 0.05, 2);
  }
  protected stats() { const { name, cm } = this.species; return [{ label: "Ave", value: name }, { label: "Mide", value: `${cm} cm` }, { label: "Disparos", value: String(this.shots) }]; }
}
