import { expect, it } from "vitest";
import { answers, GUIDES, lessonOf, moreLines, TEACHERS, type GuideId } from "../src/game/sites/lessons";
import { CORNERS } from "../src/game/sites/corners";
import { siteOf } from "../src/game/sites";

const maps = ["gasolinera", "cocina", "servidores", "fundidora", "centro", "laboratorio", "playa"] as const;
it("cada vecino de paso tiene voz propia y algo que enseñar", () => {
  const said = new Map<string, string>();
  for (const id of maps) for (const { name, lines } of siteOf(id)!.visitors) {
    expect(lessonOf(name, false), name).toBeTruthy();
    const all = [...lines, ...moreLines(name)];
    expect(all.length, name).toBeGreaterThanOrEqual(5);
    for (const line of all) { expect(said.get(line) ?? name, line).toBe(name); said.set(line, name); }
  }
  for (const corner of Object.values(CORNERS).flat()) expect(lessonOf(corner.who.name, false), corner.who.name).toBeTruthy();
});
it("toda guía se enseña en algún sitio, por pasos y con una sola respuesta buena", () => {
  const taught = new Set([...Object.values(TEACHERS).map((t) => t.guide), "forestal"]);
  for (const id of Object.keys(GUIDES) as GuideId[]) {
    const { steps } = GUIDES[id];
    expect(steps.length, id).toBeGreaterThanOrEqual(3);
    for (const text of steps) expect(text.length, text).toBeLessThan(150);
    expect(answers(id).filter((a) => a.ok), id).toHaveLength(1);
    expect(taught.has(id), id).toBe(true);
  }
});
