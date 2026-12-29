import * as THREE from "three";
import { findDecor, type Placed } from "./home";
import { fits, HOME_PLANS, homeKeep, turned } from "../world/homeLevel";

/** Paso de la rejilla, en metros. */
export const STEP = 0.25;
const WALL = 0.5, NEAR = 0.2, REACH = 2.6;
/** Lo que se está alineando: una raya en el suelo, de `from` a `to`. */
export interface Guide { axis: "x" | "z"; at: number; from: number; to: number; wall: boolean }
export interface Snap { x: number; z: number; r: number; ok: boolean; guides: Guide[] }
interface Face { axis: "x" | "z"; at: number; sign: 1 | -1; r: number; from: number; to: number }

/** Caras de pared a las que se puede arrimar algo, con el giro que lo deja de espaldas a ellas. */
function faces(floor: Placed["floor"]): Face[] {
  const { w, d, walls } = HOME_PLANS[floor];
  const face = (axis: "x" | "z", at: number, sign: 1 | -1, from: number, to: number): Face => ({ axis, at, sign, r: axis === "z" ? (sign > 0 ? 0 : 2) : sign > 0 ? 1 : 3, from, to });
  return [
    face("z", -d / 2 + 0.18, 1, -w / 2, w / 2), face("x", -w / 2 + 0.18, 1, -d / 2, d / 2), face("z", d / 2 - 0.18, -1, -w / 2, w / 2), face("x", w / 2 - 0.18, -1, -d / 2, d / 2),
    ...walls.flatMap((o) => o.d > o.w
      ? ([1, -1] as const).map((s) => face("x", o.x + s * (o.w / 2 + 0.01), s, o.z - o.d / 2, o.z + o.d / 2))
      : ([1, -1] as const).map((s) => face("z", o.z + s * (o.d / 2 + 0.01), s, o.x - o.w / 2, o.x + o.w / 2))),
  ];
}
const grid = (n: number) => Math.round(n / STEP) * STEP;
/** Casillas de alrededor, de la más cercana a la más lejana. */
const AROUND = Array.from({ length: 49 }, (_, i) => ({ x: (i % 7 - 3) * STEP, z: (Math.floor(i / 7) - 3) * STEP })).filter((o) => o.x || o.z).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));

/**
 * Imán: arrima a la pared (y gira para darle la espalda, si `free`), alinea con
 * los muebles vecinos y, si nada de eso queda cerca, usa la rejilla. Cuando el
 * sitio está ocupado busca el hueco libre más próximo.
 */
export function magnet(p: Placed, others: readonly Placed[], free = true, player?: { x: number; z: number }): Snap {
  const def = findDecor(p.piece)!, rug = def.kind === "homerug", plan = HOME_PLANS[p.floor];
  const along = (f: Face) => f.axis === "x" ? p.z : p.x, across = (f: Face) => f.axis === "x" ? p.x : p.z;
  const list = faces(p.floor).filter((f) => (across(f) - f.at) * f.sign > 0 && along(f) > f.from && along(f) < f.to);
  let { r } = p;
  if (free && !rug) {
    const close = list.map((f) => ({ f, gap: (across(f) - f.at) * f.sign - def.d / 2 })).filter((o) => o.gap < WALL).sort((a, b) => a.gap - b.gap);
    // Si ya da la espalda a una pared cercana, no se gira por estar en un rincón.
    if (close.length && !close.some((o) => o.f.r === r)) r = close[0].f.r;
  }
  const size = turned({ ...p, r }), half = { x: size.w / 2, z: size.d / 2 }, guides: Guide[] = [];
  const mates = others.filter((o) => o.floor === p.floor && o !== p).map((o) => { const s = turned(o); return { x: o.x, z: o.z, hx: s.w / 2, hz: s.d / 2, rug: findDecor(o.piece)!.kind === "homerug" }; });
  const limit = { x: plan.w / 2 - 0.18 - half.x, z: plan.d / 2 - 0.18 - half.z };
  const hold = (axis: "x" | "z", n: number) => Math.max(-limit[axis], Math.min(limit[axis], n));
  const settle = (axis: "x" | "z", spot: { x: number; z: number }) => {
    const other = axis === "x" ? "z" : "x", raw = p[axis];
    const wall = list.filter((f) => f.axis === axis).map((f) => ({ f, gap: (raw - f.at) * f.sign - half[axis] })).filter((o) => o.gap < (rug ? 0.2 : WALL * 0.8)).sort((a, b) => a.gap - b.gap)[0];
    if (wall) { guides.push({ axis, at: wall.f.at, from: spot[other] - half[other], to: spot[other] + half[other], wall: true }); return wall.f.at + wall.f.sign * half[axis]; }
    let best: { at: number; line: number; gap: number; from: number; to: number } | null = null;
    for (const o of mates) {
      const [h, k] = axis === "x" ? [o.hx, o.hz] : [o.hz, o.hx], away = Math.abs(o[other] - spot[other]) - k - half[other];
      if (away > REACH) continue;
      const options: Array<[at: number, line: number]> = [[o[axis], o[axis]]];
      for (const s of [-1, 1]) {
        if (!rug && !o.rug && away < 0) options.push([o[axis] + s * (h + half[axis]), o[axis] + s * h]);
        else options.push([o[axis] + s * (h - half[axis]), o[axis] + s * h]);
      }
      for (const [at, line] of options) { const gap = Math.abs(at - raw); if (gap < (best?.gap ?? NEAR)) best = { at, line, gap, from: Math.min(o[other] - k, spot[other] - half[other]), to: Math.max(o[other] + k, spot[other] + half[other]) }; }
    }
    if (!best) return hold(axis, grid(raw));
    guides.push({ axis, at: best.line, from: best.from, to: best.to, wall: false });
    return hold(axis, best.at);
  };
  const spot = { x: hold("x", p.x), z: hold("z", p.z) };
  spot.x = settle("x", spot); spot.z = settle("z", spot);
  const free_ = (x: number, z: number) => fits({ ...p, x, z, r }, others, player);
  if (free_(spot.x, spot.z)) return { ...spot, r, ok: true, guides };
  for (const o of AROUND) { const x = hold("x", spot.x + o.x), z = hold("z", spot.z + o.z); if (free_(x, z)) return { x, z, r, ok: true, guides: [] }; }
  return { ...spot, r, ok: false, guides: [] };
}

/** Lo que se ve al decorar: rejilla suave alrededor del mueble, pasos que dejar libres y rayas de alineación. */
export class DecorGrid {
  readonly group = new THREE.Group();
  private mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private lines: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private zones: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private lay = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  constructor(floor: Placed["floor"]) {
    const { w, d } = HOME_PLANS[floor];
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.36, d - 0.36).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uAt: { value: new THREE.Vector2() }, uReach: { value: 2 }, uOk: { value: 1 } },
      vertexShader: "varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        uniform vec2 uAt; uniform float uReach; uniform float uOk; varying vec2 vAt;
        float net(vec2 p, float cell, float wide) { vec2 q = abs(fract(p / cell - 0.5) - 0.5) * cell; vec2 w = fwidth(p); vec2 k = 1.0 - smoothstep(vec2(wide), vec2(wide) + w, q); return max(k.x, k.y); }
        void main() {
          float lines = max(net(vAt, 0.25, 0.004) * 0.35, net(vAt, 1.0, 0.012));
          float fade = 1.0 - smoothstep(uReach * 0.35, uReach, distance(vAt, uAt));
          gl_FragColor = vec4(mix(vec3(1.0, 0.62, 0.5), vec3(1.0, 0.98, 0.9), uOk), lines * (0.14 + 0.62 * fade));
          #include <colorspace_fragment>
        }`,
    }));
    this.mesh.position.y = 0.045;
    const flat = (color: number, opacity: number, count: number) => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }), count); m.frustumCulled = false; return m; };
    const keep = homeKeep(floor);
    this.zones = flat(0xf0a03c, 0.2, Math.max(1, keep.length));
    keep.forEach((k, i) => this.zones.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(k.x, 0.04 + i * 0.0004, k.z), this.lay, new THREE.Vector3(k.w, k.d, 1))));
    this.zones.count = keep.length;
    this.lines = flat(0x5fd0ff, 0.95, 4); this.lines.count = 0; this.lines.renderOrder = 3;
    this.group.add(this.mesh, this.zones, this.lines);
  }
  update(snap: Snap, reach: number) {
    const { uAt, uReach, uOk } = this.mesh.material.uniforms;
    (uAt.value as THREE.Vector2).set(snap.x, snap.z); uReach.value = reach + 1.8; uOk.value = snap.ok ? 1 : 0;
    this.lines.count = Math.min(4, snap.guides.length);
    snap.guides.slice(0, 4).forEach((g, i) => { const mid = (g.from + g.to) / 2, long = g.to - g.from, wide = g.wall ? 0.07 : 0.035; this.lines.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(g.axis === "x" ? g.at : mid, 0.06, g.axis === "x" ? mid : g.at), this.lay, new THREE.Vector3(g.axis === "x" ? wide : long, g.axis === "x" ? long : wide, 1))); });
    this.lines.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.group.removeFromParent(); for (const m of [this.mesh, this.lines, this.zones]) { m.geometry.dispose(); m.material.dispose(); } this.lines.dispose(); this.zones.dispose(); }
}
