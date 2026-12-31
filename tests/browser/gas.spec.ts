import type { Page } from "@playwright/test";
import { button, enterZone, expect, openMenu, test } from "./helpers";

interface Point { x: number; z: number }
interface Inner {
  player: Point; fires: Array<{ id: string }>; npcs: Point[]; place: string; extinguisherType: string; promptLabel: string | null; actionCooldown: number;
  scenarioWaveActive: boolean; scenarioRemaining: number; scenarioWave: number; scenarioPoints: number; scenarioDialogue: { text: string } | null;
  level: { furniture: Array<Point & { kind: string }>; extinguisherStations: Array<Point & { extinguisher: string }> };
  nav: { nearestFree(x: number, z: number): Point | null };
  site: { left: number; fixed: number; cut: boolean; hazards: Array<Point & { label: string }>; spill: (Point & { r: number }) | null; carrying: boolean; update(dt: number): void } | null;
  debugStartWave(size: number): void;
}
const engine = <T,>(page: Page, read: (e: Inner) => T) => page.evaluate(`(${read.toString()})(window.__engine)`) as Promise<T>;

test.beforeEach(async ({ page }) => {
  await openMenu(page);
  await enterZone(page, /^Gasolinera/);
  await expect.poll(() => engine(page, (e) => e.place)).toBe("site");
  // Sin nadie alrededor, el botón ofrece siempre lo que se prueba.
  await engine(page, (e) => { e.npcs.length = 0; });
});

test("se corrige un riesgo, se cambia de extintor y se abre el mapa @clave", async ({ page }) => {
  const label = await engine(page, (e) => {
    const h = e.site!.hazards[0];
    Object.assign(e.player, e.nav.nearestFree(h.x, h.z + 0.7));
    return h.label;
  });
  await expect.poll(() => engine(page, (e) => e.promptLabel)).toBe(label);
  await page.keyboard.press("KeyE", { delay: 80 });
  await expect.poll(() => engine(page, (e) => e.site!.fixed)).toBe(1);
  expect(await engine(page, (e) => e.scenarioPoints)).toBeGreaterThanOrEqual(15);

  await engine(page, (e) => { const st = e.level.extinguisherStations.find((s) => s.extinguisher === "ABC")!; Object.assign(e.player, e.nav.nearestFree(st.x, st.z + 0.6)); });
  await page.keyboard.down("KeyE");
  await expect.poll(() => engine(page, (e) => e.extinguisherType)).toBe("ABC");
  await page.keyboard.up("KeyE");

  await button(page, "Abrir mapa").click();
  const map = page.getByRole("dialog", { name: "Gasolinera" });
  await expect(map.getByText("Minimarket")).toBeVisible();
  await expect(map.getByText("Surtidores")).toBeVisible();
});

test("en la oleada se corta, se contiene el derrame y al final hay resumen", async ({ page }) => {
  await engine(page, (e) => { e.debugStartWave(10); });
  await expect.poll(() => engine(page, (e) => e.scenarioWaveActive)).toBe(true);
  await expect.poll(() => engine(page, (e) => e.fires.length)).toBeGreaterThan(0);
  // Nace el derrame; con la arena en las patas, se cubre.
  await engine(page, (e) => { e.scenarioRemaining = 0; e.fires.length = 1; e.site!.update(9.5); });
  expect(await engine(page, (e) => !!e.site!.spill)).toBe(true);
  await engine(page, (e) => { const s = e.site!; s.carrying = true; Object.assign(e.player, e.nav.nearestFree(s.spill!.x, s.spill!.z)); });
  await expect.poll(() => engine(page, (e) => e.promptLabel)).toBe("Echar arena al derrame");
  await page.keyboard.press("KeyE", { delay: 80 });
  // Pasada la pausa nace otro derrame: se cuenta el contenido, no el suelo limpio.
  await expect.poll(() => engine(page, (e) => (e.site as unknown as { contained: number }).contained)).toBe(1);

  await engine(page, (e) => { const f = e.level.furniture.find((o) => o.kind === "estop")!; Object.assign(e.player, e.nav.nearestFree(f.x, f.z + 0.8)); });
  await expect.poll(() => engine(page, (e) => e.promptLabel)).toBe("Cortar los surtidores");
  await page.keyboard.press("KeyE", { delay: 80 });
  await expect.poll(() => engine(page, (e) => e.site!.cut)).toBe(true);

  await engine(page, (e) => { e.fires.length = 0; });
  await expect.poll(() => engine(page, (e) => e.scenarioDialogue?.text ?? "")).toMatch(/superada/);
  expect(await engine(page, (e) => [e.scenarioWave, e.site!.left])).toEqual([1, 6]);
});
