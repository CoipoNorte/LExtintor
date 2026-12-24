import type { Page } from "@playwright/test";
import { button, enterMode, expect, openMenu, startRun, test } from "./helpers";

type P = { x: number; z: number };
type Fire = { id: string; hp: number; age: number; fireType: string; spawn: P };
type Inner = {
  player: P & { vx: number; vz: number }; npcs: Array<P & { name: string; role: string | null; state: string }>; fires: Fire[]; cleared: boolean; stepY: number; grounded: boolean;
  promptKind: string | null; promptAlt: string | null; promptLabel: string | null; promptOptions: Array<{ id: string }>; actionCooldown: number; extinguisherType: string;
  level: { furniture: Array<P & { id: string; kind: string; w: number; d: number }>; spawns: Array<P & { furnitureId: string; fireType: string }>; portals: Array<P & { from: number }> };
  camp: { spots: Array<P & { kind: string }>; start(spot: object): void; caption: object | null; cast: string; phase: string | null } | null; fox: object | null;
  balls: { list: P[] } | null; office: { spots: Array<P & { kind: string; item: { rot: number } }>; bubbles: { count: number }; lift: number } | null;
  tutorialRoom: number; gateOnPlayer: boolean; addFire(spawn: object, age?: number): void; blocked(x: number, z: number, r: number): boolean; beginTutorialRoom(room: number): void; unlockTutorialGate(): void;
};
const engine = <T,>(page: Page, run: (e: Inner) => T) => page.evaluate(`(${run.toString()})(window.__engine)`) as Promise<T>;

async function camp(page: Page) {
  await openMenu(page);
  await button(page, /^Iniciar turno/).click();
  await enterMode(page, /^Forestal/);
  await expect.poll(() => engine(page, (e) => !!e.camp && !!e.fox)).toBe(true);
}

test("con dos cosas a mano, el cambio pasa de una a otra", async ({ page }) => {
  await camp(page);
  await engine(page, (e) => {
    const seat = e.camp!.spots.find((s) => s.kind === "sit")!;
    e.npcs = e.npcs.filter((n) => n.name === "Nickolai");
    e.player.x = seat.x; e.player.z = seat.z + 1.2;
    // Nickolai pasea por su cuenta: aquí se queda quieto para que siga al alcance.
    const fox = e.npcs[0];
    setInterval(() => { fox.x = seat.x + 0.8; fox.z = seat.z + 1.2; }, 16);
  });
  await expect.poll(() => engine(page, (e) => e.promptAlt)).not.toBeNull();
  // En las mesas hay tres: hablar, sentarse y hacer un pícnic. La vuelta completa pasa por todas.
  const ids = await engine(page, (e) => e.promptOptions.map((o) => o.id));
  expect(ids.length).toBeGreaterThan(1);
  for (const id of [...ids.slice(1), ids[0]]) {
    await page.keyboard.press("KeyQ");
    await expect.poll(() => engine(page, (e) => (e as unknown as { promptChoice: string | null }).promptChoice)).toBe(id);
  }
});

test("a los troncos se sube de un salto y las pelotas se patean", async ({ page }) => {
  await camp(page);
  await engine(page, (e) => { const log = e.level.furniture.find((f) => f.id === "forest-center-log-0")!; e.player.x = log.x; e.player.z = log.z; });
  await expect.poll(() => engine(page, (e) => e.stepY)).toBeGreaterThan(0.4);
  await engine(page, (e) => { e.player.x = 0; e.player.z = 4.8; });
  await expect.poll(() => engine(page, (e) => e.stepY)).toBe(0);
  const start = await engine(page, (e) => { const b = e.balls!.list[1]; e.npcs = e.npcs.filter((n) => n.name === "Nickolai"); e.player.x = b.x + 0.7; e.player.z = b.z + 0.7; return { x: b.x, z: b.z }; });
  await page.keyboard.down("KeyW");
  await expect.poll(() => engine(page, (e) => ({ x: e.balls!.list[1].x, z: e.balls!.list[1].z }))).not.toEqual(start);
  await page.keyboard.up("KeyW");
});

test("agua sobre un equipo eléctrico: chispas y, al insistir, otro foco", async ({ page }) => {
  await startRun(page);
  await engine(page, (e) => {
    e.fires.length = 0;
    const spawn = e.level.spawns.find((s) => s.fireType === "C")!;
    e.addFire(spawn, 1);
    e.extinguisherType = "A";
    for (let i = 0; i < 40; i++) {
      const a = (i / 20) * Math.PI * 2;
      const r = i < 20 ? 1.9 : 2.3;
      const x = spawn.x + Math.cos(a) * r;
      const z = spawn.z + Math.sin(a) * r;
      if (!e.blocked(x, z, 0.3)) { e.player.x = x; e.player.z = z; break; }
    }
  });
  await page.keyboard.down("Space");
  await expect.poll(() => engine(page, (e) => e.fires.length)).toBeGreaterThan(1);
  await page.keyboard.up("Space");
  expect(await engine(page, (e) => e.fires.some((f) => f.fireType === "C"))).toBe(true);
});

test("tocar el comentario no cuenta como jugada", async ({ page }) => {
  await camp(page);
  await engine(page, (e) => { const s = e.camp!.spots.find((k) => k.kind === "fishing")!; e.npcs = e.npcs.filter((n) => n.name === "Nickolai"); e.player.x = s.x; e.player.z = s.z + 0.8; e.camp!.start(s); });
  await page.waitForFunction(() => (window.__engine as unknown as Inner).camp!.cast === "wait" && (window.__engine as unknown as Inner).camp!.phase === "fish", undefined, { polling: 20 });
  await page.locator(".act-caption").click();
  expect(await engine(page, (e) => e.camp!.cast)).toBe("wait");
});

test("si la barrera del laboratorio pilla al jugador, lo suelta", async ({ page }) => {
  await openMenu(page);
  await button(page, /^Iniciar turno/).click();
  await button(page, /^Tipos de Extintores/).click();
  await expect.poll(() => engine(page, (e) => e.tutorialRoom)).toBe(0);
  await engine(page, (e) => { const gate = e.level.portals.find((p) => p.from === 1)!; e.unlockTutorialGate(); e.player.x = gate.x - 0.1; e.player.z = gate.z; e.beginTutorialRoom(1); });
  expect(await engine(page, (e) => e.gateOnPlayer)).toBe(true);
  await expect(page.locator(".talk-layer")).toContainText("Te has quedado pillado");
  for (let i = 0; i < 12 && await page.locator(".talk-layer").count(); i++) { await page.keyboard.press("KeyE"); await page.waitForTimeout(120); }
  await page.keyboard.down("KeyA");
  await expect.poll(() => engine(page, (e) => e.gateOnPlayer)).toBe(false);
  await page.keyboard.up("KeyA");
  expect(await engine(page, (e) => e.blocked(e.level.portals.find((p) => p.from === 1)!.x, 0, 0.3))).toBe(true);
});

test("el bidón echa pompas y en el sofá se elige asiento", async ({ page }) => {
  await startRun(page);
  await engine(page, (e) => { e.fires.length = 0; e.npcs.length = 0; e.cleared = true; });
  const use = (kind: string) => page.evaluate((k) => {
    const e = window.__engine as unknown as Inner & { office: { start(s: object): void; stop(): void } };
    e.office.stop();
    const s = e.office.spots.find((spot) => spot.kind === k);
    if (!s) return false;
    e.player.x = s.x + Math.sin(s.item.rot) * 0.9; e.player.z = s.z + Math.cos(s.item.rot) * 0.9;
    e.office.start(s);
    return true;
  }, kind);
  if (await use("cooler")) await expect.poll(() => engine(page, (e) => e.office!.bubbles.count)).toBeGreaterThan(2);
  expect(await use("chair")).toBe(true);
  await expect.poll(() => engine(page, (e) => e.office!.lift)).toBeGreaterThan(0.4);
});
