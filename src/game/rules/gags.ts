import * as THREE from "three";
import type { Builder } from "../render/builder";
import { mergeSolid } from "../render/mergeSolid";
import { animateRabbit, createRabbit, type RabbitRig } from "../actors/npc";
import { BASE_LOOK, COATS, type RabbitLook } from "../actors/rabbitCast";

/**
 * Gags mudos: escenas de unos segundos que ocurren al fondo mientras se juega.
 * Nadie habla, nadie los anuncia y no sirven para nada. Solo dan risa.
 */
export interface Pose {
  /** Avance por la calle del gag, en metros, y cuánto se aparta de ella. */
  s: number; side?: number; y?: number;
  /** Hacia dónde mira: 1 avanza, -1 vuelve, 0 mira a cámara. */
  face: number; walk?: number;
  /** Tumbado (0 a 1), giro completo, aplastado y brazos en alto. */
  flat?: number; spin?: number; squash?: number; arms?: number; hidden?: boolean;
  sign?: string;
}
interface PropMove { s: number; side?: number; y: number; turn?: number; roll?: number; hidden?: boolean }
export interface Gag { id: string; span: number; cast: readonly Partial<RabbitLook>[]; scale?: readonly number[]; act: (t: number) => Pose[]; props?: readonly PropName[]; move?: (t: number) => PropMove[]; /** Golpes, con su sonido. */ beats?: ReadonlyArray<readonly [at: number, sound: "thud" | "pickup" | "spread" | "step"]> }
type PropName = "plank" | "box" | "pizzas" | "pizza" | "bottle" | "carrot" | "tape" | "cone";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => { const c = clamp(v); return c * c * (3 - 2 * c); };
/** Recorrido por tramos: [instante, sitio]. */
const track = (t: number, ...keys: ReadonlyArray<readonly [number, number]>) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [a, from] = keys[i - 1], [b, to] = keys[i]; return from + (to - from) * smooth((t - a) / (b - a)); }
  return keys[keys.length - 1][1];
};
/** Camino a paso parejo, sin frenar en cada punto. */
const line = (t: number, a: number, b: number, from: number, to: number) => from + (to - from) * clamp((t - a) / (b - a));

const WORKER: Partial<RabbitLook> = { outfit: "overalls", cloth: "#e8a23a", trim: "#fff6e4", head: "cap", headColor: "#e8a23a" };
const CLOUD: Partial<RabbitLook> = { ...COATS.vizcacha, outfit: "coat", cloth: "#5b5470", trim: "#c9bfe0", head: "none" } as Partial<RabbitLook>;
export const GAGS: readonly Gag[] = [
  // El tablón: gira para mirar, el otro se agacha. Gira otra vez, y el otro ya se había levantado.
  { id: "tablon", span: 11, cast: [WORKER, {}], props: ["plank"],
    act: (t) => { const s = t < 4 ? line(t, 0, 4, -4, 0) : t < 8 ? 0 : line(t, 8, 11, 0, 4.6), down = t > 7 ? smooth((t - 7) / 0.18) * (1 - smooth((t - 9.2) / 0.5)) : 0;
      return [{ s, face: t > 4.4 && t < 5.6 ? -1 : t > 6.7 && t < 7.7 ? 0 : 1, walk: t < 4 || t > 8 ? 1 : 0, arms: 0.55, sign: t > 4.4 && t < 5.4 ? "?" : t > 7.3 && t < 8 ? "…" : undefined },
        { s: -1.55, face: 1, squash: t > 4.5 && t < 5.9 ? 0.5 * smooth((t - 4.5) / 0.15) * (1 - smooth((t - 5.6) / 0.3)) : 0, flat: down, sign: t > 4.3 && t < 5.2 ? "!" : t > 5.9 && t < 6.7 ? "♪" : t > 7.3 && t < 9.2 ? "✶ ✶" : undefined, hidden: t < 0.2 }]; },
    move: (t) => { const s = t < 4 ? line(t, 0, 4, -4, 0) : t < 8 ? 0 : line(t, 8, 11, 0, 4.6); return [{ s, y: 0.86, turn: t > 4.4 && t < 5.6 ? Math.PI * smooth((t - 4.4) / 0.4) : t >= 5.6 && t < 7.4 ? Math.PI * (1 + smooth((t - 6.8) / 0.35)) : 0 }]; },
    beats: [[7.05, "thud"]] },
  // Una caja con patas. Nadie sospecha.
  { id: "caja", span: 10, cast: [CLOUD], props: ["box"],
    act: (t) => { const s = track(t, [0, -4], [2.4, -1.6], [3.8, -1.6], [5.4, 0.3], [7, 0.3], [8.6, 5]); return [{ s, face: 1, walk: t < 2.4 || t > 3.8 && t < 5.4 ? 0.7 : t > 7 ? 2 : 0, squash: 0.35, sign: t > 6 && t < 7 ? "!" : undefined, hidden: t > 9.4 }]; },
    move: (t) => { const s = track(t, [0, -4], [2.4, -1.6], [3.8, -1.6], [5.4, 0.3], [7, 0.3], [8.6, 5]), go = t < 2.4 || t > 3.8 && t < 5.4 || t > 7; return [{ s, y: 0.52 + (go ? Math.abs(Math.sin(t * 9)) * 0.06 : -0.12 * smooth((t % 3.8 - 2.4) * 4)), turn: t > 5.5 && t < 7 ? Math.sin((t - 5.5) * 5) * 0.4 : 0, hidden: t > 9.4 }]; } },
  // Torre de pizzas. Tropieza. Se salva una: en la cabeza.
  { id: "pizzas", span: 9.5, cast: [{ outfit: "apron", cloth: "#d64a3a", trim: "#fff6e4", head: "cap", headColor: "#d64a3a" }], props: ["pizzas", "pizza"],
    act: (t) => { const s = t < 4 ? line(t, 0, 4, -4, 0) : t < 6.6 ? 0.4 : line(t, 6.6, 9.5, 0.4, 5); return [{ s, face: t > 5.6 && t < 6.6 ? 0 : 1, walk: t < 4 || t > 6.6 ? 1 : 0, arms: t < 4.1 ? 0.6 : 0, flat: smooth((t - 4) / 0.2) * (1 - smooth((t - 5) / 0.5)), sign: t > 3.7 && t < 4.3 ? "!" : t > 5.7 && t < 6.6 ? "…" : undefined }]; },
    move: (t) => [{ s: t < 4 ? line(t, 0, 4, -3.65, 0.35) : 0.35 + (t - 4) * 2.6, y: t < 4 ? 0.62 : 0.62 + (t - 4) * 1.6 - (t - 4) ** 2 * 5, roll: t < 4 ? Math.sin(t * 4) * 0.14 : (t - 4) * -4, hidden: t > 4.75 },
      { s: t < 5 ? 0.4 : t < 6.6 ? 0.4 : line(t, 6.6, 9.5, 0.4, 5), y: t < 4.2 ? 4 : t < 5.55 ? 4.2 - clamp((t - 4.4) / 1.15) ** 2 * 2.95 : 1.24 + Math.sin(Math.min(1, (t - 5.55) * 5) * Math.PI) * 0.08, turn: t * 5 * (t < 5.55 ? 1 : 0), hidden: t < 4.2 }],
    beats: [[4.1, "thud"], [5.55, "pickup"]] },
  // «¿Y este seguro para qué será?»
  { id: "cohete", span: 9, cast: [{ outfit: "vest", cloth: "#d2442f", trim: "#fff6e4", head: "cap", headColor: "#f0c040" }], props: ["bottle"],
    act: (t) => { const s = t < 2 ? line(t, 0, 2, -3.4, -1.2) : t < 3.9 ? -1.2 : t < 4.9 ? line(t, 3.9, 4.9, -1.2, 5) : t < 6.4 ? 5 : line(t, 6.4, 7.6, 5, -5); return [{ s, side: t > 6 ? 1.1 : 0, y: t > 3.9 && t < 5 || t > 6.4 ? 0.34 : 0, face: t > 6.2 ? 1 : 1, walk: t < 2 ? 1 : 0, arms: t > 2 ? 0.8 : 0.3, spin: t > 6.4 ? (t - 6.4) * 9 : 0, flat: t > 3.9 && t < 5 ? 0.55 : 0, sign: t > 2.3 && t < 3.3 ? "?" : t > 3.5 && t < 4.2 ? "!" : undefined, hidden: t > 5 && t < 6.3 || t > 7.7 }]; },
    move: (t) => { const s = t < 2 ? line(t, 0, 2, -3.1, -0.9) : t < 3.9 ? -0.9 : t < 4.9 ? line(t, 3.9, 4.9, -0.9, 5.3) : line(t, 6.4, 7.6, 5.2, -4.8); return [{ s, side: t > 6 ? 1.1 : 0, y: t > 3.9 ? 0.9 : 0.55, roll: t > 3.9 ? 1.4 : 0, hidden: t > 5 && t < 6.3 || t > 7.7 }]; },
    beats: [[3.9, "spread"], [6.4, "spread"]] },
  // Persigue a quien le quitó la zanahoria. Y vuelve perseguido.
  { id: "zanahoria", span: 10, cast: [{ outfit: "vest", cloth: "#4f8fae" }, { ...WORKER }], scale: [0.62, 1.05], props: ["carrot"],
    act: (t) => { const go = t < 4.4; return [{ s: go ? line(t, 0, 3, -4.5, 5) : line(t, 5.9, 9, 5, -5), face: go ? 1 : -1, walk: 2, arms: go ? 0.9 : 0.5, hidden: t > 3.2 && t < 5.8 || t > 9.2, sign: !go && t > 6.4 && t < 7.4 ? "♪" : undefined },
      { s: go ? line(t, 0.9, 4, -4.5, 5) : line(t, 5.2, 8.2, 5, -5), face: go ? 1 : -1, walk: 2, arms: go ? 0.8 : 1, hidden: t < 0.8 || t > 4.2 && t < 5.1 || t > 8.4, sign: go && t > 1.6 && t < 2.6 ? "¡¡" : !go && t > 5.7 && t < 7 ? "!" : undefined }]; },
    move: (t) => { const go = t < 4.4; return [{ s: go ? line(t, 0, 3, -4.3, 5.2) : line(t, 5.9, 9, 4.8, -5.2), y: go ? 1.02 : 1.1, roll: go ? 0.4 : -0.5 + Math.sin(t * 14) * 0.5, hidden: t > 3.2 && t < 5.8 || t > 9.2 }]; } },
  // Mide el bosque. La cinta tiene otra opinión.
  { id: "cinta", span: 9, cast: [CLOUD], props: ["tape", "cone"],
    act: (t) => { const hit = smooth((t - 4.6) / 0.16); return [{ s: t < 3 ? line(t, 0.4, 3, -2, 1.6) : t < 7 ? 1.6 : line(t, 7, 9, 1.6, 4.8), face: t > 3 && t < 6.9 ? -1 : 1, walk: t > 0.4 && t < 3 || t > 7 ? 1 : 0, arms: t < 4.6 ? 0.5 : 0, flat: hit * (1 - smooth((t - 6) / 0.5)), sign: t > 3.6 && t < 4.4 ? "✓" : t > 4.8 && t < 6 ? "✶ ✶" : t > 6.4 && t < 7.2 ? "…" : undefined }]; },
    move: (t) => [{ s: t < 4.5 ? -2 : track(t, [4.5, -2], [4.62, 1.5]), y: t < 4.5 ? 0.1 : 0.7, hidden: t > 6 }, { s: -2.2, y: 0, roll: t > 4.5 ? smooth((t - 4.5) / 0.3) * 1.5 : 0 }],
    beats: [[4.62, "thud"]] },
  // «Pase usted.» «No, usted.» Los dos al mismo lado, otra vez. Uno se tumba y asunto resuelto.
  { id: "pase", span: 11, cast: [{ outfit: "vest", cloth: "#4f8fae" }, WORKER],
    act: (t) => { const side = track(t, [2, 0], [2.4, 0.55], [3.1, 0.55], [3.5, -0.55], [4.2, -0.55], [4.6, 0.55], [5.3, 0.55], [5.6, 0]), down = smooth((t - 6.2) / 0.5) * (1 - smooth((t - 8.2) / 0.5)), hop = t > 7 && t < 8 ? Math.sin((t - 7) * Math.PI) * 0.7 : 0;
      return [{ s: t < 2 ? line(t, 0, 2, -4, -0.6) : t < 7 ? -0.6 : t < 8 ? line(t, 7, 8, -0.6, 1.9) : line(t, 8, 10.8, 1.9, 5), side, y: hop, face: 1, walk: t < 2 || t > 2 && t < 5.6 || t > 8 ? 1 : 0, arms: hop ? 0.9 : 0, sign: t > 3.5 && t < 4.2 ? "!" : t > 5.6 && t < 6.6 ? "?" : undefined },
        { s: t < 2 ? line(t, 0, 2, 4, 0.6) : t < 8.9 ? 0.6 : line(t, 8.9, 11, 0.6, -3), side, face: -1, walk: t < 5.6 || t > 8.9 ? 1 : 0, flat: down, sign: t > 4.2 && t < 5 ? "!" : t > 5.5 && t < 6.3 ? "…" : t > 8.2 && t < 9.2 ? "♪" : undefined }]; } },
  // Uno mira el cielo. Otro se para a mirar qué mira. No hay nada. El primero se va.
  { id: "cielo", span: 11.5, cast: [{}, { outfit: "apron", cloth: "#3f8f78", trim: "#fff6e4" }, { ...CLOUD }], scale: [0.95, 1.02, 0.9],
    act: (t) => { const up = (from: number, to: number) => 0.16 * smooth((t - from) / 0.4) * (1 - smooth((t - to) / 0.4));
      return [{ s: t < 7 ? 0 : line(t, 7, 10, 0, -4.8), face: t > 7 ? -1 : 1, walk: t > 7 ? 1 : 0, flat: up(0.6, 6.4), sign: t > 1 && t < 2 ? "!" : t > 6.5 && t < 7.4 ? "♪" : undefined },
        { s: t < 2.6 ? line(t, 0, 2.6, -4.4, -0.9) : -0.9, side: 0.5, face: t > 9 ? 0 : 1, walk: t < 2.6 ? 1 : 0, flat: up(2.8, 8.8), sign: t > 2.9 && t < 3.8 ? "?" : t > 9.2 && t < 10.6 ? "…" : undefined },
        { s: t < 4.6 ? line(t, 1.2, 4.6, 4.8, 0.95) : 0.95, side: 0.35, face: t > 9.3 ? 0 : -1, walk: t > 1.2 && t < 4.6 ? 1 : 0, flat: up(4.8, 9), sign: t > 4.9 && t < 5.8 ? "??" : t > 9.5 && t < 10.8 ? "…" : undefined }]; } },
  // Lanza la caja de pizza, orgulloso. La caja vuelve.
  { id: "bumeran", span: 9, cast: [{ outfit: "apron", cloth: "#d64a3a", trim: "#fff6e4", head: "cap", headColor: "#d64a3a" }], props: ["pizza"],
    act: (t) => { const s = t < 2 ? line(t, 0, 2, -4, -1.4) : t < 7 ? -1.4 : line(t, 7, 9, -1.4, 2); return [{ s, face: t > 4.2 && t < 5 ? 0 : 1, walk: t < 2 || t > 7 ? 1 : 0, arms: t > 2.3 && t < 3 ? 1 : t > 4.2 && t < 5 ? 0.9 : 0.3, flat: smooth((t - 5.05) / 0.16) * (1 - smooth((t - 6.2) / 0.5)), sign: t > 4.1 && t < 4.95 ? "♪" : t > 5.1 && t < 6.3 ? "✶ ✶" : undefined }]; },
    move: (t) => { const out = t > 2.8 && t < 5.05; return [{ s: t < 2 ? line(t, 0, 2, -3.65, -1.05) : t < 2.8 ? -1.05 : out ? -1.05 + Math.sin((t - 2.8) / 2.25 * Math.PI) * 5.8 : t < 7 ? -1.9 : line(t, 7, 9, -1.4, 2), side: out ? Math.sin((t - 2.8) / 2.25 * Math.PI * 2) * 0.7 : 0, y: t < 2.8 ? 0.7 : out ? 0.95 : t < 7 ? 0.08 : 1.24, turn: out ? (t - 2.8) * 14 : 0 }]; },
    beats: [[2.8, "spread"], [5.05, "thud"]] },
];

const PROPS: Record<PropName, (b: Builder, g: THREE.Object3D) => void> = {
  plank: (b, g) => { b.soft(g, 0, 0, 0.2, 0.2, 0.07, 3.3, "#c99a5e", 0.02); for (const z of [-1.35, 1.75]) b.box(g, 0, 0.002, z, 0.21, 0.075, 0.16, "#e8584a", false); },
  box: (b, g) => { b.soft(g, 0, 0.1, 0, 0.86, 0.86, 0.86, "#c99a5e", 0.03); b.box(g, 0, 0.535, 0, 0.2, 0.012, 0.87, "#e6cfa4", false); for (const x of [-0.12, 0.12]) b.box(g, x, 0.24, 0.432, 0.1, 0.05, 0.012, "#241b14", false); b.box(g, 0, -0.1, 0.434, 0.42, 0.14, 0.01, "#fff6e4", false); },
  pizzas: (b, g) => { for (let i = 0; i < 7; i++) b.soft(g, Math.sin(i * 1.9) * 0.05, i * 0.1, Math.cos(i * 2.3) * 0.05, 0.6, 0.085, 0.6, i % 2 ? "#fff6e4" : "#efe0c2", 0.015); },
  pizza: (b, g) => { b.soft(g, 0, 0, 0, 0.6, 0.085, 0.6, "#fff6e4", 0.015); b.box(g, 0, 0.045, 0, 0.34, 0.006, 0.34, "#d64a3a", false); },
  bottle: (b, g) => { b.cylinder(g, 0, 0, 0, 0.11, 0.42, "#d2342f"); b.cylinder(g, 0, 0.25, 0, 0.04, 0.1, "#33343a"); b.soft(g, 0, 0.3, 0.05, 0.04, 0.04, 0.16, "#33343a", 0.01); b.cylinder(g, 0, 0.02, 0, 0.113, 0.12, "#fff6e4"); },
  carrot: (b, g) => { b.taper(g, 0, 0, 0, 0.03, 0.09, 0.46, "#ee8434"); for (const x of [-0.05, 0, 0.05]) b.sphere(g, x, 0.28, 0, 0.05, "#7fb158", 1.6); },
  tape: (b, g) => { b.cylinder(g, 0, 0, 0, 0.12, 0.08, "#f0c040").rotation.x = Math.PI / 2; b.box(g, 0, -0.08, 0.02, 0.05, 0.05, 0.5, "#fffaf0", false); },
  cone: (b, g) => { b.soft(g, 0, 0.03, 0, 0.36, 0.05, 0.36, "#e8752a", 0.01); b.taper(g, 0, 0.27, 0, 0.03, 0.13, 0.46, "#f28a3c"); b.taper(g, 0, 0.3, 0, 0.07, 0.095, 0.1, "#fffaf0"); },
};

export interface GagHost {
  group: THREE.Group; builder: Builder; mobile: boolean;
  /** Letrero sobre una cabeza, en coordenadas del mundo; sin texto, se quita. */
  sign: (i: number, text: string | null, x: number, y: number, z: number) => void;
  sound: (name: "thud" | "pickup" | "spread" | "step", x: number, z: number) => void;
  puff: (x: number, z: number) => void;
}

/** Una función en marcha: su elenco nace, hace lo suyo y se va. */
export class GagShow {
  time = 0;
  private rigs: RabbitRig[];
  private props: THREE.Group[] = [];
  private material = new THREE.MeshLambertMaterial({ vertexColors: true });
  private beat = 0;
  private turn: number;
  constructor(private host: GagHost, readonly gag: Gag, private at: { x: number; z: number; angle: number }, private eye: number) {
    this.rigs = gag.cast.map((look, i) => {
      const rig = createRabbit(host.mobile, { look: { ...BASE_LOOK, ...look } });
      rig.root.scale.setScalar(gag.scale?.[i] ?? 0.95);
      host.group.add(rig.root);
      return rig;
    });
    this.turn = at.angle;
    for (const name of gag.props ?? []) {
      const raw = new THREE.Group(); PROPS[name](host.builder, raw); raw.updateMatrixWorld(true);
      const parts: THREE.Mesh[] = []; raw.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
      const g = new THREE.Group(), geometry = mergeSolid(parts);
      if (geometry) { const mesh = new THREE.Mesh(geometry, this.material); mesh.castShadow = !host.mobile; g.add(mesh); }
      g.rotation.order = "YXZ";
      host.group.add(g); this.props.push(g);
    }
  }
  private place(s: number, side = 0) { const { x, z, angle } = this.at; return { x: x + Math.sin(angle) * s + Math.cos(angle) * side, z: z + Math.cos(angle) * s - Math.sin(angle) * side }; }

  /** Falso cuando baja el telón. */
  update(dt: number, t: number): boolean {
    this.time += dt;
    const { gag, host, time } = this;
    if (time >= gag.span) return false;
    gag.act(time).forEach((p, i) => {
      const rig = this.rigs[i], { x, z } = this.place(p.s, p.side);
      const grow = smooth(time / 0.3) * smooth((gag.span - time) / 0.3);
      rig.root.visible = !p.hidden;
      animateRabbit(rig, p.walk ? "walk" : "safe", false, p.walk ?? 0, t, dt);
      const facing = p.face === 0 ? this.eye : p.face > 0 ? this.turn : this.turn + Math.PI;
      const size = (gag.scale?.[i] ?? 0.95) * Math.max(0.01, grow), sq = p.squash ?? 0;
      rig.root.position.set(x, (p.y ?? 0) + (p.flat ?? 0) * 0.16, z);
      rig.root.rotation.set(-(p.flat ?? 0) * 1.45, facing + (p.spin ?? 0), 0, "YXZ");
      rig.root.scale.set(size * (1 + sq * 0.25), size * (1 - sq * 0.55), size * (1 + sq * 0.25));
      if (p.arms) { rig.armL.rotation.set(-2.5 * p.arms, 0, -0.15); rig.armR.rotation.set(-2.5 * p.arms, 0, 0.15); }
      host.sign(i, !p.hidden && p.sign || null, x, (p.y ?? 0) + (1.45 - (p.flat ?? 0) * 0.85) * size, z);
    });
    gag.move?.(time).forEach((p, i) => {
      const g = this.props[i], { x, z } = this.place(p.s, p.side);
      g.visible = !p.hidden; g.position.set(x, p.y, z); g.rotation.set(p.roll ?? 0, this.turn + (p.turn ?? 0), 0, "YXZ");
      g.scale.setScalar(Math.max(0.01, smooth(time / 0.3) * smooth((gag.span - time) / 0.3)));
    });
    while (gag.beats && this.beat < gag.beats.length && time >= gag.beats[this.beat][0]) {
      const lead = gag.act(time)[0], { x, z } = this.place(lead.s, lead.side);
      host.sound(gag.beats[this.beat++][1], x, z); host.puff(x, z);
    }
    return true;
  }
  dispose() {
    this.rigs.forEach((rig, i) => { this.host.sign(i, null, 0, 0, 0); rig.root.removeFromParent(); rig.dispose(); });
    for (const g of this.props) { for (const o of g.children) if (o instanceof THREE.Mesh) o.geometry.dispose(); g.removeFromParent(); }
    this.material.dispose();
  }
}
