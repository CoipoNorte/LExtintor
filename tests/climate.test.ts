import { beforeEach, describe, expect, it, vi } from "vitest";
import { calendarAt, CLIMATE, Climate, CLIMATE_KEY, HOURS_PER_SECOND, LITTER_DANGER, originOdds, PARTS, partAt, pickOrigin, WEATHER, weatherAt } from "../src/game/world/climate";
import { CAUSES, causesOf } from "../src/game/sites/causes";
import { SCENARIOS } from "../src/game/world/scenarios";

let data: Map<string, string>;
beforeEach(() => { data = new Map(); vi.stubGlobal("localStorage", { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }); });
describe("calendario", () => {
  it("diez minutos reales son dos horas, y el día pasa por sus cinco franjas", () => {
    expect(600 * HOURS_PER_SECOND).toBeCloseTo(2);
    expect([3, 8, 13, 17, 22].map(partAt)).toEqual(["madrugada", "mañana", "mediodía", "tarde", "noche"]);
    const c = new Climate(), seen: string[] = []; for (let i = 0; i < 7200; i++) { const part = c.tick(1); if (part) seen.push(part); }
    expect(seen).toEqual(["mediodía", "tarde", "noche", "madrugada", "mañana"]); expect(c.now.day).toBe(2);
    expect(calendarAt(0)).toMatchObject({ day: 1, weekday: "lunes", season: "primavera" }); expect(calendarAt(24 * 7)).toMatchObject({ season: "verano", weekday: "lunes" }); expect(calendarAt(24 * 28)).toMatchObject({ season: "primavera", year: 2 });
  });
  it("se guarda y se retoma; un guardado roto empieza de cero", () => {
    const c = new Climate(); c.skip(30); c.touch("playa", 0.3, -10); const again = new Climate(); expect(again.hours).toBe(38); expect(again.zone("playa").litter).toBeCloseTo(0.5);
    data.set(CLIMATE_KEY, "{"); expect(new Climate().hours).toBe(8); data.set(CLIMATE_KEY, '{"hours":"x","zones":{"playa":{"litter":null}}}'); expect(new Climate().zone("playa").water).toBe(80);
  });
});
describe("clima", () => {
  it("cada zona tiene su fila y la misma hora trae siempre el mismo cielo", () => {
    for (const { id } of SCENARIOS) { expect(CLIMATE[id], id).toHaveLength(PARTS.length); for (let h = 0; h < 24 * 28; h += 3) expect(weatherAt(id, h)).toBe(weatherAt(id, h)); }
  });
  it("cambia entre franjas y entre días, y cada zona es distinta", () => {
    const share = (zone: string, test: (id: string) => boolean) => { let n = 0; for (let d = 0; d < 280; d++) for (const p of PARTS) if (test(weatherAt(zone, d * 24 + p.from + 1).id)) n++; return n / 1400; };
    for (const { id } of SCENARIOS) expect(new Set(Array.from({ length: 60 }, (_, i) => weatherAt(id, i * 5).id)).size, id).toBeGreaterThanOrEqual(4);
    const wet = (id: string) => ["lluvia", "llovizna", "húmedo", "neblina"].includes(id), dry = (id: string) => id === "seco" || id === "calor";
    expect(share("reserva", wet)).toBeGreaterThan(0.45); expect(share("fundidora", wet)).toBe(0); expect(share("fundidora", dry)).toBeGreaterThan(share("cocina", dry) + 0.2);
  });
  it("en verano hay más calor que en invierno, y en invierno más lluvia", () => {
    const count = (from: number, id: string) => { let n = 0; for (let y = 0; y < 30; y++) for (let d = 0; d < 7; d++) for (const p of PARTS) if (weatherAt("centro", (y * 28 + from + d) * 24 + p.from + 1).id === id) n++; return n; };
    expect(count(7, "calor")).toBeGreaterThan(count(21, "calor")); expect(count(21, "lluvia")).toBeGreaterThan(count(7, "lluvia"));
  });
  it("lo seco y ventoso aviva el fuego; la lluvia lo frena", () => { expect(WEATHER.viento.fire).toBeGreaterThan(1.4); expect(WEATHER.lluvia.fire).toBeLessThan(0.5); });
});
describe("basura y agua", () => {
  it("sin nadie que limpie, la basura se junta y el agua empeora; limpiar las recupera", () => {
    const c = new Climate(), before = { ...c.zone("fundidora") }; c.skip(40); const z = { ...c.zone("fundidora") };
    expect(z.litter).toBeGreaterThan(LITTER_DANGER); expect(z.water).toBeLessThan(before.water - 15);
    c.touch("fundidora", -0.6, 20); expect(c.zone("fundidora").litter).toBeLessThan(LITTER_DANGER); expect(c.zone("fundidora").water).toBeGreaterThan(z.water + 19);
  });
  it("una ausencia larguísima no se castiga más de tres días", () => { const c = new Climate(); c.zone("playa"); c.skip(24 * 200); const z = c.zone("playa"); expect(z.litter).toBe(1); expect(z.water).toBeGreaterThanOrEqual(5); });
});
describe("causas de los focos", () => {
  it("la basura solo arde si se acumula, el rayo cae con tormenta y la maldad busca la noche", () => {
    expect(originOdds(WEATHER.despejado, "mañana", 0.3)).toMatchObject({ basura: 0, natural: 0 }); expect(originOdds(WEATHER.seco, "tarde", 1).basura).toBeGreaterThan(4);
    expect(originOdds(WEATHER.tormenta, "tarde", 0).natural).toBeGreaterThan(5); expect(originOdds(WEATHER.despejado, "noche", 0).maldad).toBeGreaterThan(originOdds(WEATHER.despejado, "mañana", 0).maldad);
  });
  it("todo motivo posible tiene al menos una causa que contar", () => {
    for (const sky of Object.values(WEATHER)) for (const { id } of PARTS) for (const litter of [0, 1]) { const odds = originOdds(sky, id, litter); for (const r of [0, 0.3, 0.6, 0.99]) { const o = pickOrigin(odds, r); expect(odds[o]).toBeGreaterThan(0); expect(causesOf(o, sky).length, `${sky.id} ${o}`).toBeGreaterThan(0); } }
    expect(new Set(CAUSES.map((c) => c.id)).size).toBe(CAUSES.length); for (const c of CAUSES) expect(c.lesson && c.cause && c.fire).toBeTruthy();
  });
});
