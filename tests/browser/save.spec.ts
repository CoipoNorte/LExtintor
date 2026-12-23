import { button, continueRun, expect, openMenu, pause, pauseButton, reloadAndContinue, saveAndExit, savedRun, seedSave, startRun, test } from "./helpers";

test("apaga un foco, guarda y recupera la misma partida al recargar", { tag: "@clave" }, async ({ page }) => {
  await startRun(page);
  expect((await savedRun(page))!.fires).toHaveLength(3);
  // Todos los focos de clase A: el ABC inicial siempre puede apagarlos.
  await page.evaluate(() => window.__engine.fires.forEach((f) => { f.fireType = "A"; }));
  await page.keyboard.down("Space");
  await expect.poll(async () => (await savedRun(page))!.score, { timeout: 60000 }).toBeGreaterThan(0);
  await page.keyboard.up("Space");
  await saveAndExit(page);
  const before = (await savedRun(page))!;
  expect(before.extinguished).toBeGreaterThan(0);

  await page.reload();
  await expect(button(page, "Continuar turno")).toBeEnabled();
  expect(await savedRun(page)).toEqual(before);
  await continueRun(page);
  await expect(pauseButton(page)).toBeVisible();
  await pause(page);
  const after = (await savedRun(page))!;
  expect(after.runId).toBe(before.runId);
  expect(after.seed).toBe(before.seed);
  expect(after.score).toBe(before.score);
  expect(after.extinguished).toBe(before.extinguished);
  expect(after.player.x).toBeCloseTo(before.player.x, 1);
  expect(after.player.z).toBeCloseTo(before.player.z, 1);
});

test("un turno nuevo pide confirmación antes de reemplazar el guardado", async ({ page }) => {
  await startRun(page);
  const before = (await savedRun(page))!;
  await saveAndExit(page);
  const askNew = async () => {
    await button(page, "Continuar turno").click();
    await button(page, /^Turno nuevo/).click();
  };
  await askNew();
  await button(page, "Conservar turno").click();
  expect((await savedRun(page))!.runId).toBe(before.runId);
  await askNew();
  await button(page, "Sí, nuevo turno").click();
  await button(page, "Saltar").click();
  await expect.poll(async () => (await savedRun(page))?.runId).not.toBe(before.runId);
});

test("un piso superado se recupera sin duplicar el bonus y permite subir", async ({ page }) => {
  await startRun(page);
  await saveAndExit(page);
  const base = (await savedRun(page))!;
  await seedSave(page, {
    ...base, phase: "floorclear", fires: [], cleared: true, score: 710, extinguished: 3,
    floorClear: { floor: 1, nextFloor: 2, score: 710, bonus: 284, time: 35, extinguished: 3 },
  });
  await reloadAndContinue(page);
  await expect(page.getByText("Planta 01 despejada")).toBeVisible();
  await button(page, "Subir al piso 02").click();
  await expect.poll(async () => (await savedRun(page))?.floor).toBe(2);
  expect((await savedRun(page))!.score).toBe(710);
});

test("al perder se borra la partida, se guarda el récord y se puede empezar otra", async ({ page }) => {
  await startRun(page);
  await saveAndExit(page);
  await seedSave(page, { ...(await savedRun(page))!, score: 450 });
  await reloadAndContinue(page);
  await expect(pauseButton(page)).toBeVisible();
  // Regla de derrota: 12 focos activos a la vez.
  await page.evaluate(() => {
    const e = window.__engine;
    for (const spawn of e.level.spawns) if (e.fires.length < 12) e.addFire(spawn, 1);
  });
  await expect(page.getByRole("dialog", { name: "Fin del turno" })).toBeVisible();
  await expect.poll(() => savedRun(page)).toBeNull();
  const scores = await page.evaluate(() => JSON.parse(localStorage.getItem("raton-bombero:scores:v1")!));
  expect(scores[0]).toMatchObject({ score: 450, floor: 1 });
  await button(page, /^Jugar otro turno/).click();
  await button(page, "Saltar").click();
  await expect.poll(async () => (await savedRun(page))?.score).toBe(0);
});

test("sin almacenamiento avisa con claridad y deja jugar igual", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "indexedDB", { configurable: true, get: () => undefined }));
  await openMenu(page);
  await expect(page.getByTestId("save-status")).toHaveAttribute("data-status", "error");
  await button(page, "Iniciar turno").click();
  await button(page, /^Turno normal/).click();
  await button(page, "Saltar").click();
  await expect(button(page, /Guardado no disponible/)).toBeVisible();
  await pause(page);
  await button(page, "Reintentar guardado").click();
  await expect(page.getByTestId("save-status")).toHaveAttribute("data-status", "error");
  await button(page, "Salir sin guardar los últimos cambios").click();
  await expect(button(page, "Iniciar turno")).toBeVisible();
});
