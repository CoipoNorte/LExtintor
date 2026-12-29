import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { Builder } from "../src/game/render/builder";
import { buildFurniture } from "../src/game/furniture/furniture";
import { generateLevel, type FurnitureDef } from "../src/game/world/level";
import { createRabbit } from "../src/game/actors/npc";
import { CAMPER_CAST, COSPLAY_LOOKS, CREW_LOOKS, FOX_LOOKS, OFFICE_CAST, pickCast } from "../src/game/actors/rabbitCast";
import { checkScenarioNavigation } from "../src/game/world/scenarioLevel";
import { generateTutorialLevel } from "../src/game/world/tutorial";
import { CABIN_DOOR, CABIN_HOST, generateCabinLevel } from "../src/game/world/cabinLevel";
import { FoxAlly, type FoxWorld } from "../src/game/actors/foxAlly";
import { NavGrid } from "../src/game/world/navgrid";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { levelColliders } from "../src/game/world/level";
import { blocksPoint, clearLine } from "../src/game/world/geometry";

const looks = [...OFFICE_CAST.map((c) => c.look), ...CAMPER_CAST.map((c) => c.look), ...Object.values(CREW_LOOKS), ...Object.values(FOX_LOOKS), ...Object.values(COSPLAY_LOOKS)];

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
      expect(size.y).toBeLessThan(1.5);
      expect(Math.max(size.x, size.z)).toBeLessThan(1.2);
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

describe("zorro del campamento", () => {
  const level = generateScenarioLevel("forest");
  const colliders = levelColliders(level);
  const nav = new NavGrid(level.width, level.depth, colliders);

  it("encuentra camino a todos los focos, también al otro lado del río, sin atravesar nada", () => {
    for (const spawn of level.spawns) {
      const path = nav.path({ x: 0, z: 3.4 }, spawn);
      expect(path, spawn.furnitureId).not.toBeNull();
      for (const p of path!) expect(blocksPoint(colliders, p.x, p.z, 0.25)).toBe(false);
    }
  });

  const world = (over: Partial<FoxWorld>, body: { x: number; z: number; vx: number; vz: number; facing: number }): FoxWorld => ({
    nav, player: { x: 0, z: 0, facing: 0 }, playerFire: null, fires: [], rabbits: [], active: true, home: { x: 0, z: 1 },
    canShoot: (x, z, tx, tz) => clearLine(level.walls, x, z, tx, tz),
    move: (_, dt) => {
      if (!blocksPoint(colliders, body.x + body.vx * dt, body.z, 0.28)) body.x += body.vx * dt;
      if (!blocksPoint(colliders, body.x, body.z + body.vz * dt, 0.28)) body.z += body.vz * dt;
    },
    hitFire: () => {}, calm: () => {}, warp: (b, to) => { b.x = to.x; b.z = to.z; }, ...over,
  });

  it("como rival apaga cualquier foco del mapa desde una distancia segura", () => {
    for (const spawn of level.spawns) {
      const body = { x: 0.9, z: 3.6, vx: 0, vz: 0, facing: 0 };
      const ally = new FoxAlly(body);
      ally.setMode("rival");
      const fire = { id: spawn.furnitureId, hp: 128, age: 1, spawn };
      let closest = Infinity;
      const w = world({ fires: [fire], hitFire: (_, d) => { fire.hp -= d; closest = Math.min(closest, Math.hypot(body.x - spawn.x, body.z - spawn.z)); } }, body);
      let time = 0;
      while (fire.hp > 0 && time < 40) { ally.update(1 / 30, w); time += 1 / 30; }
      expect(fire.hp, `${spawn.furnitureId} tras ${time.toFixed(0)} s`).toBeLessThanOrEqual(0);
      expect(closest).toBeGreaterThan(1.7);
    }
  });

  it("de acompañante no se aleja a por focos lejanos y calma al conejo cercano", () => {
    const body = { x: 1, z: 1, vx: 0, vz: 0, facing: 0 };
    const ally = new FoxAlly(body);
    ally.setMode("follow");
    const calmed: string[] = [];
    let hits = 0;
    const far = level.spawns.find((s) => Math.hypot(s.x, s.z) > 20)!;
    const w = world({ fires: [{ id: "lejos", hp: 100, age: 1, spawn: far }], rabbits: [{ id: "cerca", x: 3, z: 2 }], hitFire: () => { hits++; }, calm: (id) => calmed.push(id) }, body);
    for (let i = 0; i < 90; i++) ally.update(1 / 30, w);
    expect(calmed).toContain("cerca");
    expect(hits).toBe(0);
  });
});

describe("casona", () => {
  it("se puede ir de la puerta hasta Anya y volver", () => {
    const cabin = generateCabinLevel();
    const colliders = levelColliders(cabin);
    const nav = new NavGrid(cabin.width, cabin.depth, colliders);
    for (const p of [cabin.playerStart, CABIN_DOOR, CABIN_HOST]) expect(blocksPoint(colliders, p.x, p.z, 0.3)).toBe(false);
    expect(nav.path(cabin.playerStart, CABIN_HOST)).not.toBeNull();
    expect(nav.path(CABIN_HOST, CABIN_DOOR)).not.toBeNull();
  });
});
