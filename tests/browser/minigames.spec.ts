import type { Page } from "@playwright/test";
import { button, enterMode, expect, openMenu, test } from "./helpers";

type Spot = { x: number; y: number; z: number };
interface Game {
  id: string; time: number; over: boolean; update(dt: number): void; tap(): void; press(down: boolean): void;
  input: { pressed: boolean; move: { x: number; y: number } };
  /* hormigas */ ants: Array<Spot & { line: boolean }>; jar: { position: Spot }; close(): void; points: number; caught: number;
  /* zanahorias */ holes: Array<Spot & { crop: string | null; age: number }>; pull(a: object, b: object): void; onScreen(x: number, y: number, z: number): object; fever: number; picked: number;
  /* uvas */ rush: boolean; flying: Array<{ x: number; t: number; kind: string }>; x: number;
  /* abejas */ at: { x: number; y: number; vy: number }; pads: Array<Spot & { used: boolean }>; glide: number; honey: number;
  /* pájaros */ gates: Array<Spot & { berry: { visible: boolean } }>; shield: boolean; berries: number; safe: number; y: number; vy: number; falling: boolean; started: boolean;
  /* caracoles */ alarm: number | null; seen: boolean; turbo: number; racers: Array<{ x: number; hide: number }>;
}
type Inner = { arcade: Game | null; place: string; paused: boolean; changePlace(to: string): void; setMate(id: string): void; raiseArcade(id: string): void; helpers: unknown[] };

/** Abre un minijuego en pausa: la prueba lleva el reloj y no depende de la rapidez del equipo. */
const open = (page: Page, id: string) => page.evaluate((name) => { const e = window.__engine as unknown as Inner; e.paused = true; e.raiseArcade(name); }, id);
const play = <T,>(page: Page, run: (g: Game) => T) => page.evaluate(`(${run.toString()})(window.__engine.arcade)`) as Promise<T>;

test("cada minijuego tiene su momento especial y se gana jugando bien", async ({ page }) => {
  await openMenu(page);
  await button(page, /^Iniciar turno/).click();
  await enterMode(page, /^Forestal/);
  await expect.poll(() => page.evaluate(() => (window.__engine as unknown as Inner).helpers.length)).toBeGreaterThan(1);
  await page.evaluate(() => { (window.__engine as unknown as Inner).setMate("lola"); });

  await open(page, "ants");
  const ants = await play(page, (g) => {
    while (g.time < 40 && g.ants.filter((a) => a.line).length < 4) g.update(1 / 60);
    const line = g.ants.filter((a) => a.line);
    const middle = line[1];
    g.jar.position.x = middle.x; g.jar.position.z = middle.z;
    g.close();
    return { line: line.length, caught: g.caught, points: g.points };
  });
  expect(ants.line).toBeGreaterThanOrEqual(4);
  expect(ants.caught).toBeGreaterThanOrEqual(2);
  expect(ants.points).toBeGreaterThanOrEqual(ants.caught * 2);

  await open(page, "carrots");
  const carrots = await play(page, (g) => {
    while (!g.over && g.fever === 0) {
      g.update(1 / 60);
      for (const h of g.holes) if (h.crop && h.crop !== "mole" && h.age > 0.2 && g.fever === 0) { const p = g.onScreen(h.x, 0.45, h.z); g.pull(p, p); }
    }
    const at = g.time;
    for (let i = 0; i < 60; i++) g.update(1 / 60);
    return { at, fever: g.fever, out: g.holes.filter((h) => h.crop).length };
  });
  expect(carrots.at).toBeLessThan(15);
  expect(carrots.fever).toBeGreaterThan(3);
  expect(carrots.out).toBeGreaterThanOrEqual(4);

  await open(page, "grapes");
  const grapes = await play(page, (g) => {
    // Quien va siempre a la más próxima a caer las coge casi todas, también en el vuelco.
    let rushed = 0;
    while (!g.over && g.time < 60) {
      const next = g.flying.filter((f) => f.kind !== "junk").sort((a, b) => b.t - a.t)[0];
      g.input.move.x = next && Math.abs(next.x - g.x) > 0.15 ? Math.sign(next.x - g.x) : 0;
      g.update(1 / 60);
      if (g.rush) rushed = Math.max(rushed, g.flying.length);
    }
    return { over: g.over, rushed, caught: g.caught };
  });
  expect(grapes.over).toBe(true);
  expect(grapes.rushed).toBeGreaterThanOrEqual(3);
  expect(grapes.caught).toBeGreaterThan(30);

  await open(page, "bees");
  const bees = await play(page, (g) => {
    while (!g.over && g.glide === 0 && g.time < 60) {
      const above = g.pads.filter((p) => !p.used && p.y + 0.42 < g.at.y + (g.at.vy > 0 ? g.at.vy ** 2 / 22 - 0.1 : 0)).sort((a, b) => b.y - a.y)[0];
      if (above) g.at.x = above.x;
      g.update(1 / 60);
    }
    const [from, honey] = [g.at.y, g.honey];
    while (g.glide > 0) g.update(1 / 60);
    const rise = g.at.y - from;
    for (let i = 0; i < 30; i++) g.update(1 / 60);
    return { rise, honey, over: g.over };
  });
  expect(bees.rise).toBeGreaterThan(10);
  expect(bees).toMatchObject({ honey: 0, over: false });

  await open(page, "birds");
  const birds = await play(page, (g) => {
    for (let i = 0; i < 40; i++) g.update(1 / 60);
    g.tap();
    // Piloto que sigue el hueco y recoge los racimos hasta tener burbuja.
    while (!g.falling && !g.shield && g.time < 90) {
      const gate = g.gates.filter((o) => o.x > -0.7).sort((a, b) => a.x - b.x)[0];
      if (g.y < gate.y - 0.25 && g.vy < 1) g.tap();
      gate.berry.visible = true;
      g.update(1 / 60);
    }
    const won = g.shield;
    while (g.shield && g.time < 120) g.update(1 / 60);
    const saved = { falling: g.falling, safe: g.safe > 0 };
    while (!g.over && g.time < 150) g.update(1 / 60);
    return { won, saved, over: g.over };
  });
  expect(birds).toEqual({ won: true, saved: { falling: false, safe: true }, over: true });

  for (const quiet of [true, false]) {
    await open(page, "snails");
    const snails = await play(page, new Function("g", `
      const beat = (tap) => { if (tap) g.tap(); g.update(1 / 60); };
      let n = 0;
      while (g.alarm === null && g.time < 40) beat(++n % 9 === 0);
      while (g.alarm !== null) beat(${!quiet} && ++n % 9 === 0);
      const after = { seen: g.seen, turbo: g.turbo > 0, hidden: g.racers[1].hide > 0 };
      while (!g.over && g.time < 90) beat(g.alarm === null && ++n % 9 === 0);
      return { after, over: g.over };`) as (g: Game) => { after: object; over: boolean });
    expect(snails).toEqual({ after: quiet ? { seen: false, turbo: true, hidden: false } : { seen: true, turbo: false, hidden: true }, over: true });
  }
});
