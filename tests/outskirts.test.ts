import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { alive, DRIFT_POINTS, driftSpeed, nextDrift, STREAM } from "../src/game/arcade/stream";
import { Builder } from "../src/game/builder";
import { blocksPoint } from "../src/game/geometry";
import { levelColliders } from "../src/game/level";
import { Mastery, STEPS } from "../src/game/mastery";
import { generateScenarioLevel } from "../src/game/scenarioLevel";
import { siteOf } from "../src/game/sites";
import { CareBook, CareLife } from "../src/game/sites/care";
import { OUT_FURNITURE } from "../src/game/sites/outFurniture";
import { medal } from "../src/game/tokens";
import { wildReach } from "../src/game/wildPlaces";

describe.each(["gasolinera"] as const)("alrededores de %s", (id) => {
  const level = generateScenarioLevel(id);
  const out = siteOf(id)!.out!;
  const solids = levelColliders(level);
  const reach = wildReach(level);
  it("se llega andando a vecinos, encargos, secretos, casas y focos", () => {
    for (const f of out.folk) { expect(blocksPoint(solids, f.x, f.z, 0.32), f.name).toBe(false); expect(reach(f.x, f.z), f.name).toBe(true); }
    for (const set of out.care) for (const [x, z] of set.spots) expect(Array.from({ length: 16 }, (_, i) => i * Math.PI / 8).some((a) => { const [px, pz] = [x + Math.cos(a), z + Math.sin(a)]; return !blocksPoint(solids, px, pz, 0.34) && reach(px, pz); }), `${set.id} ${x}, ${z}`).toBe(true);
    for (const s of out.secrets) expect([0, 1, 2, 3, 4, 5, 6, 7].some((i) => reach(s.x + Math.cos(i * 0.785) * 1.4, s.z + Math.sin(i * 0.785) * 1.4)), s.id).toBe(true);
    for (const f of level.furniture.filter((item) => item.kind === "home")) expect(reach(f.x, f.z + f.d / 2 + 1.2), `casa ${f.x}, ${f.z}`).toBe(true);
    for (const path of out.map.paths) for (const [x, z] of path) expect(blocksPoint(solids, x, z, 0.3), `camino ${x}, ${z}`).toBe(false);
  });
  it("cada encargo y cada secreto tienen dueño, y todo se dibuja", () => {
    const names = out.folk.map((f) => f.name);
    for (const set of out.care) expect(names).toContain(set.giver);
    for (const s of out.secrets) expect(out.folk.find((f) => f.name === s.who)?.roams).toBe(true);
    expect(names).toContain(out.finale.who);
    const builder = new Builder(false);
    for (const [kind, build] of Object.entries(OUT_FURNITURE)) { const f = level.furniture.find((item) => item.kind === kind)!; const g = new THREE.Group(); build(builder, g, f); expect(g.children.length, kind).toBeGreaterThan(1); }
  });
  it("cuidar todo aclara el agua y se guarda", () => {
    const store = new Map<string, string>();
    globalThis.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } } as unknown as Storage;
    const player = { x: 0, z: 0, facing: 0 };
    const book = new CareBook();
    const life = new CareLife({ group: new THREE.Group(), builder: new Builder(false), player, book, sound: () => {}, reward: () => {}, toast: () => {}, puff: () => {}, changed: () => {} }, out.care);
    expect(life.clean).toBe(0);
    for (const set of out.care) set.spots.forEach(([x, z], i) => {
      Object.assign(player, { x: x + 0.6, z });
      life.options().find((o) => o.id === `care-${set.id}-${i}`)!.run();
      for (let t = 0; t < 2.2; t += 0.1) life.update(0.1);
    });
    expect(life.clean).toBe(1);
    expect(life.complete).toBe(true);
    expect(CareBook.load().full(out.care[0])).toBe(true);
  });
});

it("la maestría sube con la práctica y con el entrenamiento", () => {
  const m = new Mastery();
  for (let i = 1; i < STEPS[0]; i++) expect(m.gain("B")).toBeNull();
  expect(m.gain("B")).toBe(1);
  expect(m.speed("B")).toBeGreaterThan(m.speed("A"));
  while (m.price("B") !== null) m.train("B");
  expect(m.level("B")).toBe(STEPS.length);
});

it("arroyo limpio: jugar bien da medalla y quedarse quieto, no", () => {
  const play = (chase: boolean) => {
    let [x, time, last, points, streak] = [0, 0, 0, 0, 0];
    while (time < STREAM.seconds - 3) {
      const w = nextDrift(last, time);
      last = w.x;
      const want = !chase ? 0 : alive(w.kind) ? (w.x > 0 ? w.x - 1.2 : w.x + 1.2) : w.x;
      const step = STREAM.speed * w.wait * 0.85;
      x += Math.max(-step, Math.min(step, want - x));
      const hit = Math.abs(w.x - x) < STREAM.reach;
      if (alive(w.kind)) { if (hit) { points = Math.max(0, points + DRIFT_POINTS[w.kind]); streak = 0; } }
      else if (hit) points += DRIFT_POINTS[w.kind] * (1 + Math.min(2, Math.floor(++streak / 6)));
      else streak = 0;
      time += w.wait;
    }
    return points;
  };
  const mean = (chase: boolean) => Array.from({ length: 40 }, () => play(chase)).reduce((a, b) => a + b) / 40;
  const [good, idle] = [mean(true), mean(false)];
  console.log(JSON.stringify({ good, idle }));
  expect(medal("stream", good)).toBeGreaterThanOrEqual(2);
  expect(medal("stream", idle)).toBe(0);
  expect(driftSpeed(50)).toBeGreaterThan(driftSpeed(0));
});
