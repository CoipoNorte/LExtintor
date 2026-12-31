import type { Page } from "@playwright/test";
import { button, enterZone, expect, openMenu, startRun, test } from "./helpers";

type P = { x: number; z: number };
type Spot = P & { kind: string; item: { z: number } };
type Inner = {
  player: P; fires: unknown[]; npcs: Array<P & { name: string }>; cleared: boolean; climbY: number; night: boolean; promptKind: string | null; promptLabel: string | null;
  level: { stairs: P; playerStart: P }; cheeses: Array<P>; floor: number; scenarioDialogue: { revealed: number; text: string } | null;
  camp: { active: boolean; spots: Spot[]; lift: number; result: { tone: string } | null; roasting: { boomed: boolean }; fishing: { cast: string }; archery: { aim: P & { y: number }; sway: P & { y: number }; score: number; arrowsLeft: number; flight: object | null; draw: number } } | null;
  fox: { ally: { mode: string } } | null; exitLocal(x: number, z: number): object; debugJumpToFloor(floor: number): boolean; actionCooldown: number;
};
const engine = <T,>(page: Page, run: (e: Inner) => T) => page.evaluate(`(${run.toString()})(window.__engine)`) as Promise<T>;

async function camp(page: Page) {
  await openMenu(page);
  await enterZone(page, /^Forestal/);
  await expect.poll(() => engine(page, (e) => !!e.camp && !!e.fox)).toBe(true);
}
/** Lleva al jugador al sitio y espera a que el botón ofrezca hacerlo. */
async function goTo(page: Page, kind: string) {
  await page.evaluate((k) => {
    const e = window.__engine as unknown as Inner;
    e.npcs = e.npcs.filter((n) => n.name === "Nickolai");
    e.npcs[0].x = 0; e.npcs[0].z = 0;
    const s = e.camp!.spots.find((spot) => spot.kind === k)!;
    e.player.x = s.x; e.player.z = s.z + 0.8;
  }, kind);
  await expect.poll(() => engine(page, (e) => e.promptKind)).toBe("camp");
}
const pad = (page: Page) => page.getByTestId("activity-pad");

test("las golosinas de cada piso salen separadas y en salas distintas", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("raton-bombero:debug:v1", "1"));
  await startRun(page);
  for (const floor of [1, 4, 9, 20, 41, 60]) {
    const gap = await page.evaluate((n) => {
      const e = window.__engine as unknown as Inner;
      e.debugJumpToFloor(n);
      const c = e.cheeses;
      return Math.min(...c.flatMap((a, i) => c.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.z - b.z))));
    }, floor);
    expect(gap).toBeGreaterThan(3.5);
  }
});

test("la escalera se sube andando y solo arriba se puede salir", async ({ page }) => {
  await startRun(page);
  await engine(page, (e) => { e.fires.length = 0; e.npcs.length = 0; e.cleared = true; e.player.x = e.level.stairs.x + 1.9; e.player.z = e.level.stairs.z + 0.3; });
  await page.waitForTimeout(300);
  expect(await engine(page, (e) => e.promptKind)).not.toBe("stairs");
  // En pantalla, -x es arriba a la izquierda.
  await page.keyboard.down("KeyW");
  await page.keyboard.down("KeyA");
  await expect.poll(() => engine(page, (e) => e.promptKind)).toBe("stairs");
  await page.keyboard.up("KeyW");
  await page.keyboard.up("KeyA");
  expect(await engine(page, (e) => e.climbY)).toBeGreaterThan(1.7);
});

test("se asa en la fogata: hay que soltar con el ¡bum! del humo", async ({ page }) => {
  await camp(page);
  await goTo(page, "fire");
  expect(await engine(page, (e) => e.promptLabel)).toBe("Encender fogata");
  await page.keyboard.press("KeyE", { delay: 80 });
  await expect.poll(() => engine(page, (e) => e.promptLabel)).toBe("Fogata");
  await expect.poll(() => engine(page, (e) => e.actionCooldown)).toBe(0);
  await page.keyboard.press("KeyE", { delay: 80 });
  // Encendida ofrece dos cosas: se pregunta.
  await expect(page.locator(".talk-layer").getByRole("button", { name: "Apagar con agua" })).toBeVisible();
  await page.locator(".talk-layer").getByRole("button", { name: "Asar queso" }).click();
  await expect(pad(page)).toBeVisible();
  await page.keyboard.down("KeyE");
  // Se suelta en el mismo fotograma del aviso: desde fuera, un equipo lento llega tarde.
  await page.waitForFunction(() => {
    if (!(window.__engine as unknown as Inner).camp!.roasting.boomed) return false;
    window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyE", key: "e" }));
    return true;
  });
  await page.keyboard.up("KeyE");
  await expect.poll(() => engine(page, (e) => e.camp!.result?.tone)).toBe("good");
  await button(page, "Dejarlo").click();
  await expect(pad(page)).toHaveCount(0);
});

test("se pesca al tocar justo cuando chapotea; antes, se escapa", async ({ page }) => {
  await camp(page);
  await goTo(page, "fishing");
  await page.keyboard.press("KeyE", { delay: 80 });
  await page.waitForFunction(() => (window.__engine as unknown as Inner).camp!.fishing.cast === "wait", undefined, { polling: 20 });
  await pad(page).click({ position: { x: 200, y: 250 } });
  await expect.poll(() => engine(page, (e) => e.camp!.result?.tone)).toBe("soft");
  // La picada dura menos de un segundo: se tira en el mismo fotograma, que desde fuera un equipo lento llega tarde.
  await page.waitForFunction(() => {
    if ((window.__engine as unknown as Inner).camp!.fishing.cast !== "bite") return false;
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyE", key: "e" }));
    return true;
  });
  await page.waitForTimeout(60);
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyE", key: "e" })));
  // Las piezas grandes piden varios tirones.
  while (await engine(page, (e) => e.camp!.fishing.cast) === "reel") await page.keyboard.press("KeyE", { delay: 20 });
  await expect(page.getByRole("status")).toContainText("¡Pescaste ");
});

test("tras cinco flechas la ronda termina y se vuelve al campamento", async ({ page }) => {
  await camp(page);
  await goTo(page, "archery");
  await page.keyboard.press("KeyE", { delay: 80 });
  await expect(pad(page)).toBeVisible();
  for (let i = 0; i < 5; i++) {
    await page.waitForFunction((left) => { const c = (window.__engine as unknown as Inner).camp!.archery; return c.arrowsLeft === left && !c.flight; }, 5 - i);
    await page.keyboard.down("Space");
    await expect.poll(() => engine(page, (e) => e.camp!.archery.draw)).toBeGreaterThan(0.9);
    await engine(page, (e) => { const c = e.camp!.archery; c.aim.x = -c.sway.x; c.aim.y = -c.sway.y; });
    await page.keyboard.up("Space");
  }
  await expect(page.getByRole("status")).toContainText(/\d+ puntos\./);
  expect(await engine(page, (e) => e.camp!.archery.score)).toBeGreaterThan(30);
  await expect(async () => {
    await page.keyboard.press("Space", { delay: 60 });
    await expect(pad(page)).toHaveCount(0, { timeout: 500 });
  }).toPass();
});

test("se sube al mirador, se mira con binoculares y se baja al suelo", async ({ page }) => {
  await camp(page);
  await goTo(page, "tower");
  await page.keyboard.press("KeyE", { delay: 80 });
  const talk = page.locator(".talk-layer");
  await expect(talk).toContainText("Guardabosques");
  expect(await engine(page, (e) => e.camp!.lift)).toBeGreaterThan(2);
  const answer = async (name: string) => {
    await expect(async () => {
      if (!await talk.getByRole("button", { name }).isVisible()) await page.keyboard.press("KeyE");
      await expect(talk.getByRole("button", { name })).toBeVisible({ timeout: 400 });
    }).toPass();
    await page.waitForTimeout(300);
    await talk.getByRole("button", { name }).click();
  };
  await answer("Binoculares");
  await expect(page.locator(".act-lens:visible")).toBeVisible();
  await button(page, "Acercar").click();
  await expect(button(page, "Alejar")).toBeVisible();
  await button(page, "Soltar").click();
  await answer("Bajar");
  await expect.poll(() => engine(page, (e) => e.camp!.active)).toBe(false);
  expect(await engine(page, (e) => e.camp!.lift)).toBe(0);
});

test("la canoa lleva hasta el segundo mirador", async ({ page }) => {
  await camp(page);
  await goTo(page, "canoe");
  await expect.poll(() => engine(page, (e) => e.promptLabel)).toBe("Canoa");
  // La canoa pregunta: viajar o competir. Decir que no, no hace nada.
  const ask = page.locator(".talk-layer");
  await page.keyboard.press("KeyE", { delay: 80 });
  await expect(ask.getByRole("button", { name: "Carrera de canoas" })).toBeVisible();
  await ask.getByRole("button", { name: "Nada, gracias" }).click();
  await expect(ask).toHaveCount(0);
  await expect.poll(() => engine(page, (e) => e.actionCooldown)).toBe(0);
  await page.keyboard.press("KeyE", { delay: 80 });
  await ask.getByRole("button", { name: "Navegar a la otra orilla" }).click();
  await expect.poll(() => engine(page, (e) => e.camp!.active)).toBe(true);
  await expect.poll(() => engine(page, (e) => e.camp!.active), { timeout: 60_000 }).toBe(false);
  expect(await engine(page, (e) => e.player.z)).toBeGreaterThan(18);
});

test("acampar es acostarse en la cama de la carpa, y al despertar ha cambiado la luz", async ({ page }) => {
  await camp(page);
  for (const night of [true, false]) {
    await goTo(page, "tent");
    await page.keyboard.press("KeyE", { delay: 80 });
    await expect(async () => {
      if (!await button(page, "Sí, acampar").isVisible()) await page.keyboard.press("KeyE");
      await expect(button(page, "Sí, acampar")).toBeVisible({ timeout: 400 });
    }).toPass();
    await page.waitForTimeout(300);
    await button(page, "Sí, acampar").click();
    // Se le ve tumbado antes de que cambie la luz, y después se levanta solo.
    type Bed = { rig: { root: { rotation: { x: number }; position: { y: number } } }; office: { spot: object | null } | null; place: string; changePlace(to: string): void };
    const bed = <T,>(run: (e: Bed) => T) => page.evaluate(`(${run.toString()})(window.__engine)`) as Promise<T>;
    await expect.poll(() => bed((e) => e.place === "tent" && e.rig.root.rotation.x < -1.2 && e.rig.root.position.y > 0.5), { intervals: [100] }).toBe(true);
    await expect.poll(() => engine(page, (e) => e.night)).toBe(night);
    await expect.poll(() => bed((e) => !e.office!.spot && Math.abs(e.rig.root.rotation.x) < 0.1)).toBe(true);
    await bed((e) => e.changePlace("camp"));
  }
});

test.describe("táctil", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 664 } });

  test("el dedo que abre la charla no la salta: el texto se escribe y suena", async ({ page }) => {
    await camp(page);
    await engine(page, (e) => { const n = e.npcs.find((k) => k.name === "Conejo Bombero")!; e.npcs = [n, e.npcs.find((k) => k.name === "Nickolai")!]; e.npcs[1].x = 20; e.player.x = n.x + 0.7; e.player.z = n.z; });
    await expect.poll(() => engine(page, (e) => e.promptKind)).toBe("talk");
    const box = (await page.getByTestId("rescue").boundingBox())!;
    const finger = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [finger] });
    await expect(page.locator(".talk-layer")).toBeVisible();
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(250);
    const now = await engine(page, (e) => e.scenarioDialogue!);
    expect(now.revealed).toBeLessThan(now.text.length);
  });
});

test("sentarse se hace andando y al levantarse se queda junto al asiento", async ({ page }) => {
  await camp(page);
  await goTo(page, "sit");
  // La mesa también sirve para un pícnic: se elige en el diálogo.
  await expect.poll(() => engine(page, (e) => e.promptLabel)).toBe("Mesa de pícnic");
  await page.keyboard.press("KeyE", { delay: 80 });
  await page.locator(".talk-layer").getByRole("button", { name: "Sentarse" }).click();
  await expect.poll(() => page.evaluate(() => (window.__engine as unknown as { camp: { phase: string } }).camp.phase)).toBe("sit");
  expect(await engine(page, (e) => e.camp!.lift)).toBeGreaterThan(0.2);
  await button(page, "Levantarse").click();
  await expect.poll(() => engine(page, (e) => e.camp!.active)).toBe(false);
  const end = await page.evaluate(() => {
    const e = window.__engine as unknown as Inner & { blocked(x: number, z: number, r: number): boolean };
    const seat = e.camp!.spots.find((spot) => spot.kind === "sit")!;
    return { lift: e.camp!.lift, stuck: e.blocked(e.player.x, e.player.z, 0.3), far: Math.hypot(seat.x - e.player.x, seat.z - e.player.z) };
  });
  expect(end.lift).toBe(0);
  expect(end.stuck).toBe(false);
  expect(end.far).toBeLessThan(2);
});

test("una fogata que nadie atiende se apaga sola", async ({ page }) => {
  await camp(page);
  await goTo(page, "fire");
  await page.keyboard.press("e");
  const lit = () => page.evaluate(() => (window.__engine as unknown as { camp: { lit: Map<string, number> } }).camp.lit.size);
  await expect.poll(lit).toBe(1);
  await page.evaluate(() => {
    const { lit: fires } = (window.__engine as unknown as { camp: { lit: Map<string, number> } }).camp;
    for (const [id, left] of fires) { if (left > 60) throw new Error("arde más de un minuto"); fires.set(id, 1); }
  });
  await expect.poll(lit).toBe(0);
});

test("las ranas saltan al agua cuando alguien se acerca", async ({ page }) => {
  await camp(page);
  type Wild = { player: P; wild: { frogs: Array<P & { state: string }> } };
  await page.evaluate(() => {
    const e = window.__engine as unknown as Wild;
    const frog = e.wild.frogs[0];
    e.player.x = frog.x; e.player.z = frog.z - Math.sign(frog.z + 14) * -1;
  });
  await expect.poll(() => page.evaluate(() => (window.__engine as unknown as Wild).wild.frogs[0].state)).toBe("away");
});

test("con el arco, la izquierda mira y la derecha tensa y apunta a la vez", async ({ page }) => {
  await camp(page);
  await goTo(page, "archery");
  await page.keyboard.press("KeyE", { delay: 80 });
  await expect(pad(page)).toBeVisible();
  await page.waitForTimeout(500);
  const state = () => engine(page, (e) => ({ x: e.camp!.archery.aim.x, draw: e.camp!.archery.draw }));
  const touch = (type: string, id: number, x: number) => pad(page).evaluate((el, [type, id, x]) => {
    const box = el.getBoundingClientRect();
    (el as HTMLElement).setPointerCapture = () => {};
    el.dispatchEvent(new PointerEvent(type as string, { bubbles: true, cancelable: true, pointerId: id as number, pointerType: "touch", button: type === "pointermove" ? -1 : 0, clientX: box.left + box.width * (x as number), clientY: box.top + box.height / 2 }));
  }, [type, id, x] as const);
  const start = await state();
  await touch("pointerdown", 11, 0.2);
  await touch("pointermove", 11, 0.24);
  await expect.poll(async () => (await state()).x).toBeGreaterThan(start.x + 0.05);
  expect((await state()).draw).toBe(0);
  await touch("pointerdown", 12, 0.8);
  await expect.poll(async () => (await state()).draw).toBeGreaterThan(0.9);
  const tense = (await state()).x;
  await touch("pointermove", 11, 0.2);
  await expect.poll(async () => (await state()).x).toBeLessThan(tense - 0.05);
  const left = (await state()).x;
  await touch("pointermove", 12, 0.84);
  await expect.poll(async () => (await state()).x).toBeGreaterThan(left + 0.05);
  await touch("pointerup", 12, 0.84);
  await expect.poll(() => engine(page, (e) => e.camp!.archery.arrowsLeft)).toBe(4);
});

test("en las mesas se puede sentar o hacer un pícnic en el banco", async ({ page }) => {
  await camp(page);
  const labels = await page.evaluate(() => {
    const e = window.__engine as unknown as Inner & { camp: { near(x: number, z: number): Array<{ label: string }> } };
    const table = e.camp.spots.find((s) => s.kind === "picnic" && (s as unknown as { item: { kind: string } }).item.kind === "picnic")!;
    e.npcs.length = 0;
    e.player.x = table.x; e.player.z = table.z + 1.3;
    return e.camp.near(table.x, table.z + 1.3).map((o) => o.label);
  });
  expect(labels.slice(0, 2)).toEqual(["Sentarse", "Hacer un pícnic"]);
  await expect.poll(() => engine(page, (e) => e.promptLabel)).toBe("Mesa de pícnic");
  await page.keyboard.press("KeyE", { delay: 60 });
  await page.locator(".talk-layer").getByRole("button", { name: "Hacer un pícnic" }).click({ timeout: 15_000 });
  await page.locator(".talk-layer").getByRole("button", { name: "Un ratito a solas" }).click({ timeout: 15_000 });
  await expect(button(page, /^Probar/)).toBeVisible({ timeout: 15_000 });
  expect(await engine(page, (e) => e.camp!.lift)).toBeCloseTo(0.4);
});

test("el terrario de Anya abre los minijuegos sin salir de la casona, y el panel de pruebas cambia de traje", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("raton-bombero:debug:v1", "1"));
  await camp(page);
  await button(page, "Abrir menú debug").click();
  await button(page, "Personaje").click();
  await page.getByLabel("Elegir personaje y traje").selectOption("fox-casual");
  await button(page, "Desbloquear todo").click();
  await expect(button(page, "Todo desbloqueado")).toBeDisabled();
  await button(page, "Ir a").click();
  await page.getByRole("button", { name: "Casona", exact: true }).click();
  const place = () => page.evaluate(() => { const e = window.__engine as unknown as { place: string; heroId: string; arcade: { id: string } | null }; return [e.place, e.heroId, e.arcade?.id ?? null]; });
  await expect.poll(place).toEqual(["cabin", "fox-casual", null]);
  await page.evaluate(() => {
    const e = window.__engine as unknown as { npcs: unknown[]; player: P; level: { furniture: Array<P & { kind: string }> }; blocked(x: number, z: number, r: number): boolean };
    e.npcs.length = 0;
    const t = e.level.furniture.find((f) => f.kind === "terrarium")!;
    let best = 9;
    for (let x = -1.4; x <= 1.4; x += 0.1) for (let z = 0; z <= 1.4; z += 0.1) if (Math.hypot(x, z) < best && !e.blocked(t.x + x, t.z + z, 0.35)) { best = Math.hypot(x, z); e.player.x = t.x + x; e.player.z = t.z + z; }
  });
  await expect(async () => {
    if (await engine(page, (e) => e.promptLabel) !== "Terrario") await page.keyboard.press("KeyQ");
    expect(await engine(page, (e) => e.promptLabel)).toBe("Terrario");
  }).toPass();
  await expect.poll(() => engine(page, (e) => e.actionCooldown)).toBe(0);
  await page.keyboard.press("KeyE", { delay: 80 });
  await page.locator(".talk-layer").getByRole("button", { name: "Jugar en el terrario" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Carrera de caracoles" }).click();
  await expect.poll(place).toEqual(["cabin", "fox-casual", "snails"]);
  await button(page, "Dejarlo").click();
  await expect.poll(place).toEqual(["cabin", "fox-casual", null]);
});
