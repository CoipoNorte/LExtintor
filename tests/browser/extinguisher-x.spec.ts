import type { Page } from "@playwright/test";
import { button, expect, startRun, test } from "./helpers";

type Inner = {
  level: { extinguisherStations: Array<{ extinguisher: string }> };
  debugJumpToFloor(floor: number): boolean;
};
const hasX = (page: Page) => page.evaluate(() =>
  (window.__engine as unknown as Inner).level.extinguisherStations.some((s) => s.extinguisher === "X"));
const stored = (page: Page) => page.evaluate(() => localStorage.getItem("raton-bombero:x-unlock:v1"));

test("el Tipo X no aparece en el piso 99 y se gana al ver el final", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("raton-bombero:debug:v1", "1"));
  await startRun(page);
  expect(await hasX(page)).toBe(false);
  await page.evaluate(() => (window.__engine as unknown as Inner).debugJumpToFloor(99));
  expect(await hasX(page)).toBe(false);
  await page.evaluate(() => {
    const e = window.__engine;
    e.fires.length = 0;
    e.npcs.length = 0;
    e.cleared = true;
    e.player.x = e.level.stairs.x - 1.2;
    e.player.z = e.level.stairs.z;
  });
  await expect.poll(() => page.evaluate(() => window.__engine.promptKind)).toBe("stairs");
  await page.keyboard.press("KeyE", { delay: 200 });
  await expect(page.getByText("¡Cima despejada!")).toBeVisible();
  expect(await stored(page)).not.toBe("1");
  await button(page, "Subir a la azotea").click();
  await expect(page.getByText(/Extintor Tipo X desbloqueado/)).toBeVisible();
  expect(await stored(page)).toBe("1");
  await button(page, "Jugar otro turno").click();
  await button(page, "Saltar").click();
  await expect.poll(() => hasX(page)).toBe(true);
});
