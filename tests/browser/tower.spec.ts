import type { Page } from "@playwright/test";
import { expect, startRun, test } from "./helpers";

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
