import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { Builder } from "../src/game/render/builder";
import { buildFurniture } from "../src/game/furniture/furniture";
import { findPerches } from "../src/game/world/perch";
import type { FurnitureDef, FurnitureKind, LevelDef } from "../src/game/world/level";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { officeSeats } from "../src/game/tower/officeLife";
import type { ScenarioId } from "../src/game/world/scenarios";
import { siteOf } from "../src/game/sites";

const b = new Builder(true);
const model = (f: Partial<FurnitureDef> & { kind: FurnitureKind }) => {
  const g = new THREE.Group();
  const def = { id: "p", room: 0, burnable: false, variant: 0, w: 1, d: 1, h: 1, ...f, x: 0, z: 0, rot: 0, elevation: 0 } as FurnitureDef;
  buildFurniture(b, g, def, 1);
  return { def, g, seats: findPerches(g, def.kind, def.w, def.d) };
};
/** Altura de lo que hay bajo un punto: la de la mayoría de lo que toca el cuerpo, sin contar rendijas ni cojines sueltos. */
const under = (g: THREE.Object3D, x: number, z: number) => {
  g.updateMatrixWorld(true);
  const at = [-0.09, 0, 0.09].flatMap((a) => [-0.07, 0.01, 0.06].map((c) => new THREE.Raycaster(new THREE.Vector3(x + a, 0.9, z + c), new THREE.Vector3(0, -1, 0)).intersectObject(g, true)[0]?.point.y ?? 0));
  return at.sort((a, c) => a - c)[4];
};

const MAPS: ScenarioId[] = ["gasolinera", "cocina", "servidores", "fundidora", "centro", "laboratorio", "playa", "represa", "reserva"];
describe("sentarse", () => {
  it.each(MAPS)("en %s, todo lo que invita a sentarse tiene dónde", (id) => {
    const site = siteOf(id), uses = site?.plan.uses ?? {}, level = generateScenarioLevel(id) as LevelDef, bad = new Set<string>(), seen = new Set<string>();
    for (const f of level.furniture) {
      if ((uses as Record<string, { pose?: string }>)[f.kind]?.pose !== "sit") continue;
      const key = `${f.kind} ${f.w.toFixed(1)}×${f.d.toFixed(1)} v${f.variant ?? 0}`;
      if (seen.has(key)) continue; seen.add(key);
      const { seats, g } = model(f);
      if (!seats.length) { bad.add(`${key}: sin asiento`); continue; }
      for (const s of seats) if (Math.abs(under(g, s.x, s.z) - s.y) > 0.09) bad.add(`${key}: flota o se hunde`);
    }
    expect([...bad]).toEqual([]);
  });
  it("una banca con respaldo se usa de espaldas al respaldo, y en la mesa se mira a la mesa", () => {
    expect(model({ kind: "seat", w: 1.6, d: 0.6, h: 0.8 }).seats[0].facing).toBe(0);
    const [stool] = model({ kind: "parasol", w: 2, d: 2, h: 2.2 }).seats;
    expect(Math.sin(stool.facing) * -stool.x + Math.cos(stool.facing) * -stool.z).toBeGreaterThan(0.6);
  });
  it("sillas y sofás de interior: el cuerpo queda sobre el asiento, no dentro", () => {
    for (const [kind, w, d] of [["chair", 0.6, 0.6], ["sofa", 2, 0.85], ["chesterfield", 2.2, 0.9]] as const) {
      const { def, g } = model({ kind, w, d, h: 0.9 });
      // En el sofá puede haber un cojín en un sitio; al menos uno queda libre y a su altura.
      const gaps = officeSeats(def, 0, 1).map((s) => s.lift - under(g, s.x, s.z));
      expect(gaps.some((gap) => gap > -0.05 && gap < 0.12), `${kind} ${gaps.map((n) => n.toFixed(2)).join()}`).toBe(true);
    }
  });
});
