import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Rescuees are excitable office conejitos in little worker vests. */

export interface RabbitRig {
  root: THREE.Group;
  body: THREE.Group;
  ears: THREE.Object3D;
  earL: THREE.Object3D;
  earR: THREE.Object3D;
  eyes: THREE.Object3D;
  arms: THREE.Object3D;
  bag: THREE.Object3D;
  dispose: () => void;
}

const C = {
  fur: "#f4eee3",
  furLight: "#faf7ef",
  pink: "#dfa5b4",
  nose: "#dd7e91",
  eye: "#24191a",
  vest: "#7fae85",
  vestTrim: "#e2f0cd",
  shirt: "#5a7288",
  bag: "#8a5d38",
};

const sphere = new THREE.SphereGeometry(1, 16, 12);
const capsule = new THREE.CapsuleGeometry(1, 2, 4, 10);
const box = new THREE.BoxGeometry(1, 1, 1);

function colorize(geometry: THREE.BufferGeometry, color: string) {
  const clone = geometry.clone();
  clone.deleteAttribute("uv");
  const c = new THREE.Color(color);
  const count = clone.attributes.position.count;
  const values = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    values[i * 3] = c.r;
    values[i * 3 + 1] = c.g;
    values[i * 3 + 2] = c.b;
  }
  clone.setAttribute("color", new THREE.BufferAttribute(values, 3));
  return clone;
}

function transform(geometry: THREE.BufferGeometry, pos: [number, number, number], scale: [number, number, number], rot: [number, number, number] = [0, 0, 0]) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...pos),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
    new THREE.Vector3(...scale)
  );
  geometry.applyMatrix4(m);
  return geometry;
}

export function createRabbit(mobile: boolean, options?: { scientist?: boolean }): RabbitRig {
  const scientist = options?.scientist === true;
  const pal = scientist
    ? { ...C, vest: "#eef2ee", vestTrim: "#7f97a8", fur: "#f6f0e6" }
    : C;
  const disposables: THREE.Material[] = [];
  const toon = new THREE.MeshToonMaterial({ vertexColors: true });
  disposables.push(toon);
  const root = new THREE.Group();
  const shadowGeo = new THREE.CircleGeometry(0.34, 16);
  const shadowMat = new THREE.MeshBasicMaterial({ color: "#26180f", transparent: true, opacity: 0.2, depthWrite: false });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.014;
  shadow.renderOrder = 3;
  root.add(shadow);
  disposables.push(shadowMat as THREE.Material);

  const body = new THREE.Group();
  root.add(body);
  const parts: THREE.BufferGeometry[] = [];
  const add = (geometry: THREE.BufferGeometry, color: string, pos: [number, number, number], scale: [number, number, number], rot: [number, number, number] = [0, 0, 0]) => parts.push(transform(colorize(geometry, color), pos, scale, rot));
  add(sphere, pal.fur, [0, 0.3, 0], [0.215, 0.24, 0.2]);
  add(sphere, pal.furLight, [0, 0.28, 0.14], [0.115, 0.13, 0.095]);
  // worker vest (el científico lleva bata clara)
  add(capsule, pal.vest, [0.135, 0.32, -0.02], [0.075, 0.085, 0.115]);
  add(capsule, pal.vest, [-0.135, 0.32, -0.02], [0.075, 0.085, 0.115]);
  add(box, pal.vestTrim, [0, 0.32, 0.165], [0.16, 0.045, 0.015]);
  add(box, pal.vestTrim, [0, 0.24, 0.125], [0.03, 0.22, 0.015]);
  // head
  add(sphere, pal.fur, [0, 0.65, 0.02], [0.235, 0.215, 0.205]);
  add(sphere, pal.furLight, [0, 0.56, 0.16], [0.13, 0.1, 0.09]);
  add(sphere, pal.nose, [0, 0.6, 0.24], [0.04, 0.03, 0.03]);
  // cheeks & eyes
  add(sphere, pal.pink, [0.14, 0.55, 0.13], [0.048, 0.028, 0.028], [0, 0.5, 0]);
  add(sphere, pal.pink, [-0.14, 0.55, 0.13], [0.048, 0.028, 0.028], [0, -0.5, 0]);
  for (const sx of [-1, 1]) {
    add(sphere, pal.eye, [sx * 0.085, 0.67, 0.18], [0.038, 0.048, 0.028]);
    add(sphere, "#ffffff", [sx * 0.085 - 0.012, 0.69, 0.206], [0.013, 0.013, 0.009]);
  }
  if (scientist) {
    // Lentes redondos de científico.
    const rimGeo = new THREE.TorusGeometry(0.064, 0.013, 8, 18);
    for (const sx of [-1, 1]) {
      const rim = transform(colorize(rimGeo, "#1d1d22"), [sx * 0.085, 0.665, 0.208], [1, 1, 1]);
      parts.push(rim);
      const arm = transform(colorize(box, "#1d1d22"), [sx * 0.185, 0.675, 0.16], [0.1, 0.014, 0.014]);
      parts.push(arm);
    }
    rimGeo.dispose();
    add(box, "#1d1d22", [0, 0.675, 0.212], [0.05, 0.014, 0.014]);
  }
  // arms
  add(capsule, pal.fur, [0.22, 0.35, 0.08], [0.048, 0.055, 0.048], [0.7, 0, 0.25]);
  add(capsule, pal.fur, [-0.22, 0.35, 0.08], [0.048, 0.055, 0.048], [0.7, 0, -0.25]);
  // feet
  add(sphere, pal.fur, [0.09, 0.06, 0.09], [0.07, 0.045, 0.11]);
  add(sphere, pal.fur, [-0.09, 0.06, 0.09], [0.07, 0.045, 0.11]);
  // satchel baked into the body: one draw call per conejito
  add(box, pal.bag, [-0.14, 0.34, -0.19], [0.16, 0.19, 0.08], [0, 0, 0.2]);
  add(box, "#5d4027", [-0.157, 0.448, -0.19], [0.14, 0.06, 0.09], [0, 0, 0.2]);
  const merged = mergeGeometries(parts, false)!;
  for (const part of parts) part.dispose();
  merged.computeBoundingSphere();
  const mesh = new THREE.Mesh(merged, toon);
  mesh.castShadow = !mobile;
  body.add(mesh);
  // disposable refs for cleanup
  (body as unknown as { disposeGeometry: () => void }).disposeGeometry = () => merged.dispose();

  const ears = new THREE.Group();
  ears.position.set(0, 0.78, 0.0);
  body.add(ears);
  const earGeometry = (side: number) => {
    const outer = transform(colorize(capsule, C.fur), [0, 0.095, 0], [0.06, 0.14, 0.035], [0.06, 0, -side * 0.22]);
    const inner = transform(colorize(capsule, C.pink), [0, 0.08, 0.02], [0.038, 0.095, 0.012], [0.06, 0, -side * 0.22]);
    const merged = mergeGeometries([outer, inner], false)!;
    outer.dispose();
    inner.dispose();
    return merged;
  };
  const earGeoL = earGeometry(-1);
  const earGeoR = earGeometry(1);
  const earL = new THREE.Group();
  const earR = new THREE.Group();
  earL.position.set(-0.085, 0, 0);
  earR.position.set(0.085, 0, 0);
  earL.rotation.z = 0.12;
  earR.rotation.z = -0.12;
  earL.add(new THREE.Mesh(earGeoL, toon));
  earR.add(new THREE.Mesh(earGeoR, toon));
  ears.add(earL, earR);

  const eyes = new THREE.Object3D();
  eyes.position.set(0, 0.68, 0.18);
  body.add(eyes);

  const arms = new THREE.Object3D();
  body.add(arms);

  const bag = new THREE.Group();
  body.add(bag);

  const dispose = () => {
    merged.dispose();
    earGeoL.dispose();
    earGeoR.dispose();
    shadowGeo.dispose();
    for (const material of disposables) material.dispose();
  };
  return { root, body, ears, earL, earR, eyes, arms, bag, dispose };
}

export type RabbitMood = "panic" | "walk" | "safe";

export function animateRabbit(rig: RabbitRig, mood: RabbitMood, panicked: boolean, walk: number, t: number, dt: number) {
  const dance = mood === "safe";
  const cheerHop = dance ? Math.abs(Math.sin(t * 7.5)) * 0.2 : 0;
  const hop = walk > 0 ? (dance ? Math.max(Math.abs(Math.sin(t * 9)) * 0.1, cheerHop) : Math.abs(Math.sin(t * 9)) * 0.1) : cheerHop;
  const breathe = 1 + Math.sin(t * 5.2) * 0.04;
  const tremble = panicked ? Math.sin(t * 24) * 0.025 : 0;
  rig.body.position.set(tremble, hop, 0);
  rig.body.rotation.z = tremble * 0.5 + (dance ? Math.sin(t * 7.5) * 0.16 : walk > 0 ? Math.sin(t * 9) * 0.07 : 0);
  rig.body.rotation.x = mood === "safe" ? -0.08 + Math.sin(t * 3) * 0.06 : walk > 0 ? 0.12 : 0;
  rig.body.scale.set(1 / breathe, breathe, 1 / breathe);
  rig.earL.rotation.z = 0.12 + Math.sin(t * 2.8) * 0.08 + (panicked ? Math.sin(t * 15) * 0.14 : 0) + (walk > 0 ? 0.3 : (mood === "safe" ? 0.24 : 0));
  rig.earR.rotation.z = -0.12 + Math.sin(t * 3.1 + 1) * 0.08 - (panicked ? Math.sin(t * 15 + 1.3) * 0.14 : 0) - (walk > 0 ? 0.3 : (mood === "safe" ? -0.24 : 0));
  rig.ears.rotation.x = panicked ? -0.18 : walk > 0 ? 0.45 : (mood === "safe" ? -0.25 : -0.06);
  rig.bag.rotation.z = 0.2 + (panicked ? Math.sin(t * 20) * 0.08 : (mood === "safe" ? Math.sin(t * 6.5) * 0.15 : Math.sin(t * 4) * 0.05));
  rig.bag.position.y = 0.34 + Math.sin(t * 4) * 0.015;
  void dt;
}
