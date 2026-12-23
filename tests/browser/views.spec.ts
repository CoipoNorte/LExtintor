import { button, expect, openMenu, startRun, test } from "./helpers";

type Views = { viewCam: { mode: string; yaw: number }; lens: object | null; player: { x: number; z: number } };

test("la vista se elige en Ajustes, se guarda y se juega con ella", async ({ page }) => {
  await openMenu(page);
  await button(page, "Ajustes").first().click();
  await page.getByRole("tab", { name: "Juego y pantalla" }).click();
  const pick = page.getByRole("radiogroup", { name: "Vista" });
  await expect(pick.getByRole("radio")).toHaveCount(5);
  await expect(pick.getByRole("radio", { name: "Isométrica" })).toBeChecked();
  await pick.getByRole("radio", { name: "3.ª persona" }).click();
  await startRun(page);
  const read = () => page.evaluate(() => { const e = window.__engine as unknown as Views; return { mode: e.viewCam.mode, yaw: e.viewCam.yaw, lens: !!e.lens, x: e.player.x, z: e.player.z }; });
  const before = await read();
  expect([before.mode, before.lens]).toEqual(["third", true]);
  // Arrastrar gira la vista; «adelante» va hacia donde se mira.
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width / 2, height * 0.45);
  await page.mouse.down();
  await page.mouse.move(width / 2 + 120, height * 0.45, { steps: 4 });
  await page.mouse.up();
  const turned = await read();
  expect(turned.yaw).toBeLessThan(before.yaw - 0.1);
  await page.keyboard.down("KeyW");
  await expect.poll(async () => { const now = await read(); return (now.x - turned.x) * Math.sin(turned.yaw) + (now.z - turned.z) * Math.cos(turned.yaw); }).toBeGreaterThan(0.4);
  await page.keyboard.up("KeyW");
});
