import * as THREE from "three";

/**
 * Cuerpo de quien juega: la malla esculpida funde las piezas de un mismo color
 * en una sola superficie, y el esqueleto añade inercia a la cola y al tronco.
 */
const REACH = 0.055;
/**
 * Suaviza las normales entre piezas del mismo color que se tocan. Los vértices
 * casi iguales se juntan en muestras y los de una misma celda comparten vecinas:
 * comparar todos con todos congelaba el arranque medio minuto.
 */
export function blendNormals(geometry: THREE.BufferGeometry, reach = REACH): THREE.BufferAttribute {
  const { position: at, normal, color } = geometry.attributes;
  const count = at.count;
  const fine = reach / 4;
  const step = (v: number, size: number) => Math.floor(v / size) + 512;
  const tints = new Map<string, number>();
  const tint = new Uint16Array(count);
  if (color) for (let i = 0; i < count; i++) {
    const key = `${Math.round(color.getX(i) * 100)},${Math.round(color.getY(i) * 100)},${Math.round(color.getZ(i) * 100)}`;
    if (!tints.has(key)) tints.set(key, tints.size);
    tint[i] = tints.get(key)!;
  }
  // Muestra: suma de posición y normal, y cuántos vértices junta.
  interface Sample { x: number; y: number; z: number; nx: number; ny: number; nz: number; n: number }
  const samples = new Map<number, Sample>();
  const cells = new Map<number, { x: number; y: number; z: number; tint: number; vertices: number[]; samples: Sample[] }>();
  const cellKey = (x: number, y: number, z: number, t: number) => ((t * 1024 + x) * 1024 + y) * 1024 + z;
  for (let i = 0; i < count; i++) {
    const [x, y, z, nx, ny, nz] = [at.getX(i), at.getY(i), at.getZ(i), normal.getX(i), normal.getY(i), normal.getZ(i)];
    const [cx, cy, cz] = [step(x, reach), step(y, reach), step(z, reach)];
    const key = cellKey(cx, cy, cz, tint[i]);
    let cell = cells.get(key);
    if (!cell) cells.set(key, cell = { x: cx, y: cy, z: cz, tint: tint[i], vertices: [], samples: [] });
    cell.vertices.push(i);
    const side = (nx > 0 ? 1 : 0) + (ny > 0 ? 2 : 0) + (nz > 0 ? 4 : 0);
    const part = (step(x, fine) & 3) + (step(y, fine) & 3) * 4 + (step(z, fine) & 3) * 16;
    const id = key * 512 + part * 8 + side;
    const sample = samples.get(id);
    if (sample) { sample.x += x; sample.y += y; sample.z += z; sample.nx += nx; sample.ny += ny; sample.nz += nz; sample.n++; }
    else { const first = { x, y, z, nx, ny, nz, n: 1 }; samples.set(id, first); cell.samples.push(first); }
  }
  for (const s of samples.values()) { s.x /= s.n; s.y /= s.n; s.z /= s.n; }
  const out = new Float32Array(count * 3);
  for (const cell of cells.values()) {
    const near: Sample[] = [];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const beside = cells.get(cellKey(cell.x + a, cell.y + b, cell.z + c, cell.tint));
      if (beside) near.push(...beside.samples);
    }
    for (const i of cell.vertices) {
      const x = at.getX(i), y = at.getY(i), z = at.getZ(i), nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i);
      let sx = 0, sy = 0, sz = 0;
      for (const s of near) {
        const dx = s.x - x, dy = s.y - y, dz = s.z - z;
        const far = dx * dx + dy * dy + dz * dz;
        if (far >= reach * reach || s.nx * nx + s.ny * ny + s.nz * nz < 0) continue;
        const w = (1 - Math.sqrt(far) / reach) ** 2;
        sx += s.nx * w; sy += s.ny * w; sz += s.nz * w;
      }
      const size = Math.sqrt(sx * sx + sy * sy + sz * sz);
      out[i * 3] = size ? sx / size : nx; out[i * 3 + 1] = size ? sy / size : ny; out[i * 3 + 2] = size ? sz / size : nz;
    }
  }
  return new THREE.BufferAttribute(out, 3);
}
/** Cambia las normales de todo el personaje; las de fábrica se guardan para volver. */
export function sculptBody(root: THREE.Object3D, on: boolean) {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !(o.material instanceof THREE.MeshToonMaterial) || !o.geometry.attributes.color) return;
    const store = o.geometry.userData as { plain?: THREE.BufferAttribute; carved?: THREE.BufferAttribute };
    if (!on && !store.carved) return;
    store.plain ??= o.geometry.attributes.normal as THREE.BufferAttribute;
    store.carved ??= blendNormals(o.geometry);
    o.geometry.setAttribute("normal", on ? store.carved : store.plain);
  });
}

/** Cola con huesos: la malla se dobla de verdad, en vez de girar en bloque. */
export function boneTail(geometry: THREE.BufferGeometry, material: THREE.Material, path: THREE.Curve<THREE.Vector3>, count = 5) {
  const joints = Array.from({ length: count }, (_, i) => path.getPointAt(i / count));
  const bones = joints.map((p, i) => { const bone = new THREE.Bone(); bone.position.copy(i ? p.clone().sub(joints[i - 1]) : p); return bone; });
  bones.forEach((bone, i) => { if (i) bones[i - 1].add(bone); });
  const line = path.getSpacedPoints(40);
  const at = geometry.attributes.position; const v = new THREE.Vector3();
  const index = new Uint16Array(at.count * 4); const weight = new Float32Array(at.count * 4);
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i);
    let near = 0;
    for (let k = 1; k < line.length; k++) if (line[k].distanceToSquared(v) < line[near].distanceToSquared(v)) near = k;
    const s = Math.min(count - 1, Math.max(0, near / 40 * count - 0.5)); const low = Math.floor(s); const k = s - low;
    index.set([low, Math.min(count - 1, low + 1), 0, 0], i * 4); weight.set([1 - k, k, 0, 0], i * 4);
  }
  geometry.setAttribute("skinIndex", new THREE.BufferAttribute(index, 4)); geometry.setAttribute("skinWeight", new THREE.BufferAttribute(weight, 4));
  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.add(bones[0]); mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.frustumCulled = false;
  return { mesh, bones };
}

interface Bony { root: THREE.Object3D; body: THREE.Object3D; tail: THREE.Object3D[]; /** La cola no la mueve nadie más. */ loose: boolean }
/** Inercia: el tronco se inclina en las curvas y la cola llega tarde, hueso a hueso. */
export class Inertia {
  private last: number | null = null;
  private turn = 0;
  private chain: number[] = [];
  private speed: number[] = [];
  private lean = 0;
  update(rig: Bony, pace: number, time: number, dt: number, on: boolean) {
    const facing = rig.root.rotation.y;
    const step = this.last === null ? 0 : Math.atan2(Math.sin(facing - this.last), Math.cos(facing - this.last));
    this.last = facing;
    if (!on) { if (rig.loose) for (const bone of rig.tail) bone.rotation.set(0, 0, 0); return; }
    if (dt <= 0) return;
    dt = Math.min(dt, 0.04);
    this.turn += (Math.max(-9, Math.min(9, step / dt)) - this.turn) * Math.min(1, dt * 12);
    this.lean += (this.turn * Math.min(1, pace) * 0.028 - this.lean) * Math.min(1, dt * 9);
    rig.body.rotation.z -= this.lean;
    let push = -this.turn * 0.07;
    rig.tail.forEach((bone, i) => {
      const at = this.chain[i] ?? 0;
      this.speed[i] = ((this.speed[i] ?? 0) + (push - at) * 120 * dt) * Math.exp(-9 * dt);
      this.chain[i] = Math.max(-0.7, Math.min(0.7, at + this.speed[i] * dt));
      // Cada hueso persigue al anterior: la onda baja hasta la punta.
      push = this.chain[i] * 1.05;
      const wave = rig.loose ? Math.sin(time * 2.6 - i * 0.8) * 0.1 : 0;
      if (rig.loose) bone.rotation.set(Math.sin(time * 1.9 - i * 0.7) * 0.05, this.chain[i] + wave, 0); else bone.rotation.y += this.chain[i];
    });
  }
}
