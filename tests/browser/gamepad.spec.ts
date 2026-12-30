import type { Page } from "@playwright/test";
import { enterMode, enterZone, expect, openMenu, test } from "./helpers";

/** Mando de mentira: la página lo lee como uno real. */
const fake = () => {
  const pad = { index: 0, id: "Mando de prueba", connected: true, mapping: "standard", axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  Object.assign(window, { __pad: pad });
  navigator.getGamepads = () => [pad] as unknown as Gamepad[];
};
type Win = { __pad: { axes: number[]; buttons: Array<{ pressed: boolean; value: number }> }; __engine: { player: { x: number; z: number }; pad: { x: boolean }; spraying: boolean; extinguisher: number; inDialogue: boolean; actionCooldown: number } };
const press = async (page: Page, button: number, hold = 140) => {
  const set = (on: boolean) => page.evaluate(([i, down]) => { (window as unknown as Win).__pad.buttons[i as number] = { pressed: !!down, value: down ? 1 : 0 }; }, [button, on] as const);
  await set(true);
  await page.waitForTimeout(hold);
  await set(false);
  await page.waitForTimeout(120);
};
const lean = (page: Page, axes: number[]) => page.evaluate((a) => { (window as unknown as Win).__pad.axes = a; }, axes);
const focused = (page: Page) => page.evaluate(() => document.activeElement?.textContent ?? "");

test("se elige en el menú, se juega y se pausa solo con el mando @clave", async ({ page }) => {
  await page.addInitScript(fake);
  await openMenu(page);
  await expect(async () => {
    await press(page, 13);
    expect((await focused(page)).length).toBeGreaterThan(0);
  }).toPass();
  await page.getByRole("button", { name: /^Aventura/ }).focus();
  await press(page, 0);
  await page.getByRole("dialog", { name: "Elegir lugar" }).getByRole("button", { name: /^Forestal/ }).click();
  await enterMode(page, /^¡Vamos!/);
  const at = () => page.evaluate(() => { const { player } = (window as unknown as Win).__engine; return { x: player.x, z: player.z }; });
  const from = await at();
  // Palanca arriba: se aleja de la cámara, que mira desde +x y +z.
  await lean(page, [0, -1, 0, 0]);
  await expect.poll(async () => { const now = await at(); return from.x + from.z - now.x - now.z; }).toBeGreaterThan(0.8);
  await lean(page, [0, 0, 0, 0]);
  await press(page, 9);
  await expect(page.getByRole("dialog").last()).toBeVisible();
  await press(page, 1);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("con mando se juega al tenis y se vuela con Felipito; vibra, y si se desconecta hay pausa", async ({ page }) => {
  await page.addInitScript(fake);
  await page.addInitScript(() => {
    const w = window as unknown as { __pad: object; __buzz: number };
    w.__buzz = 0;
    Object.assign(w.__pad, { vibrationActuator: { playEffect: () => { w.__buzz++; return Promise.resolve(); } } });
  });
  await openMenu(page);
  await enterZone(page, /^Forestal/);
  type Game = { id: string; me: { x: number }; roll: number; cries: number; x: number; input: { look: { x: number }; at: object | null } };
  const game = <T,>(read: (g: Game) => T) => page.evaluate(`(${read.toString()})(window.__engine.arcade)`) as Promise<T>;
  const open = (id: string) => page.evaluate((name) => (window as unknown as { __engine: { raiseArcade(id: string): void } }).__engine.raiseArcade(name), id);

  await open("tennis");
  const from = await game((g) => g.me.x);
  await lean(page, [1, 0, -1, 0]);
  await expect.poll(() => game((g) => g.me.x)).toBeGreaterThan(from + 0.5);
  expect(await game((g) => g.input.look.x)).toBeLessThan(-0.5);
  await lean(page, [0, 0, 0, 0]);
  await press(page, 1);
  await expect.poll(() => page.evaluate(() => !(window as unknown as { __engine: { arcade: unknown } }).__engine.arcade)).toBe(true);

  await open("falcon");
  await expect(page.getByRole("button", { name: "Voltereta" })).toBeVisible();
  // El ratón encima de la pantalla no estorba al mando.
  await page.mouse.move(300, 300);
  const cries = await game((g) => g.cries);
  await press(page, 0);
  await expect.poll(() => game((g) => g.cries)).toBeLessThan(cries);
  await press(page, 5, 60);
  await expect(page.getByTestId("pad-roll")).toHaveClass(/is-resting/);
  expect(await page.evaluate(() => (window as unknown as { __buzz: number }).__buzz)).toBeGreaterThan(0);

  await page.evaluate(() => { navigator.getGamepads = () => []; });
  await expect(page.getByRole("dialog").last()).toBeVisible();
});
