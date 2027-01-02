import type { Page } from "@playwright/test";
import { button, enterZone, expect, openMenu, test } from "./helpers";

type Point = { x: number; z: number };
type Spot = Point & { id: string; kind: string; w: number; d: number };
interface Inner {
  place: string; player: Point & { facing: number }; level: { furniture: Spot[]; lodge?: number }; npcs: Array<Point & { name: string }>;
  larder: { hands: string | null; picked: number; drops: Array<{ x: number; z: number; time: number }>; crates: number; laidOn(f: Spot): readonly string[] };
  arcade: { picked: number; left: number; holes: Array<{ x: number; z: number; crop: { kind: string } | null; age: number }>; onScreen(x: number, y: number, z: number): { x: number; y: number } } | null;
  nav: { nearestFree(x: number, z: number): Point | null };
  scenarioPoints: number; actionCooldown: number; promptOptions: Array<{ id: string; label: string; actions?: Array<{ label: string }> }>; promptChoice: string | null; promptLabel: string | null;
  changePlace(place: string, tent?: object): void;
}
const engine = <T, A = null>(page: Page, read: (e: Inner, arg: A) => T, arg: A = null as A) => page.evaluate(`(${read.toString()})(window.__engine, ${JSON.stringify(arg)})`) as Promise<T>;
/** Espera el aviso, lo elige si hay varios y pulsa la acción. */
const act = async (page: Page, label: RegExp) => {
  await expect.poll(() => page.evaluate((source) => {
    const e = window.__engine as unknown as Inner;
    const wanted = new RegExp(source);
    const option = e.promptOptions.find((o) => wanted.test(o.label) || o.actions?.some((a) => wanted.test(a.label)));
    if (option) e.promptChoice = option.id;
    // Tras cambiar de sitio hay un respiro en el que el juego no atiende la acción.
    return !!option && e.actionCooldown === 0 && e.promptLabel === option.label;
  }, label.source), { message: String(label) }).toBe(true);
  const asks = await page.evaluate((source) => !(window.__engine as unknown as Inner).promptOptions.some((o) => new RegExp(source).test(o.label)), label.source);
  await page.keyboard.press("KeyE", { delay: 80 });
  // Si ese objeto ofrece varias cosas, se elige en el diálogo.
  if (asks) await page.locator(".talk-layer").getByRole("button", { name: label }).click();
};
const goTo = (page: Page, kind: string, index = 0) => page.evaluate(([k, i]) => {
  const e = window.__engine as unknown as Inner;
  const f = e.level.furniture.filter((one) => one.kind === k)[i as number];
  const spot = e.nav.nearestFree(f.x, f.z + f.d / 2 + 0.45)!;
  Object.assign(e.player, { x: spot.x, z: spot.z });
}, [kind, index] as const);

async function camp(page: Page) {
  await openMenu(page);
  await enterZone(page, /^Forestal/);
}

test("se riega un frutal, se llena la canasta y se queda en el mantel al cambiar de sitio", async ({ page }) => {
  await camp(page);
  await goTo(page, "fruittree");
  // Dos árboles: tres frutas cada uno, y con cinco sale la canasta.
  for (const tree of [0, 1]) {
    await engine(page, (e, i) => { const f = e.level.furniture.filter((o) => o.kind === "fruittree")[i]; const s = e.nav.nearestFree(f.x + 0.4, f.z + 1.4)!; e.player.x = s.x; e.player.z = s.z; }, tree);
    await act(page, /Regar el árbol/);
    // Las que caen a los pies se recogen solas: cuentan las del suelo, las guardadas y la canasta.
    await expect.poll(() => engine(page, (e) => e.larder.drops.length + e.larder.picked + (e.larder.hands === "fruit" ? 5 : 0))).toBe(3 * (tree + 1));
    await expect.poll(() => engine(page, (e) => {
      const next = e.larder.drops.find((d) => d.time > 0.8);
      if (next) { e.player.x = next.x; e.player.z = next.z; }
      return e.larder.drops.length;
    })).toBe(0);
    expect(await engine(page, (e) => e.promptOptions.some((o) => o.label === "Regar el árbol")), "el árbol descansa").toBe(false);
  }
  expect(await engine(page, (e) => [e.larder.hands, e.larder.picked])).toEqual(["fruit", 1]);
  await expect(page.getByRole("img", { name: "la canasta de frutas" })).toBeVisible();
  await goTo(page, "blanket");
  await act(page, /Dejar frutas/);
  await goTo(page, "longtable");
  await act(page, /Tomar sándwiches/);
  await goTo(page, "blanket");
  await act(page, /Dejar sándwiches/);
  await expect.poll(() => engine(page, (e) => e.larder.laidOn(e.level.furniture.find((f) => f.kind === "blanket")!).length)).toBe(2);
  await engine(page, (e) => { e.changePlace("cabin"); e.changePlace("camp"); });
  expect(await engine(page, (e) => e.larder.laidOn(e.level.furniture.find((f) => f.kind === "blanket")!))).toEqual(["fruit", "sandwich"]);
});

test("una zanahoria se arranca deslizando, no tocando", async ({ page }) => {
  await camp(page);
  // El plano grande se abre y se cierra con Tab.
  await button(page, "Abrir mapa").click();
  await expect(page.getByRole("dialog", { name: "Mapa del Forestal" })).toContainText("Viñedo");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("dialog", { name: "Mapa del Forestal" })).toHaveCount(0);
  await goTo(page, "carrots");
  await act(page, /^Cosechar$/);
  await expect.poll(() => engine(page, (e) => !!e.arcade)).toBe(true);
  const size = page.viewportSize()!;
  const crop = () => engine(page, (e) => {
    const hole = e.arcade!.holes.find((h) => h.crop && h.crop.kind !== "mole" && h.age > 0.25 && h.age < 1.2);
    return hole ? e.arcade!.onScreen(hole.x, 0.5, hole.z) : null;
  });
  const swipe = async (length: number) => {
    let at: { x: number; y: number } | null = null;
    await expect.poll(async () => { at = await crop(); return !!at; }).toBe(true);
    const x = size.width / 2 + at!.x * size.height;
    const y = size.height / 2 + at!.y * size.height;
    await page.mouse.move(x - length, y);
    await page.mouse.down();
    await page.waitForTimeout(60);
    if (length) await page.mouse.move(x + length, y, { steps: 6 });
    await page.waitForTimeout(60);
    await page.mouse.up();
  };
  await swipe(0);
  await page.waitForTimeout(150);
  expect(await engine(page, (e) => e.arcade!.picked)).toBe(0);
  await expect(async () => { await swipe(70); expect(await engine(page, (e) => e.arcade!.picked)).toBeGreaterThan(0); }).toPass();
});

test("se entra en la bodega, en la cocina y en la cabaña de Nickolai, y Parra vende una botella", async ({ page }) => {
  await camp(page);
  for (const [lodge, label, folk] of [[0, /Entrar a la bodega/, 1], [1, /Entrar a la cocina/, 3], [2, /Entrar a la cabaña de Nickolai/, 0]] as const) {
    // El orden en la lista de muebles no tiene por qué ser el de los interiores.
    await goTo(page, "lodge", await page.evaluate((v) => (window as unknown as { __engine: { level: { furniture: Array<{ kind: string; variant: number }> } } }).__engine.level.furniture.filter((f) => f.kind === "lodge").findIndex((f) => f.variant === v), lodge));
    await act(page, label);
    await expect.poll(() => engine(page, (e) => e.level.lodge ?? -1)).toBe(lodge);
    expect(await engine(page, (e) => e.npcs.length)).toBeGreaterThanOrEqual(folk);
    await engine(page, (e) => e.changePlace("camp"));
  }
  await engine(page, (e) => {
    (e as unknown as { coins: { add(n: number): void; left: number } }).coins.add(40 - (e as unknown as { coins: { left: number } }).coins.left);
    const parra = e.npcs.find((n) => n.name === "Parra")!;
    const spot = e.nav.nearestFree(parra.x + 0.9, parra.z)!;
    Object.assign(e.player, { x: spot.x, z: spot.z });
  });
  await act(page, /Parra/);
  await button(page, /Una botella/).click();
  await expect.poll(() => engine(page, (e) => [e.larder.hands, (e as unknown as { coins: { left: number } }).coins.left])).toEqual(["wine", 34]);
});

test("Parra lanza las uvas y con quince racimos regala la botella", async ({ page }) => {
  await camp(page);
  const parra = () => engine(page, (e) => { const n = e.npcs.find((o) => o.name === "Parra")!; const spot = e.nav.nearestFree(n.x + 0.9, n.z)!; Object.assign(e.player, { x: spot.x, z: spot.z }); });
  await parra();
  await act(page, /Parra/);
  await button(page, "Ayudar en la vendimia").click();
  // La respuesta sale al llegar a la última página del texto.
  await expect(async () => { if (!await button(page, "¡Lanza!").isVisible()) await page.keyboard.press("KeyE"); await expect(button(page, "¡Lanza!")).toBeVisible({ timeout: 500 }); }).toPass();
  await button(page, "¡Lanza!").click();
  await expect.poll(() => engine(page, (e) => e.arcade?.id)).toBe("grapes");
  // Se corre hacia la sombra de la que antes cae.
  await page.evaluate(() => {
    const e = window.__engine as unknown as { arcade: { over: boolean; x: number; caught: number; left: number; flying: Array<{ x: number; t: number; kind: string }> } | null; setVirtualInput(x: number, y: number): void };
    const timer = setInterval(() => {
      const a = e.arcade;
      if (!a || a.over) { clearInterval(timer); e.setVirtualInput(0, 0); return; }
      if (a.caught >= 15) a.left = 0;
      const next = a.flying.filter((f) => f.kind !== "junk").sort((p, q) => q.t - p.t)[0];
      const gap = next ? next.x - a.x : 0;
      e.setVirtualInput(Math.abs(gap) < 0.15 ? 0 : Math.sign(gap), 0);
    }, 30);
  });
  await expect.poll(() => engine(page, (e) => e.arcade?.over), { timeout: 70_000 }).toBe(true);
  await button(page, "Volver al viñedo").click();
  await expect.poll(() => engine(page, (e) => !e.arcade)).toBe(true);
  await parra();
  await act(page, /Parra/);
  await expect.poll(() => engine(page, (e) => e.larder.hands)).toBe("wine");
});

test("se salta un arroyo por las losas y se cae de pie en la otra orilla", async ({ page }) => {
  await camp(page);
  const from = await engine(page, (e) => { const f = e.level.furniture.find((o) => o.kind === "hop")!; const b = f.d / 2 - 0.45; e.player.x = f.x + Math.sin(f.rot) * b; e.player.z = f.z + Math.cos(f.rot) * b; return { x: 2 * f.x - e.player.x, z: 2 * f.z - e.player.z }; });
  await act(page, /Saltar el arroyo/);
  await expect.poll(() => engine(page, (e, to) => Math.hypot(e.player.x - to.x, e.player.z - to.z), from)).toBeLessThan(0.2);
});
