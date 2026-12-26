import * as THREE from "three";

/**
 * Cuerpo de quien juega: la malla esculpida funde las piezas de un mismo color
 * en una sola superficie, y el esqueleto añade inercia a la cola y al tronco.
 */
const REACH = 0.055;
export function blendNormals(geometry: THREE.BufferGeometry, reach = REACH): THREE.BufferAttribute {
  const [at, normal, color] = [geometry.attributes.position, geometry.attributes.normal, geometry.attributes.color];
  const cells = new Map<number, number[]>();
  const cell = (x: number, y: number, z: number) => ((Math.floor(x / reach) + 512) << 20) | ((Math.floor(y / reach) + 512) << 10) | (Math.floor(z / reach) + 512);
  for (let i = 0; i < at.count; i++) { const k = cell(at.getX(i), at.getY(i), at.getZ(i)); const list = cells.get(k); if (list) list.push(i); else cells.set(k, [i]); }
  const out = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) {
    const [x, y, z, nx, ny, nz] = [at.getX(i), at.getY(i), at.getZ(i), normal.getX(i), normal.getY(i), normal.getZ(i)];
    let [sx, sy, sz] = [0, 0, 0];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const j of cells.get(cell(x + a * reach, y + b * reach, z + c * reach)) ?? []) {
      const far = Math.hypot(at.getX(j) - x, at.getY(j) - y, at.getZ(j) - z);
      if (far >= reach || color && Math.abs(color.getX(j) - color.getX(i)) + Math.abs(color.getY(j) - color.getY(i)) + Math.abs(color.getZ(j) - color.getZ(i)) > 0.02) continue;
      const [mx, my, mz] = [normal.getX(j), normal.getY(j), normal.getZ(j)];
      if (mx * nx + my * ny + mz * nz < 0) continue;
      const w = (1 - far / reach) ** 2;
      sx += mx * w; sy += my * w; sz += mz * w;
    }
    const size = Math.hypot(sx, sy, sz) || 1;
    out.set(sx || sy || sz ? [sx / size, sy / size, sz / size] : [nx, ny, nz], i * 3);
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
