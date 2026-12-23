import type { Page } from "@playwright/test";
import { button, enterMode, expect, openMenu, pause, test } from "./helpers";

type Inner = { tutorial: boolean; tutorialPhase: string; tutorialDone: boolean };
const inTutorial = (page: Page) => page.evaluate(() => (window.__engine as unknown as Inner).tutorial);
const levels = (page: Page) => page.getByRole("dialog", { name: "Elegir nivel" });

async function startTutorial(page: Page) {
  await openMenu(page);
  await button(page, /^(Iniciar|Continuar) turno/).click();
  await enterMode(page, /^Tipos de Extintores/);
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
  // La primera vez se celebra el personaje nuevo antes de volver a niveles.
  const later = button(page, "Más tarde");
  await expect(levels(page).or(later)).toBeVisible();
  if (await later.isVisible()) await later.click();
  await expect(levels(page)).toBeVisible();
  await page.waitForTimeout(500);
  await expect(levels(page)).toBeVisible();
  expect(await inTutorial(page)).toBe(false);
}

test("salir por la puerta con el teclado abre el menú de niveles", { tag: "@clave" }, async ({ page }) => {
  await startTutorial(page);
  await goToDoor(page);
  await page.keyboard.press("KeyE", { delay: 200 });
  await expect(page.getByRole("dialog", { name: "Personaje nuevo" })).toContainText("Conejo Científico");
  await expectLevelsMenu(page);
  await button(page, "Cerrar").click();
  await button(page, /^Personaje/).click();
  await button(page, "Siguiente").click();
  await button(page, "Elegir a Conejo Científico").click();
  await expect(page.getByTestId("skin-scientist")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("tab", { name: "Personaje" }).click();
  await button(page, "Siguiente").click();
  await page.getByRole("tab", { name: "Traje" }).click();
  await page.getByTestId("skin-fox").click();
  await expect(page.getByTestId("skin-fox")).toHaveAttribute("aria-pressed", "false");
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

  test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem("raton-bombero:heroes:v1", JSON.stringify(["scientist"]))));

  test("soltar el dedo sobre el menú recién abierto no vuelve a entrar en el tutorial", async ({ page }) => {
    await openMenu(page);
    await button(page, /^(Iniciar|Continuar) turno/).click();
    const target = (await button(page, /^Tipos de Extintores/).boundingBox())!;
    const finger = { x: target.x + 50, y: target.y + target.height / 2 };
    await enterMode(page, /^Tipos de Extintores/);
    await expect(page.getByRole("button", { name: "Pausa", exact: true })).toBeVisible();
    await goToDoor(page);
    await page.waitForTimeout(500); // fin de la animación de entrada del botón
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
