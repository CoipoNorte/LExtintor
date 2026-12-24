import type { Page } from "@playwright/test";
import { expect, reloadAndContinue, startRun, test } from "./helpers";

interface Item { id: string; kind: string; x: number; z: number }
interface Inner {
  floor: number; cleared: boolean; fires: unknown[]; player: { x: number; z: number }; npcs: Array<{ rig: { look: { species?: string } } }>;
  level: { furniture: Item[]; rooms: Array<{ name: string }> };
  office: { spots: Array<{ item: Item }>; start(spot: object): void; caption: { name: string } | null; playing: boolean } | null;
  arcade: { id: string } | null; promptOptions: Array<{ id: string; run?: () => void }>;
  debugJumpToFloor(floor: number): void; nextFloor(): void;
}
const engine = <T,>(page: Page, read: (e: Inner) => T) => page.evaluate(`(${read.toString()})(window.__engine)`) as Promise<T>;

test("los pisos altos cambian de gente, de muebles y de pasatiempos @clave", async ({ page }) => {
  await startRun(page);
  await engine(page, (e) => { e.debugJumpToFloor(10); e.nextFloor(); });
  await expect(page.getByText(/Bienvenido a la corporación/)).toBeVisible();
  expect(await engine(page, (e) => [e.floor, e.npcs.length > 2, e.npcs.every((n) => n.rig.look.species === "mouse"), e.level.rooms.some((r) => r.name === "Pasillo")])).toEqual([11, true, true, true]);
  // Con el piso en calma, un mueble nuevo da conversación.
  await engine(page, (e) => { e.fires.length = 0; e.npcs.length = 0; e.cleared = true; });
  await engine(page, (e) => { const s = e.office!.spots.find((o) => ["vending", "ashtray", "treadmill", "shower", "weights", "sink"].includes(o.item.kind))!; e.office!.start(s); });
  await expect.poll(() => engine(page, (e) => e.office!.caption?.name ?? null)).toBeTruthy();

  await engine(page, (e) => { e.debugJumpToFloor(20); e.nextFloor(); });
  await expect(page.getByText(/La planta noble/)).toBeVisible();
  expect(await engine(page, (e) => [e.floor, e.npcs.length > 2, e.npcs.every((n) => ["goat", "sheep", "wolf", "gorilla"].includes(n.rig.look.species ?? ""))])).toEqual([21, true, true]);
});

interface Swap {
  floor: number; extinguisherType: string; level: { extinguisherStations: Array<{ id: string; x: number; z: number; extinguisher: string }> };
  npcs: Array<{ id: string; x: number; z: number; state: string; carefree?: boolean; panicSign: { visible: boolean } }>;
  fires: unknown[]; cleared: boolean; player: { x: number; z: number }; blocked(x: number, z: number, r: number): boolean;
  debugJumpToFloor(floor: number): void; nextFloor(): void; checkpoint(): void;
}
const swap = <T,>(page: Page, read: (e: Swap) => T) => page.evaluate(`(${read.toString()})(window.__engine)`) as Promise<T>;
const kinds = (page: Page) => swap(page, (e) => e.level.extinguisherStations.map((s) => s.extinguisher).sort());

test("el extintor se cambia por el del sitio, ahí queda al recargar y el que llevas no sale en el piso siguiente @clave", async ({ page }) => {
  await startRun(page);
  expect(await kinds(page)).toEqual(["A", "B", "BC", "D", "K"]);
  const id = await swap(page, (e) => {
    e.npcs.length = 0;
    const st = e.level.extinguisherStations.find((s) => s.extinguisher === "K")!;
    for (let a = 0; a < 6.3; a += 0.3) for (const r of [0.9, 1.2, 1.5]) { const [x, z] = [st.x + Math.cos(a) * r, st.z + Math.sin(a) * r]; if (x > st.x && z > st.z && !e.blocked(x, z, 0.35)) { e.player.x = x; e.player.z = z; } }
    return st.id;
  });
  await page.keyboard.press("KeyB", { delay: 60 });
  await expect.poll(() => swap(page, (e) => e.extinguisherType)).toBe("K");
  await expect(page.getByText("Llevas el K. Aquí queda el ABC.")).toBeVisible();
  const at = () => swap(page, (e) => e.level.extinguisherStations.map((s) => `${s.id}=${s.extinguisher}`));
  expect(await at()).toContain(`${id}=ABC`);
  await reloadAndContinue(page);
  expect(await swap(page, (e) => e.extinguisherType)).toBe("K");
  expect(await at()).toContain(`${id}=ABC`);
  await swap(page, (e) => e.nextFloor());
  expect(await swap(page, (e) => [e.floor, e.extinguisherType])).toEqual([2, "K"]);
  expect(await kinds(page)).toEqual(["A", "ABC", "B", "BC", "D"]);
});

test("sin focos, un compañero calma a quien sigue alterado; las cabras nunca necesitan ayuda", async ({ page }) => {
  await startRun(page);
  await swap(page, (e) => e.debugJumpToFloor(22));
  expect(await swap(page, (e) => e.npcs.filter((n) => n.carefree).map((n) => n.state))).toEqual(["safe", "safe"]);
  await swap(page, (e) => {
    e.fires.length = 0; e.cleared = true;
    const [helper, scared] = [e.npcs.find((n) => n.carefree)!, e.npcs.find((n) => !n.carefree)!];
    e.npcs = [helper, scared];
    for (const [x, z] of [[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]]) if (!e.blocked(scared.x + x, scared.z + z, 0.32)) { helper.x = scared.x + x; helper.z = scared.z + z; break; }
  });
  await expect.poll(() => swap(page, (e) => e.npcs.map((n) => n.state)), { timeout: 40000 }).toEqual(["safe", "safe"]);
  await expect(page.getByText(/calmó a/)).toBeVisible();
});
