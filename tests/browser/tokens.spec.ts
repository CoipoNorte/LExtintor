import type { Page } from "@playwright/test";
import { button, enterZone, expect, openMenu, test } from "./helpers";

interface Point { x: number; z: number }
interface Inner {
  player: Point; npcs: Array<Point & { name: string }>; nav: { nearestFree(x: number, z: number): Point | null };
  promptOptions: Array<{ id: string; label: string | null }>; promptChoice: string | null; promptLabel: string | null; actionCooldown: number;
  arcade: { id: string; over: boolean; score: number; left: number } | null;
  purse: { of(id: string): number; pin: string | null; earn(id: string, count: number): void }; coins: { left: number; add(n: number): void };
  playArcade(id: string): void;
}
const engine = <T,>(page: Page, read: (e: Inner) => T) => page.evaluate(`(${read.toString()})(window.__engine)`) as Promise<T>;
const talk = (page: Page) => page.locator(".talk-layer");

test.beforeEach(async ({ page }) => {
  await openMenu(page);
  await enterZone(page, /^Forestal/);
});

test("un volantín da confianza, Trébol entrega su emblema y su tienda se paga con monedas @clave", async ({ page }) => {
  await engine(page, (e) => e.playArcade("kite"));
  await expect.poll(() => engine(page, (e) => e.arcade?.id ?? null)).toBe("kite");
  await engine(page, (e) => { e.arcade!.score = 40; e.arcade!.left = 0.01; });
  await expect.poll(() => engine(page, (e) => e.purse.of("volantin"))).toBe(3);
  await button(page, "Volver al prado").click();
  await expect.poll(() => engine(page, (e) => !e.arcade)).toBe(true);
  await engine(page, (e) => e.coins.add(20));
  const coins = await engine(page, (e) => e.coins.left);
  await engine(page, (e) => { const n = e.npcs.find((o) => o.name === "Trébol")!; e.npcs = [n]; Object.assign(e.player, e.nav.nearestFree(n.x + 0.8, n.z + 0.3)); });
  await expect.poll(() => engine(page, (e) => e.actionCooldown === 0 && /Trébol/.test(e.promptLabel ?? ""))).toBe(true);
  await page.keyboard.press("KeyE", { delay: 80 });
  const answers = talk(page).getByRole("group", { name: "Respuestas" });
  const choose = (name: RegExp) => expect(async () => {
    if (!await answers.getByRole("button", { name }).isVisible()) await page.keyboard.press("Space");
    await answers.getByRole("button", { name }).click({ timeout: 4000 });
  }).toPass();
  await choose(/Su tienda · emblema de volantín/);
  await choose(/Cintas de colores · 8 monedas/);
  await expect.poll(() => engine(page, (e) => [e.purse.of("volantin"), e.coins.left])).toEqual([3, coins - 8]);
  await choose(/Ponerme su emblema/);
  await expect.poll(() => engine(page, (e) => e.purse.pin)).toBe("volantin");
});

test("los minijuegos nuevos abren, responden y se dejan", async ({ page }) => {
  for (const id of ["chop", "stack", "skip", "coffee", "retro"]) {
    // Mientras se corre el telón del anterior no se abre otro: se insiste, como haría quien juega.
    await expect.poll(() => page.evaluate((game) => { const e = window.__engine as unknown as Inner; if (!e.arcade) e.playArcade(game); return e.arcade?.id ?? null; }, id)).toBe(id);
    await button(page, "Dejarlo").click();
    await expect.poll(() => engine(page, (e) => !e.arcade)).toBe(true);
  }
});

test("la mochila junta objetos, emblemas, colección y marcas, y solo sale en los mapas especiales @clave", async ({ page }) => {
  type Bag = Inner & { larder: { take(kind: string): boolean } };
  await page.evaluate(() => { const e = window.__engine as unknown as Bag; e.larder.take("carrot"); e.larder.take("carrot"); e.purse.earn("uva", 2); });
  await button(page, "Abrir mochila").click();
  const bag = page.getByRole("dialog", { name: "Mochila" });
  await expect(bag.getByRole("region", { name: "Bolsillo" })).toContainText("Canasta de zanahorias × 2");
  await expect(bag.getByRole("region", { name: "Bolsillo" })).toContainText("2 de 6");
  await bag.getByRole("tab", { name: "Emblemas" }).click();
  await expect(bag.getByRole("list", { name: "Emblemas" })).toContainText("2 de 3");
  await bag.getByRole("tab", { name: "Colección" }).click();
  await expect(bag.getByRole("region", { name: "Libreta de pesca" })).toContainText("0 de");
  await bag.getByRole("tab", { name: "Marcas" }).click();
  await expect(bag.getByRole("list", { name: "Marcas" })).toContainText("Lluvia de uvas");
  await page.keyboard.press("Escape");
  await expect(bag).toHaveCount(0);
  await page.keyboard.press("KeyI");
  await expect(bag).toBeVisible();
  await page.keyboard.press("KeyI");
  await expect(bag).toHaveCount(0);
});
