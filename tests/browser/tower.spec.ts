import type { Page } from "@playwright/test";
import { button, expect, reloadAndContinue, startRun, test } from "./helpers";

interface Item { id: string; kind: string; x: number; z: number }
interface Inner {
  floor: number; cleared: boolean; fires: unknown[]; player: { x: number; z: number }; npcs: Array<{ rig: { look: { species?: string } } }>;
  level: { furniture: Item[]; rooms: Array<{ name: string }> };
  office: { spots: Array<{ item: Item }>; start(spot: object): void; caption: { name: string } | null; playing: boolean } | null;
  arcade: { id: string } | null; promptOptions: Array<{ id: string; run?: () => void }>;
  debugJumpToFloor(floor: number): void; nextFloor(): void;
}
const engine = <T,>(page: Page, read: (e: Inner) => T) => page.evaluate(`(${read.toString()})(window.__engine)`) as Promise<T>;

test("los pisos altos cambian de gente, de muebles y de pasatiempos @clave", async ({ page }) => {
  await startRun(page);
  await engine(page, (e) => { e.debugJumpToFloor(10); e.nextFloor(); });
  await expect(page.getByText(/Bienvenido a la corporación/)).toBeVisible();
  expect(await engine(page, (e) => [e.floor, e.npcs.length > 2, e.npcs.every((n) => n.rig.look.species === "mouse"), e.level.rooms.some((r) => r.name === "Pasillo")])).toEqual([11, true, true, true]);
  // Con el piso en calma, un mueble nuevo da conversación.
  await engine(page, (e) => { e.fires.length = 0; e.npcs.length = 0; e.cleared = true; });
  await engine(page, (e) => { const s = e.office!.spots.find((o) => ["vending", "ashtray", "treadmill", "shower", "weights", "sink"].includes(o.item.kind))!; e.office!.start(s); });
  await expect.poll(() => engine(page, (e) => e.office!.caption?.name ?? null)).toBeTruthy();

  await engine(page, (e) => { e.debugJumpToFloor(20); e.nextFloor(); });
  await expect(page.getByText(/La planta noble/)).toBeVisible();
  expect(await engine(page, (e) => [e.floor, e.npcs.length > 2, e.npcs.every((n) => ["goat", "sheep", "otaria", "austral", "gorilla"].includes(n.rig.look.species ?? ""))])).toEqual([21, true, true]);
});

interface Swap {
  floor: number; extinguisherType: string; level: { extinguisherStations: Array<{ id: string; x: number; z: number; extinguisher: string }> };
  npcs: Array<{ id: string; x: number; z: number; state: string; carefree?: boolean; panicSign: { visible: boolean } }>;
  fires: unknown[]; cleared: boolean; player: { x: number; z: number }; blocked(x: number, z: number, r: number): boolean;
  debugJumpToFloor(floor: number): void; nextFloor(): void; checkpoint(): void;
}
const swap = <T,>(page: Page, read: (e: Swap) => T) => page.evaluate(`(${read.toString()})(window.__engine)`) as Promise<T>;
const kinds = (page: Page) => swap(page, (e) => e.level.extinguisherStations.map((s) => s.extinguisher).sort());

test("el extintor se cambia por el del sitio, ahí queda al recargar y el que llevas no sale en el piso siguiente @clave", async ({ page }) => {
  await startRun(page);
  expect(await kinds(page)).toEqual(["A", "B", "BC", "D", "K"]);
  const id = await swap(page, (e) => {
    e.npcs.length = 0;
    const st = e.level.extinguisherStations.find((s) => s.extinguisher === "K")!;
    for (let a = 0; a < 6.3; a += 0.3) for (const r of [0.9, 1.2, 1.5]) { const [x, z] = [st.x + Math.cos(a) * r, st.z + Math.sin(a) * r]; if (x > st.x && z > st.z && !e.blocked(x, z, 0.35)) { e.player.x = x; e.player.z = z; } }
    return st.id;
  });
  await page.keyboard.press("KeyB", { delay: 150 });
  await page.waitForTimeout(300);
  expect(await swap(page, (e) => e.extinguisherType), "un toque no lo cambia").toBe("ABC");
  await page.keyboard.down("KeyB");
  await expect.poll(() => swap(page, (e) => e.extinguisherType)).toBe("K");
  await page.waitForTimeout(1500);
  await page.keyboard.up("KeyB");
  expect(await swap(page, (e) => e.extinguisherType), "sin soltar no vuelve a cambiar").toBe("K");
  await expect(page.getByText("Llevas el K. Aquí queda el ABC.")).toBeVisible();
  const at = () => swap(page, (e) => e.level.extinguisherStations.map((s) => `${s.id}=${s.extinguisher}`));
  expect(await at()).toContain(`${id}=ABC`);
  await reloadAndContinue(page);
  expect(await swap(page, (e) => e.extinguisherType)).toBe("K");
  expect(await at()).toContain(`${id}=ABC`);
  await swap(page, (e) => e.nextFloor());
  expect(await swap(page, (e) => [e.floor, e.extinguisherType])).toEqual([2, "K"]);
  expect(await kinds(page)).toEqual(["A", "ABC", "B", "BC", "D"]);
});

test("sin focos, un compañero calma a quien sigue alterado; las cabras nunca necesitan ayuda", async ({ page }) => {
  await startRun(page);
  await swap(page, (e) => e.debugJumpToFloor(22));
  expect(await swap(page, (e) => e.npcs.filter((n) => n.carefree).map((n) => n.state))).toEqual(["safe", "safe"]);
  await swap(page, (e) => {
    e.fires.length = 0; e.cleared = true;
    const [helper, scared] = [e.npcs.find((n) => n.carefree)!, e.npcs.find((n) => !n.carefree)!];
    e.npcs = [helper, scared];
    for (const [x, z] of [[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]]) if (!e.blocked(scared.x + x, scared.z + z, 0.32)) { helper.x = scared.x + x; helper.z = scared.z + z; break; }
  });
  await expect.poll(() => swap(page, (e) => e.npcs.map((n) => n.state)), { timeout: 40000 }).toEqual(["safe", "safe"]);
  await expect(page.getByText(/calmó a/)).toBeVisible();
});

test("los focos de la planta noble sueltan monedas y con ellas se juega a la ruleta y a las tragaperras @clave", async ({ page }) => {
  type Casino = {
    floor: number; debugJumpToFloor(floor: number): void; extinguisherType: string; actionCooldown: number; coins: { left: number; add(n: number): void };
    fires: Array<{ fireType: string }>; extinguishFire(fire: unknown): void; npcs: unknown[]; cleared: boolean; player: { x: number; z: number };
    level: { furniture: Array<{ kind: string; x: number; z: number }> }; blocked(x: number, z: number, r: number): boolean;
    promptOptions: Array<{ id: string; actions?: Array<{ id: string }> }>; promptChoice: string | null; arcade: { id: string; spinning: boolean } | null;
  };
  const casino = <T,>(read: (e: Casino) => T) => page.evaluate(`(${read.toString()})(window.__engine)`) as Promise<T>;
  await startRun(page);
  await expect(page.locator(".hud-coins")).toHaveCount(0);
  await casino((e) => { e.debugJumpToFloor(24); e.npcs.length = 0; const [fire] = e.fires; e.extinguisherType = fire.fireType === "C" ? "BC" : fire.fireType; e.extinguishFire(fire); });
  const won = await casino((e) => e.coins.left);
  expect(won).toBeGreaterThanOrEqual(2);
  expect(won).toBeLessThanOrEqual(4);
  await expect(page.locator(".hud-coins")).toHaveText(String(won));
  await casino((e) => { e.coins.add(20); e.fires.length = 0; e.cleared = true; });
  for (const [kind, action] of [["roulette", /^Girar · 1 moneda$/], ["slots", /^Tirar · 1 moneda$/]] as const) {
    await page.evaluate((k) => {
      const e = window.__engine as unknown as Casino;
      for (const f of e.level.furniture.filter((o) => o.kind === k)) for (let r = 0.7; r < 2; r += 0.1) for (let a = 0; a < 6.3; a += 0.3) {
        const [x, z] = [f.x + Math.cos(a) * r, f.z + Math.sin(a) * r];
        if (!e.blocked(x, z, 0.32)) { e.player.x = x; e.player.z = z; return; }
      }
    }, kind);
    const id = `play-${kind}`;
    await expect.poll(() => page.evaluate((start) => { const e = window.__engine as unknown as Casino; const o = e.promptOptions.find((p) => p.id.startsWith(start) || p.actions?.some((act) => act.id.startsWith(start))); if (o) e.promptChoice = o.id; return !!o && e.actionCooldown === 0; }, id)).toBe(true);
    const asks = await page.evaluate((start) => !(window.__engine as unknown as Casino).promptOptions.some((p) => p.id.startsWith(start)), id);
    await page.keyboard.press("KeyE", { delay: 150 });
    // Se puede mirar o jugar: se elige en el diálogo.
    if (asks) await page.locator(".talk-layer").getByRole("button", { name: /^Jugar a la/ }).click();
    await expect.poll(() => casino((e) => e.arcade?.id ?? null)).toBe(kind);
    const before = await casino((e) => e.coins.left);
    if (kind === "roulette") { await button(page, /^Negro/).click(); await expect(button(page, /^Negro/)).toHaveAttribute("aria-pressed", "true"); }
    await button(page, action).click();
    await expect.poll(() => casino((e) => e.arcade!.spinning)).toBe(true);
    expect(await casino((e) => e.coins.left)).toBe(before - 1);
    await expect.poll(() => casino((e) => e.arcade!.spinning), { timeout: 20000 }).toBe(false);
    await expect(page.locator(".act-result")).toBeVisible();
    await button(page, "Volver al piso").click();
    await expect.poll(() => casino((e) => !e.arcade)).toBe(true);
  }
});
