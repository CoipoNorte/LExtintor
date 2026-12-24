import type { Page } from "@playwright/test";
import { button, enterMode, expect, openMenu, test } from "./helpers";

type Inner = {
  paused: boolean; mate: string | null; player: { x: number; z: number }; npcs: Array<{ x: number }>;
  larder: { take(kind: string): boolean; lay(id: string): string | null; key(item: { id: string }): string };
  lolaMap: { time: number; open: boolean }; level: { furniture: Array<{ id: string; kind: string; x: number; z: number }> };
};
const engine = <T,>(page: Page, run: (e: Inner) => T) => page.evaluate(`(${run.toString()})(window.__engine)`) as Promise<T>;

test("el mapa del Forestal es en directo: iconos, canastas que se quitan y el Mapa de Lola @clave", async ({ page }) => {
  await openMenu(page);
  await button(page, /^Iniciar turno/).click();
  await enterMode(page, /^Forestal/);
  await engine(page, (e) => {
    const cloth = e.level.furniture.find((f) => f.kind === "blanket")!;
    e.larder.take("sandwich"); e.larder.lay(e.larder.key(cloth));
  });
  const basket = page.locator(".edge-indicator.basket:visible");
  await expect(basket).toHaveCount(1);
  const from = await engine(page, (e) => ({ ...e.player }));
  await page.keyboard.press("Tab");
  const map = page.getByRole("dialog");
  await expect(map.getByText("Pasea con Lola 2:00 más", { exact: false })).toBeVisible();
  for (const name of ["Mirador", "Pesca", "Cosecha de zanahorias", "Casona de Anya"]) expect(await map.locator("svg title", { hasText: name }).count(), name).toBeGreaterThan(0);
  // El mundo sigue, pero quien juega no se mueve con el mapa delante.
  expect(await engine(page, (e) => e.paused)).toBe(false);
  await page.keyboard.press("KeyW", { delay: 300 });
  expect(await engine(page, (e) => ({ ...e.player }))).toMatchObject({ x: from.x, z: from.z });
  await map.getByRole("button", { name: "Quitar la marca de este pícnic" }).click();
  await expect(map.getByRole("button", { name: "Volver a marcar este pícnic" })).toBeVisible();
  await engine(page, (e) => { e.mate = "lola"; e.lolaMap.time = 119.5; });
  await expect(map.getByText("Mapa de Lola")).toBeVisible();
  for (const name of ["Lola", "Olmo", "Anya"]) expect(await map.locator("svg title", { hasText: name }).count(), name).toBeGreaterThan(0);
  await map.getByRole("button", { name: "Volver al juego" }).click();
  await expect(basket).toHaveCount(0);
  await page.keyboard.press("KeyW", { delay: 300 });
  await expect.poll(() => engine(page, (e) => e.player.x + e.player.z)).not.toBe(from.x + from.z);
  expect(await page.evaluate(() => localStorage.getItem("raton-bombero:lola-map:v1"))).toBe("120");
});
