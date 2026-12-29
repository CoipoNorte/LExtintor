import { beforeEach, expect, it } from "vitest";
import { inFrame, LENS } from "../src/game/arcade/photo";
import { antPoints, ANTS, jarHaul, nextAnt, underJar } from "../src/game/arcade/ants";
import { AID_FRONT, alarm, ANT_HILLS, BIRD_SPOTS, BUG_SPOTS, FieldWork, LITTER, swayRate, WARY } from "../src/game/rules/fieldwork";
import { BIRD_KINDS, BUG_KINDS, PHOTO_TIERS, photoTier } from "../src/game/dialogue/fieldLines";
import { loadField } from "../src/game/save/fieldSave";
import { HEROES, isUnlocked } from "../src/game/actors/hero";
import { levelColliders } from "../src/game/world/level";
import { NavGrid } from "../src/game/world/navgrid";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";

const store = new Map<string, string>();
Object.assign(globalThis, { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
beforeEach(() => store.clear());
const work = () => new FieldWork(loadField());

it("un ave se asusta si corres cerca, y se calma si te paras", () => {
  expect(alarm(3, 3.9)).toBeGreaterThan(alarm(6.5, 3.9));
  expect(alarm(3, 3.9)).toBeGreaterThan(0.5);
  expect(alarm(3, 0)).toBeLessThan(0);
  expect(alarm(WARY.near + 1, 3.9)).toBeLessThan(0);
});

it("quince fotos completan el álbum sin repetir especie, con etapas en 5, 10 y 15", () => {
  const field = work();
  const tiers: number[] = [];
  for (let i = 0; i < PHOTO_TIERS[2]; i++) {
    field.startPhotos("Lola", { x: 0, z: 0 });
    expect(field.save.birds.has(field.photo!.species)).toBe(false);
    const tier = field.snap();
    if (tier) { tiers.push(i + 1); expect(field.tierJustDone).toBe(tier); field.celebrate(); }
  }
  expect(tiers).toEqual([...PHOTO_TIERS]);
  expect(BIRD_KINDS).toHaveLength(PHOTO_TIERS[2]);
  expect(field.tierJustDone).toBeNull();
  expect(photoTier(loadField().birds.size), "queda guardado").toBe(3);
  field.startPhotos("Anya", { x: 0, z: 0 });
  expect(field.photo).not.toBeNull();
  const suit = HEROES.find((h) => h.id === "chick")!;
  expect([isUnlocked(suit, new Set()), isUnlocked(suit, new Set(["chick"]))]).toEqual([false, true]);
});

it("la camilla tambalea si se corre, nunca se cae y despacio llega entera", () => {
  const run = (speed: number) => {
    const field = work();
    field.startRescue({ x: 0, z: 0 });
    expect(field.pace).toBe(1);
    field.lift();
    expect(field.pace).toBe(LITTER.pace);
    let stops = 0;
    for (let i = 0; i < 60 * 14; i++) { if (field.swing(1 / 60, field.pace ? speed : 0, 0)) { stops++; expect(field.pace).toBe(0); } }
    expect(field.rescue).not.toBeNull();
    return { stops, points: field.deliver() };
  };
  const [slow, fast] = [run(0.9), run(3.9 * LITTER.pace)];
  expect(slow.stops).toBe(0);
  expect(fast.stops).toBeGreaterThan(0);
  expect(slow.points).toBeGreaterThan(fast.points);
  expect(swayRate(2.4, 3)).toBeGreaterThan(swayRate(2.4, 0));
});

it("cada bichito curado queda en el cuaderno y primero salen los que faltan", () => {
  const field = work();
  for (let i = 0; i < BUG_KINDS.length; i++) { field.startRescue({ x: 0, z: 0 }); field.lift(); field.deliver(); }
  expect(loadField().bugs.size).toBe(BUG_KINDS.length);
});

it("los datos dañados no rompen el álbum", () => {
  store.set("raton-bombero:field:v1", '{"birds":[1,99,"x",-2],"bugs":7,"told":50}');
  expect([...loadField().birds]).toEqual([1]);
  expect(loadField().told).toBe(3);
});

it("a cada sitio de campo se llega andando desde el centro", () => {
  const level = generateScenarioLevel("forest");
  const nav = new NavGrid(level.width, level.depth, levelColliders(level));
  for (const spot of [...BIRD_SPOTS, ...BUG_SPOTS, ...ANT_HILLS, AID_FRONT]) {
    const free = nav.nearestFree(spot.x, spot.z)!;
    expect(Math.hypot(free.x - spot.x, free.z - spot.z), `${spot.x}, ${spot.z}`).toBeLessThan(1.2);
    expect(nav.path({ x: 0, z: 3 }, free)?.length, `${spot.x}, ${spot.z}`).toBeGreaterThan(0);
  }
});

it("las hormigas raras se hacen esperar y el tarro solo atrapa lo que tapa", () => {
  expect(nextAnt(0, () => 0.01)).not.toBe("queen");
  expect(nextAnt(30, () => 0.01)).toBe("queen");
  expect(antPoints("queen")).toBeGreaterThan(antPoints("worker"));
  expect([jarHaul(["worker"], 0), jarHaul(["worker", "worker"], 0), jarHaul(["worker"], 4)], "juntas y en racha valen más").toEqual([1, 4, 2]);
  expect(jarHaul(["worker"], 400), "con tope").toBe(3);
  expect(underJar({ x: 0, z: 0 }, { x: ANTS.jar * 0.9, z: 0 })).toBe(true);
  expect(underJar({ x: 0, z: 0 }, { x: ANTS.jar * 1.1, z: 0 })).toBe(false);
  expect(inFrame(0, 0, { yaw: LENS.reach * 0.9, pitch: 0 })).toBe(true);
  expect(inFrame(0, 0, { yaw: LENS.reach * 1.2, pitch: 0 })).toBe(false);
});
