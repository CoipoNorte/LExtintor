import { button, enterZone, expect, openMenu, pauseButton, test } from "./helpers";

type Host = { __engine: { callbacks: { onTerrarium?: () => void }; gadgets: { finds: { pet: string } }; arcade: unknown; state: string } };

test("panel de pruebas, terrario y MiPudu se abren sobre la partida y la devuelven al cerrar", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("raton-bombero:debug:v1", "1"));
  await openMenu(page);
  await enterZone(page, /^Forestal/);

  const debug = page.getByRole("dialog", { name: "Modo debug" });
  await button(page, "Abrir menú debug").click();
  await expect(debug).toBeVisible();
  await debug.getByRole("button", { name: "Cerrar", exact: true }).click();
  await expect(debug).toHaveCount(0);
  await expect(pauseButton(page)).toBeVisible();

  const terrarium = page.getByRole("dialog", { name: "Terrario de Anya" });
  const open = () => page.evaluate(() => (window as unknown as Host).__engine.callbacks.onTerrarium?.());
  await open();
  await expect(terrarium).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(terrarium).toHaveCount(0);
  await open();
  await terrarium.getByRole("button", { name: /^Volver al juego/ }).click();
  await expect(terrarium).toHaveCount(0);
  await expect(pauseButton(page)).toBeVisible();

  await page.evaluate(() => { (window as unknown as Host).__engine.gadgets.finds.pet = "ready"; });
  await button(page, "Abrir mochila").click();
  await button(page, /^MiPudu/).click();
  await expect.poll(() => page.evaluate(() => !!(window as unknown as Host).__engine.arcade)).toBe(true);
});
