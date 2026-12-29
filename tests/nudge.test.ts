import * as THREE from "three";
import { expect, it, vi } from "vitest";
import { MOVES, stance, verbOf } from "../src/game/actors/actions";
import { NUDGE, Nudge, pickInvite, themeOf, type Invite, type Theme } from "../src/game/rules/nudge";

const kept = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v), clear: () => kept.clear() });
const inv = (id: string, theme: Theme, x: number): Invite => ({ id, theme, what: `hacer ${id}`, x, z: 0 });
const none = { ambiente: 0, prevencion: 0, juego: 0, gente: 0 };
it("propone primero el tema menos hecho, y los minijuegos al final", () => {
  const list = [inv("play-a", "juego", 3), inv("care-a", "ambiente", 9), inv("risk-a", "prevencion", 12)], at = { x: 0, z: 0 };
  expect(pickInvite(list, at, none)?.id).toBe("care-a");
  expect(pickInvite(list, at, { ...none, ambiente: 1 })?.id).toBe("risk-a");
  expect(pickInvite(list, at, { ...none, ambiente: 3, prevencion: 3 })?.id).toBe("play-a");
  expect(pickInvite([inv("care-b", "ambiente", 80)], at, none)).toBeNull();
});
it("una idea a la vez; si se ignora, espera más; si se está ocupado, calla", () => {
  localStorage.clear();
  const said: string[] = [], player = { x: 0, z: 0 }; let free = true;
  const n = new Nudge({ player, world: new THREE.Group(), invites: () => [inv("care-a", "ambiente", 6), inv("risk-a", "prevencion", 8)], free: () => free, say: (text) => said.push(text), glow: () => undefined, random: () => 0 });
  const run = (s: number) => { for (let i = 0; i < s * 10; i++) { n.update(0.1); n.draw(i / 10, 0.1); } };
  run(NUDGE.quiet - 2); expect(said).toHaveLength(0);
  run(4); expect(said).toHaveLength(1); expect(n.line).toBe("¿Y si…? Hacer care-a");
  run(NUDGE.lasts); expect(n.idea).toBeNull();
  run(NUDGE.quiet + NUDGE.rest - 8); expect(said).toHaveLength(1);
  run(12); expect(said).toHaveLength(2); expect(n.idea?.theme).toBe("prevencion");
  n.did("risk-a"); expect(n.idea).toBeNull();
  free = false; run(200); expect(said).toHaveLength(2);
  free = true; n.on = false; run(200); expect(said).toHaveLength(2);
  n.dispose();
});
it("cada acción sabe su tema y todo minijuego arranca con su gesto", () => {
  expect(["care-riego-0", "risk-cable", "play-pizza-x", "exit"].map(themeOf)).toEqual(["ambiente", "prevencion", "juego", null]);
  for (const label of ["Jugar al ping-pong", "Practicar con las tapas", "Volar con Felipito", "Cien metros olímpicos", "Travesía entre olas"]) expect(verbOf(label), label).toBe("ready");
  for (const verb of Object.keys(MOVES) as Array<keyof typeof MOVES>) for (let k = 0; k <= 1; k += 0.1) { const s = stance(verb, k, k); expect(Object.values(s).flat().every((v) => v === undefined || Number.isFinite(v)), verb).toBe(true); }
});
