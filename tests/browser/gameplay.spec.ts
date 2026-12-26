import { button, expect, reloadAndContinue, savedRun, standByScaredRabbit, startRun, test } from "./helpers";

test("Momo se mueve con el teclado", async ({ page }) => {
  await startRun(page);
  const position = () => page.evaluate(() => ({ x: window.__engine.player.x, z: window.__engine.player.z }));
  const start = await position();
  const moved = async () => {
    const now = await position();
    return Math.hypot(now.x - start.x, now.z - start.z);
  };
  // Alguna de las cuatro direcciones puede dar contra un mueble.
  let farthest = 0;
  for (const key of ["KeyW", "KeyA", "KeyS", "KeyD"]) {
    await page.keyboard.down(key);
    await page.waitForTimeout(500);
    await page.keyboard.up(key);
    farthest = Math.max(farthest, await moved());
  }
  expect(farthest).toBeGreaterThan(0.3);
});

test("el chorro solo alcanza de cerca", { tag: "@clave" }, async ({ page }) => {
  await startRun(page);
  const reach = await page.evaluate(() => {
    const e = window.__engine;
    e.fires.splice(1);
    const fire = e.fires[0];
    fire.age = 1;
    const locks = (distance: number) => {
      for (let i = 0; i < 72; i++) {
        const angle = (i / 72) * Math.PI * 2;
        e.player.x = fire.spawn.x + Math.cos(angle) * distance;
        e.player.z = fire.spawn.z + Math.sin(angle) * distance;
        e.updateCombatForTest(0.001);
        if (e.targetInRange) return true;
      }
      return false;
    };
    return { near: locks(2.6), limit: locks(3.3), far: locks(3.6), veryFar: locks(6) };
  });
  expect(reach).toEqual({ near: true, limit: true, far: false, veryFar: false });
});

test("un conejo se calma con E, no con el chorro, y el guardado lo recuerda", async ({ page }) => {
  await startRun(page);
  const id = await standByScaredRabbit(page);
  const stateOf = async () => (await savedRun(page))!.npcs!.find((n) => n.id === id)!.state;
  await expect.poll(() => page.evaluate(() => window.__engine.promptKind)).toBe("rescue");
  await page.keyboard.down("Space");
  await page.waitForTimeout(500);
  await page.keyboard.up("Space");
  expect(await page.evaluate((n) => window.__engine.npcs.find((x) => x.id === n)!.state, id)).toBe("panic");
  // Un toque no basta: hay que mantener medio segundo.
  await page.keyboard.press("KeyE", { delay: 150 });
  await page.waitForTimeout(300);
  expect(await page.evaluate((n) => window.__engine.npcs.find((x) => x.id === n)!.state, id)).toBe("panic");
  await page.keyboard.down("KeyE");
  await expect.poll(stateOf).not.toBe("panic");
  await page.keyboard.up("KeyE");
  expect((await savedRun(page))!.score).toBeGreaterThan(0);
  await reloadAndContinue(page);
  await expect.poll(() => page.evaluate((n) => window.__engine.npcs.find((x) => x.id === n)?.state, id)).toMatch(/walk|safe/);
});

test("los escombros se apartan manteniendo E y no reaparecen al recargar", async ({ page }) => {
  await startRun(page);
  const id = await page.evaluate(() => {
    const e = window.__engine;
    for (const pile of e.debris) {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const x = pile.x + Math.cos(a) * 1.25;
        const z = pile.z + Math.sin(a) * 1.25;
        if (e.blocked(x, z, 0.32)) continue;
        // Junto a una estación, el aviso de cambiar de extintor va primero.
        if (e.level.extinguisherStations.some((s) => Math.hypot(s.x - x, s.z - z) < 2.5)) continue;
        e.npcs.length = 0; // que ningún conejo cercano tenga prioridad
        e.player.x = x;
        e.player.z = z;
        return pile.id;
      }
    }
    throw new Error("no hay escombros accesibles");
  });
  await expect.poll(() => page.evaluate(() => window.__engine.promptKind)).toBe("debris");
  await page.keyboard.down("KeyE");
  await expect.poll(async () => (await savedRun(page))!.debris!.find((d) => d.id === id)!.cleared, { timeout: 40000 }).toBe(true);
  await page.keyboard.up("KeyE");
  await reloadAndContinue(page);
  await expect.poll(() => page.evaluate((n) => {
    const e = window.__engine;
    const pile = e.debris.find((d) => d.id === n);
    return pile && { cleared: pile.cleared, visible: e.levelGroup.children.includes(pile.group) };
  }, id)).toEqual({ cleared: true, visible: false });
});

test("la escalera solo sube al pulsar E, no al pisarla", async ({ page }) => {
  await startRun(page);
  await page.evaluate(() => {
    const e = window.__engine;
    e.fires.length = 0;
    e.npcs.length = 0;
    e.cleared = true;
    e.player.x = e.level.stairs.x - 1.2;
    e.player.z = e.level.stairs.z;
  });
  await expect.poll(() => page.evaluate(() => window.__engine.promptKind)).toBe("stairs");
  await page.waitForTimeout(1000);
  await expect(page.getByText("Planta 01 despejada")).toHaveCount(0);
  await page.keyboard.press("KeyE", { delay: 200 });
  await expect(page.getByText("Planta 01 despejada")).toBeVisible();
  await button(page, "Subir al piso 02").click();
  await expect.poll(async () => (await savedRun(page))?.floor).toBe(2);
});

test("no se atraviesa a los vecinos: se choca, y si se insiste se apartan", async ({ page }) => {
  await startRun(page);
  const seen = await page.evaluate(() => {
    type P = { x: number; z: number; y?: number; vx: number; vz: number; rig: { root: { visible: boolean } } };
    const e = window.__engine as unknown as { npcs: P[]; player: P; colliders: unknown[]; debris: unknown[]; stepTime: number; tryMove(dx: number, dz: number): void };
    const npc = e.npcs[0];
    // Sin muebles de por medio, para medir solo el choque.
    const [solids, debris, before] = [e.colliders, e.debris, { x: npc.x, z: npc.z }];
    e.colliders = []; e.debris = []; e.npcs.splice(1);
    Object.assign(npc, { x: 0, z: 0, vx: 0, vz: 0 }); Object.assign(e.player, { x: -1.5, z: 0.02 });
    let nearest = 9;
    for (let i = 0; i < 12; i++) { e.stepTime = 0.016; e.tryMove(0.08, 0); nearest = Math.min(nearest, Math.hypot(e.player.x - npc.x, e.player.z - npc.z)); }
    const stopped = e.player.x;
    for (let i = 0; i < 60; i++) { e.tryMove(0.06, 0); nearest = Math.min(nearest, Math.hypot(e.player.x - npc.x, e.player.z - npc.z)); }
    const out = { nearest, stopped, after: e.player.x, moved: Math.hypot(npc.x, npc.z) };
    e.colliders = solids; e.debris = debris; Object.assign(npc, before);
    return out;
  });
  expect(seen.nearest).toBeGreaterThan(0.55);
  expect(seen.stopped, "se para delante").toBeLessThan(-0.5);
  expect(seen.moved, "el vecino se hace a un lado").toBeGreaterThan(0.2);
  expect(seen.after, "y se acaba pasando").toBeGreaterThan(0.5);
});
