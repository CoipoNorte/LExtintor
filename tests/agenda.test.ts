import { beforeEach, expect, it, vi } from "vitest";
const saved = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v), removeItem: (k: string) => void saved.delete(k) });
import { Agenda, AGENDA_KEY, dailyJobs, PLAYS, weeklyJobs, ZONE_TOKENS, ZONES, type JobEvent } from "../src/game/rules/agenda";
import { siteOf } from "../src/game/sites";
import { VENUE_FOLK } from "../src/game/sites/venueCast";
import { TOKEN_IDS } from "../src/game/rules/tokens";

beforeEach(() => saved.clear());
const solve = (job: ReturnType<typeof dailyJobs>[number]): JobEvent[] => Array.from({ length: job.goal }, (_, i) => ({ kind: job.kind, id: job.want ?? `x${i}`, zone: job.zone ?? null }));

it("cada día trae cuatro encargos posibles, los mismos si se vuelve, y varían", () => {
  const seen = new Set<string>();
  for (let day = 20000; day < 20120; day++) {
    const jobs = dailyJobs(day);
    expect(jobs).toEqual(dailyJobs(day));
    expect(new Set(jobs.map((j) => j.id)).size).toBe(4);
    for (const j of jobs) {
      expect(j.goal, j.text).toBeGreaterThan(0);
      if (j.kind === "venue") expect(siteOf(j.zone!, j.want)?.name, j.text).toBeTruthy();
      seen.add(j.text);
    }
  }
  expect(seen.size).toBeGreaterThan(40);
  for (const [game, zone, wing] of PLAYS) expect([siteOf(zone, wing) && VENUE_FOLK[wing]?.length, game], wing).not.toContain(undefined);
  for (let week = 2800; week < 2830; week++) expect(new Set(weeklyJobs(week).map((j) => j.id)).size).toBe(5);
});

it("se paga una vez por encargo, con premio al completar, y la hoja pasa al cambiar de día", () => {
  let day = 20001;
  const book = new Agenda(() => day);
  let paid = 0;
  for (const { job } of book.daily) for (const event of solve(job)) paid += book.note(event).filter((n) => n.text === "Todo lo de hoy, hecho").length;
  expect(book.daily.every((d) => d.done)).toBe(true);
  expect([paid, book.stamps.get(day)]).toEqual([1, 4]);
  for (const { job } of book.daily) for (const event of solve(job)) expect(book.note(event).some((n) => n.text === job.text)).toBe(false);
  expect(new Agenda(() => day).daily.every((d) => d.done)).toBe(true);
  day += 1;
  expect(book.daily.some((d) => d.done)).toBe(false);
  expect(book.stamps.get(day - 1)).toBe(4);
  saved.set(AGENDA_KEY, JSON.stringify({ day: { at: day, got: { focos: "x", charlas: 4 }, paid: 3 }, stamps: [null] }));
  expect(() => { const b = new Agenda(() => day); b.note({ kind: "talk", id: "Ana" }); b.note({ kind: "fire", zone: "forest" }); }).not.toThrow();
});

it("cada emblema pertenece a una sola zona", () => {
  expect(ZONES.flatMap((z) => ZONE_TOKENS[z]).sort()).toEqual([...TOKEN_IDS].sort());
});
