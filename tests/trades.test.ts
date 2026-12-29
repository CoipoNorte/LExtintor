import { expect, it } from "vitest";
import * as THREE from "three";
import { MOVES } from "../src/game/actors/actions";
import { Poise } from "../src/game/render/juice";
import { Trade, tradeOf } from "../src/game/actors/trades";
import { BLOOPERS } from "../src/game/sites/bloopers";
import { siteOf } from "../src/game/sites";
import { MOMENTS } from "../src/game/sites/moments";
import type { ScenarioId } from "../src/game/world/scenarios";

const joint = () => ({ position: new THREE.Vector3(), rotation: new THREE.Euler(), scale: new THREE.Vector3(1, 1, 1) });
const body = () => ({ root: joint(), body: joint(), head: joint(), earL: joint(), earR: joint(), footL: joint(), footR: joint() });

it("casi todo vecino con oficio tiene su faena, y todas existen", () => {
  const folk = (Object.keys(MOMENTS) as ScenarioId[]).flatMap((id) => { const site = siteOf(id); return site ? [...site.folk, ...site.out?.folk ?? []] : []; });
  const jobs = [...new Set(folk.map((f) => f.job))], idle = jobs.filter((job) => !tradeOf(job));
  for (const job of jobs) for (const verb of tradeOf(job) ?? []) expect(MOVES[verb]).toBeDefined();
  expect(idle.length / jobs.length, idle.join(", ")).toBeLessThan(0.5);
});
it("la faena empieza sola, para al hablarle y no se queda pegada", () => {
  const trade = new Trade(["wrench"], null), run = (free: boolean, n: number) => { for (let i = 0; i < n; i++) trade.step(1 / 60, free); };
  run(false, 1200); expect(trade.verb).toBeNull();
  for (let i = 0; i < 1200 && !trade.verb; i++) run(true, 1);
  expect(trade.verb).toBe("wrench");
  run(false, 20); expect(trade.verb).toBeNull();
});
it("al girar corriendo se inclina hacia dentro; al cortar de escena, no", () => {
  const go = (turn: number) => { const p = new Poise(); let rig = body(); for (let i = 0; i < 40; i++) { rig = body(); rig.root.rotation.y = turn * i; p.update(rig, 1, false, 1 / 60); } return rig.body.rotation.z; };
  expect(go(0.05)).toBeLessThan(-0.05); expect(go(-0.05)).toBeGreaterThan(0.05); expect(go(0)).toBeCloseTo(0, 5); expect(go(1.5)).toBeCloseTo(0, 5);
});
it("quieto descansa el peso sin saltos, y un tirón de imagen no lo tuerce", () => {
  const p = new Poise(); let last = 0, most = 0;
  for (let i = 0; i < 1800; i++) { const rig = body(); p.update(rig, 0, true, i % 300 ? 1 / 60 : 0.1); if (i) expect(Math.abs(rig.body.rotation.z - last)).toBeLessThan(0.02); last = rig.body.rotation.z; most = Math.max(most, Math.abs(last)); }
  expect(most).toBeGreaterThan(0.02); expect(most).toBeLessThan(0.06);
});
it("las tomas falsas empiezan tras mirar, no dan tirones y acaban de pie", () => {
  for (const b of BLOOPERS) for (const act of [b.hero, b.giver]) {
    for (const t of [0, 1.29, 4.15]) { const a = act(t); expect(a.flat + a.hop + Math.abs(a.lean), `${b.id} ${t}`).toBeLessThan(0.02); expect(Math.abs(Math.sin(a.spin / 2))).toBeLessThan(0.01); }
    for (let t = 0; t < 4.2; t += 1 / 60) { const [a, n] = [act(t), act(t + 1 / 60)]; expect(Math.abs(a.flat - n.flat) + Math.abs(a.hop - n.hop), `${b.id} ${t.toFixed(2)}`).toBeLessThan(0.3); expect(a.sign ?? "").not.toMatch(/[a-y]/i); }
  }
});
