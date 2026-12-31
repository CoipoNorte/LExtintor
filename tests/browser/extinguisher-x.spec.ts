import type { Page } from "@playwright/test";
import { button, enterZone, expect, reloadAndContinue, savedRun, startRun, test } from "./helpers";

type Inner = {
  level: { extinguisherStations: Array<{ extinguisher: string }> };
  debugJumpToFloor(floor: number): boolean; setExtinguisher(type: string): void; extinguisherType: string;
  markXUsed(): void; usedX: boolean; score: number; checkpoint(): void; endGame(cause: string): void;
};
const hasX = (page: Page) => page.evaluate(() =>
  (window.__engine as unknown as Inner).level.extinguisherStations.some((s) => s.extinguisher === "X"));
const stored = (page: Page) => page.evaluate(() => localStorage.getItem("raton-bombero:x-unlock:v2"));

const toggleX = async (page: Page) => {
  await page.getByRole("button", { name: "Pausa", exact: true }).click();
  await button(page, "Ajustes").click();
  await page.getByRole("tab", { name: "Más" }).click();
  await page.getByRole("switch", { name: /Extintor Tipo X/ }).click();
  await button(page, "Cerrar").click();
  await button(page, "Seguir jugando").click();
};

test("usar el Tipo X anula los récords del turno, también al recargar", async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem("raton-bombero:x-unlock:v2", "1"); localStorage.setItem("raton-bombero:x-enabled:v2", "1"); });
  await startRun(page);
  await page.evaluate(() => {
    const e = window.__engine as unknown as Inner;
    e.setExtinguisher("X");
    e.markXUsed();
    e.score = 5000;
    e.checkpoint();
  });
  await expect.poll(async () => (await savedRun(page))?.xUsed).toBe(true);
  await reloadAndContinue(page);
  expect(await page.evaluate(() => (window.__engine as unknown as Inner).usedX)).toBe(true);
  await page.evaluate(() => (window.__engine as unknown as Inner).endGame("Prueba."));
  await expect(page.getByText(/este turno no cuenta para los récords/)).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("raton-bombero:scores:v1"))).toBeNull();
});

test("el menú debug genera focos cerca y ofrece lo propio de cada modo", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("raton-bombero:debug:v1", "1"));
  await startRun(page);
  await button(page, "Abrir menú debug").click();
  await expect(button(page, "Tipo X")).toHaveCount(0);
  const before = await page.evaluate(() => window.__engine.fires.length);
  await button(page, "Fuego").click();
  await button(page, "Generar foco A").click();
  await expect(page.getByRole("status")).toContainText("Foco A a");
  expect(await page.evaluate(() => window.__engine.fires.length)).toBe(before + 1);
  const far = await page.evaluate(() => { const e = window.__engine, f = e.fires.at(-1)!.spawn; return Math.hypot(f.x - e.player.x, f.z - e.player.z); });
  expect(far).toBeLessThan(9);
  await button(page, "Ir a").click();
  await page.getByLabel("Elegir piso").fill("27");
  await page.getByRole("button", { name: "Ir", exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window.__engine as unknown as { floor: number }).floor)).toBe(27);
  await button(page, "Volver al juego").click();
  await button(page, "Pausa").click();
  await button(page, "Guardar y salir").click();
  await enterZone(page, /^Forestal/);
  await button(page, "Abrir menú debug").click();
  await expect(page.getByLabel("Elegir piso")).toHaveCount(0);
  await button(page, "Fuego").click();
  await button(page, "10 focos").click();
  await expect.poll(() => page.evaluate(() => (window.__engine as unknown as { scenarioWaveActive: boolean }).scenarioWaveActive)).toBe(true);
  await button(page, "Abrir menú debug").click();
  await page.locator(".set-group", { hasText: "Desafío contra Nickolai" }).getByRole("button").first().click();
  await expect.poll(() => page.evaluate(() => !!(window.__engine as unknown as { duel: object | null }).duel)).toBe(true);
});

test("el Tipo X no aparece en el piso 30 y se gana al ver el final", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("raton-bombero:debug:v1", "1"));
  await startRun(page);
  expect(await hasX(page)).toBe(false);
  await page.evaluate(() => (window.__engine as unknown as Inner).debugJumpToFloor(30));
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
  const download = page.waitForEvent("download");
  await button(page, "Compartir foto").click();
  expect((await download).suggestedFilename()).toBe("patitas-al-rescate-azotea.png");
  await button(page, "Jugar otro turno").click();
  await button(page, "Saltar").click();
  // Ganado, pero apagado: no aparece hasta activarlo, y se puede quitar a mitad de piso.
  await expect(button(page, "Pausa")).toBeVisible();
  expect(await hasX(page)).toBe(false);
  await toggleX(page);
  expect(await hasX(page)).toBe(true);
  await page.evaluate(() => (window.__engine as unknown as Inner).setExtinguisher("X"));
  await toggleX(page);
  expect(await hasX(page)).toBe(false);
  expect(await page.evaluate(() => (window.__engine as unknown as Inner).extinguisherType)).toBe("ABC");
});
