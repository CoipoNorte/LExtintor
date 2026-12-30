import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { Builder } from "../src/game/render/builder";
import { seeded } from "../src/game/world/wildPlaces";
import { GAS_TRAFFIC } from "../src/game/sites/gasStation";
import { Traffic } from "../src/game/sites/traffic";
import { VEHICLES } from "../src/game/sites/vehicles";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { KITCHEN_TRAFFIC } from "../src/game/sites/kitchenWorld";
import { levelColliders } from "../src/game/world/level";

const builder = new Builder(true);
function street(at: { x: number; z: number }, seed = 7, plan = GAS_TRAFFIC) {
  const player = { ...at, vx: 0, vz: 0 };
  const seen = { scares: [] as Array<{ x: number; z: number }>, thanks: 0, honks: 0 };
  const traffic = new Traffic({
    builder, group: new THREE.Group(), player, walkers: () => [], calm: () => true, ready: () => true, random: seeded(seed),
    scare: (to) => { seen.scares.push(to); player.x = to.x; player.z = to.z; player.vx = player.vz = 0; }, thanks: () => { seen.thanks++; }, honk: () => { seen.honks++; },
  }, plan);
  const run = (seconds: number, each: () => void = () => {}) => { for (let t = 0; t < seconds; t += 1 / 30) { traffic.update(1 / 30); each(); } };
  return { traffic, player, seen, run };
}

describe("tránsito", () => {
  it("circula, carga y sale sin chocar ni quedarse atascado", () => {
    const { traffic, run } = street({ x: 0, z: 40 });
    const done = new Set<string>();
    let worst = Infinity, slow = 0, longest = 0;
    run(240, () => {
      for (const o of traffic.vehicles) if (o.s > o.track.length * 0.97) done.add(o.track.route.id);
      const all = traffic.vehicles;
      for (let i = 0; i < all.length; i++) for (let k = i + 1; k < all.length; k++) {
        // Cada vehículo, tres discos a lo largo.
        for (const a of [-0.7, 0, 0.7]) for (const b of [-0.7, 0, 0.7]) {
          const [p, q] = [all[i], all[k]];
          const gap = Math.hypot(p.x + Math.cos(p.yaw) * p.half * a - q.x - Math.cos(q.yaw) * q.half * b, p.z - Math.sin(p.yaw) * p.half * a - q.z + Math.sin(q.yaw) * q.half * b) - (VEHICLES[p.kind].wide + VEHICLES[q.kind].wide) / 2;
          worst = Math.min(worst, gap);
        }
      }
      slow = all.length && all.every((o) => o.v < 0.05) ? slow + 1 / 30 : 0;
      longest = Math.max(longest, slow);
    });
    expect([...done].sort()).toEqual(["bahia", "carga", "este", "oeste"]);
    expect(worst).toBeGreaterThan(-0.15);
    expect(longest).toBeLessThan(20);
  });
  it("en el paso de cebra todos paran antes de la raya", () => {
    const { traffic, player, seen, run } = street({ x: 0, z: 40 });
    run(3);
    player.x = 0; player.z = 14.5;
    run(4);
    player.z = 17.3;
    run(25, () => { for (const o of traffic.vehicles) expect(Math.hypot(o.x - player.x, o.z - player.z)).toBeGreaterThan(o.half * 0.9); });
    expect(seen.scares).toHaveLength(0);
    expect(seen.thanks).toBeGreaterThan(0);
  });
  it("fuera del paso, un susto y un salto fuera del carril", () => {
    const { traffic, player, seen, run } = street({ x: 34, z: 40 });
    for (let i = 0; i < 12 && !seen.scares.length; i++) {
      run(5);
      const car = traffic.vehicles.find((o) => Math.abs(o.z - 18.6) < 0.2 && o.v > 4 && o.x < 34 && o.x > 6);
      if (!car) continue;
      player.x = car.x + car.half + 1.6; player.z = 18.6; player.vz = -3;
      run(0.4);
    }
    expect(seen.scares.length).toBeGreaterThan(0);
    expect(seen.honks).toBeGreaterThan(0);
    // Venía desde el sur: vuelve al sur, fuera del carril.
    expect(seen.scares[0].z).toBeGreaterThan(19.4);
  });
  it("la calle de los proveedores da la vuelta en la rotonda y sale", () => {
    const { traffic, run } = street({ x: 0, z: 40 }, 3, KITCHEN_TRAFFIC); let out = 0, back = 0;
    run(150, () => { for (const o of traffic.vehicles) { if (o.s > o.track.length * 0.97) out++; if (Math.abs(o.z - 18.3) < 0.2 && o.x < 0) back++; } });
    expect(back).toBeGreaterThan(0); expect(out).toBeGreaterThan(0);
  });
  it.each([["gasolinera", GAS_TRAFFIC], ["cocina", KITCHEN_TRAFFIC]] as const)("%s: ningún recorrido atraviesa lo que está puesto", (zone, plan) => {
    const solids = levelColliders(generateScenarioLevel(zone));
    const { traffic } = street({ x: 0, z: 40 }, 7, plan);
    const v = new THREE.Vector3();
    const hits = new Set<string>();
    for (const track of (traffic as unknown as { tracks: Array<{ length: number; route: { id: string }; at: (s: number, v: THREE.Vector3) => void }> }).tracks) {
      for (let s = 0; s < track.length; s += 0.4) {
        track.at(s, v);
        if (Math.abs(v.x) > 55) continue;
        for (const c of solids) if (Math.hypot(Math.max(0, Math.abs(v.x - c.x) - c.w / 2), Math.max(0, Math.abs(v.z - c.z) - c.d / 2)) < 0.72) hits.add(`${track.route.id} ${v.x.toFixed(1)},${v.z.toFixed(1)} ↔ ${c.x.toFixed(1)},${c.z.toFixed(1)} ${c.w.toFixed(1)}×${c.d.toFixed(1)}`);
      }
    }
    expect([...hits]).toEqual([]);
  });
});
