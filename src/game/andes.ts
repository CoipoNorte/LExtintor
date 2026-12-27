import * as THREE from "three";

/** Azar fijo: la cordillera es la misma todos los días. */
const dice = (n: number) => { const v = Math.sin(n * 91.7 + 4.1) * 43758.5453; return v - Math.floor(v); };

/**
 * La cordillera de los Andes, al oriente. Tres filas de cumbres con nieve; las
 * de atrás, más altas y más azules. `far`: silueta en el horizonte, que
 * acompaña a la cámara; si no, cerros de verdad en el borde del mapa.
 */
export function buildAndes(far: boolean, toward: 1 | -1, edge = 0): { group: THREE.Group; dispose(): void } {
  const group = new THREE.Group(), junk: Array<{ dispose(): void }> = [];
  const rows = far
    ? [{ at: 128, high: 22, wide: 21, color: "#8fa0b4" }, { at: 142, high: 36, wide: 27, color: "#a3b3c6" }]
    : [{ at: edge + 17, high: 10, wide: 17, color: "#8c8a68" }, { at: edge + 31, high: 21, wide: 22, color: "#8f8577" }, { at: edge + 45, high: 34, wide: 28, color: "#8e90a0" }];
  rows.forEach(({ at, high, wide, color }, row) => {
    const position: number[] = [], paint: number[] = [];
    const base = new THREE.Color(color), shade = base.clone().multiplyScalar(0.84), snow = new THREE.Color("#fbfcff"), cold = new THREE.Color("#d3deee");
    const half = far ? 165 : 110;
    const face = (a: number[], b: number[], c: number[], tint: THREE.Color) => { position.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) paint.push(tint.r, tint.g, tint.b); };
    for (let x = -half, i = 0; x < half; x += wide * 0.62, i++) {
      const n = i + row * 57, h = high * (0.72 + dice(n) * 0.5), w = wide * (0.8 + dice(n + 9) * 0.5), cx = x + (dice(n + 3) - 0.5) * wide * 0.4;
      const peak = [cx + (dice(n + 5) - 0.5) * w * 0.3, h, at + w * 0.35], left = [cx - w * 0.75, -2, at + w * 0.2], right = [cx + w * 0.75, -2, at + w * 0.2], foot = [cx + (dice(n + 7) - 0.5) * w * 0.4, -2, at - w * 0.3];
      const mix = (p: number[], k: number) => p.map((v, j) => peak[j] + (v - peak[j]) * k);
      // La nieve baja en picos: por las quebradas llega más abajo.
      const line = row === 0 && !far ? 0 : 0.26 + dice(n + 11) * 0.16;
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
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: !far });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false; mesh.userData.dynamic = true; if (far) mesh.renderOrder = -5 - row;
    group.add(mesh); junk.push(geometry, material);
  });
  return { group, dispose: () => junk.forEach((j) => j.dispose()) };
}
/** De noche, la misma cordillera a la luz de la luna. */
export function dimAndes(group: THREE.Group, night: boolean) {
  group.traverse((o) => { if (o instanceof THREE.Mesh) (o.material as THREE.MeshBasicMaterial).color.set(night ? "#4a5878" : "#ffffff"); });
}
