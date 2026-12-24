import type { Page } from "@playwright/test";
import { button, enterMode, expect, openMenu, test } from "./helpers";

type Kid = { x: number; z: number; wet: number; out: number; crouch: number; state: string; left: number };
type Inner = {
  promptOptions: Array<{ id: string }>; promptChoice: string | null; actionCooldown: number; player: { x: number; z: number };
  npcs: Array<{ id: string; name: string; x: number; z: number }>; nav: { nearestFree(x: number, z: number): { x: number; z: number } | null };
  arcade: { id: string; over: boolean; round: number; kids: Kid[]; yaw: number; pitch: number; pos: { x: number; y: number; z: number }; wet: number; scoped: boolean; soaked: number; throw: unknown; end(won: boolean): void } | null;
};
const engine = <T,>(page: Page, run: (e: Inner) => T) => page.evaluate(`(${run.toString()})(window.__engine)`) as Promise<T>;
const start = async (page: Page) => { await openMenu(page); await button(page, /^Iniciar turno/).click(); await enterMode(page, /^Forestal/); };

test("Charco y Remojo empiezan la guerra de agua: se anda, se salta, el rifle dispara solo y la mira moja más @clave", async ({ page }) => {
  await start(page);
  await engine(page, (e) => { const n = e.npcs.find((o) => o.name === "Charco")!; e.npcs = e.npcs.filter((o) => o.name === "Charco" || o.name === "Remojo"); Object.assign(e.player, e.nav.nearestFree(n.x - 0.8, n.z + 0.4)); });
  await expect.poll(() => engine(page, (e) => { const o = e.promptOptions.find((p) => p.id === "land-Charco"); if (o) e.promptChoice = o.id; return !!o && e.actionCooldown === 0; })).toBe(true);
  await page.keyboard.press("KeyE", { delay: 80 });
  const play = page.locator(".talk-layer").getByRole("button", { name: "¡Guerra de agua!" });
  await expect(async () => { if (!await play.isVisible()) await page.keyboard.press("Space"); await play.click({ timeout: 3000 }); }).toPass();
  await expect.poll(() => engine(page, (e) => e.arcade?.id ?? null)).toBe("water");
  await expect.poll(() => engine(page, (e) => [e.arcade!.round, e.arcade!.kids.length])).toEqual([1, 2]);

  const from = await engine(page, (e) => ({ ...e.arcade!.pos }));
  await page.keyboard.down("KeyA");
  await expect.poll(() => engine(page, (e) => e.arcade!.pos.x)).toBeLessThan(from.x - 0.3);
  await page.keyboard.up("KeyA");
  await page.keyboard.press("Space", { delay: 60 });
  await expect.poll(() => engine(page, (e) => e.arcade!.pos.y), { intervals: [20] }).toBeGreaterThan(0.1);

  // Un niño plantado delante, sin mesas por medio: basta con apuntarle.
  const pin = () => engine(page, (e) => {
    const a = e.arcade!; const k = a.kids[0];
    (window as unknown as { pin?: number }).pin ??= window.setInterval(() => {
      a.pos.x = -2.4; a.pos.z = 7.6; a.wet = 0; k.x = -2.4; k.z = 3.4; k.state = "peek"; k.left = 9; k.crouch = 0;
      a.yaw = a.scoped ? 0 : 0.13; a.pitch = a.scoped ? -0.09 : -0.14;
    }, 10);
  });
  await pin();
  await expect.poll(() => engine(page, (e) => e.arcade!.kids[0].wet)).toBeGreaterThan(8);
  const before = await engine(page, (e) => e.arcade!.kids[0].wet);
  if (before < 60) {
    await button(page, "Usar la mira").click();
    await expect(button(page, "Quitar la mira")).toBeVisible();
  }
  await expect.poll(() => engine(page, (e) => e.arcade!.soaked)).toBeGreaterThan(0);
  await expect(page.locator(".act-stats")).toContainText("Ronda");
  await engine(page, (e) => { window.clearInterval((window as unknown as { pin: number }).pin); e.arcade!.end(true); });
  await expect(page.locator(".act-result")).toContainText("puntos");
  await button(page, "Volver al campamento").click();
  await expect.poll(() => engine(page, (e) => !e.arcade)).toBe(true);
});

test.describe("con dos pulgares", () => {
  test.use({ hasTouch: true });
  test("el izquierdo anda, el derecho mira y ninguno salta por su cuenta", async ({ page }) => {
    await start(page);
    await page.evaluate(() => (window.__engine as unknown as { playArcade(id: string): void }).playArcade("water"));
    await expect.poll(() => engine(page, (e) => e.arcade?.id ?? null)).toBe("water");
    const box = (await page.getByTestId("activity-pad").boundingBox())!;
    const client = await page.context().newCDPSession(page);
    const left = { x: box.x + box.width * 0.2, y: box.y + box.height * 0.6, id: 1 };
    const right = { x: box.x + box.width * 0.75, y: box.y + box.height * 0.5, id: 2 };
    const send = (type: "touchStart" | "touchMove" | "touchEnd", touchPoints: Array<typeof left>) => client.send("Input.dispatchTouchEvent", { type, touchPoints });
    const before = await engine(page, (e) => ({ x: e.arcade!.pos.x, yaw: e.arcade!.yaw }));
    await send("touchStart", [left]);
    await send("touchStart", [left, right]);
    await send("touchMove", [{ ...left, x: left.x + 60 }, { ...right, x: right.x - 90 }]);
    await expect(page.locator(".act-stick")).toBeVisible();
    await expect.poll(() => engine(page, (e) => e.arcade!.yaw)).toBeGreaterThan(before.yaw + 0.1);
    await expect.poll(() => engine(page, (e) => e.arcade!.pos.x)).toBeGreaterThan(before.x + 0.3);
    expect(await engine(page, (e) => e.arcade!.pos.y)).toBe(0);
    await send("touchEnd", []);
    await expect(page.locator(".act-stick")).toHaveCount(0);
    await button(page, "Usar la mira").click();
    await expect.poll(() => engine(page, (e) => e.arcade!.scoped)).toBe(true);
  });
});
