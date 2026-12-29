import assert from "node:assert/strict";
import { test } from "vitest";
import { generateLevel, type FurnitureDef } from "../src/game/world/level";
import { CAREFREE_MAX_FIRES, TowerCrowd, type CrowdNpc } from "../src/game/tower/towerCrowd";

const fx = { spawn: () => {} };
const npc = (id: string, x: number, z: number, more: Partial<CrowdNpc> = {}): CrowdNpc => ({ id, name: id, x, z, vx: 0, vz: 0, facing: 0, state: "panic", ...more });
function stage(npcs: CrowdNpc[], fires: Array<{ id: string }>, item: FurnitureDef | null = null) {
  const level = { ...generateLevel(1, 5), walls: [], furniture: [], debris: [], stairs: { x: -40, z: -40 } };
  const log: string[] = [];
  const crowd = new TowerCrowd<CrowdNpc>({
    level, npcs: () => npcs, colliders: () => [], player: { x: 0, z: 0 }, settled: () => fires.length === 0, fires: () => fires, item: () => item,
    say: (n) => log.push(`dice ${n.id}`), calm: (n, by) => { n.state = "safe"; log.push(`${by.id} calma ${n.id}`); },
    ignite: (spawn) => { fires.push({ id: spawn.furnitureId }); log.push("foco"); }, warn: () => log.push("aviso"), puffs: fx, embers: fx, confetti: fx,
  });
  return { level, log, run: (seconds: number) => { for (let t = 0; t < seconds; t += 0.05) crowd.update(0.05); }, crowd };
}

test("un compañero tranquilo se acerca, habla y calma al alterado; con fuego, no", () => {
  const calm = npc("ana", 0, 0, { state: "safe" });
  const scared = npc("leo", 4, 0);
  const burning = stage([calm, scared], [{ id: "x" }]);
  burning.run(12);
  assert.equal(scared.state, "panic");
  const quiet = stage([calm, scared], []);
  quiet.run(12);
  assert.equal(scared.state, "safe");
  assert.ok(Math.hypot(calm.x - scared.x, calm.z - scared.z) < 1.3);
  assert.deepEqual(quiet.log.slice(0, 3), ["dice ana", "dice leo", "ana calma leo"]);
});

test("si no ve a nadie tranquilo, sigue alterado", () => {
  const scared = npc("leo", 11, 8);
  stage([npc("ana", -11, -8, { state: "safe" }), scared], []).run(10);
  assert.equal(scared.state, "panic");
});

test("la cabra despreocupada avisa antes de prender algo, se la puede distraer y para al apagarse todo", () => {
  const goat = npc("cabra", 0, 0, { state: "safe", carefree: true, busy: true });
  const { spawns } = generateLevel(1, 5);
  const item = { id: spawns[0].furnitureId, kind: "motorbike" } as FurnitureDef;
  const fires = [{ id: "otro" }];
  const s = stage([goat], fires, item);
  s.run(56);
  assert.ok(s.log.includes("aviso"));
  s.crowd.distract(goat);
  const before = fires.length;
  s.run(8);
  assert.equal(fires.length, before, "distraída no prende nada");
  s.run(75);
  assert.ok(s.log.includes("foco"));
  assert.ok(fires.length <= CAREFREE_MAX_FIRES);
  fires.length = 0;
  s.run(200);
  assert.equal(fires.length, 0, "sin focos no provoca más");
});
