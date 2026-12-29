import { describe, expect, it } from "vitest";
import { FRIENDS, Habit, HABITS, HAUNTS, plainName } from "../src/game/actors/habits";
import { siteOf } from "../src/game/sites";
import { MOMENTS } from "../src/game/sites/moments";
import type { ScenarioId } from "../src/game/world/scenarios";
import { PERSONAL } from "../src/game/dialogue/personal";
import { CAMPER_CAST, OFFICE_CAST } from "../src/game/actors/rabbitCast";

const everyone = [...CAMPER_CAST, ...OFFICE_CAST].map((c) => c.name);

describe("personalidad", () => {
  it("nadie se queda sin manías ni sin vida propia", () => {
    for (const name of everyone) {
      expect(HABITS[name]?.length, `gestos de ${name}`).toBeGreaterThanOrEqual(3);
      expect(PERSONAL[name]?.length, `vida de ${name}`).toBeGreaterThanOrEqual(3);
    }
    for (const { name } of CAMPER_CAST) expect(HAUNTS[name], `rincones de ${name}`).toBeTruthy();
    // Vale cualquiera que viva en algún mapa.
    const known = [...everyone, ...(Object.keys(MOMENTS) as ScenarioId[]).flatMap((id) => { const site = siteOf(id); return site ? [...site.folk, ...site.out?.folk ?? []].map((f) => f.name) : []; })];
    for (const [a, b] of FRIENDS) expect(known).toEqual(expect.arrayContaining([a, b]));
  });

  it("saluda al verte llegar, te recuerda y no te saluda a cada paso", () => {
    const habit = new Habit("Miga");
    expect(habit.update(0.1, 2, true)).toBeTruthy();
    expect(habit.gesture).toBe("wave");
    for (let i = 0; i < 40; i++) habit.update(0.1, 2, true);
    expect(habit.meets).toBe(1);
    for (let i = 0; i < 120; i++) habit.update(0.1, 12, false);
    habit.update(0.1, 2, true);
    expect(habit.meets).toBe(2);
  });

  it("los tímidos saludan a su manera y los nombres con oficio se respetan", () => {
    const habit = new Habit("Bruno");
    habit.update(0.1, 2, true);
    expect(habit.gesture).toBe("shy");
    expect(plainName("Conejo Miga")).toBe("Miga");
    expect(plainName("Conejo Bombero")).toBe("Conejo Bombero");
  });
});
