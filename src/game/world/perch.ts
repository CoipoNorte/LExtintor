import * as THREE from "three";

/** Sitio donde sentarse de verdad, en coordenadas del mueble: `y` es la tabla, `facing` hacia dónde se mira. */
export interface Perch { x: number; y: number; z: number; facing: number }
const STEP = 0.08, HIPS = 0.13, HEAD = 1.0, LOW = 0.2, HIGH = 0.68;
const DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0);
/** Los que se usan tendido o en el suelo: basta la tela. */
const FLAT: ReadonlySet<string> = new Set(["quilt", "beachspot", "blanket"]);

/**
 * Busca los asientos midiendo el propio modelo: una tabla plana a la altura de
 * sentarse, con aire encima y sitio para las piernas. Así vale para cualquier
 * mueble, y si mañana cambia el modelo no hay que tocar números.
 */
export function findPerches(model: THREE.Object3D, kind: string, w: number, d: number, /** Puntos que no pisan a nadie. */ free: (p: { x: number; z: number }) => boolean = () => true): Perch[] {
  model.updateMatrixWorld(true);
  const parts: THREE.Object3D[] = []; model.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
  const ray = new THREE.Raycaster(), from = new THREE.Vector3(), flat = FLAT.has(kind), low = flat ? 0.01 : LOW;
  const nx = Math.ceil((w / 2 + 0.3) / STEP), nz = Math.ceil((d / 2 + 0.3) / STEP), top = new Map<string, number>(), key = (i: number, j: number) => `${i},${j}`;
  // Se mira desde la altura de una mesa: lo de más arriba (toldos, copas) no cuenta.
  for (let i = -nx; i <= nx; i++) for (let j = -nz; j <= nz; j++) {
    ray.set(from.set(i * STEP, HIGH + 0.04, j * STEP), DOWN); ray.near = 0; ray.far = HIGH + 0.04;
    const y = ray.intersectObjects(parts, false)[0]?.point.y;
    if (y !== undefined && y >= low) top.set(key(i, j), y);
  }
  // Entre listón y listón hay rendijas: se tapan con lo que tengan al lado.
  for (const [i, j] of Array.from({ length: (nx * 2 + 1) * (nz * 2 + 1) }, (_, n) => [n % (nx * 2 + 1) - nx, Math.floor(n / (nx * 2 + 1)) - nz])) if (!top.has(key(i, j))) {
    const [a, b] = [top.get(key(i, j - 1)), top.get(key(i, j + 1))];
    if (a !== undefined && b !== undefined && Math.abs(a - b) < 0.05) top.set(key(i, j), (a + b) / 2);
  }
  const at = (x: number, z: number) => top.get(key(Math.round(x / STEP), Math.round(z / STEP)));
  const open = (x: number, y: number, z: number, dir: THREE.Vector3, far: number) => { ray.set(from.set(x, y, z), dir); ray.near = 0; ray.far = far; return !ray.intersectObjects(parts, false).length; };
  // Alrededor de una mesa se mira a la mesa.
  const table = kind === "parasol" || kind === "picnic";
  const found: Array<Perch & { score: number }> = [];
  for (const [k, y] of top) {
    const [i, j] = k.split(",").map(Number), x = i * STEP, z = j * STEP;
    if (!free({ x, z })) continue;
    if (![[HIPS, 0], [-HIPS, 0], [0, HIPS * 0.7], [0, -HIPS * 0.7]].every(([a, b]) => Math.abs((at(x + a, z + b) ?? -9) - y) < 0.05)) continue;
    if (!open(x, y + 0.03, z, UP, HEAD)) continue;
    if (table) { if (Math.hypot(x, z) < 0.4) continue; found.push({ x, y, z, score: 1, facing: kind === "picnic" ? (z > 0 ? Math.PI : 0) : Math.atan2(-x, -z) }); continue; }
    let best: { facing: number; score: number } | null = null;
    // Un banco mira hacia delante o hacia atrás, nunca de lado.
    for (const n of [0, 2]) {
      const facing = n * Math.PI / 2, [fx, fz] = [Math.sin(facing), Math.cos(facing)], dir = new THREE.Vector3(fx, 0, fz);
      // Por delante, las rodillas; por detrás, si hay respaldo, mejor.
      if (!flat && !open(x, y + 0.12, z, dir, 0.42)) continue;
      const lip = at(x + fx * 0.34, z + fz * 0.34), edge = lip === undefined || lip < y - 0.1 ? 0.5 : 0;
      const back = open(x, y + 0.22, z, dir.clone().negate(), 0.42) ? 0 : 1.4;
      // En una mesa con bancos se mira a la mesa.
      const board = open(x + fx * 0.3, y + 0.5, z + fz * 0.3, DOWN, 0.44) ? 0 : 0.8;
      const score = edge + back + board + (n === 0 ? 0.3 : 0);
      if (!best || score > best.score) best = { facing, score };
    }
    if (best) found.push({ x, y, z, facing: best.facing, score: best.score });
  }
  if (!found.length) return [];
  const best = Math.max(...found.map((f) => f.score));
  // Un sitio por persona: del montón de puntos buenos, los centros separados.
  const good = found.filter((f) => f.score > best - 0.35), seats: Perch[] = [];
  const middle = (f: Perch) => { const mates = good.filter((g) => Math.abs(g.y - f.y) < 0.05 && Math.hypot(g.x - f.x, g.z - f.z) < 0.3 && g.facing === f.facing); return { x: mates.reduce((a, g) => a + g.x, 0) / mates.length, z: mates.reduce((a, g) => a + g.z, 0) / mates.length, n: mates.length }; };
  for (const f of good.map((f) => ({ f, m: middle(f) })).sort((a, b) => b.m.n - a.m.n || Math.abs(a.f.x) - Math.abs(b.f.x))) {
    if (free(f.m) && seats.every((s) => Math.hypot(s.x - f.m.x, s.z - f.m.z) > 0.56)) seats.push({ x: f.m.x, y: f.f.y, z: f.m.z, facing: f.f.facing });
  }
  return seats;
}

/** De las coordenadas del mueble a las del mapa. */
export function perchAt(p: Perch, f: { x: number; z: number; rot: number }): Perch {
  const [c, s] = [Math.cos(f.rot), Math.sin(f.rot)];
  return { x: f.x + p.x * c + p.z * s, z: f.z - p.x * s + p.z * c, y: p.y, facing: p.facing + f.rot };
}
