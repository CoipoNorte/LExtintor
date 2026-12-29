import { expect, it, vi } from "vitest";
import * as THREE from "three";
import { Builder } from "../src/game/render/builder";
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
      let frames = 0;
      while (game.rest <= 0 && game.now === name && drops.length < 900 && frames++ < 2000) {
        game.input.held = true; game.update(1 / 60);
        if (!game.stream.flowing) continue;
        drops.push([0, 0]);
        // El hilo es una malla de anillos: el primero sale del pico y el último es la punta que cae.
        const mesh = game.stream.jet as THREE.Mesh, p = mesh.geometry.attributes.position, sides = 10, rings = p.count / sides;
        const ring = (n: number) => { const c = new THREE.Vector3(); for (let k = 0; k < sides; k++) c.add(new THREE.Vector3().fromBufferAttribute(p, n * sides + k)); return c.divideScalar(sides); };
        const top = new THREE.Vector3(...lip).applyEuler(game[vessel].rotation).add(game[vessel].position), from = ring(0), end = ring(rings - 1);
        for (let n = 1; n < rings; n++) expect(ring(n).y, `${id}: siempre hacia abajo`).toBeLessThan(ring(n - 1).y + 1e-6);
        if (!game.stream.landing || game.stream.tail > 0) continue;
        seen++;
        expect(from.distanceTo(top), `${id}: el chorro nace en el pico`).toBeLessThan(0.02);
        expect(Math.abs(end.y - game.stream.surface), `${id}: llega al líquido`).toBeLessThan(0.02);
        const x = Number.isNaN(cx) ? id === "coffee" ? 0.6 : game.table.x : cx;
        expect(Math.hypot(end.x - x, end.z - cz), `${id}: cae dentro`).toBeLessThan(mouth);
      }
      expect(seen, `${id} ${name}: se ve caer`).toBeGreaterThan(60);
    }
    // Al soltar no desaparece: se corta arriba y lo que iba en el aire termina de caer.
    game.step = game.steps.findIndex((s: Loose) => s.id === steps.at(-1)); game.value = game.clock = game.rest = 0; game.over = false;
    for (let k = 0; k < 90; k++) { game.input.held = true; game.update(1 / 60); }
    game.input.held = false; game.update(1 / 60); game.update(1 / 60);
    expect(game.stream.flowing, `${id}: aún cae`).toBe(true);
    for (let k = 0; k < 90; k++) game.update(1 / 60);
    expect(game.stream.flowing, `${id}: ya cayó`).toBe(false);
    game.dispose();
  }
});
