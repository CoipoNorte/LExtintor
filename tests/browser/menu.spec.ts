import type { Page } from "@playwright/test";
import { button, expect, openMenu, pause, pauseButton, savedRun, startRun, test, enterMode, enterZone } from "./helpers";

/** Ajustes → Controles, desde la portada o la pausa. */
async function openControls(page: Page) {
  await button(page, "Ajustes").click();
  await page.getByRole("tab", { name: "Controles" }).click();
}

test("reasignar una tecla funciona al momento y se conserva", async ({ page }) => {
  await startRun(page);
  await pause(page);
  await openControls(page);
  const dialog = page.getByRole("dialog", { name: "Ajustes" });
  await dialog.getByRole("button", { name: "Espacio" }).click();
  await page.keyboard.press("KeyK");
  await page.getByRole("dialog", { name: "Ajustes" }).getByRole("button", { name: "Cerrar" }).click();
  await button(page, /^Seguir jugando/).click();
  await page.evaluate(() => {
    const e = window.__engine;
    // Sin focos cerca, nada impide rociar (el calor bloquea el extintor).
    e.fires.forEach((f) => { f.age = -1000; });
  });
  const spraying = () => page.evaluate(() => window.__engine.spraying);
  await page.keyboard.down("Space");
  await page.waitForTimeout(400);
  expect(await spraying()).toBe(false);
  await page.keyboard.up("Space");
  await page.keyboard.down("KeyK");
  await expect.poll(spraying).toBe(true);
  await page.keyboard.up("KeyK");
  await expect.poll(spraying).toBe(false);
  await page.reload();
  await openControls(page);
  await expect(dialog.getByRole("button", { name: "K", exact: true })).toBeVisible();
});

test("la música suena, se apaga por separado y recuerda su volumen", async ({ page }) => {
  // Escucha la salida final de audio sin tocar el código del juego.
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect as (...args: unknown[]) => unknown;
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      if (args[0] === this.context.destination) {
        const analyser = this.context.createAnalyser();
        connect.call(this, analyser);
        (window as unknown as { __salida: AnalyserNode }).__salida = analyser;
      }
      return connect.apply(this, args);
    } as typeof AudioNode.prototype.connect;
  });
  await openMenu(page);
  await button(page, "Ajustes").click();
  const music = page.getByRole("switch", { name: "Música" });
  const volume = page.getByRole("slider", { name: "Volumen" });
  const peak = () => page.evaluate(async () => {
    const analyser = (window as unknown as { __salida: AnalyserNode }).__salida;
    const data = new Float32Array(analyser.fftSize);
    let max = 0;
    for (let i = 0; i < 20; i++) {
      await new Promise((resolve) => setTimeout(resolve, 40));
      analyser.getFloatTimeDomainData(data);
      for (const v of data) max = Math.max(max, Math.abs(v));
    }
    return max;
  });
  // Queda la brisa del lugar, que es ambiente y no música: apenas un susurro.
  await music.click(); // apagar: también inicia el audio, que exige un gesto
  await expect(music).toHaveAttribute("aria-pressed", "false");
  await expect.poll(peak).toBeLessThan(0.008);
  await music.click();
  await expect.poll(peak).toBeGreaterThan(0.015);
  await volume.fill("25");
  await music.click();
  await page.reload();
  await button(page, "Ajustes").click();
  await expect(music).toHaveAttribute("aria-pressed", "false");
  await expect(volume).toHaveValue("25");
});

test("el color de Momo se conserva al recargar", async ({ page }) => {
  await openMenu(page);
  await button(page, /^Personaje/).click();
  await button(page, "Ver sus trajes").click();
  await page.getByTestId("skin-cocoa").click();
  await page.reload();
  await button(page, /^Personaje/).click();
  await page.getByRole("tab", { name: "Traje" }).click();
  await expect(page.getByTestId("skin-cocoa")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("skin-cream")).toHaveAttribute("aria-pressed", "false");
});

test("con el modo debug, Salir pasa a ser Debug y enseña modelos y pistas", async ({ page }) => {
  await openMenu(page);
  await expect(button(page, "Salir")).toBeVisible();
  await button(page, "Ajustes").click();
  await page.getByRole("tab", { name: "Más" }).click();
  await page.getByRole("switch", { name: /debug/i }).click();
  await page.getByRole("button", { name: "Cerrar" }).last().click();
  await button(page, "Debug").click();
  for (const name of ["NPC", "Animales", "Muebles", "Edificios", "Escenas", "Jugables"]) {
    await page.getByRole("group", { name: "Clases" }).getByRole("button", { name, exact: true }).click();
    await expect(page.locator(".cast-info > b")).not.toHaveText("Nada por aquí");
  }
  await page.getByRole("tab", { name: "Pistas" }).click();
  await expect(page.locator(".tracks button").first()).toBeVisible();
});

test("cinco toques en Cómo jugar descubren el borrado, y solo BORRAR empieza de cero", async ({ page }) => {
  await startRun(page);
  await page.evaluate(() => localStorage.setItem("raton-bombero:heroes:v1", '["fox"]'));
  await page.reload();
  await expect(button(page, /^Arcade Continuar/)).toBeEnabled();
  await button(page, "Cómo jugar").click();
  const title = page.getByRole("heading", { name: "Cómo jugar" });
  const erase = button(page, "Borrar datos y empezar de cero");
  await title.click({ clickCount: 4 });
  await expect(erase).toHaveCount(0);
  await title.click();
  await erase.click();
  await button(page, "Cancelar").click();
  expect(await savedRun(page)).not.toBeNull();
  await erase.click();
  await button(page, "BORRAR").click();
  // De cero de verdad: vuelve a ser la primera visita.
  await expect(button(page, /^Empezar Primero, el tutorial/)).toBeEnabled();
  expect(await savedRun(page)).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem("raton-bombero:heroes:v1"))).toBeNull();
});

test("el mapa pausa la partida y se cierra con Tab", { tag: "@clave" }, async ({ page }) => {
  await startRun(page);
  await expect(button(page, "Abrir mochila")).toHaveCount(0);
  await button(page, "Abrir mapa").click();
  await expect(page.getByRole("dialog", { name: "Mapa del piso" })).toBeVisible();
  const elapsed = (await savedRun(page))!.elapsed;
  await page.waitForTimeout(600);
  expect((await savedRun(page))!.elapsed).toBe(elapsed);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("dialog", { name: "Mapa del piso" })).toHaveCount(0);
  await expect(pauseButton(page)).toBeVisible();
});

for (const mode of ["Forestal", "tutorial"]) {
  test(`el modo ${mode} arranca sin crear una partida guardada`, async ({ page }) => {
    await openMenu(page);
    if (mode === "Forestal") await enterZone(page, /^Forestal/);
    else { await button(page, /^Arcade/).click(); await enterMode(page, /^Repasar el tutorial/); }
    await expect(pauseButton(page)).toBeVisible();
    await page.waitForTimeout(2500); // el autoguardado es cada 2 s
    expect(await savedRun(page)).toBeNull();
  });
}

test.describe("con dibujo real", () => {
  test.use({ dibujar: true, viewport: { width: 960, height: 540 } });

  test("el escenario 3D y las fotos de Momo se dibujan de verdad", async ({ page }) => {
    await openMenu(page);
    await button(page, /^Personaje/).click();
    await page.getByRole("tab", { name: "Traje" }).click();
    const photos = page.getByRole("group", { name: "Trajes" }).locator("img");
    await expect(photos).toHaveCount(6, { timeout: 40000 });
    const sources = await photos.evaluateAll((all) => all.map((img) => (img as HTMLImageElement).src));
    expect(new Set(sources).size, "una foto distinta por traje").toBe(6);
    await button(page, "Cerrar").click();
    // Se lee en el mismo fotograma en que se dibuja: después el lienzo se vacía.
    const colors = await page.evaluate(() => new Promise<number>((resolve) => {
      const wait = () => requestAnimationFrame(() => {
        const canvas = document.querySelector("main canvas") as HTMLCanvasElement;
        const copy = document.createElement("canvas");
        copy.width = 64;
        copy.height = 36;
        const g = copy.getContext("2d")!;
        g.drawImage(canvas, 0, 0, 64, 36);
        const data = g.getImageData(0, 0, 64, 36).data;
        const seen = new Set<number>();
        for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 200) seen.add((data[i] >> 4 << 8) | (data[i + 1] >> 4 << 4) | (data[i + 2] >> 4));
        if (seen.size > 20 || ++tries > 60) resolve(seen.size);
        else wait();
      });
      let tries = 0;
      wait();
    }));
    expect(colors, "colores distintos en el escenario").toBeGreaterThan(20);
  });
});

test("Ajustes se reparte en cuatro apartados y cada cosa está en el suyo", async ({ page }) => {
  await openMenu(page);
  await button(page, "Ajustes").click();
  const box = page.getByRole("dialog", { name: "Ajustes" });
  await expect(box.getByRole("tab")).toHaveText(["Sonido", "Pantalla", "Controles", "Más"]);
  const open = (name: string) => box.getByRole("tab", { name, exact: true }).click();
  await expect(box.getByRole("switch", { name: "Música" })).toBeVisible();
  await open("Pantalla");
  await box.getByRole("button", { name: /^30 fps/ }).click();
  await open("Más");
  await expect(box.getByRole("switch", { name: /Modo debug/ })).toBeVisible();
  // Restaurar los controles no toca lo que se ajusta en otro apartado.
  await open("Controles");
  await box.getByRole("button", { name: "Restaurar valores" }).first().click();
  await open("Pantalla");
  await expect(box.getByRole("button", { name: /^30 fps/ })).toHaveAttribute("aria-pressed", "true");
  await open("Controles");
  await expect(box.getByRole("slider", { name: "Tamaño barra" })).toBeVisible();
  await box.getByRole("button", { name: /^Mover botones y mapa/ }).click();
  await expect(page.getByRole("dialog", { name: "Mover botones y mapa" })).toBeVisible();
  // Queda por delante: se puede tocar.
  await page.getByRole("dialog", { name: "Mover botones y mapa" }).getByRole("button", { name: "Horizontal" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Mover botones y mapa" })).toHaveCount(0);
  await expect(box).toBeVisible();
  await open("Pantalla");
  await expect(box.getByRole("radiogroup", { name: "Vista" }).getByRole("radio")).toHaveCount(6);
});
