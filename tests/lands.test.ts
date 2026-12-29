import { expect, it } from "vitest";
import { blocksPoint } from "../src/game/world/geometry";
import { BROOKS, brookStreams, CROSSING, FRUIT_TREES, inMeadow, LAND, MEADOW, LAND_PATHS, LAND_SPOTS, FOX_DEN, WINERY } from "../src/game/world/campLands";
import { levelColliders, northEdge } from "../src/game/world/level";
import { NavGrid } from "../src/game/world/navgrid";
import { riverAt, riverNear } from "../src/game/world/river";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { SurfaceMap } from "../src/game/world/surfaces";

const level = generateScenarioLevel("forest");
const colliders = levelColliders(level);

it("a todas las tierras nuevas se llega andando", () => {
  const nav = new NavGrid(level.width, level.depth, colliders, undefined, level.centerZ);
  const goals = [...LAND_SPOTS, ...level.furniture.filter((f) => f.kind === "tower").map((f) => ({ name: f.id, x: f.x, z: f.z + f.d / 2 + 0.6 })),
    ...level.furniture.filter((f) => f.kind === "hop").flatMap((f) => [-1, 1].map((s) => ({ name: `${f.id} ${f.x},${f.z}`, x: f.x + Math.sin(f.rot) * s * (f.d / 2 - 0.45), z: f.z + Math.cos(f.rot) * s * (f.d / 2 - 0.45) }))), ...level.furniture.filter((f) => ["blanket", "quilt", "stall", "signpost", "lodge", "campfire"].includes(f.kind)).map((f) => ({ name: f.id, x: f.x, z: f.z + f.d / 2 + 0.9 })),
    ...FRUIT_TREES.map((t) => ({ name: `árbol ${t.x}`, x: t.x, z: t.z + 1.3 })), { name: "puente del sendero", x: CROSSING.x, z: CROSSING.z - 1.5 }];
  for (const goal of goals) {
    const path = nav.path(level.playerStart, goal);
    expect(path, goal.name).not.toBeNull();
    const end = path![path!.length - 1];
    expect(Math.hypot(end.x - goal.x, end.z - goal.z), goal.name).toBeLessThan(1.2);
  }
});

it("los caminos no se cortan ni al cruzar el agua", () => {
  for (const line of LAND_PATHS) for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1];
    const [bx, bz] = line[i];
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.3);
    for (let k = 0; k <= n; k++) {
      const [x, z] = [ax + (bx - ax) * k / n, az + (bz - az) * k / n];
      expect(blocksPoint(colliders, x, z, 0.3), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(false);
    }
  }
});

it("cada arroyo nace o muere en el río, en otro arroyo o fuera del mapa", () => {
  const streams = brookStreams();
  const outside = (p: { x: number; z: number }) => Math.abs(p.x) > LAND.w / 2 || Math.abs(p.z) > LAND.d / 2;
  streams.forEach((stream, i) => {
    const points = stream.samples(0.4);
    for (const end of [points[0], points[points.length - 1]]) {
      const river = riverAt(riverNear(end.x, end.z));
      const joins = Math.hypot(river.x - end.x, river.z - end.z) < river.width / 2 + 0.6
        || streams.some((other, j) => j !== i && other.samples(0.4).some((p) => Math.hypot(p.x - end.x, p.z - end.z) < BROOKS[j].width));
      expect(outside(end) || joins, `arroyo ${i}: ${end.x}, ${end.z}`).toBe(true);
    }
  });
});

it("nada sólido flota en el agua y en los puentes girados se pisa madera", () => {
  const ground = new SurfaceMap(level);
  for (const f of level.furniture) {
    if (!f.id.startsWith("land-") || ["water", "crossing", "hop", "stones", "pine", "undergrowth", "flower"].includes(f.kind)) continue;
    expect(ground.at(f.x, f.z), f.id).not.toBe("wet");
  }
  expect(ground.at(31.1, 0)).toBe("wood");
  // Troncos bajos: se sube sin notarlo, pero con las patas secas.
  expect(ground.height(31.1, 0)).toBeGreaterThan(0.3);
  expect(ground.height(31.1, 0)).toBeLessThan(0.6);
  expect(ground.height(31.1, 1.6)).toBe(0);
});

it("la rejilla de paso marca justo las celdas que tapa cada bulto", () => {
  const solids = levelColliders(level);
  const grid = new NavGrid(level.width, level.depth, solids, undefined, level.centerZ);
  const { solid, cols } = grid as unknown as { solid: Uint8Array; cols: number };
  for (let i = 0; i < solid.length; i++) {
    const x = (i % cols + 0.5) * 0.5 - level.width / 2;
    const z = (Math.floor(i / cols) + 0.5) * 0.5 + northEdge(level);
    // En el borde exacto manda el redondeo: ahí valen las dos respuestas.
    if (Boolean(solid[i]) !== blocksPoint(solids, x, z, 0.34) && blocksPoint(solids, x, z, 0.34 - 1e-9) === blocksPoint(solids, x, z, 0.34 + 1e-9)) expect.fail(`celda ${x}, ${z}`);
  }
});

it("se cae de pie al saltar un arroyo, y los postes de los arcos no se atraviesan", () => {
  const hops = level.furniture.filter((f) => f.kind === "hop");
  expect(hops.length).toBeGreaterThan(11);
  for (const f of hops) for (const s of [-1, 1]) {
    const bank = s * (f.d / 2 - 0.45);
    expect(blocksPoint(colliders, f.x + Math.sin(f.rot) * bank, f.z + Math.cos(f.rot) * bank, 0.3), `${f.id} ${f.x},${f.z}`).toBe(false);
  }
  const arches = level.furniture.filter((f) => f.kind === "arch");
  for (const f of arches) {
    expect(blocksPoint(colliders, f.x, f.z, 0.3), "por el medio se pasa").toBe(false);
    const reach = Math.max(1.1, f.w / 2 - 0.2);
    expect(blocksPoint(colliders, f.x + Math.cos(f.rot) * reach, f.z - Math.sin(f.rot) * reach, 0.1)).toBe(true);
  }
});

it("la Pradera es del tamaño del Forestal y se entra andando por el puente, el vado y el oeste", () => {
  expect([level.width, level.depth]).toEqual([LAND.w, LAND.d + MEADOW.d]);
  expect(MEADOW.w * MEADOW.d).toBe(LAND.w * LAND.d);
  expect(level.spawns.every((s) => !inMeadow(s.z)), "los focos son del campamento").toBe(true);
  for (const x of [CROSSING.x, 34, -42]) for (let z = 42; z < 48; z += 0.3) expect(blocksPoint(colliders, x, z, 0.3), `${x}, ${z.toFixed(1)}`).toBe(false);
  for (const line of level.meadow!.paths) for (let i = 1; i < line.length; i++) for (let k = 0; k <= 20; k++) {
    const [x, z] = [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * k / 20, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * k / 20];
    if (blocksPoint(colliders, x, z, 0.3)) expect.soft(false, `camino cortado en ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true);
  }
  const ids = level.furniture.map((f) => f.id);
  expect(new Set(ids).size, "ids únicos").toBe(ids.length);
});

it("la casa de Nickolai queda al otro lado del arroyo, lejos de la bodega, y se llega por el camino", () => {
  expect(FOX_DEN.x - WINERY.x).toBeGreaterThan(40);
  const brook = brookStreams()[1].samples(0.3).filter((p) => Math.abs(p.z - FOX_DEN.z) < 3);
  expect(brook.every((p) => p.x < FOX_DEN.x - FOX_DEN.w / 2 - 2)).toBe(true);
  const door = { x: FOX_DEN.x, z: FOX_DEN.z + FOX_DEN.d / 2 + 0.7 };
  expect(blocksPoint(colliders, door.x, door.z, 0.3)).toBe(false);
  expect(new NavGrid(level.width, level.depth, colliders, undefined, level.centerZ).path(level.playerStart, door)).not.toBeNull();
});
