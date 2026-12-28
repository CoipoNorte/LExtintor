import type { Page } from "@playwright/test";
import { button, enterMode, expect, openMenu, test } from "./helpers";

type Point = { x: number; z: number };
interface Npc extends Point { id: string; name: string; role: string | null; habit?: { gesture: string | null; meets: number }; errand?: object | null }
interface Inner {
  place: string; flight: object | null; player: Point; npcs: Npc[]; nav: { nearestFree(x: number, z: number): Point | null };
  level: { furniture: Array<Point & { id: string; kind: string }> };
  office: { spots: Array<{ kind: string }> } | null;
  bloom: { patches: Array<{ age: number }>; water(x: number, z: number, dt: number): void; update(dt: number): void } | null;
  changePlace(place: string, tent?: object): void;
}
const engine = <T,>(page: Page, read: (e: Inner) => T) => page.evaluate(`(${read.toString()})(window.__engine)`) as Promise<T>;

async function camp(page: Page) {
  await openMenu(page);
  await button(page, /^Iniciar turno/).click();
  await enterMode(page, /^Forestal/);
}

test("la primera visita sugiere el tutorial, que se presenta volando; luego no insiste", async ({ page }) => {
  // Una visita de verdad primera: sin la marca que llevan las demás pruebas.
  await page.addInitScript(() => { if (sessionStorage.getItem("primera")) return; sessionStorage.setItem("primera", "1"); localStorage.removeItem("raton-bombero:welcome:v1"); });
  await page.goto("./?debug");
  await button(page, "Ir al tutorial").click();
  await expect(page.locator(".flight--tutorial")).toBeVisible();
  // El vuelo termina solo, sin tocar nada.
  await expect(page.locator(".flight")).toHaveCount(0);
  expect(await engine(page, (e) => e.flight)).toBeNull();
  await page.reload();
  await expect(button(page, /^(Iniciar|Continuar) turno/)).toBeEnabled();
  await expect(button(page, "Ir al tutorial")).toHaveCount(0);
});

test("los campistas saludan al verte, gesticulan y salen a hacer recados", async ({ page }) => {
  await camp(page);
  await engine(page, (e) => {
    const npc = e.npcs.find((n) => !n.role)!;
    const spot = e.nav.nearestFree(npc.x + 1.6, npc.z)!;
    Object.assign(e.player, { x: spot.x, z: spot.z });
  });
  await expect.poll(() => engine(page, (e) => e.npcs.some((n) => (n.habit?.meets ?? 0) > 0))).toBe(true);
  await expect.poll(() => engine(page, (e) => e.npcs.filter((n) => n.habit?.gesture).length)).toBeGreaterThan(1);
  await expect.poll(() => engine(page, (e) => e.npcs.some((n) => n.errand))).toBe(true);
});

test("se entra en las carpas y en la casona, y siempre se vuelve al campamento", { tag: "@clave" }, async ({ page }) => {
  await camp(page);
  const tents = await engine(page, (e) => e.level.furniture.filter((f) => f.kind === "tent").length);
  expect(tents).toBeGreaterThanOrEqual(6);
  const seen = new Set<string>();
  for (const i of [0, 1, 3]) {
    await page.evaluate((k) => {
      const e = window.__engine as unknown as Inner;
      e.changePlace("tent", e.level.furniture.filter((f) => f.kind === "tent")[k]);
    }, i);
    await expect.poll(() => engine(page, (e) => e.place)).toBe("tent");
    // Cada carpa tiene su propio mobiliario: amueblada, y distinta de las otras.
    const inside = await engine(page, (e) => [...new Set(e.level.furniture.map((f) => f.kind))].sort());
    expect(inside.length).toBeGreaterThanOrEqual(4);
    expect(seen.has(inside.join())).toBe(false);
    seen.add(inside.join());
    await engine(page, (e) => e.changePlace("camp"));
  }
  await engine(page, (e) => e.changePlace("cabin"));
  const spots = await engine(page, (e) => e.office!.spots.map((s) => s.kind));
  expect(spots).toEqual(expect.arrayContaining(["cook", "coffee", "warm", "read", "terrarium", "plant", "art", "chair"]));
  await engine(page, (e) => e.changePlace("camp"));
  expect(await engine(page, (e) => e.place)).toBe("camp");
});

test("regar cinco segundos el mismo punto da flores, que al minuto se van", async ({ page }) => {
  await camp(page);
  const count = await engine(page, (e) => {
    const b = e.bloom!;
    for (let i = 0; i < 45; i++) b.water(3, 3, 0.1);
    const before = b.patches.length;
    for (let i = 0; i < 10; i++) b.water(3, 3, 0.1);
    const after = b.patches.length;
    for (let i = 0; i < 700; i++) b.update(0.1);
    return [before, after, b.patches.length];
  });
  expect(count).toEqual([0, 1, 0]);
});
