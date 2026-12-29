import * as THREE from "three";
import { type V3, dot, merge, piece, sphere } from "../actors/critterShapes";

/**
 * Las quince aves del álbum, modeladas sobre su especie: silueta, proporción de
 * patas, cuello, pico y cola, y el plumaje pintado sobre la propia piel. Las alas
 * y la cola se arman pluma a pluma. Miran hacia +x; y = 0 es el centro del cuerpo.
 */
type Station = [x: number, y: number, h: number, w: number];
/** Punto de la piel: `up` va de la panza (−1) al lomo (1); `q` se mide en radios desde el centro de la cabeza. */
interface Skin { u: number; up: number; x: number; y: number; z: number; a: number; q: { x: number; y: number; z: number }; n: number }
type Paint = (p: Skin) => string;
/** Color de la pluma, de su borde y de su punta. */
type Quill = [base: string, edge?: string, tip?: string];
interface WingPlan {
  /** Del hombro a la punta con el ala plegada, y su medio alto. */
  from: [number, number]; to: [number, number]; w: number;
  pri: Quill; sec: Quill; great: Quill; mid: Quill; less: Quill;
  /** Largo del ala abierta y su ancho. */
  span: number; chord: number;
  /** Dedos separados en la punta, como los grandes planeadores. */
  fingers?: boolean;
}
interface TailPlan { n: number; long: number; wide: number; spread: number; lift: number; /** Cuánto se acortan las de fuera (negativo: cola ahorquillada). */ step: number; paint: (side: number, k: number) => string; point?: number }
interface LegPlan { hip: [number, number]; ankle: [number, number]; foot: [number, number]; gap: number; thick: number; shin: string; joint?: string; thigh: string; thighR: number; toe: number; toes: "perch" | "walk" | "web" | "climb" | "run"; claw?: string }
interface Plan {
  spine: Station[]; head: [x: number, y: number, r: number];
  paint: Paint;
  /** Desde la base del pico, en radios de cabeza. */
  bill: Station[]; billPaint: (k: number, up: number) => string;
  eye: { at?: [number, number]; r: number; iris?: string; ring?: string };
  wing: WingPlan; tail?: TailPlan; leg: LegPlan;
  extra?: (kit: Kit) => void;
}

const hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const within = (v: number, a: number, b: number) => v >= a && v <= b;
const tint = new Map<string, THREE.Color>();
const color = (hex: string) => { let c = tint.get(hex); if (!c) tint.set(hex, c = new THREE.Color(hex)); return c; };
const mixed = new Map<string, string>();
const mix = (a: string, b: string, k: number) => { const key = `${a}${b}${Math.round(k * 20)}`; let c = mixed.get(key); if (!c) mixed.set(key, c = `#${new THREE.Color(a).lerp(new THREE.Color(b), Math.round(k * 20) / 20).getHexString()}`); return c; };
/** Rayas a lo largo de la pluma. */
const streak = (p: Skin, base: string, dark: string, lines = 14, much = 0.35) => Math.sin(p.a * lines + Math.sin(p.u * 40) * 0.5) > 1 - much * 2 && Math.sin(p.u * 95 + Math.round(p.a * lines / 6.28) * 2.1) > -0.45 ? dark : base;
/** Escamas: el borde oscuro de cada pluma del cuerpo. */
const scales = (p: Skin, base: string, dark: string, rows = 26, cols = 9) => { const row = Math.floor(p.u * rows); const k = p.u * rows - row; return k < 0.26 + 0.2 * Math.abs(Math.sin(p.a * cols + (row % 2) * 1.57)) ? dark : base; };
const bars = (p: Skin, a: string, b: string, count: number) => Math.sin(p.u * count * 6.283 + Math.cos(p.a * 6) * 0.7) > 0 ? a : b;

/** Interpola las secciones con una curva suave. */
function curve(points: Station[], u: number): Station {
  const t = u * (points.length - 1);
  const i = Math.min(points.length - 2, Math.floor(t));
  const f = t - i;
  const at = (j: number) => points[Math.max(0, Math.min(points.length - 1, j))];
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return [0, 1, 2, 3].map((n) => {
    const v = 0.5 * (2 * b[n] + (c[n] - a[n]) * f + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * f * f + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * f ** 3);
    return n > 1 ? Math.max(0.002, v) : v;
  }) as Station;
}
/** Malla de una superficie de `nu` × `nv`; `closed` cose el lado abierto. */
function surface(nu: number, nv: number, closed: boolean, at: (i: number, j: number) => { p: V3; c: string }) {
  const [pos, col, index]: [number[], number[], number[]] = [[], [], []];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const { p, c } = at(i, j);
    pos.push(...p);
    const { r, g, b } = color(c);
    col.push(r, g, b);
    if (i < nu && j < nv) { const a = i * (nv + 1) + j; const b1 = a + nv + 1; index.push(a, a + 1, b1, a + 1, b1 + 1, b1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  if (closed) {
    const n = g.attributes.normal as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i <= nu; i++) {
      const [a, b] = [i * (nv + 1), i * (nv + 1) + nv];
      v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
      n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
    }
  }
  return g;
}
/** Cuerpo de secciones ovaladas a lo largo de una curva en el plano xy. */
function loft(points: Station[], nu: number, nv: number, paint: (u: number, a: number, p: V3) => string) {
  const rings = Array.from({ length: nu + 1 }, (_, i) => {
    const u = i / nu;
    const c = curve(points, u);
    const [p, q] = [curve(points, Math.max(0, u - 0.004)), curve(points, Math.min(1, u + 0.004))];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return { u, c, t: [(q[0] - p[0]) / len, (q[1] - p[1]) / len] };
  });
  const geometry = surface(nu, nv, true, (i, j) => {
    const { u, c, t } = rings[i];
    // La costura queda en la panza.
    const a = (j / nv) * Math.PI * 2 - Math.PI;
    const end = i === 0 || i === nu ? 0.02 : 1;
    const h = Math.cos(a) * c[2] * end;
    const p: V3 = [c[0] - t[1] * h, c[1] + t[0] * h, Math.sin(a) * c[3] * end];
    return { p, c: paint(u, a, p) };
  });
  return { geometry, rings };
}

class Kit {
  readonly body: THREE.BufferGeometry[] = [];
  readonly rest: THREE.BufferGeometry[] = [];
  readonly open: [THREE.BufferGeometry[], THREE.BufferGeometry[]] = [[], []];
  readonly legs: THREE.BufferGeometry[] = [];
  private rings: ReturnType<typeof loft>["rings"] = [];
  constructor(readonly plan: Plan) {}
  /** Medio ancho del cuerpo en ese punto de perfil. */
  side(x: number, y: number): number {
    let [best, z] = [Infinity, 0];
    for (const { c, t } of this.rings) {
      const [dx, dy] = [x - c[0], y - c[1]];
      const along = Math.abs(dx * t[0] + dy * t[1]);
      const up = (dy * t[0] - dx * t[1]) / c[2];
      const cost = along + Math.max(0, Math.abs(up) - 1) * c[2];
      if (cost < best) [best, z] = [cost, c[3] * Math.sqrt(Math.max(0, 1 - Math.min(1, up * up)))];
    }
    return z;
  }
  ball(to: THREE.BufferGeometry[], hex: string, pos: V3, scale: V3, rot?: V3) { to.push(piece(to === this.legs ? dot : sphere, hex, pos, scale, rot)); }
  /** Tubo que se afina entre dos puntos. */
  rod(to: THREE.BufferGeometry[], hex: string, a: V3, b: V3, ra: number, rb: number, sides = 7) {
    const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
    const g = new THREE.CylinderGeometry(rb, ra, 1, sides);
    const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()));
    to.push(piece(g, hex, p.clone().add(q).multiplyScalar(0.5).toArray() as V3, [1, p.distanceTo(q), 1], [turn.x, turn.y, turn.z]));
    g.dispose();
  }
  /** Curva fina: penachos y dedos largos. */
  wire(to: THREE.BufferGeometry[], hex: string, points: V3[], ra: number, rb: number) {
    const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const list = path.getPoints(10);
    for (let i = 0; i < 10; i++) { const r = (k: number) => ra + (rb - ra) * k; this.rod(to, hex, list[i].toArray() as V3, list[i + 1].toArray() as V3, r(i / 10), r((i + 1) / 10), 6); }
  }
  /** Pluma: tira que se redondea en la punta, con raquis marcado. `place` la acuesta donde toque. */
  quill(to: THREE.BufferGeometry[], [base, edge, tip]: Quill, place: (k: number, e: number) => V3, nu = 7, nv = 4, point = 0.5) {
    const shaft = mix(base, "#ffffff", 0.12);
    to.push(surface(nu, nv, false, (i, j) => {
      const k = i / nu;
      const e = (j / nv) * 2 - 1;
      const round = k > 1 - point ? Math.sqrt(Math.max(0.0004, 1 - ((k - 1 + point) / point) ** 2)) : 1;
      const c = tip && k > 0.8 ? tip : edge && Math.abs(e) > 0.6 ? edge : j === nv / 2 ? shaft : base;
      return { p: place(k, e * round * Math.min(1, 0.55 + k * 2)), c };
    }));
  }

  build() {
    const { plan } = this;
    const [hx, hy, r] = plan.head;
    const line: Station[] = [...plan.spine, [hx - r * 0.55, hy - r * 0.12, r * 0.94, r * 0.88], [hx + r * 0.12, hy, r, r * 0.88], [hx + r * 0.7, hy - r * 0.1, r * 0.7, r * 0.6], [hx + r * 1.06, hy - r * 0.2, r * 0.32, r * 0.28]];
    const skin = loft(line, 104, 56, (u, a, [x, y, z]) => plan.paint({ u, a, up: Math.cos(a), x, y, z: Math.abs(z), q: { x: (x - hx) / r, y: (y - hy) / r, z: Math.abs(z) / r }, n: hash(Math.round(u * 70), Math.round(a * 8)) }));
    this.rings = skin.rings;
    this.body.push(skin.geometry);
    const [bx, by] = [hx + r * 0.86, hy - r * 0.2];
    const bill = plan.bill.map(([x, y, h, w]): Station => [bx + x * r, by + y * r, h * r, w * r]);
    this.body.push(loft(bill, 26, 14, (u, a) => (Math.abs(Math.cos(a) + 0.12) < 0.13 && u < 0.86 ? mix(plan.billPaint(u, Math.cos(a)), "#1c1614", 0.55) : plan.billPaint(u, Math.cos(a)))).geometry);
    const { at = [0.36, 0.16], r: er, iris = "#2a1a14", ring } = plan.eye;
    const [ex, ey] = [hx + at[0] * r, hy + at[1] * r];
    const ez = this.side(ex, ey);
    for (const s of [-1, 1]) {
      const yaw = -s * 0.32;
      if (ring) this.ball(this.body, ring, [ex, ey, s * (ez - er * 0.5)], [er * 1.34, er * 1.28, er * 0.6], [0, yaw, 0]);
      this.ball(this.body, iris, [ex, ey, s * (ez - er * 0.24)], [er, er, er * 0.5], [0, yaw, 0]);
      this.ball(this.body, "#0d0b0c", [ex + er * 0.12, ey, s * (ez + er * 0.08)], [er * 0.62, er * 0.62, er * 0.24], [0, yaw, 0]);
      this.body.push(piece(dot, "#ffffff", [ex + er * 0.36, ey + er * 0.36, s * (ez + er * 0.24)], [er * 0.2, er * 0.2, er * 0.12]));
    }
    if (plan.tail) this.tail(plan.tail);
    for (const s of [-1, 1] as const) { this.folded(s); this.spread(s); this.leg(s); }
    plan.extra?.(this);
  }

  private tail({ n, long, wide, spread, lift, step, paint, point = 0.4 }: TailPlan) {
    const [x, y, h] = this.plan.spine[0];
    for (let i = 0; i < n; i++) {
      // De fuera adentro: las del centro quedan encima.
      const side = i % 2 ? -1 : 1;
      const out = n === 1 ? 0 : 1 - Math.floor(i / 2) / Math.max(1, Math.ceil(n / 2) - 1);
      const yaw = side * out * spread;
      const len = long * (1 - out * step);
      const rise = 0.012 * (1 - out) * (long / 0.3);
      const base = x + h * 0.9;
      this.body.push(surface(12, 6, false, (a, b) => {
        const k = a / 12;
        const e = (b / 6) * 2 - 1;
        const round = k > 1 - point ? Math.sqrt(Math.max(0.0004, 1 - ((k - 1 + point) / point) ** 2)) : 1;
        const [d, w] = [k * len, e * wide * round * (0.6 + k * 0.4)];
        const flat = d * Math.cos(yaw) - w * Math.sin(yaw);
        return { p: [base - flat * Math.cos(lift), y + rise + flat * Math.sin(lift) - Math.abs(e) * wide * 0.12, side * out * h * 0.4 + d * Math.sin(yaw) + w * Math.cos(yaw)], c: Math.abs(e) < 0.01 ? mix(paint(out, k), "#000000", 0.18) : paint(out, k) };
      }));
    }
  }

  /** Ala plegada: cinco filas de plumas que se solapan sobre el costado. */
  private folded(s: 1 | -1) {
    const { wing } = this.plan;
    const [dx, dy] = [wing.to[0] - wing.from[0], wing.to[1] - wing.from[1]];
    const len = Math.hypot(dx, dy);
    const [ax, ay] = [dx / len, dy / len];
    // «Arriba» del ala: perpendicular al eje, hacia el lomo.
    const [nx, ny] = [ay, -ax];
    const lay = (from: [number, number], to: [number, number], half: number, lift: number) => (k: number, e: number): V3 => {
      const along = (from[0] + (to[0] - from[0]) * k) * len;
      const across = (from[1] + (to[1] - from[1]) * k) * wing.w + e * half;
      const [x, y] = [wing.from[0] + ax * along + nx * across, wing.from[1] + ay * along + ny * across];
      return [x, y, s * (Math.max(0.012, this.side(x, y)) + lift * Math.min(1, k * 2.2) - (1 - Math.min(1, k * 3)) * (from[0] < 0.08 ? 0.03 : 0.004) + (1 - e * e) * half * 0.16)];
    };
    const row = (count: number, quill: Quill, from: (i: number) => [number, number], to: (i: number) => [number, number], half: number, lift: number, point = 0.5) => {
      for (let i = 0; i < count; i++) this.quill(this.rest, quill, lay(from(i / (count - 1)), to(i / (count - 1)), half * wing.w, (lift + i * 0.0035) * Math.max(0.6, wing.w * 6)), 7, 4, point);
    };
    row(7, wing.pri, (i) => [0.36, -0.62 + i * 0.5], (i) => [1 - i * 0.2, -0.05 + i * 0.12], 0.2, 0.004, 0.3);
    row(8, wing.sec, (i) => [0.2, -0.78 + i * 1.5], (i) => [0.7 - i * 0.02 - Math.abs(i - 0.5) * 0.1, -0.42 + i * 0.84], 0.2, 0.014);
    row(8, wing.great, (i) => [0.1, -0.84 + i * 1.66], (i) => [0.45 - Math.abs(i - 0.4) * 0.06, -0.8 + i * 1.5], 0.19, 0.026);
    row(8, wing.mid, (i) => [0.02, -0.78 + i * 1.56], (i) => [0.29, -0.86 + i * 1.66], 0.18, 0.036);
    row(7, wing.less, (i) => [-0.05, -0.56 + i * 1.12], (i) => [0.17, -0.78 + i * 1.5], 0.18, 0.044);
  }

  /** Ala abierta, en su propio eje: el hombro queda en el origen y la punta hacia ±z. */
  private spread(s: 1 | -1) {
    const { wing } = this.plan;
    const to = this.open[s === 1 ? 0 : 1];
    const [span, chord] = [wing.span, wing.chord];
    const wrist = span * 0.44;
    const lead = chord * 0.24;
    const blade = (from: [number, number], dir: number, long: number, half: number, y: number) => (k: number, e: number): V3 => {
      const [c, n] = [Math.cos(dir), Math.sin(dir)];
      const d = k * long;
      return [from[0] - d * c - e * half * n, y - k * k * long * 0.06, s * (from[1] + d * n - e * half * c)];
    };
    for (let i = 0; i < 9; i++) { const k = i / 8; this.quill(to, wing.pri, blade([lead * (1 - k * 0.3), wrist + k * span * 0.07], 0.35 + k * 1.02, (chord * 0.85) + k * (span * 0.56 - chord * 0.85) * (k > 0.9 ? 0.94 : 1), chord * (wing.fingers ? 0.082 : 0.11), 0.004 - k * 0.006), 7, 4, 0.35); }
    for (let i = 0; i < 9; i++) { const k = i / 8; this.quill(to, wing.sec, blade([lead * (0.5 + k * 0.5), k * wrist], 0.05 + k * 0.28, chord * 0.86, chord * 0.13, 0.002)); }
    for (let i = 0; i < 9; i++) { const k = i / 8; this.quill(to, wing.great, blade([lead * (0.7 + k * 0.3), k * wrist * 1.25], 0.05 + k * 0.5, chord * 0.5, chord * 0.12, 0.012)); }
    for (let i = 0; i < 8; i++) { const k = i / 7; this.quill(to, wing.mid, blade([lead * (0.9 + k * 0.2), k * wrist * 1.2], 0.05 + k * 0.4, chord * 0.32, chord * 0.12, 0.02)); }
    // Brazo emplumado que da grosor al borde de ataque.
    this.rod(to, wing.less[0], [lead * 0.55, 0.004, 0], [lead * 1.02, 0.004, s * wrist * 1.05], chord * 0.1, chord * 0.055, 8);
    this.rod(to, wing.less[0], [lead * 1.02, 0.004, s * wrist * 1.05], [lead * 0.6, 0, s * span * 0.72], chord * 0.055, chord * 0.02, 8);
  }

  private leg(s: 1 | -1) {
    const { hip, ankle, foot, gap, thick, shin, joint = shin, thigh, thighR, toe, toes, claw = "#2a2220" } = this.plan.leg;
    const to = this.legs;
    const [H, A, F]: V3[] = [[hip[0], hip[1], s * gap * 0.95], [ankle[0], ankle[1], s * gap], [foot[0], foot[1], s * gap]];
    const half: V3 = [(H[0] + A[0]) / 2, (H[1] + A[1]) / 2, H[2]];
    this.rod(to, thigh, H, half, thighR, thighR * 0.6, 12);
    this.rod(to, thigh, half, A, thighR * 0.6, thick * 1.15, 10);
    this.ball(to, joint, A, [thick * 1.45, thick * 1.5, thick * 1.35]);
    this.rod(to, shin, A, F, thick, thick * 0.92, 9);
    this.ball(to, shin, F, [thick * 1.3, thick * 1.1, thick * 1.3]);
    // Escudetes: los anillos que marcan el tarso.
    for (let i = 1; i < 6; i++) { const k = i / 6; this.ball(to, mix(shin, "#000000", 0.2), [A[0] + (F[0] - A[0]) * k + thick * 0.22, A[1] + (F[1] - A[1]) * k, F[2]], [thick * 0.9, thick * 0.12, thick * 0.9]); }
    const spread = toes === "climb" ? [0.14, -0.22, Math.PI - 0.3, Math.PI + 0.35] : toes === "run" ? [0, 0.5, -0.5] : [0, 0.52, -0.52, Math.PI];
    const tips = spread.map((yaw): V3 => {
      const long = toe * (Math.abs(yaw) > 2 ? (toes === "climb" ? 0.9 : toes === "web" ? 0.3 : toes === "perch" ? 0.75 : 0.45) : yaw ? 0.86 : 1);
      const [c, n] = [Math.cos(yaw), Math.sin(yaw) * s];
      const knee: V3 = [F[0] + c * long * 0.5, F[1] + thick * 0.35, F[2] + n * long * 0.5];
      const tip: V3 = [F[0] + c * long, F[1] - thick * 0.35, F[2] + n * long];
      this.rod(to, shin, F, knee, thick * 0.78, thick * 0.66, 7);
      this.ball(to, shin, knee, [thick * 0.74, thick * 0.66, thick * 0.74]);
      this.rod(to, shin, knee, tip, thick * 0.62, thick * 0.46, 7);
      this.rod(to, claw, tip, [tip[0] + c * thick * 1.7, tip[1] - thick * 0.5, tip[2] + n * thick * 1.7], thick * 0.42, thick * 0.04, 6);
      return tip;
    });
    if (toes === "web") for (const [a, b] of [[tips[0], tips[1]], [tips[0], tips[2]]]) to.push(surface(4, 4, false, (i, j) => {
      const [k, m] = [i / 4, j / 4];
      const dip = 1 - Math.sin(m * Math.PI) * 0.16;
      return { p: [F[0] + (a[0] + (b[0] - a[0]) * m - F[0]) * k * dip, F[1] - thick * 0.12, F[2] + (a[2] + (b[2] - a[2]) * m - F[2]) * k * dip], c: mix(shin, "#000000", 0.12) };
    }));
  }
}

const plain = (hex: string) => () => hex;
const PLANS: Record<string, () => Plan> = {
  Loica: () => {
    const [brown, dark, red] = ["#7a6248", "#3a2c21", "#d8231d"];
    return {
      spine: [[-0.36, 0.0, 0.05, 0.06], [-0.24, -0.015, 0.125, 0.125], [-0.04, -0.03, 0.195, 0.175], [0.13, 0.04, 0.185, 0.165], [0.23, 0.15, 0.13, 0.12]],
      head: [0.31, 0.25, 0.112],
      paint: (p) => {
        const { q } = p;
        if (q.x > -1.1 && q.y > -1.3 && p.u > 0.68) {
          // Ceja: roja delante del ojo, blanca detrás.
          const brow = 0.42 + Math.max(0, q.x) * -0.1;
          if (within(q.y, brow - 0.13, brow + 0.13) && q.z > 0.3 && q.x > -0.95) return q.x > 0.38 ? red : "#f6efe2";
          if (q.y >= brow) return Math.abs(p.a) < 0.2 ? "#a08765" : streak(p, "#4a382a", dark, 10, 0.4);
          if (q.y > -0.34) return "#2c211a";
          if (within(q.y, -0.62, -0.34) && q.z > 0.45 && q.x < 0.7) return "#f6efe2";
          if (q.y < -0.3 && p.up < 0.25) return red;
        }
        if (p.up < 0.05 && p.u > 0.36) return p.up > -0.15 ? mix(red, dark, 0.35) : red;
        if (p.up < -0.45) return streak(p, "#2f241d", "#51402f", 12, 0.3);
        return streak(p, brown, dark, 16, 0.42);
      },
      bill: [[0, 0.1, 0.34, 0.3], [0.7, 0.1, 0.2, 0.17], [1.4, 0.06, 0.1, 0.09], [1.95, 0.02, 0.015, 0.015]], billPaint: (_, up) => (up > 0.1 ? "#4a4644" : "#b9b7b4"),
      eye: { r: 0.024, at: [0.34, 0.14] },
      wing: { from: [0.16, 0.05], to: [-0.4, -0.02], w: 0.125, pri: ["#3f3024", "#8c7152"], sec: ["#46362a", "#9a7f5e"], great: ["#4e3c2d", "#a98d69"], mid: ["#54412f", "#ab8f6c"], less: ["#5d4835", "#a88d6b"], span: 0.62, chord: 0.24 },
      tail: { n: 10, long: 0.27, wide: 0.035, spread: 0.2, lift: -0.06, step: 0.1, paint: (_, k) => (Math.sin(k * 40) > 0.55 ? "#3a2c21" : "#6b5440"), point: 0.2 },
      leg: { hip: [-0.02, -0.16], ankle: [-0.07, -0.29], foot: [0.01, -0.44], gap: 0.075, thick: 0.0125, shin: "#8d7562", thigh: "#54412f", thighR: 0.06, toe: 0.115, toes: "walk" },
    };
  },
  Rayadito: () => {
    const [ochre, black] = ["#d99a3c", "#221a16"];
    return {
      spine: [[-0.26, 0.02, 0.045, 0.05], [-0.17, 0.0, 0.115, 0.115], [-0.01, -0.02, 0.172, 0.16], [0.12, 0.05, 0.155, 0.145], [0.19, 0.13, 0.12, 0.116]],
      head: [0.25, 0.2, 0.115],
      paint: (p) => {
        const { q } = p;
        if (p.u > 0.66 && q.y > -1.25) {
          const brow = 0.36 + Math.max(0, -q.x) * -0.05;
          if (within(q.y, brow - 0.17, brow + 0.17) && q.z > 0.28 && q.x > -1.5) return ochre;
          if (q.y > -0.24) return black;
          return p.up > 0.35 ? "#4a3424" : "#fbf6ea";
        }
        if (p.up > 0.28) return p.u < 0.2 ? "#a4572a" : streak(p, "#6d4a30", "#54371f", 12, 0.25);
        return p.up > 0.1 ? "#d9c3a0" : "#fbf4e6";
      },
      bill: [[0, 0.08, 0.2, 0.18], [0.45, 0.08, 0.12, 0.1], [0.85, 0.05, 0.06, 0.05], [1.12, 0, 0.012, 0.012]], billPaint: (_, up) => (up > 0 ? "#2b2624" : "#6a625c"),
      eye: { r: 0.025, at: [0.38, 0.06] },
      wing: { from: [0.13, 0.05], to: [-0.31, 0.0], w: 0.1, pri: ["#241b17", "#b9762e"], sec: ["#241b17", "#c98a3a", "#d99a3c"], great: ["#1f1714", undefined, "#e0a44a"], mid: ["#241b17", undefined, "#d99a3c"], less: ["#4a3324"], span: 0.5, chord: 0.2 },
      tail: { n: 10, long: 0.42, wide: 0.021, spread: 0.26, lift: 0.12, step: 0.42, paint: (side, k) => (side < 0.3 ? (k > 0.85 ? black : "#3a271c") : k > 0.75 ? "#b8632a" : side > 0.7 ? "#c2703a" : black), point: 0.55 },
      leg: { hip: [-0.02, -0.14], ankle: [-0.055, -0.23], foot: [0.01, -0.35], gap: 0.06, thick: 0.01, shin: "#6f6a4c", thigh: "#e6dcc6", thighR: 0.045, toe: 0.1, toes: "perch" },
      extra: (kit) => {
        // Las barbas gastadas dejan los raquis al aire: de ahí «cola espinuda».
        for (let i = -3; i <= 3; i++) { const yaw = i * 0.075; const d = 0.41 - Math.abs(i) * 0.045; kit.rod(kit.body, "#1c1512", [-0.24 - d * 0.88, 0.032 + d * 0.105, Math.sin(yaw) * d], [-0.24 - d - 0.045, 0.036 + d * 0.125, Math.sin(yaw) * (d + 0.05)], 0.0035, 0.001, 5); }
      },
    };
  },
  Tenca: () => {
    const [grey, dark, white] = ["#8f8271", "#4b4138", "#f3eee2"];
    return {
      spine: [[-0.33, 0.01, 0.045, 0.05], [-0.22, -0.005, 0.105, 0.105], [-0.03, -0.02, 0.158, 0.145], [0.13, 0.06, 0.142, 0.132], [0.21, 0.155, 0.105, 0.1]],
      head: [0.275, 0.235, 0.1],
      paint: (p) => {
        const { q } = p;
        if (p.u > 0.68 && q.y > -1.3) {
          const brow = 0.4 + q.x * 0.05;
          if (within(q.y, brow - 0.16, brow + 0.16) && q.z > 0.26 && q.x > -1.35) return white;
          if (q.y > brow) return streak(p, "#6d6053", dark, 10, 0.35);
          if (q.y > -0.12) return q.x > -0.2 ? "#4a3f36" : "#6d6053";
          if (within(q.y + q.x * 0.2, -0.86, -0.62) && q.z > 0.3) return "#332b26";
          if (p.up < 0.25) return white;
        }
        if (p.up > 0.2) return streak(p, grey, "#6d6154", 14, 0.3);
        if (p.u > 0.45 && p.up < -0.1) return mix("#c9beaa", "#a89c89", p.n * 0.5);
        return p.up > -0.45 ? streak(p, "#ded5c4", "#7d705f", 12, 0.4) : white;
      },
      bill: [[0, 0.08, 0.24, 0.22], [0.6, 0.1, 0.17, 0.14], [1.15, 0.0, 0.09, 0.08], [1.5, -0.14, 0.014, 0.014]], billPaint: plain("#241f1d"),
      eye: { r: 0.022, iris: "#8a5a2c", at: [0.36, 0.12] },
      wing: { from: [0.14, 0.05], to: [-0.34, 0.0], w: 0.1, pri: ["#3d342d", "#b9ae9d"], sec: ["#453b33", "#e4dccd"], great: ["#4b4138", "#cfc5b4", "#efe8da"], mid: ["#5a4e43", "#8f8271", "#d9cfbe"], less: ["#7c6f60"], span: 0.6, chord: 0.22 },
      tail: { n: 10, long: 0.5, wide: 0.034, spread: 0.2, lift: 0.05, step: 0.24, paint: (side, k) => (side > 0.45 && k > 0.88 ? white : side > 0.9 ? "#cfc6b6" : "#3b322c"), point: 0.3 },
      leg: { hip: [-0.03, -0.13], ankle: [-0.075, -0.25], foot: [0.01, -0.41], gap: 0.06, thick: 0.0115, shin: "#2f2926", thigh: "#a2957f", thighR: 0.05, toe: 0.105, toes: "perch" },
    };
  },
  Chincol: () => {
    const [grey, black, rufous] = ["#9a968f", "#1f1a18", "#b5602c"];
    return {
      spine: [[-0.26, 0.015, 0.045, 0.05], [-0.17, 0.0, 0.115, 0.115], [-0.01, -0.02, 0.17, 0.158], [0.12, 0.05, 0.156, 0.146], [0.19, 0.135, 0.122, 0.118]],
      head: [0.25, 0.215, 0.118],
      paint: (p) => {
        const { q } = p;
        if (p.u > 0.66 && q.y > -0.95) {
          // Cabeza gris con dos franjas negras en la corona y otra tras el ojo.
          const top = Math.abs(p.a);
          if (q.y > 0.28 && within(top, 0.42, 0.86)) return black;
          if (within(q.y, 0.0, 0.17) && q.z > 0.4 && q.x < 0.24) return black;
          if (within(q.y, -0.42, -0.28) && q.z > 0.4 && q.x < 0.5) return "#4a3c33";
          if (q.y < -0.36 && p.up < 0.1) return "#fbf8f1";
          return grey;
        }
        if (p.u > 0.55 && p.up > -0.3 && p.up < 0.86) return rufous;
        if (p.u > 0.5 && within(p.up, -0.8, -0.3)) return black;
        if (p.up > 0.18) return p.u < 0.24 ? "#8d765c" : streak(p, "#a07a50", "#2f2119", 14, 0.5);
        return p.up > -0.3 ? "#b9ac98" : p.u > 0.6 ? "#fbf8f1" : "#e4ded2";
      },
      bill: [[0, 0.1, 0.32, 0.29], [0.34, 0.09, 0.22, 0.2], [0.62, 0.03, 0.11, 0.1], [0.8, -0.03, 0.014, 0.014]], billPaint: (_, up) => (up > 0 ? "#5b5550" : "#a79c90"),
      eye: { r: 0.025, at: [0.4, 0.08], ring: "#c8c3ba" },
      wing: { from: [0.13, 0.045], to: [-0.3, -0.01], w: 0.105, pri: ["#3a2c22", "#a78a67"], sec: ["#3f2f23", "#b8743c"], great: ["#3a2b20", "#a9703f", "#f7f1e4"], mid: ["#3a2b20", undefined, "#fbf6ea"], less: ["#8d6d4c"], span: 0.5, chord: 0.2 },
      tail: { n: 10, long: 0.27, wide: 0.025, spread: 0.16, lift: 0.04, step: 0.06, paint: (_, k) => (k > 0.9 ? "#6d5846" : "#4a3a2e"), point: 0.3 },
      leg: { hip: [-0.02, -0.14], ankle: [-0.055, -0.235], foot: [0.01, -0.355], gap: 0.06, thick: 0.01, shin: "#b98f78", thigh: "#cfc4b2", thighR: 0.045, toe: 0.095, toes: "perch" },
      extra: (kit) => {
        // Copete corto, siempre un poco levantado.
        for (const [z, c] of [[-0.036, black], [0.036, black], [0, grey]] as const) for (let i = 0; i < 4; i++) kit.ball(kit.body, c, [0.262 - i * 0.03, 0.322 - i * 0.008, z], [0.034, 0.021, 0.019], [0, 0, -0.55]);
      },
    };
  },
  Queltehue: () => {
    const [grey, black, white] = ["#9ba0a0", "#17171b", "#fbfaf5"];
    return {
      spine: [[-0.34, 0.02, 0.05, 0.055], [-0.2, 0.01, 0.12, 0.115], [0.0, 0.0, 0.158, 0.145], [0.16, 0.07, 0.135, 0.125], [0.225, 0.18, 0.082, 0.08], [0.245, 0.27, 0.072, 0.07]],
      head: [0.285, 0.36, 0.086],
      paint: (p) => {
        const { q } = p;
        if (p.u > 0.74) {
          // Frente, cara y garganta negras con ribete blanco.
          const mask = q.x > 0.5 || p.up < -0.55 && q.x > -0.6;
          const rim = q.x > 0.3 || p.up < -0.25 && q.x > -0.7;
          return mask ? black : rim ? "#f3f1ea" : grey;
        }
        if (p.u > 0.52) return p.up < -0.72 ? black : p.up < -0.5 ? white : grey;
        if (p.u > 0.27 && p.up < 0.22) return black;
        if (p.up > 0.12) return p.u < 0.16 ? white : mix("#8d8d80", "#7c8a78", p.n);
        return white;
      },
      bill: [[0, 0.12, 0.26, 0.22], [0.6, 0.12, 0.16, 0.13], [1.1, 0.1, 0.12, 0.1], [1.5, 0.02, 0.014, 0.014]], billPaint: (k) => (k > 0.55 ? black : "#d8586a"),
      eye: { r: 0.02, iris: "#d1262b", ring: "#b03a40", at: [0.26, 0.16] },
      wing: { from: [0.17, 0.05], to: [-0.4, 0.0], w: 0.105, pri: [black], sec: ["#26262b", "#3b3c40"], great: ["#8f9384", white, white], mid: ["#7f8d76", "#9fa392"], less: ["#7a5a72", "#5f8a72"], span: 0.86, chord: 0.3 },
      tail: { n: 8, long: 0.26, wide: 0.044, spread: 0.18, lift: -0.02, step: 0.04, paint: (_, k) => (k > 0.93 ? white : k > 0.45 ? black : white), point: 0.2 },
      leg: { hip: [-0.02, -0.12], ankle: [-0.04, -0.31], foot: [0.02, -0.6], gap: 0.055, thick: 0.0125, shin: "#b8545c", thigh: white, thighR: 0.045, toe: 0.12, toes: "walk" },
      extra: (kit) => {
        for (const [z, d, up] of [[0, 0, 0.05], [0.012, -0.03, 0.02], [-0.012, -0.05, 0]] as const) kit.wire(kit.body, black, [[0.25, 0.43, z], [0.16, 0.445, z], [0.06 - d, 0.445 + up * 0.5, z], [-0.02 - d, 0.48 + up, z]], 0.011, 0.0015);
        // Espolón rojo del ala.
        for (const s of [-1, 1]) kit.rod(kit.rest, "#d8586a", [0.185, 0.02, s * 0.125], [0.225, 0.012, s * 0.137], 0.009, 0.001, 6);
      },
    };
  },
  Cachaña: () => {
    const [green, edge, red] = ["#4f7f43", "#3d6637", "#8c3b2a"];
    return {
      spine: [[-0.32, 0.0, 0.05, 0.05], [-0.21, 0.0, 0.112, 0.108], [-0.03, 0.0, 0.156, 0.145], [0.11, 0.07, 0.155, 0.145], [0.18, 0.165, 0.128, 0.122]],
      head: [0.225, 0.26, 0.118],
      paint: (p) => {
        const { q } = p;
        if (p.u > 0.76 && q.x > 0.66 && q.y > -0.3) return red;
        if (p.up < -0.78 && within(p.u, 0.18, 0.4)) return scales(p, "#8f4833", "#7a3b2a", 24, 8);
        return scales(p, p.up < 0 ? "#6f9350" : green, p.up < 0 ? "#5a7d43" : edge, 30, 9);
      },
      bill: [[-0.05, 0.2, 0.36, 0.26], [0.2, 0.22, 0.38, 0.24], [0.44, 0.02, 0.3, 0.17], [0.5, -0.3, 0.13, 0.08], [0.42, -0.56, 0.014, 0.014]], billPaint: (k) => mix("#5c5854", "#2c2928", k),
      eye: { r: 0.022, iris: "#b0522e", ring: "#8f8d84", at: [0.24, 0.16] },
      wing: { from: [0.13, 0.05], to: [-0.44, -0.01], w: 0.11, pri: ["#2f6a78", "#27484a"], sec: ["#37727a", "#3e6b46"], great: ["#3f7a52", edge], mid: [green, edge], less: [green, edge], span: 0.66, chord: 0.24 },
      tail: { n: 10, long: 0.56, wide: 0.032, spread: 0.13, lift: -0.04, step: 0.5, paint: (_, k) => (k > 0.9 ? "#6a4a30" : mix("#7a2f26", "#a4452f", k)), point: 0.7 },
      leg: { hip: [-0.01, -0.12], ankle: [-0.035, -0.19], foot: [0.01, -0.255], gap: 0.055, thick: 0.0165, shin: "#77726c", thigh: "#5e8748", thighR: 0.055, toe: 0.09, toes: "climb" },
    };
  },
  "Picaflor gigante": () => {
    const [olive, cinnamon] = ["#6f6a4c", "#b9845a"];
    return {
      spine: [[-0.24, 0.0, 0.035, 0.04], [-0.15, 0.0, 0.082, 0.085], [0.0, 0.0, 0.124, 0.118], [0.12, 0.06, 0.112, 0.108], [0.185, 0.135, 0.084, 0.08]],
      head: [0.235, 0.2, 0.079],
      paint: (p) => {
        const { q } = p;
        if (p.u > 0.72 && q.y > -1) {
          if (Math.hypot(q.x + 0.12, q.y - 0.2) < 0.2 && q.z > 0.4) return "#f3efe4";
          if (q.y > -0.15) return scales(p, "#6a6a4a", "#4f4e38", 34, 8);
          return scales(p, "#c69a72", "#7d5a3e", 38, 9);
        }
        if (p.up > 0.15) return p.u < 0.2 ? "#ece4d4" : scales(p, olive, "#54523a", 30, 9);
        if (p.u < 0.14) return "#f1e9da";
        return p.u > 0.5 ? scales(p, cinnamon, "#8a6243", 34, 9) : mix(cinnamon, "#a5774f", p.n);
      },
      bill: [[0, 0.16, 0.2, 0.18], [0.5, 0.18, 0.085, 0.08], [2.0, 0.24, 0.065, 0.06], [3.3, 0.24, 0.05, 0.045], [3.6, 0.23, 0.01, 0.01]], billPaint: plain("#1f1a19"),
      eye: { r: 0.0175, at: [0.3, 0.12] },
      wing: { from: [0.13, 0.05], to: [-0.5, -0.03], w: 0.07, pri: ["#4a4338", "#6a6152"], sec: ["#4f4a3a", "#77705a"], great: ["#626044", "#7c7858"], mid: ["#6a694a"], less: [olive], span: 0.66, chord: 0.17 },
      tail: { n: 10, long: 0.32, wide: 0.028, spread: 0.2, lift: -0.05, step: -0.22, paint: (side, k) => (side > 0.8 && k < 0.6 ? "#cfc5ae" : k > 0.8 ? "#5a4c36" : "#6d6a48"), point: 0.35 },
      leg: { hip: [0.0, -0.1], ankle: [-0.015, -0.128], foot: [0.01, -0.155], gap: 0.034, thick: 0.007, shin: "#3a302a", thigh: "#e4d8c2", thighR: 0.028, toe: 0.045, toes: "perch" },
    };
  },
  Cóndor: () => {
    const [black, skin] = ["#1b1b20", "#a5716a"];
    return {
      spine: [[-0.4, -0.05, 0.06, 0.07], [-0.27, -0.03, 0.14, 0.15], [-0.05, 0.0, 0.2, 0.2], [0.13, 0.09, 0.18, 0.175], [0.22, 0.2, 0.1, 0.1], [0.275, 0.27, 0.064, 0.06]],
      head: [0.35, 0.325, 0.076],
      paint: (p) => {
        if (p.u > 0.665) return p.up < -0.3 && p.q.x < 0.2 ? "#b8766a" : mix(skin, "#6f5552", p.n * 0.5 + (p.up > 0.5 ? 0.3 : 0));
        return p.up < 0 ? mix("#26252a", black, p.n) : scales(p, black, "#2c2c33", 22, 8);
      },
      bill: [[-0.1, 0.12, 0.34, 0.28], [0.5, 0.14, 0.3, 0.22], [0.95, 0.12, 0.32, 0.2], [1.24, -0.12, 0.2, 0.12], [1.22, -0.46, 0.015, 0.015]], billPaint: (k) => (k < 0.42 ? "#3d3532" : "#ece0c4"),
      eye: { r: 0.0165, iris: "#8a4b2a", ring: "#6a4a48", at: [0.12, 0.22] },
      wing: { from: [0.19, 0.08], to: [-0.52, -0.08], w: 0.165, pri: [black, "#2b2b31"], sec: ["#e6e5e1", "#9d9ea2"], great: ["#efeeea", "#b4b5b8"], mid: [black, "#34343b"], less: ["#1f1f25", "#34343b"], span: 1.36, chord: 0.46, fingers: true },
      tail: { n: 10, long: 0.36, wide: 0.05, spread: 0.2, lift: -0.16, step: 0.08, paint: plain("#1d1d22"), point: 0.2 },
      leg: { hip: [-0.02, -0.16], ankle: [-0.05, -0.29], foot: [0.02, -0.41], gap: 0.09, thick: 0.02, shin: "#7d746e", thigh: "#1f1f24", thighR: 0.085, toe: 0.13, toes: "walk" },
      extra: (kit) => {
        // Golilla blanca de plumón.
        for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; const up = Math.cos(a); kit.ball(kit.body, i % 3 ? "#f8f6f0" : "#e6e2d8", [0.222 - up * 0.052, 0.2 + up * 0.082, Math.sin(a) * 0.1], [0.036, 0.034, 0.036]); }
        // Cresta del macho y pliegues de la cara.
        for (const [x, y, sx, sy] of [[0.425, 0.395, 0.03, 0.026], [0.385, 0.41, 0.04, 0.03], [0.34, 0.405, 0.032, 0.02]] as const) kit.ball(kit.body, "#7a5450", [x, y, 0], [sx, sy, 0.012]);
        kit.ball(kit.body, "#b0675c", [0.36, 0.245, 0], [0.022, 0.034, 0.012]);
        for (const s of [-1, 1]) kit.wire(kit.body, "#8a5c56", [[0.335, 0.33, s * 0.066], [0.3, 0.305, s * 0.07], [0.28, 0.27, s * 0.062]], 0.007, 0.004);
      },
    };
  },
  "Flamenco chileno": () => {
    const [pink, pale, coral] = ["#f3b4ac", "#f8cfc6", "#ea6a5e"];
    return {
      spine: [[-0.25, 0.0, 0.04, 0.045], [-0.15, 0.015, 0.108, 0.1], [0.0, 0.01, 0.142, 0.126], [0.12, 0.0, 0.112, 0.1], [0.2, 0.02, 0.06, 0.056], [0.255, 0.1, 0.04, 0.038], [0.235, 0.2, 0.034, 0.032], [0.165, 0.3, 0.031, 0.029], [0.135, 0.41, 0.029, 0.027], [0.185, 0.505, 0.029, 0.027]],
      head: [0.25, 0.525, 0.043],
      paint: (p) => (p.u > 0.86 && p.q.x > 0.5 ? "#f6e2da" : p.u > 0.42 ? mix(pink, "#f4a79e", p.n * 0.6) : p.up > 0 ? mix(pink, coral, p.n * 0.2) : pale),
      bill: [[-0.1, 0.05, 0.5, 0.4], [0.7, 0.0, 0.5, 0.36], [1.25, -0.4, 0.5, 0.32], [1.5, -1.05, 0.34, 0.22], [1.44, -1.6, 0.03, 0.03]], billPaint: (k) => (k > 0.46 ? "#1d1a1b" : "#f3e6dc"),
      eye: { r: 0.0095, iris: "#f0d25a", at: [0.16, 0.16] },
      wing: { from: [0.14, 0.03], to: [-0.31, -0.02], w: 0.1, pri: ["#1d1a1c"], sec: ["#f2a79f", pale], great: ["#ef8a80", "#f6bdb4"], mid: [coral, "#f39a90"], less: [pink, pale], span: 0.7, chord: 0.24 },
      tail: { n: 8, long: 0.13, wide: 0.026, spread: 0.2, lift: -0.2, step: 0.1, paint: plain("#f6c4bb") },
      leg: { hip: [0.01, -0.1], ankle: [-0.015, -0.42], foot: [0.0, -0.84], gap: 0.045, thick: 0.0115, shin: "#a9adae", joint: "#d8505a", thigh: "#b3b1b0", thighR: 0.02, toe: 0.075, toes: "web" },
      extra: (kit) => {
        // Pies del color de las rodillas y plumas largas que caen sobre el ala.
        for (const s of [-1, 1]) { kit.ball(kit.legs, "#d8505a", [0.0, -0.838, s * 0.045], [0.017, 0.012, 0.017]); for (let i = 0; i < 5; i++) kit.wire(kit.rest, i % 2 ? coral : pink, [[0.0 - i * 0.03, 0.1 - i * 0.004, s * 0.09], [-0.14 - i * 0.02, 0.055 - i * 0.012, s * 0.11], [-0.27 - i * 0.012, -0.03 - i * 0.012, s * 0.07]], 0.013, 0.003); }
      },
    };
  },
  Suri: () => {
    const [brown, pale] = ["#a08a6c", "#cdbb9d"];
    return {
      spine: [[-0.27, -0.05, 0.05, 0.06], [-0.2, 0.0, 0.145, 0.14], [0.0, 0.03, 0.195, 0.18], [0.16, 0.02, 0.145, 0.13], [0.225, 0.075, 0.068, 0.062], [0.26, 0.17, 0.042, 0.038], [0.275, 0.28, 0.034, 0.031], [0.29, 0.38, 0.032, 0.029]],
      head: [0.325, 0.44, 0.045],
      paint: (p) => {
        if (p.u > 0.8) return p.q.y > 0.35 ? "#7d6a53" : p.up < -0.2 ? "#d9cbb2" : "#a89578";
        if (p.u > 0.5) return streak(p, "#b8a586", "#8b775b", 8, 0.3);
        return p.up < -0.35 ? "#efe6d4" : hash(Math.round(p.u * 34), Math.round(p.a * 7)) > 0.8 ? "#f3ecdc" : mix(brown, "#86715a", p.n);
      },
      bill: [[-0.05, 0.05, 0.36, 0.46], [0.6, 0.04, 0.24, 0.42], [1.15, -0.02, 0.17, 0.34], [1.42, -0.1, 0.05, 0.14]], billPaint: (k) => (k > 0.85 ? "#5d5145" : "#a99a84"),
      eye: { r: 0.0125, iris: "#5a3b22", at: [0.16, 0.2] },
      wing: { from: [0.13, 0.05], to: [-0.31, -0.07], w: 0.155, pri: ["#8a755c", "#b7a385", "#fbf6ea"], sec: ["#917c62", "#bba88a", "#fbf6ea"], great: ["#9a856a", "#c4b192", "#f6efe0"], mid: [brown, pale, "#f3ebda"], less: [brown, pale], span: 0.5, chord: 0.3 },
      leg: { hip: [-0.01, -0.1], ankle: [-0.07, -0.42], foot: [0.02, -0.76], gap: 0.075, thick: 0.0195, shin: "#c0ac8d", thigh: "#cbb999", thighR: 0.085, toe: 0.115, toes: "run", claw: "#4a4038" },
      extra: (kit) => {
        // Plumas sueltas y largas que cuelgan por detrás: no tiene cola.
        for (let i = 0; i < 44; i++) { const s = i % 2 ? 1 : -1; const [a, b] = [hash(i, 1), hash(i, 2)]; const x = -0.02 - a * 0.22; const y = 0.16 - b * 0.16 - a * 0.06; const z = s * (0.05 + b * 0.1); kit.wire(kit.body, i % 4 ? mix(brown, "#7d6850", b) : "#efe6d4", [[x, y, z], [x - 0.09, y - 0.035, z * 1.12], [x - 0.13 - a * 0.03, y - 0.13 - b * 0.05, z * 1.05]], 0.013, 0.002); }
        // Botas emplumadas hasta medio tarso.
        for (const s of [-1, 1]) kit.rod(kit.legs, "#cbb999", [-0.068, -0.41, s * 0.075], [-0.04, -0.53, s * 0.075], 0.029, 0.021, 10);
      },
    };
  },
  Bandurria: () => {
    const [buff, grey, black] = ["#e0bd7e", "#a3a4a2", "#1f1e22"];
    return {
      spine: [[-0.36, 0.0, 0.05, 0.055], [-0.22, 0.0, 0.122, 0.118], [-0.02, -0.01, 0.166, 0.15], [0.15, 0.05, 0.136, 0.122], [0.225, 0.15, 0.074, 0.07], [0.255, 0.24, 0.056, 0.053]],
      head: [0.305, 0.315, 0.067],
      paint: (p) => {
        const { q } = p;
        if (p.u > 0.76 && q.x > 0.32 && q.y < 0.42) return black;
        if (p.u > 0.8 && q.y > 0.35) return "#b8622f";
        if (p.u > 0.42) return p.up < -0.2 ? mix(buff, "#c98544", 0.45) : buff;
        if (p.u > 0.36) return p.up < 0.3 ? mix(buff, "#c98544", 0.6) : mix(buff, grey, 0.5);
        if (p.u > 0.27 && p.up < 0.2) return grey;
        if (p.up > 0) return scales(p, "#8f908f", "#77787a", 24, 8);
        return black;
      },
      bill: [[-0.1, 0.06, 0.3, 0.25], [0.9, 0.05, 0.19, 0.16], [1.9, -0.3, 0.15, 0.13], [2.7, -0.95, 0.11, 0.1], [3.15, -1.65, 0.02, 0.02]], billPaint: (k) => (k > 0.94 ? "#4a5a4a" : "#26282a"),
      eye: { r: 0.0145, iris: "#c2252a", at: [0.34, 0.2] },
      wing: { from: [0.16, 0.05], to: [-0.42, -0.02], w: 0.118, pri: [black], sec: ["#2b2b30", "#56575b"], great: ["#d9dad6", "#f3f2ec"], mid: ["#bfc0bd", "#e4e4df"], less: ["#a9aaa8", "#c9cac6"], span: 0.82, chord: 0.3 },
      tail: { n: 8, long: 0.22, wide: 0.044, spread: 0.16, lift: -0.06, step: 0.04, paint: plain(black), point: 0.2 },
      leg: { hip: [-0.01, -0.13], ankle: [-0.045, -0.27], foot: [0.02, -0.47], gap: 0.062, thick: 0.0145, shin: "#d0565a", thigh: "#26252a", thighR: 0.055, toe: 0.125, toes: "walk" },
      extra: (kit) => { kit.ball(kit.body, black, [0.355, 0.258, 0], [0.016, 0.027, 0.011]); },
    };
  },
  "Cisne de cuello negro": () => {
    const [white, black] = ["#fbfaf6", "#17161a"];
    return {
      spine: [[-0.42, 0.075, 0.03, 0.04], [-0.32, 0.05, 0.1, 0.12], [-0.06, 0.0, 0.17, 0.19], [0.16, 0.0, 0.142, 0.15], [0.265, 0.06, 0.074, 0.072], [0.3, 0.16, 0.047, 0.045], [0.275, 0.28, 0.039, 0.037], [0.255, 0.39, 0.036, 0.034], [0.275, 0.475, 0.038, 0.035]],
      head: [0.33, 0.515, 0.05],
      paint: (p) => {
        const { q } = p;
        if (p.u > 0.8 && within(q.y, 0.1, 0.32) && q.z > 0.4 && q.x < 0.42) return "#f4f1ea";
        // El límite con el blanco no es una línea recta.
        return p.u > 0.415 + Math.sin(p.a * 5) * 0.008 ? black : mix(white, "#e9e6dd", p.up < -0.3 ? 0.5 : p.n * 0.35);
      },
      bill: [[-0.05, 0.08, 0.4, 0.34], [0.6, 0.0, 0.26, 0.32], [1.25, -0.1, 0.15, 0.3], [1.62, -0.2, 0.05, 0.18]], billPaint: (k) => (k > 0.9 ? "#e6e2da" : k < 0.2 ? "#d3202c" : "#8397a3"),
      eye: { r: 0.0105, at: [0.3, 0.2] },
      wing: { from: [0.15, 0.06], to: [-0.44, 0.09], w: 0.125, pri: [white, "#dedbd2"], sec: [white, "#dedbd2"], great: [white, "#e2dfd6"], mid: ["#fdfcf9", "#e4e1d8"], less: ["#fdfcf9", "#e8e5dc"], span: 0.92, chord: 0.3 },
      tail: { n: 10, long: 0.16, wide: 0.034, spread: 0.3, lift: 0.3, step: 0.12, paint: plain("#f6f4ee") },
      leg: { hip: [-0.07, -0.13], ankle: [-0.1, -0.2], foot: [-0.04, -0.285], gap: 0.085, thick: 0.018, shin: "#d99a93", thigh: white, thighR: 0.055, toe: 0.15, toes: "web" },
      extra: (kit) => {
        // Carúncula roja, doble y brillante, en la base del pico.
        for (const s of [-1, 1]) { kit.ball(kit.body, "#d3202c", [0.391, 0.526, s * 0.012], [0.019, 0.021, 0.017]); kit.ball(kit.body, "#de3440", [0.402, 0.51, s * 0.011], [0.015, 0.015, 0.014]); }
      },
    };
  },
  Chucao: () => {
    const [brown, orange] = ["#4f3626", "#cf5f26"];
    return {
      spine: [[-0.23, 0.045, 0.05, 0.055], [-0.15, 0.015, 0.125, 0.125], [0.0, -0.01, 0.18, 0.168], [0.13, 0.05, 0.168, 0.158], [0.2, 0.14, 0.13, 0.126]],
      head: [0.265, 0.215, 0.12],
      paint: (p) => {
        const { q } = p;
        if (p.u > 0.68 && q.y > -1.1) {
          if (within(q.y, 0.2, 0.46) && q.z > 0.3 && q.x > -0.35) return "#d86f30";
          if (q.y > 0.16) return brown;
          if (q.y > -0.16) return q.x > 0.35 ? orange : "#5c3e2b";
          return p.up < 0.3 ? orange : brown;
        }
        if (p.up < -0.02 && p.u > 0.46) return orange;
        if (p.up < 0.05) return p.up < -0.86 ? "#d9d4ca" : bars(p, "#f1ede4", "#2a2624", 26);
        return p.up < 0.3 ? "#6b625a" : mix(brown, "#5f412d", p.n);
      },
      bill: [[0, 0.08, 0.23, 0.2], [0.42, 0.08, 0.16, 0.13], [0.76, 0.03, 0.08, 0.07], [1.0, -0.03, 0.012, 0.012]], billPaint: (_, up) => (up > 0 ? "#2a2422" : "#5f5650"),
      eye: { r: 0.0265, at: [0.38, 0.05] },
      wing: { from: [0.12, 0.05], to: [-0.23, 0.0], w: 0.1, pri: ["#4a3020", "#6d4a33"], sec: ["#52361f", "#75503a"], great: ["#553826"], mid: ["#553826"], less: [brown], span: 0.44, chord: 0.2 },
      tail: { n: 8, long: 0.25, wide: 0.034, spread: 0.18, lift: 0.95, step: 0.2, paint: plain("#33241b"), point: 0.5 },
      leg: { hip: [-0.02, -0.14], ankle: [-0.085, -0.265], foot: [0.02, -0.46], gap: 0.072, thick: 0.0155, shin: "#3d322c", thigh: "#7d726a", thighR: 0.065, toe: 0.14, toes: "walk", claw: "#5a4c42" },
    };
  },
  "Carpintero negro": () => {
    const [black, red] = ["#17171c", "#cc1f22"];
    return {
      spine: [[-0.34, -0.02, 0.05, 0.055], [-0.22, -0.01, 0.105, 0.105], [-0.03, 0.0, 0.138, 0.13], [0.13, 0.05, 0.12, 0.115], [0.215, 0.11, 0.077, 0.075]],
      head: [0.3, 0.17, 0.094],
      paint: (p) => (p.u > 0.71 ? (p.q.x < 0.9 ? red : "#7a1517") : p.up > 0 ? mix(black, "#2a2c3a", p.n * 0.7) : black),
      bill: [[-0.05, 0.12, 0.32, 0.28], [0.9, 0.12, 0.2, 0.17], [1.75, 0.08, 0.11, 0.1], [2.1, 0.06, 0.02, 0.05]], billPaint: (k, up) => mix("#4d4c4c", "#7f7c78", up > 0 ? k * 0.4 : k),
      eye: { r: 0.02, iris: "#f2c531", at: [0.3, 0.1] },
      wing: { from: [0.15, 0.04], to: [-0.4, -0.015], w: 0.105, pri: [black], sec: [black, "#24252d"], great: ["#1a1a20", "#2b2c36"], mid: ["#1c1c22", "#2b2c36"], less: ["#1c1c22"], span: 0.68, chord: 0.26 },
      tail: { n: 8, long: 0.36, wide: 0.032, spread: 0.12, lift: -0.2, step: 0.32, paint: plain("#141418"), point: 0.75 },
      leg: { hip: [0.0, -0.11], ankle: [-0.05, -0.17], foot: [0.01, -0.225], gap: 0.065, thick: 0.0145, shin: "#5c5a58", thigh: black, thighR: 0.05, toe: 0.1, toes: "climb" },
      extra: (kit) => {
        // Copete rojo del macho, vuelto hacia atrás.
        for (let i = 0; i < 11; i++) { const z = ((i % 3) - 1) * 0.018; const d = i * 0.0085; kit.wire(kit.body, i % 2 ? red : "#e0322f", [[0.325 - d * 1.2, 0.25 - d * 0.1, z], [0.262 - d, 0.3 - d * 0.35, z], [0.19 - d * 0.7, 0.318 - d * 0.85, z * 0.7], [0.165 - d * 0.4, 0.348 - d * 1.1, z * 0.3]], 0.0155, 0.0025); }
        // Terciarias blancas: el parche que se ve en la espalda.
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) kit.wire(kit.rest, "#f6f4ec", [[-0.05 - i * 0.012, 0.118 - i * 0.014, s * (0.075 + i * 0.013)], [-0.13 - i * 0.01, 0.103 - i * 0.015, s * (0.076 + i * 0.012)], [-0.22, 0.07 - i * 0.012, s * (0.055 + i * 0.01)]], 0.0165, 0.006);
      },
    };
  },
  "Gaviota garuma": () => {
    const grey = "#8f959a";
    return {
      spine: [[-0.37, 0.02, 0.04, 0.045], [-0.24, 0.01, 0.105, 0.105], [-0.02, -0.01, 0.152, 0.142], [0.14, 0.04, 0.134, 0.126], [0.225, 0.13, 0.092, 0.088]],
      head: [0.29, 0.2, 0.087],
      paint: (p) => {
        // Capucha clara de la época de cría.
        const hood = Math.max(0, Math.min(1, (p.u - 0.5) / 0.2));
        const base = mix(grey, "#e2e3e0", hood);
        if (hood === 1) return base;
        return p.up < 0 ? mix(base, "#a9aeb2", 0.6) : base;
      },
      bill: [[0, 0.1, 0.27, 0.22], [0.7, 0.12, 0.17, 0.14], [1.25, 0.07, 0.15, 0.1], [1.62, -0.1, 0.014, 0.014]], billPaint: plain("#17161a"),
      eye: { r: 0.0165, ring: "#f3f2ee", at: [0.32, 0.14] },
      wing: { from: [0.16, 0.05], to: [-0.52, 0.02], w: 0.1, pri: ["#1d1d21", "#2f3034"], sec: ["#5b6066", undefined, "#fbfaf6"], great: ["#74797f", "#878c92"], mid: ["#7d8288", "#8e9399"], less: ["#868b91"], span: 0.95, chord: 0.25 },
      tail: { n: 8, long: 0.23, wide: 0.04, spread: 0.13, lift: -0.02, step: 0.02, paint: (_, k) => (k > 0.93 ? "#f6f5f0" : k > 0.72 ? "#1d1d21" : "#90959a"), point: 0.2 },
      leg: { hip: [-0.01, -0.12], ankle: [-0.035, -0.23], foot: [0.02, -0.37], gap: 0.055, thick: 0.0115, shin: "#1d1b1d", thigh: "#8f959a", thighR: 0.04, toe: 0.095, toes: "web" },
    };
  },
};
export const MODELLED = Object.keys(PLANS);

let coat: THREE.Material | null = null;
export interface BirdRig {
  root: THREE.Group;
  /** Alto del centro del cuerpo con las patas en el suelo. */
  stand: number;
  /** Caja del ave posada, vista desde el centro del cuerpo. */
  box: THREE.Box3;
  /** Ángulo de aleteo, o `null` para plegar las alas y posarse. */
  flap: (angle: number | null) => void;
  dispose: () => void;
}
export function sculptBird(name: string): BirdRig {
  const kit = new Kit((PLANS[name] ?? PLANS.Loica)());
  kit.build();
  coat ??= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const root = new THREE.Group();
  const made: THREE.BufferGeometry[] = [];
  const mesh = (parts: THREE.BufferGeometry[], parent: THREE.Object3D = root) => {
    const geometry = merge(parts);
    made.push(geometry);
    const m = new THREE.Mesh(geometry, coat!);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  mesh(kit.body);
  const rest = mesh(kit.rest);
  const { hip, foot, thick } = kit.plan.leg;
  const legs = new THREE.Group();
  legs.position.set(hip[0], hip[1], 0);
  mesh(kit.legs, legs).position.set(-hip[0], -hip[1], 0);
  root.add(legs);
  const { from } = kit.plan.wing;
  const wings = ([1, -1] as const).map((side, i) => {
    const hinge = new THREE.Group();
    hinge.position.set(from[0] - 0.02, from[1] + 0.03, side * kit.side(...from) * 0.72);
    mesh(kit.open[i], hinge);
    hinge.visible = false;
    root.add(hinge);
    return { hinge, side };
  });
  const box = new THREE.Box3();
  for (const g of [made[0], made[1], made[2]]) { g.computeBoundingBox(); box.union(g.boundingBox!); }
  return {
    root, stand: thick * 1.05 - foot[1], box,
    flap: (angle) => {
      const flying = angle !== null;
      rest.visible = !flying;
      // En vuelo las patas van recogidas hacia atrás.
      legs.rotation.z = flying ? -1.25 : 0;
      for (const { hinge, side } of wings) { hinge.visible = flying; if (flying) hinge.rotation.x = -side * angle; }
    },
    dispose: () => made.forEach((g) => g.dispose()),
  };
}
