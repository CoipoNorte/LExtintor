import type { Page } from "@playwright/test";
import { button, expect, openMenu, pause, test } from "./helpers";

type Inner = { tutorial: boolean; tutorialPhase: string; tutorialDone: boolean };
const inTutorial = (page: Page) => page.evaluate(() => (window.__engine as unknown as Inner).tutorial);
const levels = (page: Page) => page.getByRole("dialog", { name: "Elegir nivel" });

async function startTutorial(page: Page) {
  await openMenu(page);
  await button(page, /^(Iniciar|Continuar) turno/).click();
  await button(page, /^Tipos de Extintores/).click();
  await expect(page.getByRole("button", { name: "Pausa", exact: true })).toBeVisible();
}

/** Deja a Momo ante la puerta de ratón, con las cinco clases terminadas. */
async function goToDoor(page: Page) {
  await page.evaluate(() => {
    const e = window.__engine as typeof window.__engine & Inner;
    e.tutorialPhase = "done";
    e.tutorialDone = true;
    e.cleared = true;
    e.player.x = e.level.stairs.x;
    e.player.z = e.level.stairs.z + 0.9;
  });
  await expect.poll(() => page.evaluate(() => window.__engine.promptKind)).toBe("stairs");
}

async function expectLevelsMenu(page: Page) {
  await expect(levels(page)).toBeVisible();
  await page.waitForTimeout(500);
  await expect(levels(page)).toBeVisible();
  expect(await inTutorial(page)).toBe(false);
}

test("salir por la puerta con el teclado abre el menú de niveles", async ({ page }) => {
  await startTutorial(page);
  await goToDoor(page);
  await page.keyboard.press("KeyE", { delay: 200 });
  await expectLevelsMenu(page);
});

test("desde la pausa, reiniciar repite el tutorial y salir vuelve a niveles", async ({ page }) => {
  await startTutorial(page);
  await pause(page);
  await button(page, "Reiniciar tutorial").click();
  await expect(page.getByRole("button", { name: "Pausa", exact: true })).toBeVisible();
  expect(await inTutorial(page)).toBe(true);
  await pause(page);
  await button(page, /^Salir al menú de niveles/).click();
  await expectLevelsMenu(page);
});

test.describe("táctil", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 664 } });

  test("soltar el dedo sobre el menú recién abierto no vuelve a entrar en el tutorial", async ({ page }) => {
    await openMenu(page);
    await button(page, /^(Iniciar|Continuar) turno/).click();
    const target = (await button(page, /^Tipos de Extintores/).boundingBox())!;
    const finger = { x: target.x + target.width - 40, y: target.y + target.height / 2 };
    await button(page, /^Tipos de Extintores/).click();
    await expect(page.getByRole("button", { name: "Pausa", exact: true })).toBeVisible();
    await goToDoor(page);
    // Pone el botón de acción justo donde aparecerá «Tipos de Extintores».
    await page.getByTestId("rescue").evaluate((el, p) => {
      Object.assign(el.style, { position: "fixed", left: "0", top: "0" });
      const r = el.getBoundingClientRect();
      Object.assign(el.style, { left: `${p.x - r.x - r.width / 2}px`, top: `${p.y - r.y - r.height / 2}px` });
    }, finger);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [finger] });
    await expect(levels(page)).toBeVisible();
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expectLevelsMenu(page);
    // El siguiente toque sí funciona.
    await button(page, /^Tipos de Extintores/).tap();
    await expect.poll(() => inTutorial(page)).toBe(true);
  });
});
