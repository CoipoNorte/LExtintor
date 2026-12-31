import type { Page } from "@playwright/test";
import { button, enterMode, expect, openMenu, pause, test } from "./helpers";

type Inner = { tutorial: boolean; tutorialPhase: string; tutorialDone: boolean };
const inTutorial = (page: Page) => page.evaluate(() => (window.__engine as unknown as Inner).tutorial);
const levels = (page: Page) => page.getByRole("dialog", { name: "Elegir lugar" });

async function startTutorial(page: Page) {
  await openMenu(page);
  await button(page, /^Arcade/).click();
  await enterMode(page, /^Repasar el tutorial/);
  await expect(page.getByRole("button", { name: "Pausa", exact: true })).toBeVisible();
}

/** Deja a Momo ante la puerta de Momo, con las cinco clases terminadas. */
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
  // La primera vez, tras el tutorial empieza la historia: aquí ya se vio.
  await page.addInitScript(() => localStorage.setItem("patitas-historia:v1", "libre"));
  await startTutorial(page);
  await goToDoor(page);
  await page.keyboard.press("KeyE", { delay: 200 });
  await expect(page.getByRole("dialog", { name: "Personaje nuevo" })).toContainText("Profesor Mara");
  await expectLevelsMenu(page);
  await button(page, "Cerrar").click();
  await button(page, /^Personaje/).click();
  await button(page, "Siguiente").click();
  await button(page, "Elegir a Profesor Mara").click();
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
    await button(page, /^Arcade/).click();
    const target = (await button(page, /^Repasar el tutorial/).boundingBox())!;
    const finger = { x: target.x + 50, y: target.y + target.height / 2 };
    await enterMode(page, /^Repasar el tutorial/);
    await expect(page.getByRole("button", { name: "Pausa", exact: true })).toBeVisible();
    await goToDoor(page);
    await page.waitForTimeout(500); // fin de la animación de entrada del botón
    // Pone el botón de acción justo donde aparecerá «Aprender».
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
    await button(page, "Cerrar").tap();
    await button(page, /^Arcade/).tap();
    await button(page, /^Repasar el tutorial/).tap();
    await expect.poll(() => inTutorial(page)).toBe(true);
  });
});

type Lab = { lab: { open: boolean; cageState: string; buttonAt(room: number): { x: number; z: number } }; dialogueOptionsAge: number };
const at = (page: Page, x: number, z: number) => page.evaluate(([px, pz]) => { Object.assign(window.__engine.player, { x: px, z: pz }); }, [x, z]);
const cage = (page: Page) => page.evaluate(() => (window.__engine as unknown as Lab).lab.cageState);

test("frente a la salida hay un laboratorio secreto con un Momo en blanco y negro", { tag: "@clave" }, async ({ page }) => {
  await startTutorial(page);
  await goToDoor(page);
  const { x, z } = await page.evaluate(() => window.__engine.level.stairs);
  await at(page, x, 2.4);
  await expect(page.getByText("parece que hay algo de este lado")).toBeVisible();
  await expect(page.getByText("Empujar la pared")).toBeVisible();
  await page.keyboard.press("KeyE", { delay: 200 });
  await expect.poll(() => page.evaluate(() => (window.__engine as unknown as Lab).lab.open)).toBe(true);
  // Se entra andando de verdad: hacia el sur.
  await page.waitForTimeout(1200);
  await page.keyboard.down("KeyS");
  await page.keyboard.down("KeyA");
  await expect.poll(() => page.evaluate(() => window.__engine.player.z)).toBeGreaterThan(4.2);
  await page.keyboard.up("KeyS");
  await page.keyboard.up("KeyA");
  const spot = await page.evaluate(() => (window.__engine as unknown as Lab).lab.buttonAt(4));
  await at(page, spot.x, spot.z + 0.4);
  await expect(page.getByText("Imprimir de todo")).toBeVisible();
  const jail = await page.evaluate(() => (window.__engine as unknown as Lab).lab.buttonAt(0));
  await at(page, jail.x + 1.6, jail.z);
  await expect(page.getByText("Mirar en la jaula")).toBeVisible();
  await page.keyboard.press("KeyE", { delay: 200 });
  const free = button(page, "Abrir la jaula");
  await expect(async () => {
    if (!await free.isVisible()) await page.keyboard.press("KeyE", { delay: 80 });
    await expect(free).toBeVisible({ timeout: 700 });
  }).toPass();
  await page.waitForTimeout(400);
  await free.click();
  await expect.poll(() => cage(page)).toBe("gone");
  // A media partida el premio no interrumpe: sale al hacer una pausa.
  await pause(page);
  await expect(page.getByRole("dialog", { name: "Traje nuevo" })).toContainText("Blanco y negro");
  expect(await page.evaluate(() => localStorage.getItem("raton-bombero:heroes:v1"))).toContain("mono");
  await button(page, "Más tarde").click();
  await button(page, /^Seguir/).click();
  // Y se vuelve a salir por la puerta de siempre.
  await at(page, x, z + 0.9);
  await expect.poll(() => page.evaluate(() => window.__engine.promptKind)).toBe("stairs");
});
