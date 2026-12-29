import { describe, expect, it, vi } from "vitest";
import { Missions } from "../src/game/engine/missions";
import { Incidents, INCIDENTS } from "../src/game/sites/incidents";

/** El motor justo para preguntar si hay un encargo entre manos. */
const engaged = (part: Record<string, unknown>, squad: Partial<Record<"active" | "ready", boolean>> & { duty?: string } = {}) => {
  const g = { scenarioId: "centro", quests: {}, field: {}, larder: {}, cares: { errands: {} }, ...part };
  const self = { g, trek: null, squad: { active: () => !!squad.active, ready: () => !!squad.ready, mission: () => ({ duty: squad.duty ?? "mend" }) } };
  return Object.getOwnPropertyDescriptor(Missions.prototype, "engaged")!.get!.call(self) as boolean;
};
describe("focos que no interrumpen", () => {
  it("sin encargo, no hay nada que proteger", () => { expect(engaged({})).toBe(false); });
  it("con un encargo a medias, sí", () => {
    expect(engaged({ quests: { tracker: "Toma la pala" } })).toBe(true);
    expect(engaged({ cares: { errands: {}, care: { task: {} } } })).toBe(true);
    expect(engaged({}, { active: true })).toBe(true);
  });
  it("las misiones de apagar necesitan focos, y una lista ya no estorba", () => {
    expect(engaged({}, { active: true, duty: "fire" })).toBe(false);
    expect(engaged({}, { active: true, ready: true })).toBe(false);
  });
  it("en pausa no empieza ningún descuido", () => {
    const host = { group: {}, player: { x: 0, z: 0 }, spawns: vi.fn(() => []) };
    const life = new Incidents(host as never, INCIDENTS.centro ?? []);
    for (let i = 0; i < 400; i++) life.update(1, false);
    expect(host.spawns).not.toHaveBeenCalled();
  });
});
