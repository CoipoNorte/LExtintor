import { describe, expect, it } from "vitest";
import { ANCIENT_FOLK, CLIMATES, climateAt, NATURE_LINES, PAL_VOICES, TRAIL_FOLK } from "../src/game/dialogue/natureLines";
import { PAL_LINES } from "../src/game/dialogue/campLines";
import { NatureGuide } from "../src/game/dialogue/natureGuide";
import { WILD_LOOKS } from "../src/game/actors/rabbitCast";
import { CROSSING } from "../src/game/world/campLands";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { Stream } from "../src/game/world/waterways";
import { ANCIENT_RING, ANCIENT_SPOTS, generateAncientLevel, TRAIL_RING, TRAIL_SPOTS, waterDistance, wildReach } from "../src/game/world/wildPlaces";

const trail = generateScenarioLevel("forest");
const ancient = generateAncientLevel();

describe("sendero y bosque antiguo", () => {
  it("se llega andando a los pasos, a la gente y a cada tramo de los caminos", () => {
    for (const [level, spots, doors] of [[trail, TRAIL_SPOTS, [{ x: CROSSING.x, z: CROSSING.z + 2.4 }, { x: TRAIL_RING.x, z: TRAIL_RING.z - 0.5 }]], [ancient, ANCIENT_SPOTS, [{ x: ANCIENT_RING.x, z: ANCIENT_RING.z + 0.6 }]]] as const) {
      const reach = wildReach(level);
      for (const p of [...spots, ...doors]) expect(reach(p.x, p.z), `${level.layoutName} ${p.x},${p.z}`).toBe(true);
      for (const [x, z] of (level.wild ?? level.meadow!).paths.flat()) expect(reach(x, z), `${level.layoutName} camino ${x},${z}`).toBe(true);
    }
  });

  it("no hay salida fuera del claro ni se camina por el lago", () => {
    const reach = wildReach(ancient);
    for (let i = 0; i < 48; i++) expect(reach(Math.cos(i * 0.131) * 22.5, Math.sin(i * 0.131) * 22.5), `rumbo ${i}`).toBe(false);
    expect(reach(0, 0)).toBe(false);
    expect(waterDistance(ancient.wild!, 0, 0)).toBeLessThan(0);
  });

  it("los tres ríos nacen en el lago y llegan al borde", () => {
    const streams = ancient.wild!.streams.map((s) => new Stream(s));
    expect(streams).toHaveLength(3);
    for (const s of streams) {
      const [from, to] = [s.at(0), s.at(s.length - 0.01)];
      expect(Math.hypot(from.x, from.z)).toBeLessThan(ancient.wild!.lake.r);
      expect(Math.hypot(to.x, to.z)).toBeGreaterThan(19);
    }
  });

  it("hay araucarias, pinos y robles gigantes, y más vegetación que en el campamento", () => {
    const camp = generateScenarioLevel("forest");
    const count = (l: typeof camp, kind: string) => l.furniture.filter((f) => f.kind === kind).length;
    for (const kind of ["araucaria", "bigpine", "oak"]) expect(count(ancient, kind), kind).toBeGreaterThanOrEqual(6);
    expect(count(ancient, "undergrowth")).toBeGreaterThan(200);
    expect(new Set(ancient.furniture.map((f) => f.id)).size).toBe(ancient.furniture.length);
    expect(camp.furniture.some((f) => f.kind === "crossing" && f.x === CROSSING.x)).toBe(true);
  });

  it("cada habitante tiene aspecto, oficio y frases", () => {
    for (const [folk, spots] of [[TRAIL_FOLK, TRAIL_SPOTS], [ANCIENT_FOLK, ANCIENT_SPOTS]] as const) {
      expect(spots.map((s) => s.name).sort()).toEqual(Object.keys(folk).sort());
      for (const [name, { job, lines }] of Object.entries(folk)) { expect(WILD_LOOKS[name], name).toBeTruthy(); expect(job).toBeTruthy(); expect(lines.length).toBeGreaterThanOrEqual(4); }
    }
    const species = ANCIENT_SPOTS.map((s) => WILD_LOOKS[s.name].species);
    for (const kind of ["goat", "beaver", "monkey"]) expect(species.filter((s) => s === kind)).toHaveLength(2);
  });
});

describe("tiempo y voces del bosque", () => {
  it("la hora se reparte entre los seis momentos", () => {
    const seen = Array.from({ length: 60 }, (_, m) => climateAt(m));
    for (let i = 0; i < CLIMATES.length; i++) expect(seen.filter((c) => c === i)).toHaveLength(10);
    expect(climateAt(61)).toBe(climateAt(1));
  });

  it("Lola y Anya comentan los mismos momentos que Nickolai", () => {
    for (const voice of Object.values(PAL_VOICES)) for (const key of Object.keys(PAL_LINES)) expect(voice[key as keyof typeof voice]?.length, key).toBeGreaterThan(0);
  });

  it("la guía habla, para a mirar y se calla si nadie acompaña", () => {
    const guide = new NatureGuide({ level: trail, player: { x: -10, z: 2, facing: 0 }, water: () => ({ distance: 2, x: -12, z: 4 }), speak: () => {} }, () => 0.5);
    let chats = 0;
    let looks = 0;
    let [talking, looking] = [false, false];
    for (let i = 0; i < 1800; i++) {
      guide.update(0.1, "Lola", true, false);
      if (guide.caption && !talking) chats++;
      if (guide.awe && !looking) looks++;
      [talking, looking] = [!!guide.caption, !!guide.awe];
    }
    expect(chats).toBeGreaterThan(5);
    expect(looks).toBeGreaterThan(1);
    guide.stopAndLook("Lola");
    guide.update(0.1, null, true, false);
    expect(guide.awe ?? guide.caption).toBeNull();
    for (const [topic, lines] of Object.entries(NATURE_LINES)) for (const line of lines) expect(line.length, topic).toBeLessThan(135);
  });
});
