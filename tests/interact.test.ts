import * as THREE from "three";
import { expect, it, vi } from "vitest";
import { actionAnswers, answeredAction, gatherThings, thingName, type Prompt } from "../src/game/rules/interact";
import { FRUITS, treeFruit } from "../src/game/furniture/landFurniture";
import { buildFurniture } from "../src/game/furniture/furniture";
import { Builder } from "../src/game/render/builder";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { generateCabinLevel } from "../src/game/world/cabinLevel";
import { generateLodgeLevel } from "../src/game/world/lodgeLevel";
import { generateLevel } from "../src/game/world/level";
import { campSpots } from "../src/game/rules/campSpots";
import { PLAYABLES } from "../src/game/furniture/playables";

vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => ({ fillRect() {}, clearRect() {}, fillText() {} }) }) });

const boat = { id: "bote", kind: "canoe" as const };
const act = (id: string, owner?: Prompt["owner"], run: Prompt["run"] = () => {}): Prompt => ({ id, label: id, name: id, owner, run });

it("el cambio recorre objetos, no acciones: cada objeto sale una vez, en su orden", () => {
  const things = gatherThings([act("Lola"), act("navegar", boat), act("Pepa"), act("carrera", boat), act("carrera", boat)]);
  expect(things.map((t) => t.name)).toEqual(["Lola", "Canoa", "Pepa"]);
  expect(things[1].actions?.map((a) => a.id)).toEqual(["navegar", "carrera"]);
  expect(things[1].run).toBeUndefined();
});

it("con una sola acción no se pregunta, y lo que se mantiene pulsado va suelto", () => {
  const hold: Prompt = { id: "calmar", label: null, name: "Calmar", owner: boat };
  const things = gatherThings([hold, act("navegar", boat)]);
  expect(things.map((t) => [t.id, !!t.actions])).toEqual([["calmar", false], ["navegar", false]]);
});

it("el diálogo ofrece cada acción y una salida, y la respuesta lleva a la suya", () => {
  const ran: string[] = [];
  const [thing] = gatherThings([act("a", boat, () => ran.push("a")), act("b", boat, () => ran.push("b"))]);
  const answers = actionAnswers(thing.actions!);
  expect(answers.map((a) => a.label)).toEqual(["a", "b", "Nada, gracias"]);
  answeredAction(thing.actions!, answers[1].id)?.run?.();
  expect(answeredAction(thing.actions!, "close")).toBeNull();
  expect(ran).toEqual(["b"]);
});

it("todo lo que ofrece varias cosas tiene nombre propio, en todos los mapas", () => {
  const levels = [generateScenarioLevel("forest"), generateCabinLevel(), ...[0, 1, 2, 3, 4, 5].map(generateLodgeLevel), ...[1, 12, 25].map((n) => generateLevel(n, 77))];
  const owners = levels.flatMap((level) => [...campSpots(level).map((s) => s.item.kind), ...level.furniture.filter((f) => PLAYABLES[f.kind] || ["desk", "counter", "stove", "terrarium", "blanket", "longtable"].includes(f.kind)).map((f) => f.kind)]);
  expect(owners.length).toBeGreaterThan(20);
  for (const kind of new Set(owners)) expect(thingName(kind, ""), kind).not.toBe("");
});

it("cada árbol enseña en la copa la misma fruta que suelta", () => {
  const color = (hex: string) => new THREE.Color(hex).getHexString();
  const seen = new Set<number>();
  for (const level of [generateScenarioLevel("forest")]) for (const f of level.furniture.filter((o) => o.kind === "tree").filter((_, i) => i % 3 === 0)) {
    const group = new THREE.Group();
    buildFurniture(new Builder(), group, f, level.seed);
    const colors = new Set<string>();
    group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.color) colors.add(m.color.getHexString());
      // La copa va en una sola pieza: sus colores están en los vértices.
      const paint = (o as THREE.Mesh).geometry?.getAttribute("color"); if (paint) for (let i = 0; i < paint.count; i++) colors.add(new THREE.Color().fromBufferAttribute(paint as THREE.BufferAttribute, i).getHexString()); });
    const shown = FRUITS.map((fruit, i) => (colors.has(color(fruit.color)) ? i : -1)).filter((i) => i >= 0);
    const kind = treeFruit(f, level.seed);
    expect(shown, f.id).toEqual(kind === null ? [] : [kind]);
    if (kind !== null) seen.add(kind);
  }
  expect(seen.size).toBe(3);
});
