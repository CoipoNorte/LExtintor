import * as THREE from "three";
import { beforeEach, expect, it, vi } from "vitest";
import { CampLife } from "../src/game/rules/campActivities";
import type { CampHost } from "../src/game/rules/campSpots";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { Builder } from "../src/game/render/builder";

const level = generateScenarioLevel("forest"), builder = new Builder(true);
beforeEach(() => { vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {} }); });
interface Loose { [key: string]: any } // eslint-disable-line @typescript-eslint/no-explicit-any
/** Un mundo de mentira: lo que no se define aquí no hace nada. */
function camp(kind: string) {
  const player = { x: 0, z: 0, facing: 0 };
  const known: Loose = { level, builder, player, world: new THREE.Group(), scene: new THREE.Scene(), cameraDir: new THREE.Vector3(0, 0, -1), pal: () => null, blocked: () => false, heroKind: () => "fox", heroName: () => "Momo", route: (_: unknown, to: unknown) => [to], isNight: () => false, audio: new Proxy({}, { get: () => () => {} }) };
  const quiet = new Proxy(() => undefined, { get: () => () => undefined }) as unknown;
  const life = new CampLife(new Proxy(known, { get: (o, k: string) => k in o ? o[k] : quiet }) as unknown as CampHost) as unknown as Loose;
  const spot = life.spots.find((s: Loose) => s.kind === kind);
  expect(spot, kind).toBeTruthy();
  player.x = spot.x + 1.2; player.z = spot.z + 0.6;
  life.start(spot);
  // La fogata primero se enciende; en el agua preguntan con quién.
  if (kind === "fire") life.start(spot);
  if (!life.active) life.choose("act-solo");
  const go = (seconds: number, until: () => boolean = () => false) => { for (let t = 0; t < seconds && !until(); t += 1 / 30) life.update(1 / 30, { x: 0, y: 0 }); };
  return { life, go };
}

it("asar: sacar tras el «¡bum!» queda en su punto, y se puede repetir", () => {
  const { life, go } = camp("fire");
  go(12, () => life.phase === "roast"); expect(life.phase).toBe("roast");
  go(0.5); life.press(true); go(6, () => life.roasting.boomed); go(0.2); life.press(false); go(0.1);
  expect(life.phase).toBe("taste"); expect(life.result.tone).toBe("good");
  go(1.4); life.press(true); go(0.1); expect(life.phase).toBe("roast");
  life.leave(); expect(life.active).toBe(false); expect(life.roasting.food).toBeNull(); expect(life.props.children.length).toBe(0);
});
it("pescar: tocar al chapoteo saca algo", () => {
  const { life, go } = camp("fishing");
  go(12, () => life.phase === "fish"); expect(life.phase).toBe("fish"); expect(life.hud().leave).toBe("Recoger");
  go(8, () => life.fishing.cast === "bite"); expect(life.fishing.cast).toBe("bite");
  for (let i = 0; i < 40 && life.fishing.cast !== "rest"; i++) { life.press(true); go(0.04); life.press(false); go(0.04); }
  expect(life.fishing.cast).toBe("rest"); expect(life.result.tone).toBe("good"); expect(life.fishing.food).toBeTruthy();
  life.leave(); expect(life.active).toBe(false); expect(life.fishing.food).toBeNull();
});
it("arco: cinco flechas, el recuento y de vuelta", () => {
  const { life, go } = camp("archery");
  go(12, () => life.phase === "bow"); expect(life.phase).toBe("bow"); expect(life.firstPerson).toBe(true);
  go(0.6);
  for (let i = 0; i < 5; i++) { life.press(true); go(0.8); life.press(false); go(0.6); }
  expect(life.hud().arrows.left).toBe(0); expect(life.result.text).toMatch(/puntos/);
  go(1); life.press(true); go(0.1); expect(life.active).toBe(false); expect(life.archery.bow).toBeNull();
});
