import type { Page } from "@playwright/test";
import { button, expect, openMenu, savedRun, standByScaredRabbit, startRun, test } from "./helpers";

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

test("joystick y rociado responden a dedos distintos sin interferirse", async ({ page }) => {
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
