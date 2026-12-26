import type { Page } from "@playwright/test";
import { button, enterMode, expect, openMenu, test } from "./helpers";

type Point = { x: number; z: number };
interface Inner {
  player: Point & { facing: number }; npcs: Array<Point & { name: string }>;
  field: { photo: { spot: Point; alert: number; from: Point | null } | null; rescue: { spot: Point; phase: string; falls: number } | null; save: { birds: Set<number>; bugs: Set<number> } };
  arcade: { id: string; yaw: number; pitch: number; settled: boolean; gaze: { yaw: number; pitch: number }; caught: number; ants: Point[]; jar: { position: Point }; over: boolean } | null;
  nav: { nearestFree(x: number, z: number): Point | null };
  promptOptions: Array<{ id: string; label: string; actions?: Array<{ label: string }> }>; promptChoice: string | null; promptLabel: string | null; actionCooldown: number; scenarioPoints: number;
}
const engine = <T,>(page: Page, read: (e: Inner) => T) => page.evaluate(`(${read.toString()})(window.__engine)`) as Promise<T>;
const put = (page: Page, x: number, z: number) => page.evaluate(([a, b]) => {
  const e = window.__engine as unknown as Inner;
  const spot = e.nav.nearestFree(a, b)!;
  Object.assign(e.player, { x: spot.x, z: spot.z });
}, [x, z] as const);
/** Espera el aviso, lo elige si hay varios y pulsa la acción. */
const act = async (page: Page, label: RegExp) => {
  await expect.poll(() => page.evaluate((source) => {
    const e = window.__engine as unknown as Inner;
    const wanted = new RegExp(source);
    const option = e.promptOptions.find((o) => wanted.test(o.label) || o.actions?.some((a) => wanted.test(a.label)));
    if (option) e.promptChoice = option.id;
    return !!option && e.actionCooldown === 0 && e.promptLabel === option.label;
  }, label.source), { message: String(label) }).toBe(true);
  const asks = await page.evaluate((source) => !(window.__engine as unknown as Inner).promptOptions.some((o) => new RegExp(source).test(o.label)), label.source);
  await page.keyboard.press("KeyE", { delay: 80 });
  if (asks) await page.locator(".talk-layer").getByRole("button", { name: label }).click();
};
const talk = (page: Page) => page.locator(".talk-layer");
/** Conversa eligiendo esas respuestas hasta que el encargo empieza. La tecla que pasa frases puede elegir ya la primera. */
async function agree(page: Page, names: string[], started: () => Promise<boolean>) {
  const answers = page.getByRole("group", { name: "Respuestas" });
  await expect(async () => {
    if (await started()) return;
    if (await answers.isVisible()) {
      const wanted = answers.getByRole("button", { name: new RegExp(names.map((n) => n.replace(/[?¿]/g, "")).join("|")) }).first();
      await wanted.click({ timeout: 4000 });
    }
    else await page.keyboard.press("KeyE");
    expect(await started()).toBe(true);
  }).toPass({ intervals: [350] });
}
const closeTalk = (page: Page) => expect(async () => { await page.keyboard.press("KeyE"); await expect(talk(page)).toHaveCount(0, { timeout: 300 }); }).toPass();
const talkTo = async (page: Page, name: string) => {
  const at = await page.evaluate((who) => { const n = (window.__engine as unknown as Inner).npcs.find((one) => one.name === who)!; return { x: n.x, z: n.z }; }, name);
  await put(page, at.x + 0.8, at.z + 0.3);
  await act(page, new RegExp(name));
};

test.beforeEach(async ({ page }) => {
  await openMenu(page);
  await button(page, /^Iniciar turno/).click();
  await enterMode(page, /^Forestal/);
});

test("Lola pide fotos: correr espanta al ave, ir despacio deja fotografiarla", async ({ page }) => {
  await talkTo(page, "Lola");
  await agree(page, ["Fotografiar aves", "¡Vamos!"], () => engine(page, (e) => !!e.field.photo));
  await closeTalk(page);
  const spot = (await engine(page, (e) => e.field.photo!.spot));
  // Con prisa, junto a ella, se va a otro sitio.
  await engine(page, (e) => { e.field.photo!.alert = 1.4; });
  await expect.poll(() => engine(page, (e) => { const s = e.field.photo!.spot; return `${s.x},${s.z}`; })).not.toBe(`${spot.x},${spot.z}`);
  const next = await engine(page, (e) => e.field.photo!.spot);
  await put(page, next.x + 1.6, next.z + 1.6);
  await act(page, /Sacar la cámara/);
  await expect.poll(() => engine(page, (e) => e.arcade?.id ?? null)).toBe("photo");
  await expect.poll(() => engine(page, (e) => {
    const game = e.arcade!;
    if (game.settled) { game.yaw = game.gaze.yaw; game.pitch = game.gaze.pitch; }
    return game.settled;
  })).toBe(true);
  await button(page, "Hacer la foto").click();
  await expect(async () => {
    await engine(page, (e) => { const g = e.arcade!; if (!g.over) { g.yaw = g.gaze.yaw; g.pitch = g.gaze.pitch; } });
    if (!await engine(page, (e) => e.arcade!.over)) await button(page, "Hacer la foto").click({ timeout: 2000 });
    expect(await engine(page, (e) => e.arcade!.over)).toBe(true);
  }).toPass();
  await button(page, "Guardar la foto").click();
  await expect.poll(() => engine(page, (e) => [e.field.save.birds.size, !e.field.photo, !e.arcade])).toEqual([1, true, true]);
});

test("Caléndula y el jugador llevan al bichito en camilla hasta la carpa", async ({ page }) => {
  await talkTo(page, "Caléndula");
  await agree(page, ["¿Necesitas ayuda?", "¡Vamos!"], () => engine(page, (e) => !!e.field.rescue));
  await closeTalk(page);
  const spot = await engine(page, (e) => e.field.rescue!.spot);
  await put(page, spot.x + 0.7, spot.z + 0.5);
  await act(page, /Subir a la camilla/);
  await expect.poll(() => engine(page, (e) => e.field.rescue?.phase ?? null)).toBe("carry");
  await expect.poll(() => engine(page, (e) => { const n = e.npcs.find((one) => one.name === "Caléndula")!; return Math.hypot(n.x - e.player.x, n.z - e.player.z); })).toBeLessThan(3.4);
  await put(page, 6.6, -3.1);
  await expect.poll(() => engine(page, (e) => [e.field.rescue, e.field.save.bugs.size, e.scenarioPoints > 0])).toEqual([null, 1, true]);
});

test("las hormigas se atrapan bajando el tarro", async ({ page }) => {
  await put(page, 5.2, 11.2);
  await act(page, /Mirar hormigas/);
  await expect.poll(() => engine(page, (e) => e.arcade?.ants.length ?? 0)).toBeGreaterThan(1);
  const { width, height } = page.viewportSize()!;
  await expect(async () => {
    // Una hormiga, bajo el tarro; el dedo hace el resto.
    await engine(page, (e) => { const g = e.arcade!; Object.assign(g.ants[0], { x: g.jar.position.x, z: g.jar.position.z }); });
    await page.mouse.click(width / 2, height / 2);
    await page.waitForTimeout(300);
    expect(await engine(page, (e) => e.arcade!.caught)).toBeGreaterThan(0);
  }).toPass();
  await button(page, "Dejarlo").click();
  await expect.poll(() => engine(page, (e) => !e.arcade)).toBe(true);
});
