import { expect, it, vi } from "vitest";
import * as THREE from "three";
import { Builder } from "../src/game/builder";
import { openArcade, type ArcadeHost, type ArcadeId } from "../src/game/arcade";

vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) });
interface Loose { [key: string]: any } // eslint-disable-line @typescript-eslint/no-explicit-any
const nothing = () => undefined;
/** Paso, recipiente, pico, centro de la boca y su radio interior. */
const CASES: Array<[ArcadeId, string[], string, [number, number, number], [number, number], number]> = [
  ["matcha", ["fill"], "pitcher", [0.68, 0.22, 0], [3.9, 0.1], 0.6],
  ["coffee", ["wet", "pour"], "kettle", [1.08, 0.4, 0], [NaN, 0], 0.42],
  ["cocoa", ["pour"], "pot", [0.71, 0.67, 0], [NaN, 0.1], 0.6],
  ["herbal", ["pour"], "pot", [0.71, 0.67, 0], [NaN, 0.1], 0.6],
];
it("lo que se vierte sale del pico y cae dentro, desde el primer instante hasta el último", () => {
  for (const [id, steps, vessel, lip, [cx, cz], mouth] of CASES) {
    const game = openArcade(id, { mobile: true, builder: new Builder(true), heroId: "fox", heroKind: "fox", heroName: "Momo", pal: null, best: {}, keep: () => true, sfx: nothing, nature: nothing, bell: nothing, buzz: nothing, speak: nothing, fx: nothing, reward: nothing } as unknown as ArcadeHost) as unknown as Loose;
    for (const name of steps) {
      game.step = game.steps.findIndex((s: Loose) => s.id === name); game.value = game.clock = game.rest = 0;
      let seen = 0;
      const drops: Array<[number, number]> = [];
      while (game.rest <= 0 && game.now === name && drops.length < 900) {
        game.input.held = true; game.update(1 / 60);
        const s = game.stream as THREE.Mesh;
        drops.push([s.position.x, s.position.z]);
        if (!s.visible) continue;
        seen++;
        const top = new THREE.Vector3(...lip).applyEuler(game[vessel].rotation).add(game[vessel].position);
        expect(Math.hypot(top.x - s.position.x, top.z - s.position.z), `${id}: el chorro nace en el pico`).toBeLessThan(0.02);
        expect(Math.abs(top.y - (s.position.y + s.scale.y / 2)), `${id}: a su altura`).toBeLessThan(0.02);
        const x = Number.isNaN(cx) ? game.table.x : cx;
        if (id !== "coffee") expect(Math.hypot(s.position.x - x, s.position.z - cz), `${id}: cae dentro`).toBeLessThan(mouth);
        else expect(Math.abs(s.position.z), id).toBeLessThan(mouth);
      }
      expect(seen, `${id} ${name}: se ve caer`).toBeGreaterThan(60);
    }
    game.dispose();
  }
});
