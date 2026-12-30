import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { mergeSolid } from "../src/game/render/mergeSolid";
import { CLEAR_ALPHA, covers, GHOST_ALPHA, SeeThrough, spied, spyRays } from "../src/game/render/seeThrough";
import { signAlpha, ViewCam } from "../src/game/render/viewCam";

const ISO = new THREE.Vector3(1.18, 1.62, 1.18).normalize();
const box = (x: number, y: number, z: number, w: number, h: number, d: number) => new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(x, y, z), new THREE.Vector3(w, h, d));

it("un cartel pegado a la cámara se desvanece y de lejos se ve entero", () => {
  expect(signAlpha(0.5)).toBe(0);
  expect(signAlpha(3)).toBe(1);
});

describe("ver a través de lo que tapa", () => {
  const house = { boxes: [box(0, 1.5, 0, 3, 3, 3)], bound: box(0, 1.5, 0, 3, 3, 3) };
  it("tapa por detrás, no por delante ni de lejos", () => {
    expect(covers(house, { x: -2, y: 0, z: -2 }, ISO, 40)).toBe(true);
    expect(covers(house, { x: 2.2, y: 0, z: 2.2 }, ISO, 40)).toBe(false);
    expect(covers(house, { x: -7, y: 0, z: -7 }, ISO, 40)).toBe(false);
    // Con la cámara cerca, lo que queda más allá no molesta.
    expect(covers(house, { x: -2, y: 0, z: -2 }, ISO, 0.4)).toBe(false);
  });

  it("solo se apaga el elemento que tapa, y al salir queda todo como estaba", () => {
    const cube = (x: number, h: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2, h, 2), new THREE.MeshLambertMaterial({ color: "#884422" })); m.position.set(x, h / 2, 0); m.updateMatrixWorld(true); return m; };
    const parts = [cube(0, 3), cube(20, 3)];
    const merged = mergeSolid(parts)!;
    const before = [...merged.index!.array];
    const group = new THREE.Group();
    const see = new SeeThrough(group, false);
    parts.forEach((p, i) => see.add(merged, i * 36, 36, [new THREE.Box3().setFromObject(p)]));
    const behind = { x: -1.6, y: 0, z: -1.6 };
    for (let i = 0; i < 80; i++) see.update(1 / 60, behind, ISO, 40, true);
    expect(group.children).toHaveLength(2); // el cristal y su capa de profundidad
    const ghost = group.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
    expect(ghost.material.opacity).toBeCloseTo(GHOST_ALPHA, 1);
    expect([...ghost.geometry.index!.array]).toEqual(before.slice(0, 36));
    expect([...merged.index!.array].slice(0, 36).every((v) => v === 0)).toBe(true);
    expect([...merged.index!.array].slice(36)).toEqual(before.slice(36));
    for (let i = 0; i < 80; i++) see.update(1 / 60, { x: 8, y: 0, z: 8 }, ISO, 40, true);
    expect(group.children).toHaveLength(0);
    expect([...merged.index!.array]).toEqual(before);
  });
});

it("al hablar, tampoco se tapa a quien habla; al terminar todo vuelve", () => {
  const wall = new THREE.Mesh(new THREE.BoxGeometry(2, 3, 0.2), new THREE.MeshLambertMaterial({ color: "#884422" })); wall.position.set(0, 1.5, 0); wall.updateMatrixWorld();
  const merged = mergeSolid([wall])!, group = new THREE.Group(), see = new SeeThrough(group, false);
  see.add(merged, 0, 36, [new THREE.Box3().setFromObject(wall)]);
  const me = { x: 8, y: 0, z: 8 }, other = { from: { x: -0.6, y: 0, z: -0.6 }, dir: ISO, reach: 40 };
  for (let i = 0; i < 80; i++) see.update(1 / 60, me, ISO, 40, true);
  expect(group.children).toHaveLength(0);
  for (let i = 0; i < 80; i++) see.update(1 / 60, me, ISO, 40, true, null, [other]);
  expect((group.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>).material.opacity).toBeCloseTo(CLEAR_ALPHA, 1);
  // La mesa donde se come no se aclara, aunque quien acompaña quede detrás.
  for (let i = 0; i < 80; i++) see.update(1 / 60, me, ISO, 40, true, null, [other], { x: 0, z: 0 });
  expect(group.children).toHaveLength(0);
});

describe("vistas", () => {
  it("cada cámara se coloca en su sitio y «adelante» es hacia donde mira", () => {
    const cam = new ViewCam();
    const right = new THREE.Vector3();
    const ahead = new THREE.Vector3();
    for (const mode of ["left", "right", "first", "third"] as const) {
      cam.mode = mode;
      cam.reset(0);
      cam.place({ x: 0, z: 0 }, 0, 1, 0);
      cam.axes(right, ahead);
      const look = cam.eye.getWorldDirection(new THREE.Vector3());
      expect(look.x).toBeCloseTo(0);
      expect(look.z).toBeGreaterThan(0.85);
      expect(ahead.z).toBeCloseTo(1);
      const side = cam.eye.position.dot(right);
      expect(Math.sign(Math.round(side * 10))).toBe(mode === "left" ? -1 : mode === "right" ? 1 : 0);
      if (mode === "first") expect(Math.hypot(cam.eye.position.x, cam.eye.position.z)).toBeLessThan(0.01);
      else expect(cam.eye.position.z).toBeLessThan(-1.5);
    }
    // Girar a la derecha lleva la mirada hacia la derecha de antes.
    cam.look(0.3, 0);
    cam.axes(new THREE.Vector3(), ahead);
    expect(ahead.dot(right)).toBeGreaterThan(0.2);
  });
});

it("con binoculares solo desaparecen los árboles cercanos que tapan la vista", () => {
  const tree = (x: number, z: number) => { const box = new THREE.Box3(new THREE.Vector3(x - 1, 0, z - 1), new THREE.Vector3(x + 1, 5, z + 1)); return { boxes: [box], bound: box }; };
  const spy = { from: { x: 0, y: 4.5, z: 0 }, rays: spyRays(Math.PI, -0.05, 0.26), reach: 17 };
  expect(spied(tree(0, -8), spy)).toBe(true);
  expect(spied(tree(0, -30), spy)).toBe(false);
  expect(spied(tree(0, 8), spy)).toBe(false);
  expect(spied(tree(9, -8), spy)).toBe(false);
});

it("la vista a la cordillera mira siempre al oriente, por mucho que se arrastre o se ande de lado", () => {
  const cam = new ViewCam(); cam.mode = "andes"; cam.reset(2.8);
  expect(cam.yaw).toBe(0);
  cam.steer(1, 5); expect(cam.yaw).toBe(0);
  for (const pull of [9, -18]) { cam.look(pull, pull); cam.place({ x: 0, z: 0 }, 0, 1, 0); expect(cam.eye.getWorldDirection(new THREE.Vector3()).z).toBeGreaterThan(0.6); }
});
