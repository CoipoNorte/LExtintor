import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { Builder } from "../src/game/render/builder";
import type { SpawnPoint } from "../src/game/world/level";
import { STORY_CORNERS } from "../src/game/sites/cornersStory";
import { MOMENTS } from "../src/game/sites/moments";
import { TALES } from "../src/game/sites/corners";
import { INCIDENTS, Incidents, PACE, type IncidentHost } from "../src/game/sites/incidents";

const spot = (id: string, x: number, fireType: SpawnPoint["fireType"]): SpawnPoint => ({ x, y: 0.5, z: 0, room: 0, roomName: "", objectName: "", furnitureId: id, fireType });
function world() {
  const lit = new Set<string>(), log: string[] = [];
  const spawns = [spot("a", 8, "B"), spot("b", 11, "A"), spot("c", 13, "C"), spot("d", 9, "D"), spot("e", 12, "K")];
  const host: IncidentHost = {
    group: new THREE.Group(), builder: new Builder(true), player: { x: 0, z: 0 }, spawns: () => spawns, free: (x, z) => ({ x, z }), burning: (id) => lit.has(id),
    ignite: (s) => { lit.add(s.furnitureId); log.push("fuego"); }, help: () => { log.push("vecinos"); }, murmur: (_x, _z, text) => { log.push(text); }, smoke: () => {}, reward: (t) => { log.push(t); }, toast: () => {}, sound: () => {},
  };
  return { host, lit, log };
}
const run = (life: Incidents, seconds: number, calm = true) => { for (let i = 0; i < seconds * 10; i++) life.update(0.1, calm); };

describe("incidentes de la Nube Oscura", () => {
  it("avisa, arde, se extiende y al final van los vecinos", () => {
    const { host, lit, log } = world();
    const life = new Incidents(host, INCIDENTS.gasolinera!, () => 0.4);
    life.start("g-motor");
    run(life, PACE.brew + 1);
    expect(lit.size).toBe(1);
    expect(log.slice(0, 2)).toEqual([INCIDENTS.gasolinera![0].notice, INCIDENTS.gasolinera![0].worse]);
    run(life, PACE.spread + 1);
    expect(lit.size).toBe(2);
    run(life, PACE.help + 1);
    expect(log).toContain("vecinos");
    lit.clear(); run(life, 1);
    expect(life.live).toBeNull();
  });
  it("arreglarlo a tiempo evita el fuego y paga más", () => {
    const { host, lit, log } = world();
    const life = new Incidents(host, INCIDENTS.cocina!, () => 0.4);
    life.start("k-parrilla");
    run(life, 6);
    host.player.x = life.live!.x; host.player.z = life.live!.z;
    life.options()[0].run();
    expect(log).toContain("+30"); expect(life.live).toBeNull(); expect(lit.size).toBe(0); expect(life.solved).toBe(1);
  });
  it("con una oleada en marcha, lo que está por arder espera", () => {
    const { host, lit } = world();
    const life = new Incidents(host, INCIDENTS.gasolinera!, () => 0.4);
    life.start("g-motor"); run(life, PACE.brew * 3, false);
    expect(lit.size).toBe(0); expect(life.live!.age).toBe(0);
  });
  it("lo que no arde nunca prende, y todo trae su causa y su lección", () => {
    const ids = new Set<string>();
    for (const list of Object.values(INCIDENTS)) for (const d of list!) {
      expect(ids.has(d.id)).toBe(false); ids.add(d.id);
      for (const text of [d.notice, d.worse, d.cause, d.lesson, d.label]) expect(text.length).toBeGreaterThan(8);
      const { host, lit } = world(); const life = new Incidents(host, [d], () => 0.4);
      life.start(d.id); expect(life.live, d.id).not.toBeNull();
      if (!d.fire) { run(life, PACE.brew + PACE.gone + 2); expect(lit.size).toBe(0); expect(life.live).toBeNull(); }
      life.dispose();
    }
    expect(ids.size).toBeGreaterThan(35);
  });
});

describe("vecinos con historia", () => {
  it("cada plazuela nueva tiene pareja, costumbres y varias charlas que no se repiten", () => {
    const names = new Set<string>(), said = new Set<string>();
    for (const c of Object.values(STORY_CORNERS).flat()) {
      for (const f of [c.who, c.pal!]) { expect(names.has(f.name)).toBe(false); names.add(f.name); expect(f.lines.length).toBeGreaterThan(3); }
      expect(TALES.get(c.who.name)?.pal).toBe(c.pal!.name);
      expect(Math.hypot(c.who.x - c.pal!.x, c.who.z - c.pal!.z)).toBeGreaterThan(1.1);
      for (const tale of c.tales!) { expect(tale.length).toBeGreaterThan(3); expect(said.has(tale[0])).toBe(false); said.add(tale[0]); }
    }
    expect(names.size).toBe(24);
  });
  it("la jornada de cada zona tiene varios momentos con frases distintas", () => {
    const all = Object.values(MOMENTS).flatMap((day) => day!.flatMap((m) => m.lines));
    expect(new Set(all).size).toBe(all.length);
    for (const day of Object.values(MOMENTS)) expect(day!.length).toBeGreaterThan(1);
  });
});
