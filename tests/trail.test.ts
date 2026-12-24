import { describe, expect, it } from "vitest";
import { arrowDrop, BOW, bowMeter, comboTimes, isCrisp, markScore } from "../src/game/arcade/archery";
import { BEE, HOP_HEIGHT, nectarOf, nextPad } from "../src/game/arcade/bees";
import { birdGap, birdHits, birdSpeed, birdSway, BIRD } from "../src/game/arcade/birds";
import { CANOE, GOODIES, layCourse, REACH } from "../src/game/arcade/canoe";
import { GRAPES, inRush, nextToss } from "../src/game/arcade/grapes";
import { SNAIL_RACE, snailPush, snailSpeed, thrushPhase } from "../src/game/arcade/snails";
import { CATCHES, drawCatch } from "../src/game/catch";
import { campSpots } from "../src/game/campActivities";
import { shownStatues, STATUES, statuePool, statueTier } from "../src/game/haloStatues";
import { HEROES, isUnlocked } from "../src/game/hero";
import { generateTentLevel } from "../src/game/tentLevel";
import { altarSlot } from "../src/game/trailFurniture";
import { beeRoute, bloomSpots, flowerPoints, GardenQuest, startBeds } from "../src/game/gardenQuest";
import { digChance, RELIC, RelicQuest } from "../src/game/relicQuest";
import { PADDLE, paddleSpan } from "../src/game/trailActs";
import { tierJustDone, TrailQuests } from "../src/game/trailQuests";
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
    const rounds = digs / 200 / 3;
    expect(rounds).toBeGreaterThan(8);
    expect(rounds).toBeLessThan(16);
  });

  it("arqueología: se cavan tres montículos, y Flora descubre qué era cada cosa", () => {
    const save = fresh(upTo(2));
    const quest = new RelicQuest();
    quest.lead(GARDEN_HOST, beeRoute(trail, GARDEN_HOST));
    for (let t = 0; t < 400 && quest.phase === "follow"; t += 0.05) quest.fly(0.05, { x: quest.bee.x + 1, z: quest.bee.z });
    expect(quest.phase).toBe("bloom");
    quest.mounds = bloomSpots(quest.bee, [], () => true).map(({ x, z }) => ({ x, z, dug: false }));
    expect(quest.job({ x: 99, z: 99 })).toBeNull();
    for (const m of [...quest.mounds]) quest.dig(quest.job(m)!.index);
    expect([quest.phase, quest.box]).toEqual(["carry", 3]);
    // Con mucha suerte sale la que faltaba; con ninguna, chatarra para abono.
    const lucky = quest.clean(save, () => 0);
    expect([lucky.kind, lucky.id, lucky.points]).toEqual(["statue", 2, RELIC.statue]);
    expect(tierJustDone(save)).toBe(1);
    const junk = quest.clean(save, () => 0.99);
    expect(junk.kind).toBe("scrap");
    expect(junk.points).toBeLessThan(15);
    quest.clean(save, () => 0.99);
    expect([quest.phase, save.dry, save.statues.size]).toEqual(["done", 2, 3]);
    // Con la colección completa se puede seguir: las repetidas dan puntos.
    const full = fresh(upTo(19));
    const again = new RelicQuest();
    again.box = 1;
    expect(again.clean(full, () => 0).kind).toBe("twin");
    expect(full.statues.size).toBe(19);
  });

  it("los encargos de Flora no se pisan y dejan volver al extintor", () => {
    const quests = new TrailQuests(fresh());
    quests.startRelics();
    expect(quests.errand).toBe(quests.relic);
    quests.startGarden();
    expect([quests.relic, quests.errand]).toEqual([null, quests.garden]);
    quests.stopErrand();
    expect([quests.errand, quests.tracker]).toEqual([null, null]);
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
      const hard = layCourse().filter((s) => !GOODIES.includes(s.kind));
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
    expect([birdSway(0), birdSway(500)]).toEqual([0, 0.5]);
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
    expect([nectarOf("flower", 0), nectarOf("flower", 0.5), nectarOf("bud", 0)]).toEqual([3, 1, 5]);
  });

  it("caracoles: tocar rápido corre más, y sin tocar el impulso se gasta", () => {
    const race = (every: number) => { let [push, x, t, next] = [0, 0, 0, 0]; while (x < SNAIL_RACE.length && t < 90) { t += 0.02; const tap = t >= next ? 1 : 0; if (tap) next += every; push = snailPush(push, 0.02, tap); x += snailSpeed(push) * 0.02; } return t; };
    expect(race(0.14)).toBeLessThan(race(0.3));
    expect(race(0.3)).toBeLessThan(race(99));
    expect(race(0.14)).toBeGreaterThan(14);
    expect(snailSpeed(0, true)).toBeGreaterThan(snailSpeed(0));
    expect([0, SNAIL_RACE.warn + 0.1, 9].map(thrushPhase)).toEqual(["warn", "watch", "gone"]);
  });

  it("arco: lo verde llega justo después de tensar y la racha multiplica con tope", () => {
    expect([isCrisp(0), isCrisp(0.3), isCrisp(1.2)]).toEqual([false, true, false]);
    const { value, from, to } = bowMeter(1, 0.3);
    expect(value > from && value < to).toBe(true);
    expect([comboTimes(0), comboTimes(2), comboTimes(50)]).toEqual([1, 2, 4]);
  });

  it("uvas: siempre da tiempo a llegar a la siguiente", () => {
    let last = 0;
    for (let i = 0; i < 3000; i++) {
      const next = nextToss(last, i % GRAPES.seconds);
      expect(Math.abs(next.x)).toBeLessThanOrEqual(GRAPES.half);
      if (inRush(i % GRAPES.seconds)) expect(next.kind).not.toBe("junk");
      expect(Math.abs(next.x - last)).toBeLessThan(GRAPES.speed * next.wait);
      last = next.x;
    }
  });

  it("paletas: la pelota da tiempo a cruzar lo que hace falta, también en el peloteo largo", () => {
    for (const rally of [0, 10, 60]) expect(paddleSpan(rally) * PADDLE.speed, String(rally)).toBeGreaterThan(1.5);
  });

  it("pesca: el catálogo no repite y sale de todo", () => {
    expect(new Set(CATCHES.map((c) => c.id)).size).toBe(CATCHES.length);
    const seen = new Set<string>();
    for (let i = 0; i < 6000; i++) { const { prize, kg } = drawCatch(); seen.add(prize.id); expect(kg).toBeGreaterThanOrEqual(prize.kg[0]); expect(kg).toBeLessThanOrEqual(prize.kg[1]); }
    expect(seen.size).toBe(CATCHES.length);
  });
});
