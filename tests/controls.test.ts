import { expect, it, vi } from "vitest";
import * as THREE from "three";
import { Builder } from "../src/game/render/builder";
import { openArcade, type ArcadeId } from "../src/game/arcade";
import { GAME_CONTROLS } from "../src/game/input/gameControls";
import { isFlat } from "../src/game/arcade/flat";

vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {}, width: 5, data: [] }), set: () => true }) }) });
interface Loose { [key: string]: any } // eslint-disable-line @typescript-eslint/no-explicit-any
let seed = 1;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const no = () => undefined, builder = new Builder(true);
const IDS = (Object.keys(GAME_CONTROLS) as ArcadeId[]).filter((id) => !["archery", "tower", "clouds"].includes(id) && !isFlat(id));
const print = (g: Loose) => { const out: string[] = []; g.scene.updateMatrixWorld(true); g.scene.traverse((o: THREE.Object3D) => { const e = o.matrixWorld.elements; if (o instanceof THREE.InstancedMesh) { let sum = o.count; for (let i = 0; i < o.count * 16; i++) sum += o.instanceMatrix.array[i] * (i % 97 + 1); if (o.instanceColor) for (let i = 0; i < o.count * 3; i++) sum += o.instanceColor.array[i] * (i % 89 + 1); out.push(sum.toFixed(1)); } out.push(`${o.visible ? 1 : 0}${e[12].toFixed(2)},${e[13].toFixed(2)},${e[14].toFixed(2)},${e[5].toFixed(2)}`); }); const { position: p, quaternion: q } = g.camera, h = g.hud(); out.push([p.x, p.y, p.z, q.x, q.y].map((v) => v.toFixed(2)).join(), JSON.stringify([h.stats, h.meter, h.result, h.choices, h.action])); return out.join("|"); };
/** Dos partidas idénticas salvo por el control: si acaban igual, el control no hace nada. */
const run = (id: ArcadeId, drive: (g: Loose, frame: number) => void) => {
  seed = 7;
  const g = openArcade(id, { mobile: true, builder, heroId: "cream", heroKind: "mouse", heroName: "Momo", pal: null, best: {}, keep: () => true, sfx: no, nature: no, bell: no, buzz: no, speak: no, fx: no, reward: no, travel: no, shot: no, music: { key: no, sing: no, hush: no }, coins: { count: 50, add: no, take: () => true, spend: () => true } } as never) as unknown as Loose;
  g.resize(1.6);
  let out = "";
  for (let f = 0; f < 190; f++) { if (f >= 90) drive(g, f); g.update(1 / 30); if (f === 105 || f === 150 || f === 189) out += print(g); }
  const { action } = g.hud(); g.dispose();
  return { out, action: action as string | null };
};
it("cada minijuego responde a sus controles: flechas donde se mueve algo y botón donde lo hay", () => {
  const dead: string[] = [];
  for (const id of IDS) {
    const idle = run(id, no), { group } = GAME_CONTROLS[id];
    if (group !== "tap" && run(id, (g, f) => { g.input.move.x = Math.floor(f / 20) % 2 ? 1 : -1; g.input.move.y = Math.floor(f / 40) % 2 ? 0.6 : -0.6; }).out === idle.out) dead.push(`${id}: flechas`);
    if (idle.action && run(id, (g, f) => { if (f % 45 === 0) g.mainButton(true); if (f % 45 === 32) g.mainButton(false); }).out === idle.out) dead.push(`${id}: botón «${idle.action}»`);
  }
  expect(dead).toEqual([]);
}, 90000);
it("mantener el botón de la pantalla vale lo mismo que mantener la tecla", () => {
  for (const id of ["cast", "fuel", "kite"] as const) {
    // La primera partida deja piezas hechas y gasta más azar: se juega una antes, para comparar iguales.
    run(id, no);
    expect(run(id, (g, f) => { if (f === 90) g.mainButton(true); }).out, id).toBe(run(id, (g, f) => { if (f === 90) g.press(true); }).out);
  }
}, 30000);
it("las teclas propias llevan nombres de tecla de verdad", () => {
  const valid = /^(Key[A-Z]|Digit\d|Arrow(Left|Right|Up|Down)|Space|(Shift|Control)(Left|Right))$/;
  for (const id of IDS) { const g = openArcade(id, { mobile: true, builder, heroId: "cream", heroKind: "mouse", heroName: "Momo", pal: null, best: {}, keep: () => true, sfx: no, nature: no, bell: no, buzz: no, speak: no, fx: no, reward: no, travel: no, shot: no, music: { key: no, sing: no, hush: no }, coins: { count: 50 } } as never); for (const key of Object.keys(g.keys)) expect(key, id).toMatch(valid); g.dispose(); }
}, 30000);
