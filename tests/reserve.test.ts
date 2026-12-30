import { vibeOf } from "../src/game/sites/vibe";
import "../src/game/sites";
import { RING_STONES, StoneRing } from "../src/game/rules/stoneRing";
import { FAR_RING, generateAncientLevel, wildReach } from "../src/game/world/wildPlaces";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { Builder } from "../src/game/render/builder";
import type { SpawnPoint } from "../src/game/world/level";
import { Blaze, BLAZE, Brigade, pace, TRIALS, type BlazeHost } from "../src/game/sites/reserveBlaze";
import { CLOSED, REGROW, seasonAt } from "../src/game/sites/reserveState";
import { generateReserve, GIANTS, TINDER } from "../src/game/sites/reserveWorld";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { getScenario } from "../src/game/world/scenarios";

const spawns = TINDER.map(([x, z], i): SpawnPoint => ({ x, y: 0.5, z, room: 0, roomName: "", objectName: "", furnitureId: `s${i}`, fireType: "A" }));
function world() {
  const lit = new Set<string>(), out = { lost: 0, won: 0, rewards: [] as string[] };
  const host: BlazeHost = {
    group: new THREE.Group(), builder: new Builder(true), mobile: true, player: { x: 0, z: 20 }, spawns: () => spawns, burning: (id) => lit.has(id), fires: () => lit.size, ignite: (s) => { lit.add(s.furnitureId); },
    free: (x, z) => ({ x, z }), sign: () => {}, toast: () => {}, reward: (_t, note) => { out.rewards.push(note); }, sound: () => {}, puff: () => {}, lose: () => { out.lost++; }, win: () => { out.won++; },
  };
  return { host, lit, out };
}
describe("Reserva de Araucarias", () => {
  it("hay gigantes y ramas secas de sobra", () => { expect(GIANTS.length).toBeGreaterThan(35); expect(TINDER.length).toBeGreaterThan(18); });
  it("cruzarse de patas pierde el bosque con nueve focos, una sola vez", () => {
    const { host, lit, out } = world(); const blaze = new Blaze(host, () => 0.5);
    let time = 0; while (blaze.update(0.1, time)) time += 0.1;
    expect(lit.size).toBe(BLAZE.limit); expect(out).toMatchObject({ lost: 1, won: 0 }); expect(time).toBeGreaterThan(35); expect(blaze.update(0.1, time)).toBe(false);
  });
  it("apagando a buen ritmo se resiste y se gana, ayudando por el camino", () => {
    const { host, lit, out } = world(); const blaze = new Blaze(host, () => 0.5);
    let time = 0, rest = 0;
    while (blaze.update(0.1, time) && time < 400) { time += 0.1; rest += 0.1; if (rest > 3.2 && lit.size) { rest = 0; lit.delete([...lit][0]); } const b = blaze.beacon; if (b) { Object.assign(host.player, b); blaze.options()[0]?.run(); } }
    expect(out).toMatchObject({ lost: 0, won: 1 }); expect(out.rewards.length).toBeGreaterThan(6); expect(out.rewards).toContain("¡Bidón mojado!");
    blaze.dispose();
  });
  it("cada vez más seguidos", () => { expect(pace(0)).toBe(BLAZE.first); expect(pace(BLAZE.span)).toBeCloseTo(BLAZE.last); expect(pace(100)).toBeLessThan(pace(50)); });
  it("dos minutos cerrada, dos replantando y vuelve a ser verde", () => {
    const s = (sec: number) => seasonAt(1000, 1000 + sec * 1000);
    expect([s(0), s(CLOSED - 1), s(CLOSED + 1), s(CLOSED + REGROW - 1), s(CLOSED + REGROW + 1), seasonAt(0, 5e9)]).toEqual(["closed", "closed", "regrow", "regrow", "green", "green"]);
  });
  it("las brigadas y los voluntarios se montan, trabajan y se recogen", () => {
    for (const mode of ["arrive", "hold", "plant"] as const) { const { host } = world(); const b = new Brigade(host, mode); expect(host.group.children.length).toBeGreaterThan(4); for (let i = 0; i < 300; i++) b.update(0.05, i * 0.05); b.dispose(); expect(host.group.children.length).toBe(0); }
  });
});

describe("un lugar sagrado", () => {
  const level = generateReserve(getScenario("reserva")!);
  it("no hay ni un edificio, puesto ni máquina: solo bosque y dónde sentarse a mirarlo", () => {
    const wild = new Set(["araucaria", "bigpine", "oak", "tree", "pine", "rock", "undergrowth", "flower", "log", "stump", "driftwood", "barrier", "ring", "bridge", "crossing", "stones", "reeds", "fallen", "bush", "mushroom", "water"]);
    const small = new Set(["lookout", "seat", "blanket", "telescope", "fishing", "birdhouse", "compost", "busstop", "menuboard", "bin", "signpost", "flowerbed", "paddle", "wayfinder", "extinguisher", "fence", "lamp", "post"]);
    expect([...new Set(level.furniture.map((f) => f.kind))].filter((k) => !wild.has(k) && !small.has(k) && k !== "vibe")).toEqual([]);
    // Lo propio de la zona, aquí, es solo piedra, madera y barro.
    expect([...new Set(level.furniture.filter((f) => f.kind === "vibe").map((f) => vibeOf(f).label))].filter((l) => !/^((Puma|Pudú|Cóndor) de madera|Mojón de piedras|Tronco milenario|La última huella)$/.test(l))).toEqual([]);
  });
  it("tampoco se cuela nada al montar el mapa completo: ni fachadas ni puertas", () => {
    const whole = generateScenarioLevel("reserva");
    expect(whole.doors ?? []).toEqual([]);
    expect(whole.furniture.filter((f) => ["storefront", "cityblock", "home", "house", "shop", "booth", "xtower", "streetpiano", "stall"].includes(f.kind))).toEqual([]);
  });
  it("el bosque es cerrado: desde cualquier sendero hay árboles grandes por todos lados", () => {
    const trees = level.furniture.filter((f) => f.kind === "araucaria" || f.kind === "bigpine" || f.kind === "oak" || f.kind === "tree" || f.kind === "pine");
    expect(GIANTS.length).toBeGreaterThan(110);
    const walk = TINDER.map(([x, z]) => trees.filter((t) => Math.hypot(t.x - x, t.z - z) < 9).length);
    expect(Math.min(...walk)).toBeGreaterThanOrEqual(3);
    expect(walk.reduce((a, n) => a + n, 0) / walk.length).toBeGreaterThan(5);
  });
});

describe("el aro roto", () => {
  it("cuatro piedras por cuidar y tres por desafíos; el gran incendio, al final y con el lugar cuidado", () => {
    const ring = new StoneRing();
    expect([ring.laid, ring.mended, ring.next, ring.ready]).toEqual([0, false, 0, true]);
    expect(ring.pass(1)).toBe(false); expect(ring.pass(0)).toBe(true); expect(ring.pass(0)).toBe(false); ring.pass(1);
    expect([ring.next, ring.ready]).toEqual([2, false]); ring.tend(4); expect(ring.ready).toBe(true); expect(ring.mended).toBe(false);
    ring.pass(2); expect([ring.laid, ring.mended, ring.next]).toEqual([RING_STONES, true, 2]);
  });
  it("cada desafío pide más que el anterior, y todos se pueden ganar", () => {
    for (let i = 1; i < TRIALS.length; i++) { expect(TRIALS[i].span).toBeGreaterThan(TRIALS[i - 1].span); expect(TRIALS[i].last).toBeLessThan(TRIALS[i - 1].last); }
    for (const plan of TRIALS) {
      const { host, lit, out } = world(), blaze = new Blaze(host, () => 0.5, false, plan);
      let time = 0, rest = 0; while (blaze.update(0.1, time) && time < 400) { time += 0.1; rest += 0.1; if (rest > 3.2 && lit.size) { rest = 0; lit.delete([...lit][0]); } }
      expect(out, plan.name).toMatchObject({ lost: 0, won: 1 }); blaze.dispose();
      const idle = world(), alone = new Blaze(idle.host, () => 0.5, false, plan); time = 0; while (alone.update(0.1, time) && time < 400) time += 0.1;
      expect(idle.out.lost, `${plan.name}, sin hacer nada`).toBe(1); alone.dispose();
    }
  });
  it("al aro del otro extremo se llega andando por el bosque antiguo", () => {
    const level = generateAncientLevel();
    expect(wildReach(level)(FAR_RING.x, FAR_RING.z - 1.4)).toBe(true);
  });
});
