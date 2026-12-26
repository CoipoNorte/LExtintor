import * as THREE from "three";
import type { Builder } from "../builder";
import { Arcade, clamp, pick, rand, type ArcadeHost } from "./stage";

/**
 * Felipito sobre Chicureo: vuela siempre hacia delante y no dispara. Se
 * esquiva; si algo no se puede esquivar, voltereta (invulnerable un momento) o
 * grito, que limpia un cono por delante y se recarga con plumas doradas.
 */
export const FALCON = { wide: 4.2, low: -1.9, high: 2.7, radius: 0.42, hearts: 3, rollTime: 0.62, rollRest: 1.7, cries: 3, feathers: 4 };
export const CRY = { reach: 26, start: 1.3, spread: 0.24 };
/** ¿Está dentro del cono del grito? `ahead` son metros por delante del pico. */
export const inCry = (dx: number, dy: number, ahead: number) => ahead > -0.5 && ahead < CRY.reach && Math.hypot(dx, dy) < CRY.start + Math.max(0, ahead) * CRY.spread;
export const falconSpeed = (metres: number) => Math.min(27, 13 + metres * 0.0085);
/** Segundos entre tandas. */
export const waveGap = (metres: number) => Math.max(0.95, 2.1 - metres * 0.0008);
export type Wave = "aimed" | "fan" | "row" | "wall" | "spin" | "storm";
/** Las tandas difíciles aparecen poco a poco. */
export const wavesAt = (metres: number): Wave[] => ["aimed", "row", ...(metres > 120 ? ["fan" as const] : []), ...(metres > 260 ? ["spin" as const, "storm" as const] : []), ...(metres > 420 ? ["wall" as const] : [])];

type Kind = "cone" | "balloon" | "kite" | "cloud" | "feather";
interface Flyer { kind: Kind; mesh: THREE.Group; x: number; y: number; z: number; vx: number; vy: number; fast: number; r: number; spin: number; orbit?: { x: number; y: number; r: number; a: number; w: number } }
const NEAR = 6;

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
  private falcon: ReturnType<typeof buildFalcon>;
  private holder = new THREE.Group();
  private x = 0;
  private y = 0.4;
  private vx = 0;
  private vy = 0;
  private metres = 0;
  private hearts = FALCON.hearts;
  private cries = 2;
  private plumes = 0;
  private roll = 0;
  private rollRest = 0;
  private side = 1;
  private safe = 1.5;
  private screech = 0;
  private wantCry = false;
  private broken = 0;
  private dodged = 0;
  private wave = 2.4;
  private feather = 4;
  private shake = 0;
  private told = 0;
  private flyers: Flyer[] = [];
  private pool: Record<Kind, THREE.Group[]> = { cone: [], balloon: [], kite: [], cloud: [], feather: [] };
  private molds: Record<Kind, THREE.Group>;
  private land: THREE.Group[] = [];
  private rings: THREE.Mesh[] = [];
  private streaks: THREE.Mesh[] = [];
  private reticle: THREE.Mesh;

  constructor(host: ArcadeHost) {
    super(host, "#f3d9b8", [40, 128]);
    this.frame = { v: 52, h: 46 };
    const { builder: b } = host;
    // La cordillera al fondo no se mueve: está lejísimos.
    this.bake((g) => {
      for (let i = 0; i < 13; i++) { const [x, h] = [-66 + i * 11, 20 + ((i * 7) % 5) * 4]; b.taper(g, x, h / 2 - 9, -112, 13, 0.6, h, i % 2 ? "#a08a9a" : "#93809a", 7); b.taper(g, x, h - 9 - h * 0.13, -111.6, 13 * 0.27, 0.6, h * 0.26, "#fff8f0", 7); }
      for (let i = 0; i < 11; i++) b.sphere(g, -60 + i * 12, -8, -96, 9 + (i % 3) * 2, i % 2 ? "#b59a78" : "#a89470", 0.72);
      b.sphere(g, 22, 19, -118, 4.6, "#fff1c4");
    });
    const mount = this.scene.children[this.scene.children.length - 1];
    mount.traverse((o) => { if (o instanceof THREE.Mesh) (o.material as THREE.MeshLambertMaterial).fog = false; });
    // Valle de Chicureo: laderas doradas, espinos, quiscos, parrones y casitas.
    for (let k = 0; k < 2; k++) this.land.push(this.bake((g) => {
      b.box(g, 0, -7.2, -40, 90, 1, 80.2, "#c2a866");
      b.box(g, 0, -6.68, -40, 5, 0.06, 80.2, "#7fb0bd"); for (const s of [-1, 1]) b.box(g, s * 3, -6.69, -40, 1.3, 0.05, 80.2, "#dcc48c");
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { b.sphere(g, s * (21 + (i % 3) * 3), -8.4, -4 - i * 9, 8 + (i % 2) * 2.4, ["#b59c5c", "#a99258", "#bda766"][i % 3], 0.75); }
      for (let i = 0; i < 46; i++) {
        const s = i % 2 ? 1 : -1; const [x, z] = [s * rand(5, 17), -rand(0, 80)];
        if (i % 5 === 0) { const h = rand(1.4, 2.6); b.lathe(g, x, -6.7, z, [[0.24, 0], [0.28, h * 0.5], [0.24, h * 0.92], [0, h]], "#6f8f58", 12); for (const t of [-1, 1]) { b.tube(g, [[x, -6.7 + h * 0.4, z], [x + t * 0.5, -6.7 + h * 0.45, z], [x + t * 0.55, -6.7 + h * 0.8, z]], 0.15, "#7d9c62"); } b.sphere(g, x, -6.66 + h, z, 0.13, "#f4a6b8"); }
        else { b.taper(g, x, -6.2, z, 0.16, 0.1, 1.1, "#6e5238", 8); for (let n = 0; n < 3; n++) b.sphere(g, x + (n - 1) * 0.65, -5.35 + (n % 2) * 0.3, z + (n % 2) * 0.3, 0.72, ["#8a9a4e", "#9dab58", "#7c8c48"][n], 0.6); if (i % 3 === 0) for (let n = 0; n < 5; n++) b.sphere(g, x + rand(-0.9, 0.9), -4.95, z + rand(-0.4, 0.5), 0.12, "#f7cf45"); }
      }
      for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) { b.box(g, -15 + i * 0.9, -6.3, -14 - r * 1.8 - k * 26, 0.05, 0.8, 0.05, "#7a5638"); b.sphere(g, -15 + i * 0.9, -5.95, -14 - r * 1.8 - k * 26, 0.42, i % 2 ? "#7fa04e" : "#6f9246", 0.6); }
      for (const [x, z, c] of [[11, -20, "#fff3e0"], [14.5, -31, "#f2d2b0"], [-12, -62, "#fff3e0"]] as const) { b.soft(g, x, -6, z, 3.2, 1.6, 2.4, c, 0.08); const roof = b.taper(g, x, -4.75, z, 2.5, 0.5, 1, "#c0603f", 4); roof.rotation.y = Math.PI / 4; b.box(g, x, -6.2, z + 1.22, 0.6, 1, 0.05, "#7a4a30"); for (const s of [-1, 1]) b.box(g, x + s * 0.95, -5.9, z + 1.22, 0.5, 0.5, 0.05, "#8fc0d0"); }
    }));
    this.land[1].position.z = -80;
    this.molds = {
      cone: this.mold((g) => { b.sphere(g, 0, 0, 0, 0.3, "#8a5a38", 1.25); for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) { const a = i * 0.785 + r * 0.4; const w = [0.22, 0.31, 0.29, 0.17][r]; b.sphere(g, Math.cos(a) * w, -0.24 + r * 0.17, Math.sin(a) * w, 0.095, r % 2 ? "#a9744a" : "#97653f", 0.6); } b.sphere(g, 0, 0.4, 0, 0.08, "#6e452b"); }),
      balloon: this.mold((g) => { b.sphere(g, 0, 0.1, 0, 0.62, "#e2543f", 1.12); for (let i = 0; i < 4; i++) { const h = b.hoop(g, 0, 0.1, 0, 0.625, 0.045, "#fff3dc"); h.rotation.y = i * Math.PI / 4; h.scale.y *= 1.12; } b.taper(g, 0, -0.68, 0, 0.12, 0.2, 0.16, "#fff3dc", 12); b.soft(g, 0, -0.98, 0, 0.34, 0.26, 0.34, "#b07c4c", 0.05); for (const s of [-1, 1]) b.box(g, s * 0.13, -0.8, 0, 0.015, 0.25, 0.015, "#4a3729"); }),
      kite: this.mold((g) => { const body = b.box(g, 0, 0, 0, 0.92, 0.92, 0.05, "#3f7fb0"); body.rotation.z = Math.PI / 4; const half = b.box(g, 0, 0, 0.012, 0.64, 0.64, 0.05, "#fff6e4"); half.rotation.z = Math.PI / 4; b.sphere(g, 0, 0.02, 0.05, 0.15, "#e2543f").scale.z = 0.06; for (let i = 0; i < 5; i++) b.sphere(g, Math.sin(i) * 0.1, -0.75 - i * 0.2, 0, 0.07, i % 2 ? "#e2543f" : "#f7cf45", 0.7); }),
      cloud: this.mold((g) => { ([[0, 0, 0.8], [-0.75, -0.1, 0.6], [0.75, -0.08, 0.62], [-0.35, 0.35, 0.55], [0.38, 0.38, 0.58], [-1.2, -0.2, 0.36], [1.2, -0.2, 0.38]] as const).forEach(([x, y, r], i) => b.sphere(g, x, y, 0, r, i % 2 ? "#6c6a80" : "#7c7a90", 0.85)); for (const x of [-0.45, 0.4]) { const z1 = b.box(g, x, -0.8, 0.25, 0.12, 0.45, 0.06, "#ffd84a"); z1.rotation.z = 0.45; const z2 = b.box(g, x - 0.02, -1.12, 0.25, 0.1, 0.4, 0.06, "#ffd84a"); z2.rotation.z = -0.3; } for (const s of [-1, 1]) { b.sphere(g, s * 0.26, 0.05, 0.66, 0.09, "#1d1712"); const brow = b.box(g, s * 0.27, 0.22, 0.7, 0.26, 0.05, 0.05, "#35343f"); brow.rotation.z = s * 0.4; } }),
      feather: this.mold((g) => { const f = b.sphere(g, 0, 0.05, 0, 0.17, "#ffd24a", 2.4); f.scale.z *= 0.3; const v = b.sphere(g, 0.03, 0.1, 0.03, 0.09, "#fff0b0", 2.8); v.scale.z *= 0.3; b.cylinder(g, 0, -0.42, 0, 0.018, 0.3, "#b8842c"); b.hoop(g, 0, 0, 0, 0.52, 0.03, "#ffe9a0"); }),
    };
    this.falcon = buildFalcon(b);
    this.falcon.root.scale.setScalar(1.25);
    this.holder.add(this.falcon.root);
    this.scene.add(this.holder);
    for (let i = 0; i < 4; i++) { const ring = new THREE.Mesh(this.keep(new THREE.RingGeometry(0.93, 1, 48)), this.keep(new THREE.MeshBasicMaterial({ color: "#fff6d0", transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }))); this.scene.add(ring); this.rings.push(ring); }
    const line = this.keep(new THREE.BoxGeometry(0.02, 0.02, 2.4)); const pale = this.keep(new THREE.MeshBasicMaterial({ color: "#fffaf0", transparent: true, opacity: 0.35 }));
    for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(line, pale); m.position.set(rand(-8, 8), rand(-4, 5), rand(-60, 6)); this.scene.add(m); this.streaks.push(m); }
    this.reticle = new THREE.Mesh(this.keep(new THREE.RingGeometry(0.2, 0.25, 28)), this.keep(new THREE.MeshBasicMaterial({ color: "#fffaf0", transparent: true, opacity: 0.6, depthTest: false }))); this.scene.add(this.reticle);
    this.hint = "Arrastra para volar. Si no hay hueco: voltereta o grito.";
    this.tell(host.heroName, "¡Arriba, Felipito! Ojo con las piñas.");
  }
  private mold(build: (g: THREE.Group) => void) { const m = this.bake(build); this.scene.remove(m); return m; }

  private spawn(kind: Kind, x: number, y: number, z: number, extra: Partial<Flyer> = {}) {
    const mesh = this.pool[kind].pop() ?? this.molds[kind].clone();
    this.scene.add(mesh);
    mesh.visible = true;
    const f: Flyer = { kind, mesh, x, y, z, vx: 0, vy: 0, fast: 0, r: { cone: 0.36, balloon: 0.62, kite: 0.5, cloud: 1.15, feather: 0.85 }[kind], spin: rand(-4, 4), ...extra };
    this.flyers.push(f);
    return f;
  }
  private stow(f: Flyer) { this.scene.remove(f.mesh); this.pool[f.kind].push(f.mesh); }
  private launchWave() {
    const kind = pick(wavesAt(this.metres));
    const z = -78;
    const speed = falconSpeed(this.metres);
    const reach = (fast: number) => (-z) / (speed + fast);
    const { low, high, wide } = FALCON;
    if (kind === "aimed") {
      // Piñas que van adonde estás: hay que moverse.
      for (let i = 0; i < 2 + Math.floor(this.metres / 350); i++) { const fast = 9 + i * 1.5; const [x, y] = [rand(-7, 7), rand(-3, 4)]; const t = reach(fast); this.spawn("cone", x, y, z - i * 6, { fast, vx: (this.x - x) / t, vy: (this.y - y) / t }); }
    } else if (kind === "fan") {
      const [x, y] = [rand(-1.5, 1.5), rand(-0.6, 1.4)];
      const t = reach(6);
      for (let i = -3; i <= 3; i++) this.spawn("cone", x, y, z, { fast: 6, vx: i * 1.5 / t, vy: Math.abs(i) * 0.45 / t });
    } else if (kind === "row") {
      // Fila de globos con un hueco, tumbada o de pie.
      const flat = Math.random() < 0.6;
      const gap = Math.floor(rand(0, 5));
      for (let i = 0; i < 6; i++) if (i !== gap && i !== gap + 1) this.spawn(flat ? "balloon" : "kite", flat ? -wide + i * wide * 0.4 : rand(-1.4, 1.4) + this.x * 0.5, flat ? this.y + rand(-0.3, 0.3) : low + i * (high - low) / 5, z, { spin: 0 });
    } else if (kind === "spin") {
      const [cx, cy] = [rand(-1.6, 1.6), rand(-0.3, 1.1)];
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; this.spawn("kite", cx, cy, z, { orbit: { x: cx, y: cy, r: 2.1, a, w: 1.5 }, spin: 0 }); }
      this.spawn("feather", cx, cy, z, { spin: 2 });
    } else if (kind === "storm") for (let i = 0; i < 3; i++) this.spawn("cloud", rand(-wide, wide), rand(low, high), z - i * 9, { spin: 0, vx: rand(-0.7, 0.7) });
    else {
      // Muro sin huecos: solo se pasa con voltereta o grito.
      for (let i = 0; i < 8; i++) for (let k = 0; k < 5; k++) this.spawn("cone", -4.9 + i * 1.4 + (k % 2) * 0.5, low - 0.5 + k * 1.3, z, { spin: 1 });
      if (this.told < 2) { this.told++; this.note("¡Muro de piñas! Voltereta o grito.", false, 2.2); }
      this.host.nature("gust", 0.6);
    }
  }

  choose(id: string) { if (id === "scope" || id === "roll") this.dodge(); }
  /** El botón principal (o Espacio, o A) es el grito; tocar la pantalla solo vuela. */
  tap() { if (this.over) super.tap(); else this.wantCry = true; }
  private dodge() {
    if (this.over || this.rollRest > 0) return;
    this.roll = FALCON.rollTime;
    this.rollRest = FALCON.rollRest;
    this.side = Math.abs(this.vx) > 0.4 ? Math.sign(this.vx) : -this.side;
    this.host.nature("flutter", 0.9);
    this.host.buzz(14);
  }
  private cry() {
    if (this.cries <= 0) { this.host.sfx("thud", 0.35); this.note("Sin voz: recoge plumas doradas.", false, 1); return; }
    this.cries--;
    this.screech = 0.75;
    this.shake = 0.3;
    this.host.nature("chirp", 1); this.host.sfx("boom", 0.35); this.host.buzz([20, 30, 60]);
    let hit = 0;
    for (const f of [...this.flyers]) if (f.kind !== "feather" && inCry(f.x - this.x, f.y - this.y, -f.z)) { hit++; this.smash(f); }
    this.broken += hit;
    this.note(hit ? `¡KIIIAAA! ${hit} fuera` : "¡KIIIAAA!");
    this.host.speak("¡");
  }
  private smash(f: Flyer) {
    this.burst(f.x, f.y, f.z, { cone: ["#a9744a", "#6e452b"], balloon: ["#e2543f", "#fff3dc"], kite: ["#3f7fb0", "#f7cf45"], cloud: ["#8c8aa0", "#ffd84a"], feather: ["#ffd24a"] }[f.kind], 6, 4, 0.16, 3);
    this.flyers.splice(this.flyers.indexOf(f), 1);
    this.stow(f);
  }

  protected play(dt: number) {
    const { input } = this;
    if (this.wantCry || input.pressed && !input.at) { this.wantCry = false; if (!this.over) this.cry(); }
    const speed = this.over ? 9 : falconSpeed(this.metres);
    if (!this.over) {
      this.metres += speed * dt * 0.5;
      const [px, py] = [this.x, this.y];
      this.x = clamp(this.x + clamp(input.move.x, -1, 1) * 7.6 * dt + input.drag.x * 12, -FALCON.wide, FALCON.wide);
      this.y = clamp(this.y + clamp(input.move.y, -1, 1) * 6.2 * dt - input.drag.y * 9.5, FALCON.low, FALCON.high);
      if (this.roll > 0) this.x = clamp(this.x + this.side * 4.4 * dt, -FALCON.wide, FALCON.wide);
      const k = Math.min(1, dt * 11);
      this.vx += ((this.x - px) / Math.max(dt, 0.004) - this.vx) * k;
      this.vy += ((this.y - py) / Math.max(dt, 0.004) - this.vy) * k;
      if ((this.wave -= dt) <= 0) { this.launchWave(); this.wave = waveGap(this.metres); }
      if ((this.feather -= dt) <= 0) { this.spawn("feather", rand(-3.4, 3.4), rand(-1.3, 2.2), -70, { spin: 2 }); this.feather = rand(2.6, 4.4); }
    } else { this.vx *= 1 - dt * 2; this.vy = Math.sin(this.time * 2) * 0.4; }
    this.roll = Math.max(0, this.roll - dt); this.rollRest = Math.max(0, this.rollRest - dt);
    this.safe = Math.max(0, this.safe - dt); this.screech = Math.max(0, this.screech - dt); this.shake = Math.max(0, this.shake - dt);
    for (const f of [...this.flyers]) this.moveFlyer(f, speed, dt);
    this.draw(speed, dt);
  }
  private moveFlyer(f: Flyer, speed: number, dt: number) {
    const before = f.z;
    f.z += (speed + f.fast) * dt;
    if (f.orbit) { f.orbit.a += f.orbit.w * dt; f.x = f.orbit.x + Math.cos(f.orbit.a) * f.orbit.r; f.y = f.orbit.y + Math.sin(f.orbit.a) * f.orbit.r; } else { f.x += f.vx * dt; f.y += f.vy * dt; }
    f.mesh.position.set(f.x, f.y, f.z);
    if (f.kind === "feather") f.mesh.rotation.y += dt * 3; else if (f.kind === "cone") f.mesh.rotation.set(f.z * 0.12 * Math.sign(f.spin || 1), 0, f.spin); else if (!f.orbit) f.mesh.rotation.z = Math.sin(this.time * 2 + f.x) * 0.12;
    // Al cruzar el plano de Felipito se decide todo.
    if (before < 0 && f.z >= 0 && !this.over) {
      const gap = Math.hypot(f.x - this.x, (f.y - this.y) * 1.1);
      if (f.kind === "feather") { if (gap < f.r + FALCON.radius) { this.collect(f); return; } }
      else if (gap < f.r + FALCON.radius * 0.72) {
        if (this.roll > 0) { this.dodged++; this.note("¡Por los pelos!"); this.host.nature("gust", 0.5); }
        else if (this.safe <= 0) { this.smash(f); this.hurt(); return; }
      } else if (gap < f.r + FALCON.radius + 0.35) { this.dodged++; this.host.nature("gust", 0.35); }
    }
    if (f.z > NEAR + 4) { this.flyers.splice(this.flyers.indexOf(f), 1); this.stow(f); }
  }
  private collect(f: Flyer) {
    this.flyers.splice(this.flyers.indexOf(f), 1);
    this.stow(f);
    this.burst(this.x, this.y, 0, ["#ffd24a", "#fff0b0"], 8, 2);
    this.host.sfx("pickup", 0.6);
    if (++this.plumes % FALCON.feathers === 0 && this.cries < FALCON.cries) { this.cries++; this.note("¡Grito listo!"); this.host.bell(); }
  }
  private hurt() {
    this.hearts--;
    this.safe = 1.6;
    this.shake = 0.45;
    this.host.sfx("thud", 1); this.host.buzz([40, 40, 80]);
    this.burst(this.x, this.y, 0, ["#5d6c80", "#fbefd9"], 14, 3, 0.1, 2);
    if (this.hearts > 0) { this.note(this.hearts === 1 ? "¡Última pluma de la suerte!" : "¡Ay! Con cuidado.", false); return; }
    const total = Math.floor(this.metres) + this.broken * 2 + this.dodged * 3;
    const record = this.host.keep(this.id, total);
    this.finish(`${total} puntos: ${Math.floor(this.metres)} metros, ${this.dodged} esquivas y ${this.broken} derribos a gritos.${record ? " ¡Récord de Chicureo!" : " Felipito aterriza sin despeinarse."}`, total >= 200);
  }

  private draw(speed: number, dt: number) {
    const { holder, falcon, camera } = this;
    for (const tile of this.land) { tile.position.z += speed * dt; if (tile.position.z > 84) tile.position.z -= 160; }
    for (const m of this.streaks) { m.position.z += speed * 1.7 * dt; if (m.position.z > 7) m.position.set(rand(-8, 8), rand(-4, 5), -70); }
    holder.position.set(this.x, this.y + Math.sin(this.time * 2.4) * 0.05, 0);
    const spin = this.roll > 0 ? (1 - this.roll / FALCON.rollTime) * Math.PI * 2 * -this.side : 0;
    holder.rotation.set(clamp(this.vy * 0.07, -0.5, 0.5), clamp(-this.vx * 0.045, -0.4, 0.4), clamp(-this.vx * 0.095, -0.9, 0.9) + spin);
    // Aletea al subir; planea, y se pliega al picar o girar.
    const climb = clamp(0.35 + this.vy * 0.16, 0.1, 1);
    falcon.pose(Math.sin(this.time * (5 + climb * 9)) * 0.5 * climb + 0.08, this.roll > 0 ? 0.85 : clamp(-this.vy * 0.12, 0, 0.7));
    falcon.root.rotation.x = this.screech > 0 ? 0.25 : 0;
    holder.visible = this.safe <= 0 || this.safe > 1.55 || Math.floor(this.time * 14) % 2 === 0 || this.metres < 5;
    // Ondas del grito, abriéndose en cono.
    this.rings.forEach((ring, i) => {
      const k = this.screech > 0 ? clamp((0.75 - this.screech) * 2 - i * 0.12, 0, 1) : 0;
      ring.visible = k > 0;
      ring.position.set(this.x, this.y, -k * CRY.reach);
      ring.scale.setScalar(CRY.start + k * CRY.reach * CRY.spread);
      (ring.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.9;
    });
    this.reticle.visible = !this.over; this.reticle.position.set(this.x + this.vx * 0.12, this.y + this.vy * 0.12, -14);
    const jolt = this.shake * 0.5;
    camera.position.set(this.x * 0.62 + rand(-jolt, jolt), this.y * 0.55 + 1.35 + rand(-jolt, jolt), camera.aspect < 0.9 ? 6.6 : 5.2);
    camera.lookAt(this.x * 0.5, this.y * 0.5 + 0.1, -12);
    camera.rotation.z += clamp(-this.vx * 0.008, -0.07, 0.07);
  }
  protected action() { return `¡Grito! (${this.cries})`; }
  hud() { const hud = super.hud(); return this.over ? hud : { ...hud, extras: [{ id: "roll", label: this.rollRest > 0 ? "Girando…" : "Voltereta" }] }; }
  protected stats() {
    return [{ label: "Vidas", value: "♥".repeat(Math.max(0, this.hearts)) || "0" }, { label: "Metros", value: String(Math.floor(this.metres)) }, { label: "Plumas", value: `${this.plumes % FALCON.feathers} de ${FALCON.feathers}` }];
  }
}
