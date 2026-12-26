import type { Page } from "@playwright/test";
import { button, enterMode, expect, openMenu, savedRun, standByScaredRabbit, startRun, test } from "./helpers";

type Touch = { id: number; x: number; y: number };

/** Toques reales de varios dedos, mediante el protocolo de Chromium. */
async function touchscreen(page: Page) {
  const session = await page.context().newCDPSession(page);
  return (type: "touchStart" | "touchMove" | "touchEnd" | "touchCancel", touchPoints: Touch[]) =>
    session.send("Input.dispatchTouchEvent", { type, touchPoints });
}

async function center(page: Page, testId: string, id: number): Promise<Touch> {
  const box = (await page.getByTestId(testId).boundingBox())!;
  return { id, x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test("joystick y rociado responden a dedos distintos sin interferirse", { tag: "@clave" }, async ({ page }) => {
  await startRun(page);
  const touch = await touchscreen(page);
  const joystick = page.getByTestId("joystick");
  const spray = page.getByTestId("spray");
  const knob = page.locator(".joystick-knob");
  await expect(joystick).toHaveCount(0); // libre: aparece donde se toca
  const down = { id: 1, x: 90, y: 480 };
  const stick = { ...down, x: 125 };
  await touch("touchStart", [down]);
  await expect(joystick).toBeVisible();
  const centered = (await knob.getAttribute("style"))!;
  await touch("touchMove", [stick]);
  await expect(knob).not.toHaveAttribute("style", centered);
  const held = (await knob.getAttribute("style"))!;

  const finger = await center(page, "spray", 2);
  await touch("touchStart", [stick, finger]);
  await expect(spray).toHaveAttribute("aria-pressed", "true");
  await expect(knob).toHaveAttribute("style", held);
  await touch("touchEnd", [finger]); // se levanta solo el dedo del rociado
  await expect(spray).toHaveAttribute("aria-pressed", "false");
  await expect(knob).toHaveAttribute("style", held);

  await touch("touchStart", [stick, finger]);
  await touch("touchCancel", []);
  await expect(joystick).toHaveCount(0);
  await expect(spray).toHaveAttribute("aria-pressed", "false");
});

test("el botón CALMAR solo aparece junto a un conejo y lo calma", async ({ page }) => {
  await startRun(page);
  const id = await standByScaredRabbit(page);
  const rescue = page.getByTestId("rescue");
  await expect(rescue).toHaveAccessibleName("Calmar al conejito");
  const touch = await touchscreen(page);
  await touch("touchStart", [await center(page, "rescue", 1)]);
  await expect.poll(async () => (await savedRun(page))!.npcs!.find((n) => n.id === id)!.state).not.toBe("panic");
  await touch("touchEnd", []);
  // Lejos de todo, el botón desaparece.
  await page.evaluate(() => {
    const e = window.__engine;
    e.npcs.length = 0;
    e.debris.length = 0;
    e.player.x = 1000;
  });
  await expect(rescue).toHaveCount(0);
});

for (const size of [
  { name: "móvil pequeño", width: 320, height: 568 },
  { name: "móvil horizontal", width: 740, height: 360 },
  { name: "tableta", width: 820, height: 1180 },
]) {
  test.describe(size.name, () => {
    test.use({ viewport: { width: size.width, height: size.height } });
    test("los controles caben en pantalla y no se tapan", async ({ page }) => {
      await openMenu(page);
      await button(page, "Iniciar turno").click();
      await button(page, /^Turno normal/).click();
      await button(page, "Saltar").click();
      await expect(page.getByTestId("spray")).toBeVisible();
      const report = await page.evaluate(() => {
        const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
        const boxes = { rociar: box('[data-testid="spray"]'), pausa: box('[aria-label="Pausa"]'), mapa: box('[aria-label="Abrir mapa"]') };
        const entries = Object.entries(boxes);
        const outside = entries.filter(([, b]) => b.x < -1 || b.y < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1).map(([name]) => name);
        const overlapping: string[] = [];
        entries.forEach(([a, p], i) => entries.slice(i + 1).forEach(([b, q]) => {
          if (p.right > q.x && q.right > p.x && p.bottom > q.y && q.bottom > p.y) overlapping.push(`${a}/${b}`);
        }));
        return { outside, overlapping, scrolls: document.documentElement.scrollWidth > innerWidth + 1 };
      });
      expect(report).toEqual({ outside: [], overlapping: [], scrolls: false });
    });
  });
}

test("el giroscopio mueve la vista en primera persona y en ningún otro sitio", async ({ page }) => {
  type Inner = {
    camp: { firstPerson: boolean; act: { yaw: number } | null; spots: Array<{ kind: string; x: number; z: number }>; start(s: object): void };
    player: { x: number; z: number }; changePlace(to: string): void; helpers: unknown[];
  };
  const run = <T,>(fn: (e: Inner) => T) => page.evaluate(`(${fn.toString()})(window.__engine)`) as Promise<T>;
  const turn = (from: number, to: number) => page.evaluate(([a, b]) => {
    for (let i = 0; i <= 10; i++) window.dispatchEvent(new DeviceOrientationEvent("deviceorientation", { alpha: a + (b - a) * i / 10, beta: 60, gamma: 0 }));
  }, [from, to]);
  // El navegador de pruebas no tiene sensor: se concede solo tras el primer toque, como en iOS.
  await page.addInitScript(() => {
    let touched = false;
    window.addEventListener("click", () => { touched = true; }, true);
    Object.defineProperty(DeviceOrientationEvent, "requestPermission", { configurable: true, value: () => touched ? Promise.resolve("granted") : Promise.reject(new Error("falta un toque")) });
  });
  await openMenu(page);
  await button(page, /^Ajustes/).click();
  await page.getByRole("tab", { name: "Controles" }).click();
  const toggle = page.getByRole("switch", { name: /giroscopio/i });
  await toggle.click();
  await expect(toggle).toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem("raton-bombero:gyro:v1"))).toBe("1");
  // Al recargar sigue puesto.
  await page.reload();
  await button(page, /^Iniciar turno/).click();
  await enterMode(page, /^Forestal/);
  await expect.poll(() => run((e) => e.helpers.length)).toBeGreaterThan(1);
  await run((e) => { e.changePlace("trail"); const s = e.camp.spots.find((o) => o.kind === "clouds")!; e.player.x = s.x - 0.45; e.player.z = s.z + 1; });
  const still = await run((e) => e.player.x);
  await turn(90, 60);
  expect(await run((e) => e.player.x)).toBeCloseTo(still, 1);
  await run((e) => e.camp.start(e.camp.spots.find((o) => o.kind === "clouds")!));
  await expect.poll(() => run((e) => e.camp.firstPerson), { timeout: 40_000 }).toBe(true);
  const before = await run((e) => e.camp.act!.yaw);
  await turn(60, 30);
  // Treinta grados a la derecha con el teléfono, treinta en la mirada.
  await expect.poll(() => run((e) => e.camp.act!.yaw)).toBeGreaterThan(before + 0.45);
  expect(await run((e) => e.camp.act!.yaw)).toBeLessThan(before + 0.6);
});

test("cada minijuego lleva su control: se elige en Controles, se recuerda y manda en la partida", async ({ page }) => {
  type Inner = { raiseArcade(id: string): void; arcade: { x: number; yaw: number; update(dt: number): void } | null; helpers: unknown[] };
  const run = <T,>(fn: (e: Inner) => T) => page.evaluate(`(${fn.toString()})(window.__engine)`) as Promise<T>;
  const pose = (alpha: number, beta: number, gamma: number) => page.evaluate(([a, b, c]) => {
    for (let i = 0; i < 4; i++) window.dispatchEvent(new DeviceOrientationEvent("deviceorientation", { alpha: a, beta: b, gamma: c }));
  }, [alpha, beta, gamma]);
  await page.addInitScript(() => Object.defineProperty(DeviceOrientationEvent, "requestPermission", { configurable: true, value: () => Promise.resolve("granted") }));
  await openMenu(page);
  await button(page, /^Ajustes/).click();
  await page.getByRole("tab", { name: "Controles" }).click();
  await button(page, /^Control de cada minijuego/).click();
  const sheet = page.getByRole("dialog", { name: "Control de cada minijuego" });
  await sheet.getByRole("button", { name: "Foto de aves: Giroscopio" }).click();
  await expect(sheet.getByRole("button", { name: "Foto de aves: Giroscopio" })).toHaveAttribute("aria-pressed", "true");
  await expect(sheet.getByRole("button", { name: "Hormigas: Giroscopio" })).toHaveAttribute("aria-pressed", "false");
  await sheet.getByRole("tab", { name: "Mover" }).click();
  await sheet.getByRole("button", { name: "Lluvia de uvas: Inclinar" }).click();
  await expect(sheet.getByRole("button", { name: "Lluvia de uvas: Inclinar" })).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await button(page, /^Iniciar turno/).click();
  await enterMode(page, /^Forestal/);
  await expect.poll(() => run((e) => e.helpers.length)).toBeGreaterThan(1);

  await run((e) => e.raiseArcade("grapes"));
  await expect(page.locator(".act-layer")).toContainText("Inclina el teléfono");
  const at = await run((e) => e.arcade!.x);
  await pose(0, 45, 25);
  await expect.poll(() => run((e) => e.arcade!.x)).toBeGreaterThan(at + 0.5);

  // El giroscopio general está apagado: solo mira donde se pidió.
  for (const [id, moves] of [["photo", true], ["ants", false]] as const) {
    await page.evaluate((name) => (window as unknown as { __engine: Inner }).__engine.raiseArcade(name), id);
    await pose(90, 60, 0);
    const before = await run((e) => e.arcade!.yaw);
    for (let a = 90; a >= 70; a -= 4) await pose(a, 60, 0);
    if (moves) await expect.poll(async () => Math.abs(await run((e) => e.arcade!.yaw) - before)).toBeGreaterThan(0.1);
    else { await page.waitForTimeout(700); expect(await run((e) => e.arcade!.yaw)).toBeCloseTo(before, 3); }
  }
});
