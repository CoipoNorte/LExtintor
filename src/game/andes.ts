import * as THREE from "three";

/** Azar fijo: la cordillera es la misma todos los días. */
const dice = (n: number) => { const v = Math.sin(n * 91.7 + 4.1) * 43758.5453; return v - Math.floor(v); };

export interface Andes { group: THREE.Group; dispose(): void }
/** Ondas de cresta afilada, suaves y repetibles. */
const wave = (x: number, seed: number) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return dice(i + seed) * (1 - k) + dice(i + 1 + seed) * k; };
const ridge = (x: number, seed: number) => { const at = (s: number, o: number) => 1 - Math.abs(wave(x * s, seed + o) * 2 - 1); return at(1, 0) * 0.58 + at(2.3, 40) * 0.28 + at(5.1, 80) * 0.14; };
export const ANDES_REACH = 215;
/**
 * La cordillera del horizonte: tres cordones que abrazan el oriente, con sus
 * espolones, quebradas y nieve. Más alta que cualquier copa, para que desde
 * cualquier claro se sepa dónde está el este.
 */
function buildRange(): Andes {
  const group = new THREE.Group(), junk: Array<{ dispose(): void }> = [], sun = new THREE.Vector3(-0.55, 0.62, -0.56);
  const rows = [
    { at: 104, deep: 26, high: 20, step: 26, seed: 3, low: "#7f9474", top: "#94a08c", snow: 2 },
    { at: 124, deep: 30, high: 41, step: 34, seed: 211, low: "#8593a0", top: "#a4a6ae", snow: 0.6 },
    { at: 142, deep: 30, high: 64, step: 43, seed: 467, low: "#9aaac0", top: "#b4bccb", snow: 0.42 },
  ];
  const [a, b, c, u, v, n] = Array.from({ length: 6 }, () => new THREE.Vector3()), tint = new THREE.Color(), white = new THREE.Color("#ffffff"), cold = new THREE.Color("#c3d2ea");
  rows.forEach(({ at, deep, high, step, seed, low, top, snow }, row) => {
    const cols = 96, bands = 9, half = 152, point = (i: number, j: number, out: THREE.Vector3) => {
      const k = j / bands, x = (i / cols * 2 - 1) * half + (dice(i * 7 + j * 31 + seed) - 0.5) * 2.2 * k, crest = high * (0.42 + ridge(x / step, seed) * 0.72);
      // Los espolones bajan de la cumbre y dejan quebradas entre medio.
      const spur = (ridge(x / step * 2.6 + k * 0.7, seed + 900) - 0.5) * Math.sin(k * Math.PI);
      const y = crest * ((1 - k) ** 1.35) * (1 + spur * 0.75) - 3 * k;
      return out.set(x, y, at - deep * (k + spur * 0.35) - (x / half) ** 2 * at * 0.42);
    };
    const position: number[] = [], paint: number[] = [], base = new THREE.Color(low), stone = new THREE.Color(top);
    const face = (p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3) => {
      n.crossVectors(u.subVectors(q, p), v.subVectors(r, p)).normalize(); if (n.z > 0) n.negate();
      const y = (p.y + q.y + r.y) / 3 / high, light = Math.max(0, n.dot(sun)), frost = y + (dice(p.x * 3.1 + p.y) - 0.5) * 0.16 + n.y * 0.12;
      if (frost > snow) tint.copy(cold).lerp(white, Math.min(1, light * 1.25)); else tint.copy(base).lerp(stone, Math.min(1, y * 1.4)).multiplyScalar(0.72 + light * 0.42);
      position.push(...p.toArray(), ...q.toArray(), ...r.toArray()); for (let i = 0; i < 3; i++) paint.push(tint.r, tint.g, tint.b);
    };
    for (let i = 0; i < cols; i++) for (let j = 0; j < bands; j++) {
      face(point(i, j, a), point(i + 1, j, b), point(i, j + 1, c)); face(point(i + 1, j, a), point(i + 1, j + 1, b), point(i, j + 1, c));
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3)); geometry.setAttribute("color", new THREE.Float32BufferAttribute(paint, 3));
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }), mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false; mesh.userData.dynamic = true; mesh.renderOrder = -5 - row;
    group.add(mesh); junk.push(geometry, material);
  });
  return { group, dispose: () => junk.forEach((j) => j.dispose()) };
}

/**
 * La cordillera de los Andes, al oriente. Tres filas de cumbres con nieve; las
 * de atrás, más altas y más azules. `far`: silueta en el horizonte, que
 * acompaña a la cámara (`buildRange`); si no, cerros de verdad en el borde del mapa.
 */
export function buildAndes(far: boolean, toward: 1 | -1, edge = 0): Andes {
  if (far) return buildRange();
  const group = new THREE.Group(), junk: Array<{ dispose(): void }> = [];
  const rows = [{ at: edge + 17, high: 10, wide: 17, color: "#8c8a68" }, { at: edge + 31, high: 21, wide: 22, color: "#8f8577" }, { at: edge + 45, high: 34, wide: 28, color: "#8e90a0" }];
  rows.forEach(({ at, high, wide, color }, row) => {
    const position: number[] = [], paint: number[] = [];
    const base = new THREE.Color(color), shade = base.clone().multiplyScalar(0.84), snow = new THREE.Color("#fbfcff"), cold = new THREE.Color("#d3deee");
    const half = 110;
    const face = (a: number[], b: number[], c: number[], tint: THREE.Color) => { position.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) paint.push(tint.r, tint.g, tint.b); };
    for (let x = -half, i = 0; x < half; x += wide * 0.62, i++) {
      const n = i + row * 57, h = high * (0.72 + dice(n) * 0.5), w = wide * (0.8 + dice(n + 9) * 0.5), cx = x + (dice(n + 3) - 0.5) * wide * 0.4;
      const peak = [cx + (dice(n + 5) - 0.5) * w * 0.3, h, at + w * 0.35], left = [cx - w * 0.75, -2, at + w * 0.2], right = [cx + w * 0.75, -2, at + w * 0.2], foot = [cx + (dice(n + 7) - 0.5) * w * 0.4, -2, at - w * 0.3];
      const mix = (p: number[], k: number) => p.map((v, j) => peak[j] + (v - peak[j]) * k);
      // La nieve baja en picos: por las quebradas llega más abajo.
      const line = row === 0 ? 0 : 0.26 + dice(n + 11) * 0.16;
      for (const [a, b, lit] of [[left, foot, true], [foot, right, false]] as const) {
        face(a, b, peak, lit ? base : shade);
        if (!line) continue;
        const lift = (p: number[]) => [p[0], p[1] + 0.05, p[2] - 0.12], white = lit ? snow : cold;
        const [p, m, q] = [mix(a, line), mix(a.map((v, j) => (v + b[j]) / 2), line * 0.62), mix(b, line * 1.25)];
        face(lift(p), lift(m), lift(peak), white); face(lift(m), lift(q), lift(peak), white);
      }
    }
    if (toward < 0) for (let i = 2; i < position.length; i += 3) position[i] *= -1;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(paint, 3));
    geometry.computeVertexNormals();
    // El tinte ya lleva luz y sombra: así de lejos nada más hace falta.
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false; mesh.userData.dynamic = true;
    group.add(mesh); junk.push(geometry, material);
  });
  return { group, dispose: () => junk.forEach((j) => j.dispose()) };
}
/** De noche, la misma cordillera a la luz de la luna. */
/** `low`: color del cielo a ras de suelo; al atardecer, la nieve se pone rosada. */
export function dimAndes(group: THREE.Group, night: boolean, low?: THREE.Color) {
  const tone = new THREE.Color(night ? "#4a5878" : "#ffffff"); if (low && !night) tone.lerp(low, 0.3);
  group.traverse((o) => { if (o instanceof THREE.Mesh) (o.material as THREE.MeshBasicMaterial).color.copy(tone); });
}
