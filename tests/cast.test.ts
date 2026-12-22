import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { Builder } from "../src/game/builder";
import { buildFurniture } from "../src/game/furniture";
import { generateLevel, type FurnitureDef } from "../src/game/level";
import { createRabbit } from "../src/game/npc";
import { CAMPER_CAST, CREW_LOOKS, OFFICE_CAST, pickCast } from "../src/game/rabbitCast";
import { checkScenarioNavigation } from "../src/game/scenarioLevel";
import { generateTutorialLevel } from "../src/game/tutorial";

const looks = [...OFFICE_CAST.map((c) => c.look), ...CAMPER_CAST.map((c) => c.look), ...Object.values(CREW_LOOKS)];

describe("conejos con personalidad", () => {
  it("no hay dos con el mismo nombre ni la misma combinación de rasgos visibles", () => {
    const names = [...OFFICE_CAST, ...CAMPER_CAST].map((c) => c.name);
    expect(new Set(names).size).toBe(names.length);
    const visible = looks.map((l) => [l.fur, l.ears, l.outfit, l.cloth, l.head].join("|"));
    expect(new Set(visible).size).toBe(visible.length);
  });
  it("en un piso nadie se repite y la semilla siempre da el mismo reparto", () => {
    for (let seed = 0; seed < 200; seed++) {
      const cast = pickCast(seed * 7919, 5, OFFICE_CAST.length);
      expect(new Set(cast).size).toBe(5);
      expect(pickCast(seed * 7919, 5, OFFICE_CAST.length)).toEqual(cast);
    }
  });
  it("todos miden parecido: ni gigantes ni miniaturas", () => {
    for (const look of looks) {
      const rig = createRabbit(true, { look });
      const size = new THREE.Box3().setFromObject(rig.root).getSize(new THREE.Vector3());
      expect(size.y).toBeGreaterThan(0.75);
      expect(size.y).toBeLessThan(1.45);
      expect(Math.max(size.x, size.z)).toBeLessThan(1.05);
      rig.dispose();
    }
  });
});

describe("mobiliario", () => {
  const measure = (f: FurnitureDef, seed: number) => {
    const b = new Builder(true);
    const parent = new THREE.Group();
    buildFurniture(b, parent, { ...f, x: 0, z: 0, rot: 0, elevation: 0 }, seed);
    const box = new THREE.Box3().setFromObject(parent);
    b.dispose();
    return box;
  };
  it("ningún diseño se hunde en el suelo ni invade el paso", () => {
    const kinds = new Map<string, FurnitureDef>();
    for (const f of generateLevel(4, 77).furniture) kinds.set(`${f.kind}-${f.variant}`, f);
    for (const f of kinds.values()) {
      if (f.kind === "lamp") continue; // su charco de luz es mayor que la lámpara
      for (let seed = 0; seed < 12; seed++) {
        const box = measure(f, seed);
        const label = `${f.kind} semilla ${seed}`;
        expect(box.min.y, label).toBeGreaterThan(-0.03);
        const spill = f.kind === "plant" ? 0.55 : 0.4;
        expect(Math.max(box.max.x, -box.min.x), label).toBeLessThan(f.w / 2 + spill);
        expect(Math.max(box.max.z, -box.min.z), label).toBeLessThan(f.d / 2 + spill);
      }
    }
  });
  it("la decoración del tutorial no corta el camino ni tapa los focos", () => {
    const level = generateTutorialLevel();
    const nav = checkScenarioNavigation(level);
    expect(nav.startClear).toBe(true);
    expect(nav.unreachableSpawns).toEqual([]);
  });
});
