import { beforeEach, expect, it, vi } from "vitest";
const saved = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v), removeItem: (k: string) => void saved.delete(k) });
import { reach, resetStory } from "../src/game/dialogue/story";
import { rereadActs } from "../src/game/save/actsSave";
import { markZone } from "../src/game/save/storage";
import { agenda, dailyJobs, weeklyJobs, ZONES } from "../src/game/rules/agenda";
import { estates } from "../src/game/rules/estate";
import { found, isOpen, needs, nextStep, openZones, others, QUARTERS } from "../src/game/rules/journey";
import { MetroLine, STATIONS } from "../src/game/arcade/metro";
import { doomPace } from "../src/game/sites/reserveBlaze";

beforeEach(() => { saved.clear(); saved.set("patitas:mundo-abierto", "0"); resetStory(); rereadActs(); estates.load(); agenda.load(); });

it("en una partida anterior a las misiones, el mundo se abre en orden y la Reserva es la última", () => {
  expect(openZones().sort()).toEqual(["basural", "centro", "playa", "represa"]);
  expect(ZONES.filter(found)).toEqual([]);
  reach("edificio");
  expect(found("centro")).toBe(true);
  expect(isOpen("forest")).toBe(false);
  reach("vuelta"); reach("forestal");
  expect(isOpen("forest")).toBe(true);
  expect(QUARTERS.some(isOpen)).toBe(false);
  markZone("forest");
  expect(QUARTERS.every(isOpen)).toBe(true);
  for (const z of QUARTERS) { expect(isOpen("laboratorio")).toBe(false); markZone(z); }
  expect(isOpen("laboratorio")).toBe(true);
  for (const z of others) markZone(z);
  expect(isOpen("reserva"), "falta ayudar").toBe(false);
  expect(needs("reserva")).toContain("ayudar");
  for (const z of others) { estates.note({ kind: "play", zone: z }); estates.note({ kind: "fire", zone: z }); }
  expect(isOpen("reserva")).toBe(true);
  expect(nextStep()).toContain("Reserva");
});

it("los encargos no mandan a lugares cerrados", () => {
  const reachable = openZones();
  for (let day = 20000; day < 20090; day++) for (const job of dailyJobs(day, reachable)) if (job.zone) expect(reachable, job.text).toContain(job.zone);
  for (let week = 2800; week < 2820; week++) expect(weeklyJobs(week, reachable).some((j) => j.want === "tour")).toBe(false);
  expect(agenda.daily).toHaveLength(6);
});

it("el Metro pasa de largo por las estaciones cerradas", () => {
  const line = new MetroLine("centro", ["gasolinera", "servidores"]);
  expect(STATIONS[line.next].id).toBe("forest");
});

it("«Reserva en apuros» aprieta hasta que ya no se puede", () => {
  expect(doomPace(0)).toBeGreaterThan(6);
  expect(doomPace(400)).toBeLessThan(1);
});
