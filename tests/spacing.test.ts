import { expect, it } from "vitest";
import { campSpots } from "../src/game/rules/campActivities";
import { MIN_GAP, spotOwner, thingAt } from "../src/game/rules/interact";
import { dressOptions, optionKind } from "../src/game/dialogue/optionKinds";
import type { LevelDef } from "../src/game/world/level";
import { playOf } from "../src/game/furniture/playables";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { getScenario } from "../src/game/world/scenarios";
import { siteOf } from "../src/game/sites";

interface Thing { owner: string; x: number; z: number }
const crowded = (level: LevelDef, extra: Thing[]) => {
  const spots = campSpots(level);
  const all: Thing[] = [
    ...spots.map((s) => ({ owner: spotOwner(s, spots).id, x: s.x, z: s.z })),
    ...level.furniture.filter((f) => playOf(f)).map((f) => ({ owner: f.id, x: f.x, z: f.z })),
    ...level.extinguisherStations.map((s) => ({ owner: s.id, x: s.x, z: s.z })),
    ...(level.doors ?? []).map((d) => ({ owner: d.label, x: d.x, z: d.z })), ...extra,
  ];
  return all.flatMap((a, i) => all.slice(i + 1).filter((b) => a.owner !== b.owner && Math.hypot(a.x - b.x, a.z - b.z) < MIN_GAP).map((b) => `${a.owner} (${a.x},${a.z}) ~ ${b.owner} (${b.x},${b.z})`));
};
const people = (list: ReadonlyArray<{ name: string; x: number; z: number }>) => list.map((n) => ({ owner: n.name, x: n.x, z: n.z }));

it("en el Forestal nada interactuable se pisa con otra cosa", () => {
  const def = getScenario("forest")!;
  expect(crowded(generateScenarioLevel("forest"), [{ owner: "salida", x: def.exitTent.x, z: def.exitTent.z }, ...def.center.rabbits.map((r) => ({ owner: r.id, x: r.x, z: r.z }))])).toEqual([]);
});

for (const id of ["gasolinera", "cocina", "servidores", "fundidora", "centro", "laboratorio", "playa", "represa", "reserva", "basural"] as const) it(`en ${id} tampoco, ni fuera ni dentro`, () => {
  for (const wing of [undefined, ...Object.keys(siteOf(id)!.wings ?? {})]) {
    const site = siteOf(id, wing)!;
    const level = generateScenarioLevel(id, wing);
    const out = wing ? undefined : site.out;
    const exit = getScenario(id)!.exitTent;
    expect(crowded(level, [
      ...people(site.folk), ...people(out?.folk ?? []), ...site.plan.hazards.map((h) => ({ owner: h.id, x: h.x, z: h.z })),
      ...(out?.care ?? []).flatMap((c) => c.spots.map(([x, z], i) => ({ owner: c.id + i, x, z }))),
      ...(out?.secrets ?? []).map((s) => ({ owner: thingAt(level.furniture, s)?.id ?? s.id, x: s.x, z: s.z })),
      ...(wing ? [] : [{ owner: "salida", x: exit.x, z: exit.z }]),
    ]), `${id} ${wing ?? ""}`).toEqual([]);
  }
});

it("cada respuesta lleva su tipo, lo mismo se llama igual y la salida va al final", () => {
  expect(["mate-join", "buddy-go", "fox-help"].map(optionKind)).toEqual(["join", "join", "join"]);
  expect(["shop:pin", "buy:x", "play:bees", "duel:1", "care:gas", "train:A", "ext:ABC", "do:douse-1", "intro:again", "nature-menu"].map(optionKind))
    .toEqual(["shop", "buy", "play", "play", "task", "train", "gear", "fire", "help", "chat"]);
  const dressed = dressOptions([{ id: "close", label: "¡Adiós!" }, { id: "wild-chat", label: "Hablar" }, { id: "buddy-go", label: "¿Damos un paseo?" }, { id: "play:bees", label: "Abejas" }]);
  expect(dressed.map((o) => o.label)).toEqual(["Abejas", "Acompáñame", "Charlar", "¡Adiós!"]);
});
