import * as THREE from "three";
import type { Builder } from "../render/builder";

const eye = (b: Builder, g: THREE.Object3D, x: number, y: number, z: number, r: number, dir: THREE.Vector3) => {
  b.sphere(g, x, y, z, r, "#fffaf2");
  b.sphere(g, x + dir.x * r * 0.55, y + dir.y * r * 0.55, z + dir.z * r * 0.55, r * 0.68, "#2b2222");
  b.sphere(g, x + dir.x * r * 1.1 - r * 0.1, y + r * 0.35, z + dir.z * r * 1.1, r * 0.22, "#ffffff");
};

/** Pájaro de dibujo que mira hacia +x, para los juegos. Las especies de Chile están en `chileBirds.ts`. */
export function buildBird(b: Builder, coat = "#5f9fd0", belly = "#fbe9c8", wing = "#4a86b8") {
  const root = new THREE.Group();
  const [legs, long, girth, legColor] = [0.1, 0.17, 0.065, "#8a6a4a"];
  b.sphere(root, 0, 0, 0, 0.3, coat, 0.92).scale.x = 0.7;
  b.sphere(root, 0.06, -0.08, 0, 0.25, belly, 0.8).scale.x = 0.55;
  const [hx, hy, skull] = [0.24, 0.2, 0.21];
  b.sphere(root, hx, hy, 0, skull, coat);
  b.sphere(root, hx + 0.07, hy - 0.07, 0, skull * 0.72, belly, 0.8);
  b.taper(root, hx + skull * 0.86 + long / 2 - 0.02, hy - 0.03, 0, girth, 0.004, long, "#f0a23c", 8).rotation.z = -Math.PI / 2;
  for (const s of [-1, 1]) {
    eye(b, root, hx + skull * 0.43, hy + skull * 0.24, s * skull * 0.62, skull * 0.29, new THREE.Vector3(0.45, 0, s * 0.9));
    b.sphere(root, hx + 0.09, hy - 0.07, s * 0.17, 0.04, "#f4a39a", 0.6);
    b.cylinder(root, 0.02, -0.24 - legs / 2, s * 0.09, 0.02, legs + 0.06, legColor);
    for (const a of [-0.5, 0, 0.5]) { const toe = b.cylinder(root, 0.02 + Math.cos(a) * 0.055, -0.27 - legs, s * 0.09 + Math.sin(a) * 0.055, 0.013, 0.12, legColor); toe.rotation.set(0, -a, Math.PI / 2, "YXZ"); }
  }
  for (const [k, a] of [[-0.05, 0.25], [0, 0], [0.05, -0.2]]) { const f = b.sphere(root, -0.44, 0.05 + k, k, 0.05, wing, 0.6); f.scale.x = 0.32; f.rotation.z = a; }
  const wings = [-1, 1].map((s) => {
    const hinge = new THREE.Group();
    hinge.position.set(0, 0.06, s * 0.24);
    const w = b.sphere(hinge, -0.08, 0, s * 0.16, 0.17, wing, 0.24); w.scale.x = 0.36;
    const t = b.sphere(hinge, -0.16, 0.005, s * 0.24, 0.1, belly, 0.22); t.scale.x = 0.22;
    root.add(hinge);
    return { hinge, side: s };
  });
  return { root, /** Alto del centro del cuerpo con las patas en el suelo. */ stand: 0.27 + legs, flap: (a: number) => { for (const w of wings) w.hinge.rotation.x = -w.side * a; } };
}

/** Abeja redonda que mira a la cámara (+z). */
export function buildBee(b: Builder) {
  const root = new THREE.Group();
  b.sphere(root, 0, 0, 0, 0.3, "#f7c445", 0.92);
  for (const y of [-0.16, -0.02]) { const band = b.hoop(root, 0, y, 0, 0.27 - Math.abs(y) * 0.28, 0.045, "#4a3324"); band.rotation.x = Math.PI / 2; }
  b.sphere(root, 0, 0.26, 0.03, 0.24, "#ffd766");
  for (const s of [-1, 1]) {
    eye(b, root, s * 0.1, 0.29, 0.22, 0.065, new THREE.Vector3(0, 0, 1));
    b.sphere(root, s * 0.16, 0.2, 0.2, 0.04, "#f4a39a", 0.6);
    b.taper(root, s * 0.08, 0.54, 0.02, 0.013, 0.01, 0.18, "#4a3324", 5).rotation.z = -s * 0.35; b.sphere(root, s * 0.115, 0.63, 0.02, 0.032, "#4a3324");
    b.sphere(root, s * 0.1, -0.31, 0.06, 0.045, "#4a3324", 0.8);
  }
  b.hoop(root, 0, 0.205, 0.245, 0.04, 0.011, "#7a4a34", Math.PI).rotation.z = Math.PI;
  const wings = [-1, 1].map((s) => {
    const hinge = new THREE.Group();
    hinge.position.set(s * 0.16, 0.12, -0.14);
    const w = b.sphere(hinge, s * 0.24, 0.14, 0, 0.2, "#eef8fb", 0.75); w.scale.z = 0.05; w.rotation.z = s * 0.6;
    const v = b.sphere(hinge, s * 0.2, -0.04, 0, 0.13, "#dcf0f7", 0.7); v.scale.z = 0.05;
    root.add(hinge);
    return { hinge, side: s };
  });
  return { root, flap: (a: number) => { for (const w of wings) w.hinge.rotation.y = w.side * a; } };
}

/** Caracol de carreras que mira hacia +x. `shell` y `accent` lo distinguen. */
export function buildSnail(b: Builder, shell: string, accent: string) {
  const root = new THREE.Group();
  const flesh = new THREE.Group();
  root.add(flesh);
  const foot = b.sphere(flesh, 0.02, 0.075, 0, 0.13, "#efd9ae", 0.56); foot.scale.x = 0.98;
  b.taper(flesh, -0.46, 0.05, 0, 0.055, 0.006, 0.2, "#efd9ae", 7).rotation.z = Math.PI / 2;
  b.sphere(flesh, 0.42, 0.26, 0, 0.13, "#efd9ae", 1.35);
  for (const s of [-1, 1]) {
    b.taper(flesh, 0.47, 0.52, s * 0.07, 0.02, 0.016, 0.24, "#e3c894", 6).rotation.set(s * 0.18, 0, -0.18);
    eye(b, flesh, 0.5, 0.66, s * 0.095, 0.055, new THREE.Vector3(0.9, 0, s * 0.35));
    b.sphere(flesh, 0.5, 0.24, s * 0.09, 0.03, "#f4a39a", 0.6);
  }
  b.hoop(flesh, 0.545, 0.25, 0, 0.03, 0.009, "#9a6a4a", Math.PI).rotation.set(0, Math.PI / 2, Math.PI);
  const house = new THREE.Group();
  house.position.set(-0.05, 0.36, 0);
  b.sphere(house, 0, 0, 0, 0.29, shell).scale.z = 0.4;
  for (const s of [-1, 1]) for (const [r, c, z] of [[0.19, accent, 0.165], [0.11, shell, 0.19], [0.045, accent, 0.205]] as const) { const disc = b.sphere(house, 0.02, 0, s * z, r, c); disc.scale.z = 0.05; }
  root.add(house);
  // Banderín en la concha.
  b.cylinder(house, -0.1, 0.4, 0, 0.012, 0.34, "#7a5638");
  b.gable(house, -0.21, 0.42, 0, 0.14, 0.2, 0.014, accent).rotation.z = Math.PI / 2;
  return { root, flesh, house };
}
