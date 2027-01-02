import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { Builder } from "../src/game/render/builder";
import { buildFurniture } from "../src/game/furniture/furniture";
import type { FurnitureDef, FurnitureKind } from "../src/game/world/level";
import { officeSeats } from "../src/game/tower/officeLife";
import { findPerches, perchAt } from "../src/game/world/perch";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { freeSeats, isFree, SEAT_GAP } from "../src/game/actors/seating";
import { siteOf } from "../src/game/sites";
import { sittersOf } from "../src/game/sites/sitters";

const b = new Builder(true);
const seated = (x: number, z: number) => ({ x, z, y: 0.4 });
const apart = (a: { x: number; z: number }, c: { x: number; z: number }) => Math.hypot(a.x - c.x, a.z - c.z);
const model = (f: FurnitureDef) => { const g = new THREE.Group(); buildFurniture(b, g, { ...f, x: 0, z: 0, rot: 0, elevation: 0 }, 1); return g; };
const piece = (kind: FurnitureKind, w: number, d: number) => ({ id: "s", room: 0, burnable: false, variant: 0, kind, w, d, h: 0.8, x: 3, z: -2, rot: 0 }) as FurnitureDef;

describe("un asiento, una persona", () => {
  it("con alguien en un extremo, se sienta al lado y nunca encima", () => {
    for (const [kind, w, d] of [["seat", 1.6, 0.6], ["cineseats", 3.6, 0.8], ["sofa", 2, 0.9]] as const) {
      const f = piece(kind, w, d), g = model(f);
      const end = findPerches(g, kind, w, d).map((p) => perchAt(p, f)).sort((p, q) => p.x - q.x)[0];
      const mate = seated(Math.min(end.x, f.x - w * 0.24), end.z);
      const left = findPerches(g, kind, w, d, (p) => isFree(perchAt({ ...p, y: 0, facing: 0 }, f), [mate])).map((p) => perchAt(p, f));
      expect(left.length, kind).toBeGreaterThan(0);
      for (const p of left) expect(apart(p, mate), kind).toBeGreaterThanOrEqual(SEAT_GAP);
    }
  });
  it("un sofá lleno no ofrece sitio", () => {
    const f = piece("sofa", 2, 0.9), all = officeSeats(f, 0, 0);
    expect(freeSeats(all, [seated(all[0].x, all[0].z)])).toHaveLength(all.length - 1);
    expect(freeSeats(all, all.map((s) => seated(s.x, s.z)))).toEqual([]);
  });
  it("las butacas miran a la pizarra o a la pantalla que tienen cerca, y no le dan la espalda", () => {
    const g = model(piece("cineseats", 2.9, 0.8));
    for (const p of findPerches(g, "cineseats", 2.9, 0.8)) expect(Math.cos(perchAt(p, piece("cineseats", 2.9, 0.8)).facing)).toBeGreaterThan(0.9);
    const back = new THREE.Box3().setFromObject(g).max.y, tall: number[] = [];
    g.traverse((o) => { if (o instanceof THREE.Mesh) { const box = new THREE.Box3().setFromObject(o); if (box.max.y > back - 0.02) tall.push((box.min.z + box.max.z) / 2); } });
    expect(Math.max(...tall)).toBeLessThan(0);
    const bad: string[] = []; let seen = 0;
    for (const id of ["gasolinera", "cocina", "servidores", "fundidora", "centro", "laboratorio", "playa", "represa", "reserva"] as const) for (const wing of Object.keys(siteOf(id)?.wings ?? {})) {
      const { furniture } = generateScenarioLevel(id, wing);
      for (const f of furniture.filter((o) => o.kind === "cineseats")) {
        const [screen] = furniture.filter((o) => (o.kind === "bigscreen" || o.kind === "blackboard") && apart(o, f) < 7).sort((a, c) => apart(a, f) - apart(c, f));
        if (!screen) continue;
        seen++;
        if (((screen.x - f.x) * Math.sin(f.rot) + (screen.z - f.z) * Math.cos(f.rot)) / apart(screen, f) < 0.5) bad.push(`${wing} ${f.x},${f.z}`);
      }
    }
    expect(seen).toBeGreaterThan(8);
    expect(bad).toEqual([]);
  });
  it("la gente sentada de los interiores ocupa un asiento de verdad y deja otro libre", () => {
    const seen = new Set<string>(), bad: string[] = [];
    for (const id of ["gasolinera", "cocina", "servidores", "fundidora", "centro", "laboratorio", "playa", "represa", "reserva"] as const) for (const wing of Object.keys(siteOf(id)?.wings ?? {})) {
      const level = generateScenarioLevel(id, wing);
      for (const seed of [1, 2]) for (const who of sittersOf(level, seed)) {
        const f = level.furniture.filter((o) => ["diner", "sofa", "chesterfield", "cineseats", "seat"].includes(o.kind)).sort((p, q) => apart(p, who) - apart(q, who))[0];
        const key = `${f.kind} ${f.w}×${f.d} ${f.variant ?? 0} ${apart(f, who).toFixed(1)}`;
        if (seen.has(key)) continue; seen.add(key);
        const g = model(f), spots = findPerches(g, f.kind, f.w, f.d).map((p) => perchAt(p, f));
        if (f.kind === "cineseats" || f.kind === "diner") if (Math.min(...spots.map((p) => apart(p, who))) > 0.25) bad.push(`${key}: entre dos asientos`);
        if (!findPerches(g, f.kind, f.w, f.d, (p) => isFree(perchAt({ ...p, y: 0, facing: 0 }, f), [who])).length) bad.push(`${key}: no deja sitio`);
      }
    }
    expect(seen.size).toBeGreaterThan(3);
    expect(bad).toEqual([]);
  });
});
