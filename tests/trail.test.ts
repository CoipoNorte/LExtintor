import { describe, expect, it } from "vitest";
import { arrowDrop, BOW, markScore } from "../src/game/arcade/archery";
import { BEE, HOP_HEIGHT, nextPad } from "../src/game/arcade/bees";
import { birdGap, birdHits, birdSpeed, BIRD } from "../src/game/arcade/birds";
import { CANOE, layCourse, REACH } from "../src/game/arcade/canoe";
import { beatAt, inBeat } from "../src/game/arcade/snails";
import { campSpots } from "../src/game/campActivities";
import { shownStatues, STATUES, statuePool, statueTier } from "../src/game/haloStatues";
import { HEROES, isUnlocked } from "../src/game/hero";
import { generateTentLevel } from "../src/game/tentLevel";
import { altarSlot } from "../src/game/trailFurniture";
import { beeRoute, bloomSpots, flowerPoints, GardenQuest, startBeds } from "../src/game/gardenQuest";
import { DIG, digChance, tierJustDone, TrailQuests } from "../src/game/trailQuests";
import type { TrailSave } from "../src/game/trailSave";
import { GARDEN_HOST, generateTrailLevel, PLOTS, SMOKE_SPOTS, TOOL_STANDS, wildReach } from "../src/game/wildPlaces";

const trail = generateTrailLevel();
const reach = wildReach(trail);
/** Hay suelo libre a esa distancia de algo macizo. */
const beside = (x: number, z: number, r: number) => Array.from({ length: 12 }, (_, i) => i / 12 * Math.PI * 2).some((a) => reach(x + Math.cos(a) * r, z + Math.sin(a) * r));
const fresh = (statues: number[] = []): TrailSave => ({ statues: new Set(statues), garden: 0, dry: 0, rains: 0, told: 0, best: {} });
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i);

describe("sendero recreativo", () => {
  it("todo lo que se puede hacer está al alcance andando", () => {
    const spots = campSpots(trail);
    for (const kind of ["tent", "fire", "sit", "gallery", "race", "birds", "bees", "picnic", "paddles", "clouds", "canoe", "fishing"]) expect(spots.some((s) => s.kind === kind), kind).toBe(true);
    for (const s of spots) expect(beside(s.x, s.z, s.reach * 0.75), `${s.kind} ${s.x},${s.z}`).toBe(true);
    for (const p of PLOTS) expect(beside(p.x, p.z, 1.2), `bancal ${p.x},${p.z}`).toBe(true);
    for (const p of TOOL_STANDS) expect(beside(p.x, p.z, 0.75), `tocón ${p.x}`).toBe(true);
    for (const p of [...SMOKE_SPOTS, GARDEN_HOST]) expect(beside(p.x, p.z, 1), `sitio ${p.x},${p.z}`).toBe(true);
  });

  it("las tallas se abren en etapas de 3, 13 y 19", () => {
    expect(statuePool(new Set())).toEqual([0, 1, 2]);
    expect(shownStatues(new Set([0, 1]))).toEqual([]);
    expect(shownStatues(new Set([2, 0, 1]))).toEqual([0, 1, 2]);
    expect(statuePool(new Set(upTo(3)))).toHaveLength(10);
    expect(statuePool(new Set(upTo(13)))).toHaveLength(6);
    expect(statueTier(new Set(upTo(19)))).toBe(3);
    expect(tierJustDone(fresh(upTo(3)))).toBe(1);
    expect(tierJustDone({ ...fresh(upTo(3)), told: 1 })).toBe(0);
    const places = STATUES.map((_, i) => altarSlot(i));
    expect(new Set(places.map((p) => `${p.x.toFixed(2)},${p.z}`)).size).toBe(19);
    expect(generateTentLevel("flora").furniture.some((f) => f.kind === "altar")).toBe(true);
  });

  it("cada etapa es más difícil y la mala racha ayuda", () => {
    expect(digChance(0, 0)).toBeGreaterThan(digChance(1, 0));
    expect(digChance(1, 0)).toBeGreaterThan(digChance(2, 0));
    expect(digChance(2, 5)).toBeGreaterThan(digChance(2, 0));
    expect(digChance(2, 99)).toBeLessThan(1);
    // Partidas hasta reunirlas todas: ni una tarde ni un mes.
    let digs = 0;
    for (let run = 0; run < 200; run++) { const found = new Set<number>(); let dry = 0; while (statueTier(found) < 3) { digs++; if (Math.random() < digChance(statueTier(found), dry)) { found.add(statuePool(found)[0]); dry = 0; } else dry++; } }
    const rounds = digs / 200 / DIG.shovels;
    expect(rounds).toBeGreaterThan(8);
    expect(rounds).toBeLessThan(16);
  });

  it("los montículos salen siempre donde se puede cavar", () => {
    for (const found of [0, 3, 13]) for (let i = 0; i < 12; i++) {
      const quests = new TrailQuests(fresh(upTo(found)));
      quests.startDig(trail);
      expect(quests.dig!.mounds).toHaveLength(DIG.mounds[statueTier(quests.save.statues)]);
      for (const m of quests.dig!.mounds) expect(beside(m.x, m.z, 0.6), `montículo ${m.x},${m.z}`).toBe(true);
    }
  });

  /** Juega una flor entera: seguir a Zumba, desenterrar y plantar. */
  const oneFlower = (quest: GardenQuest, pace: number) => {
    const player = { ...GARDEN_HOST };
    quest.lead(player, beeRoute(trail, player));
    for (let t = 0; t < 400 && quest.phase === "follow"; t += 0.05) {
      const dx = quest.bee.x - player.x;
      const dz = quest.bee.z - player.z;
      const d = Math.hypot(dx, dz);
      const step = Math.min(Math.max(0, d - 1), pace * 0.05);
      if (d > 0) { player.x += dx / d * step; player.z += dz / d * step; }
      quest.fly(0.05, player);
    }
    expect(quest.phase).toBe("bloom");
    quest.blooms = bloomSpots(quest.bee, quest.beds, () => true);
    expect(quest.blooms).toHaveLength(3);
    expect(new Set(quest.blooms.map((b) => b.kind)).size).toBe(3);
    expect(quest.job({ x: 99, z: 99 })).toBeNull();
    const up = quest.job(quest.blooms[1])!;
    expect([up.verb, up.index]).toEqual(["lift", 1]);
    quest.lift(up.index);
    const hole = quest.beds.indexOf(null);
    const down = quest.job(PLOTS[hole])!;
    expect([down.verb, down.index]).toEqual(["plant", hole]);
    return quest.plant(down.index);
  };

  it("las tres clases del huerto llenan los seis bancales y luego se repite la última", () => {
    const beds = startBeds(0);
    for (const [level, flowers] of [[0, 1], [1, 2], [2, 3], [3, 3], [3, 3]]) {
      const quest = new GardenQuest(level, beds);
      expect(quest.left).toBe(flowers);
      for (let i = 1; i <= flowers; i++) expect(oneFlower(quest, 3.9)).toBe(i === flowers);
      expect(quest.phase).toBe("done");
    }
    expect(beds.every((bed) => bed !== null)).toBe(true);
    expect(startBeds(3).filter((bed) => bed !== null)).toHaveLength(6);
  });

  it("la ruta de la abeja gira, se aleja del huerto y pasa por sitios a los que se llega", () => {
    for (let i = 0; i < 40; i++) {
      const route = beeRoute(trail, GARDEN_HOST);
      expect(route.length).toBeGreaterThanOrEqual(3);
      for (const p of route) expect(beside(p.x, p.z, 0.6), `${p.x},${p.z}`).toBe(true);
      const end = route[route.length - 1];
      expect(Math.hypot(end.x - GARDEN_HOST.x, end.z - GARDEN_HOST.z)).toBeGreaterThan(6);
    }
  });

  it("si se pierde a Zumba, vuelve, riñe y sigue por donde iba", () => {
    const quest = new GardenQuest(0, startBeds(0));
    quest.lead(GARDEN_HOST, beeRoute(trail, GARDEN_HOST));
    const moods: string[] = [];
    let scolds = 0;
    for (let t = 0; t < 40 && scolds < 1; t += 0.05) { if (quest.fly(0.05, GARDEN_HOST) === "scold") scolds++; if (moods[moods.length - 1] !== quest.bee.mood) moods.push(quest.bee.mood); }
    expect(scolds).toBe(1);
    expect(quest.lost).toBe(1);
    expect(moods).toContain("back");
    expect(Math.hypot(quest.bee.x - GARDEN_HOST.x, quest.bee.z - GARDEN_HOST.z)).toBeLessThan(1.5);
    const { leg } = quest;
    for (let t = 0; t < 3; t += 0.05) quest.fly(0.05, GARDEN_HOST);
    expect([quest.bee.mood, quest.leg]).toEqual(["guide", leg]);
    expect(flowerPoints(1)).toBeLessThan(flowerPoints(0));
  });

  it("el traje de madera y Flora se desbloquean por separado", () => {
    const hero = (id: string) => HEROES.find((h) => h.id === id)!;
    expect(isUnlocked(hero("wood"), new Set())).toBe(false);
    expect(isUnlocked(hero("wood"), new Set(["momo"]))).toBe(false);
    expect(isUnlocked(hero("wood"), new Set(["wood"]))).toBe(true);
    expect(isUnlocked(hero("cream"), new Set())).toBe(true);
    for (const id of ["flora", "flora-garden"]) { expect(isUnlocked(hero(id), new Set())).toBe(false); expect(isUnlocked(hero(id), new Set(["flora"]))).toBe(true); }
  });
});

describe("minijuegos del sendero", () => {
  it("arco: la diana puntúa por anillos, la colmena resta y de lejos la flecha cae", () => {
    expect(markScore("rings", 0)).toBe(10);
    expect(markScore("rings", 2)).toBe(0);
    expect(markScore("hive", 0)).toBeLessThan(0);
    expect(markScore("bell", 0.1)).toBeGreaterThan(markScore("rings", 0));
    expect(Math.abs(arrowDrop(BOW.zero))).toBeLessThan(0.001);
    expect(arrowDrop(21)).toBeGreaterThan(0.1);
  });

  it("canoa: cada fila deja un hueco por el que pasar", () => {
    for (let run = 0; run < 40; run++) {
      const hard = layCourse().filter((s) => s.kind !== "treat");
      expect(hard.length).toBeGreaterThan(18);
      for (const s of hard) {
        const row = hard.filter((o) => Math.abs(o.at - s.at) < 2.5);
        let free = false;
        for (let x = -CANOE.half; x <= CANOE.half; x += 0.1) free ||= row.every((o) => Math.abs(o.x - x) > REACH[o.kind] + CANOE.radius);
        expect(free, `fila ${s.at.toFixed(0)}`).toBe(true);
      }
    }
  });

  it("pájaros: el hueco se estrecha sin cerrarse y el choque es justo", () => {
    expect(birdGap(200)).toBeGreaterThan(BIRD.radius * 2 + 1);
    expect(birdSpeed(200)).toBeLessThan(5);
    expect(birdHits(0, 0, { y: 0, gap: 3 })).toBe(false);
    expect(birdHits(1.4, 0, { y: 0, gap: 3 })).toBe(true);
    expect(birdHits(1.4, 2, { y: 0, gap: 3 })).toBe(false);
  });

  it("abejas: siempre se llega a la flor siguiente", () => {
    let last = { x: 0, y: 0 };
    for (let i = 0; i < 600; i++) {
      const pad = nextPad(last);
      expect(pad.y - last.y).toBeLessThan(HOP_HEIGHT * 0.95);
      expect(Math.abs(pad.x)).toBeLessThanOrEqual(BEE.half);
      last = pad;
    }
  });

  it("caracoles: la aguja va y viene, y lo verde es un tramo", () => {
    expect(beatAt(0.8)).toBeCloseTo(0.8);
    expect(beatAt(1.2)).toBeCloseTo(0.8);
    expect(inBeat(0.8)).toBe(true);
    expect(inBeat(0.3)).toBe(false);
  });
});
