import { ESTATES } from "../src/game/rules/estate";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { FIGURES, figureAt, lookTime, STARS, starsOf, strokes } from "../src/game/arcade/stars";
import { nextScrap, patience, SCRAPS, SORT, sortPoints, type Scrap } from "../src/game/arcade/sort";
import { alive, DRIFT_POINTS, driftSpeed, nextDrift, STREAM } from "../src/game/arcade/stream";
import { Builder } from "../src/game/render/builder";
import { blocksPoint } from "../src/game/world/geometry";
import { levelColliders } from "../src/game/world/level";
import { Mastery, STEPS } from "../src/game/rules/mastery";
import { checkScenarioNavigation, generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { getScenario } from "../src/game/world/scenarios";
import { canExtinguish } from "../src/game/rules/extinguishers";
import { LANDMARK_FURNITURE } from "../src/game/sites/landmarks";
import { groundLayers, siteOf } from "../src/game/sites";
import { CareBook, CareLife } from "../src/game/sites/care";
import { isGames } from "../src/game/sites/gamesHouse";
import { isUpper } from "../src/game/sites/upstairs";
import { OUT_FURNITURE } from "../src/game/sites/outFurniture";
import { medal } from "../src/game/rules/tokens";
import { wildReach } from "../src/game/world/wildPlaces";

describe.each(["gasolinera", "cocina", "servidores", "fundidora", "centro", "laboratorio", "playa", "represa", "reserva", "basural"] as const)("alrededores de %s", (id) => {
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
  it("puertas, gente, riesgos y extintores del corazón se alcanzan", () => {
    const site = siteOf(id)!;
    const spots = [...getScenario(id)!.center.rabbits, ...site.folk, ...level.npcSpots, ...level.extinguisherStations, level.playerStart];
    for (const p of spots) { expect(blocksPoint(solids, p.x, p.z, 0.3), JSON.stringify(p).slice(0, 90)).toBe(false); expect(reach(p.x, p.z), JSON.stringify(p).slice(0, 90)).toBe(true); }
    for (const d of level.doors!) { expect(reach(d.x, d.z), d.label).toBe(true); expect(blocksPoint(solids, d.x, d.z + 1.1, 0.34), d.label).toBe(false); if (d.to !== "edificio") expect(siteOf(id, d.to), d.label).not.toBe(site); }
    for (const h of site.plan.hazards) expect(Array.from({ length: 16 }, (_, i) => i * Math.PI / 8).some((a) => !blocksPoint(solids, h.x + Math.cos(a) * 0.9, h.z + Math.sin(a) * 0.9, 0.34)), h.id).toBe(true);
    for (const s of level.spawns) expect(level.extinguisherStations.some((st) => canExtinguish(s.fireType, st.extinguisher)), s.fireType).toBe(true);
    expect(checkScenarioNavigation(level).unreachableSpawns).toEqual([]);
    expect(Math.max(...groundLayers(site.ground))).toBeLessThan(8);
  });
  it("cada interior se cierra, tiene salida y todo se alcanza", () => {
    for (const wing of Object.keys(siteOf(id)!.wings!)) {
      const hall = generateScenarioLevel(id, wing);
      const site = siteOf(id, wing)!;
      const walls = levelColliders(hall);
      const go = wildReach(hall);
      const crew = getScenario(id)!.center.rabbits.map((r, i) => ({ name: r.name, x: site.crew?.[i][0] ?? r.x, z: site.crew?.[i][1] ?? r.z }));
      for (const p of [...crew, ...site.folk, ...hall.npcSpots, ...hall.extinguisherStations, hall.playerStart]) { expect(blocksPoint(walls, p.x, p.z, 0.3), JSON.stringify(p).slice(0, 90)).toBe(false); expect(go(p.x, p.z), JSON.stringify(p).slice(0, 90)).toBe(true); }
      const door = hall.doors![0];
      expect([door.to, go(door.x, door.z), blocksPoint(walls, door.x, door.z - 1.3, 0.34)]).toEqual([null, true, false]);
      expect(hall.outside).toBeUndefined();
      expect(checkScenarioNavigation(hall).unreachableSpawns).toEqual([]);
      for (const s of hall.spawns) expect(hall.extinguisherStations.some((st) => canExtinguish(s.fireType, st.extinguisher)), s.fireType).toBe(true);
      for (const h of site.plan.hazards) expect(Array.from({ length: 16 }, (_, i) => i * Math.PI / 8).some((a) => !blocksPoint(walls, h.x + Math.cos(a) * 0.9, h.z + Math.sin(a) * 0.9, 0.34)), h.id).toBe(true);
      expect(level.doors!.some((d) => d.to === wing)).toBe(true);
      // La puerta de una propiedad: existe, se alcanza y se sale sin chocar.
      for (const d of hall.doors!.slice(1)) { expect(d.to!.startsWith("casa-") || isUpper(d.to) || isGames(d.to) || ESTATES.some((e) => `home:${e.id}` === d.to && e.zone === id), d.label).toBe(true); expect([go(d.x, d.z), blocksPoint(walls, d.x, d.z + 0.5, 0.34)], d.label).toEqual([true, false]); }
    }
  });
  it("cada encargo y cada secreto tienen dueño, y todo se dibuja", () => {
    const names = out.folk.map((f) => f.name);
    for (const set of out.care) expect(names).toContain(set.giver);
    for (const s of out.secrets) expect(out.folk.find((f) => f.name === s.who)?.roams).toBe(true);
    expect(names).toContain(out.finale.who);
    const builder = new Builder(false);
    for (const [kind, build] of Object.entries({ ...OUT_FURNITURE, ...LANDMARK_FURNITURE })) { const f = level.furniture.find((item) => item.kind === kind); if (!f) continue; const g = new THREE.Group(); build(builder, g, f); expect(g.children.length, kind).toBeGreaterThan(1); }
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

it("cada cosa a su cubo: acertar da medalla y elegir al azar, no", () => {
  const play = (react: number, hit: number) => {
    let [time, streak, points, last] = [0.6, 0, 0, null as Scrap | null];
    while (time < SORT.seconds) {
      last = nextScrap(last);
      expect(SCRAPS[last]).toBeTruthy();
      const total = patience(time);
      const took = react * (0.8 + Math.random() * 0.4);
      if (took >= total) streak = 0;
      else if (Math.random() < hit) points += sortPoints(1 - took / total, streak++);
      else { streak = 0; points = Math.max(0, points - 1); }
      time += Math.min(took, total) + SORT.gap;
    }
    return points;
  };
  const mean = (react: number, hit: number) => Array.from({ length: 60 }, () => play(react, hit)).reduce((a, b) => a + b) / 60;
  const [good, slow, random] = [mean(0.85, 0.96), mean(1.4, 0.88), mean(0.6, 0.25)];
  console.log(JSON.stringify({ good, slow, random }));
  expect(medal("sort", good)).toBeGreaterThanOrEqual(2);
  expect(medal("sort", slow)).toBeGreaterThanOrEqual(1);
  expect(medal("sort", random)).toBe(0);
});

it("el cielo de Cometa: cada figura se puede trazar y recordarla da medalla", () => {
  for (const f of FIGURES) { const path = strokes(f); expect(Math.max(...path)).toBeLessThan(starsOf(f).length); for (let i = 1; i < path.length; i++) expect(path[i]).not.toBe(path[i - 1]); }
  const play = (pace: number, hit: number) => {
    let [left, points, done] = [STARS.seconds as number, 0, 0];
    while (left > 0) {
      const n = strokes(figureAt(done)).length;
      left -= lookTime(n) + pace;
      for (let i = 1; i < n && left > 0;) { left -= pace; if (Math.random() < hit) { points++; i++; } else { left -= STARS.wrong + 0.7; points = Math.max(0, points - 1); } }
      if (left > 0) { points += n - 1; done++; left -= 1; }
    }
    return points;
  };
  const mean = (pace: number, hit: number) => Array.from({ length: 60 }, () => play(pace, hit)).reduce((a, b) => a + b) / 60;
  const [good, random] = [mean(0.55, 0.95), mean(0.4, 0.15)];
  console.log(JSON.stringify({ stars: good, random }));
  expect(medal("stars", good)).toBeGreaterThanOrEqual(2);
  expect(medal("stars", random)).toBe(0);
});
