import { test, expect, type Page } from "@playwright/test";
import type { RunSave } from "../../src/game/progress";
import { generateLevel, levelColliders } from "../../src/game/level";
import { blocksPoint } from "../../src/game/geometry";

async function savedRun(page: Page): Promise<RunSave | null> {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open("raton-bombero-progress", 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("checkpoints", "readonly");
      const get = tx.objectStore("checkpoints").get("active");
      tx.oncomplete = () => { resolve(get.result ?? null); db.close(); };
      tx.onabort = () => { reject(tx.error); db.close(); };
    };
  }));
}

async function start(page: Page) {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Iniciar turno" })).toBeEnabled();
  await page.getByRole("button", { name: "Iniciar turno" }).click();
  await expect(page.getByRole("button", { name: "Pausa", exact: true })).toBeVisible();
  await expect.poll(async () => !!await savedRun(page)).toBe(true);
}

async function seedSave(page: Page, snapshot: RunSave) {
  await page.evaluate((save) => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("raton-bombero-progress", 1);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("checkpoints", "readwrite");
      tx.objectStore("checkpoints").put(save, "active");
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => reject(tx.error);
    };
  }), snapshot);
}

test("extinguishes immediately, saves a real run, and restores it after reload", async ({ page }, info) => {
  // Software WebGL renders ~1 fps headless; the fire needs ~1.7 s of game time.
  test.setTimeout(240000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await start(page);
  const initial = await savedRun(page);
  expect(initial?.fires).toHaveLength(3);
  await page.keyboard.down("Space");
  await expect.poll(async () => (await savedRun(page))?.score ?? 0, { timeout: 120000 }).toBeGreaterThan(0);
  await page.keyboard.up("Space");
  await page.getByRole("button", { name: "Pausa", exact: true }).click();
  await expect(page.getByTestId("save-status")).toHaveAttribute("data-status", "saved");
  const before = (await savedRun(page))!;
  expect(before.fires).toHaveLength(2);
  await page.screenshot({ path: info.outputPath("pause.png") });
  await page.getByRole("button", { name: "Guardar y salir" }).click();
  await expect(page.getByRole("button", { name: "Continuar turno" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Continuar turno" })).toBeEnabled();
  await page.screenshot({ path: info.outputPath("continue.png") });
  const reloaded = (await savedRun(page))!;
  expect(reloaded.seed).toBe(before.seed);
  expect(reloaded.player).toEqual(before.player);
  expect(reloaded.fires.map((f) => [f.id, f.hp])).toEqual(before.fires.map((f) => [f.id, f.hp]));
  expect(reloaded.spreadRemaining).toBe(before.spreadRemaining);
  await page.getByRole("button", { name: "Continuar turno" }).click();
  await page.getByRole("button", { name: "Abrir mapa de rutas" }).click();
  await expect(page.getByRole("heading", { name: "Elige tu próxima vuelta." })).toBeVisible();
  await page.screenshot({ path: info.outputPath("routes.png") });
  await page.getByRole("button", { name: "Volver al rescate" }).click();
  const after = (await savedRun(page))!;
  expect(after.runId).toBe(before.runId);
  expect(after.score).toBe(before.score);
  expect(after.player).toEqual(before.player);
  expect(errors).toEqual([]);
});

test("music is generated, independently switchable and its volume persists", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: "Pausa", exact: true }).click();
  await page.getByRole("slider", { name: "Volumen musical" }).fill("25");
  await page.getByRole("button", { name: "Desactivar música" }).click();
  await expect(page.getByRole("button", { name: "Activar música" })).toHaveAttribute("aria-pressed", "false");
  await page.reload();
  await expect(page.getByRole("button", { name: "Activar música" })).toHaveAttribute("aria-pressed", "false");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("raton-bombero:music:v1")!))).toEqual({ enabled: false, volume: 0.25 });
  await page.getByRole("button", { name: "Activar música" }).click();
  // Inspect the real audio bus on the dev server, without exposing production debug globals.
  const status = await page.evaluate(async () => {
    const { audio } = await import("/src/game/audio.ts");
    return { running: audio.ctx?.state, timer: audio.music?.timer, sampleCount: audio.music?.samples.size };
  });
  expect(status.running).toBe("running");
  expect(status.timer).not.toBeNull();
  await page.waitForTimeout(500);
  const samples = await page.evaluate(async () => {
    const { audio } = await import("/src/game/audio.ts");
    return audio.music.samples.size;
  });
  expect(samples).toBeGreaterThan(0);
  const peak = await page.evaluate(async () => {
    const { audio } = await import("/src/game/audio.ts");
    const analyser = audio.ctx.createAnalyser();
    analyser.fftSize = 512;
    audio.music.output.connect(analyser);
    const data = new Float32Array(512);
    let maximum = 0;
    for (let i = 0; i < 8; i++) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      analyser.getFloatTimeDomainData(data);
      for (const value of data) maximum = Math.max(maximum, Math.abs(value));
    }
    audio.music.output.disconnect(analyser);
    analyser.disconnect();
    return maximum;
  });
  expect(peak).toBeGreaterThan(0.0001);
});

test("new game asks before replacing a stored run", async ({ page }) => {
  await start(page);
  const before = (await savedRun(page))!;
  await page.getByRole("button", { name: "Pausa", exact: true }).click();
  await page.getByRole("button", { name: "Guardar y salir" }).click();
  await page.getByRole("button", { name: "Empezar un turno nuevo" }).click();
  await page.getByRole("button", { name: "Conservar turno" }).click();
  expect((await savedRun(page))?.runId).toBe(before.runId);
  await page.getByRole("button", { name: "Empezar un turno nuevo" }).click();
  await page.getByRole("button", { name: "Sí, nuevo turno" }).click();
  await expect.poll(async () => (await savedRun(page))?.runId).not.toBe(before.runId);
});

test("joystick, spray and a third finger remain independent", async ({ page, context }, info) => {
  test.skip(info.project.name !== "portrait", "Uses real multi-touch events in the portrait project");
  await start(page);
  const session = await context.newCDPSession(page);
  const stick = (await page.getByTestId("joystick").boundingBox())!;
  const spray = (await page.getByTestId("spray").boundingBox())!;
  const first = { id: 1, x: stick.x + stick.width / 2 + 26, y: stick.y + stick.height / 2, radiusX: 3, radiusY: 3, force: 1 };
  const second = { id: 2, x: spray.x + spray.width / 2, y: spray.y + spray.height / 2, radiusX: 3, radiusY: 3, force: 1 };
  const third = { id: 3, x: 190, y: 180, radiusX: 3, radiusY: 3, force: 1 };
  const send = (type: string, touchPoints: typeof first[]) => session.send("Input.dispatchTouchEvent", { type, touchPoints });
  const knob = page.locator(".joystick-knob");
  const centered = await knob.getAttribute("style");
  await send("touchStart", [first]);
  await expect.poll(() => knob.getAttribute("style")).not.toBe(centered);
  const held = await knob.getAttribute("style");
  await send("touchStart", [first, second]);
  await expect(page.getByTestId("spray")).toHaveAttribute("aria-pressed", "true");
  await expect(knob).toHaveAttribute("style", held!);
  await send("touchStart", [first, second, third]);
  // CDP touchEnd lists the released contacts, not the remaining contacts.
  await send("touchEnd", [third]);
  await expect(knob).toHaveAttribute("style", held!);
  await expect(page.getByTestId("spray")).toHaveAttribute("aria-pressed", "true");
  await send("touchEnd", [second]);
  await expect(page.getByTestId("spray")).toHaveAttribute("aria-pressed", "false");
  await expect(knob).toHaveAttribute("style", held!);
  await send("touchStart", [first, second]);
  await send("touchEnd", [first]);
  await expect(knob).toHaveAttribute("style", centered!);
  await expect(page.getByTestId("spray")).toHaveAttribute("aria-pressed", "true");
  await send("touchEnd", []);
  await expect(page.getByTestId("spray")).toHaveAttribute("aria-pressed", "false");
  await send("touchStart", [first, second]);
  await send("touchCancel", []);
  await expect(knob).toHaveAttribute("style", centered!);
  await expect(page.getByTestId("spray")).toHaveAttribute("aria-pressed", "false");
});

test("restores a cleared floor without duplicating its bonus, then clears save on game over", async ({ page }, info) => {
  test.skip(info.project.name !== "portrait", "State transitions are device independent");
  await start(page);
  await page.getByRole("button", { name: "Pausa", exact: true }).click();
  await page.getByRole("button", { name: "Guardar y salir" }).click();
  await expect(page.getByRole("button", { name: "Continuar turno" })).toBeVisible();
  const base = (await savedRun(page))!;
  await seedSave(page, {
    ...base, phase: "floorclear", fires: [], cleared: true, score: 710, extinguished: 3,
    floorClear: { floor: 1, nextFloor: 2, score: 710, bonus: 284, time: 35, extinguished: 3 },
  });
  await page.reload();
  await page.getByRole("button", { name: "Continuar turno" }).click();
  await expect(page.getByText("Planta 01 despejada")).toBeVisible();
  await page.getByRole("button", { name: "Subir al piso 02" }).click();
  await expect.poll(async () => (await savedRun(page))?.floor).toBe(2);
  expect((await savedRun(page))?.score).toBe(710);

  await page.getByRole("button", { name: "Pausa", exact: true }).click();
  await page.getByRole("button", { name: "Guardar y salir" }).click();
  await expect(page.getByRole("button", { name: "Continuar turno" })).toBeVisible();
  const secondFloor = (await savedRun(page))!;
  const level = generateLevel(secondFloor.floor, secondFloor.seed);
  const fire = level.spawns.find((f) => f.furnitureId === secondFloor.fires[0].id)!;
  let spot = { x: fire.x, z: fire.z };
  for (let i = 0; i < 32; i++) {
    const angle = i / 32 * Math.PI * 2;
    const candidate = { x: fire.x + Math.cos(angle) * 1.8, z: fire.z + Math.sin(angle) * 1.8 };
    if (!blocksPoint(levelColliders(level), candidate.x, candidate.z)) { spot = candidate; break; }
  }
  await seedSave(page, { ...secondFloor, panic: 99.99, player: { ...spot, facing: 0 }, fires: secondFloor.fires.map((f) => ({ ...f, age: 2 })) });
  await page.reload();
  await page.getByRole("button", { name: "Continuar turno" }).click();
  await expect(page.getByRole("button", { name: "Otro turno, más listo" })).toBeVisible();
  await expect.poll(() => savedRun(page)).toBeNull();
  await page.getByRole("button", { name: "Otro turno, más listo" }).click();
  await expect.poll(async () => (await savedRun(page))?.floor).toBe(1);
  expect((await savedRun(page))?.score).toBe(0);
});

test("rescues a scared conejo and remembers who is safe after reload", async ({ page }, info) => {
  test.skip(info.project.name !== "portrait", "State transitions are device independent");
  await start(page);
  const placement = await page.evaluate(() => {
    const e = (window as unknown as { __engine: { fires: { spawn: { x: number; z: number } }[]; npcs: { id: string; x: number; z: number; state: string }[] } }).__engine;
    const panic = e.npcs.filter((n) => n.state === "panic");
    const safest = panic.sort((a, b) =>
      Math.min(...e.fires.map((f) => (f.spawn.x - b.x) ** 2 + (f.spawn.z - b.z) ** 2)) -
      Math.min(...e.fires.map((f) => (f.spawn.x - a.x) ** 2 + (f.spawn.z - a.z) ** 2)))[0];
    return { id: safest.id, x: safest.x, z: safest.z };
  });
  await page.evaluate((target) => {
    const e = (window as unknown as { __engine: { player: { x: number; z: number }; cameraTarget: { set: Function } } }).__engine;
    e.player.x = target.x;
    e.player.z = target.z + 1;
    e.cameraTarget.set(e.player.x, 0, e.player.z);
  }, placement);
  await expect.poll(() => page.evaluate(() => {
    const e = (window as unknown as { __engine: { promptNpc: unknown } }).__engine;
    return !!e.promptNpc;
  })).toBe(true);
  // Water must NOT calm anybody: the rescue action is a separate control.
  await page.keyboard.down("Space");
  await page.waitForTimeout(500);
  await page.keyboard.up("Space");
  expect((await savedRun(page))?.npcs?.find((n) => n.id === placement.id)?.state).toBe("panic");
  await page.keyboard.press("KeyE");
  await expect.poll(async () => (await savedRun(page))?.npcs?.find((n) => n.id === placement.id)?.state).toBe("walk");
  const score = (await savedRun(page))!.score;
  expect(score).toBeGreaterThan(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Continuar turno" })).toBeEnabled();
  await page.getByRole("button", { name: "Continuar turno" }).click();
  const restored = await savedRun(page);
  expect((restored?.npcs ?? []).find((n) => n.id === placement.id)?.state).toBe("walk");
});

test("rescued rabbit successfully reaches emergency stairs landing and celebrates", async ({ page }) => {
  await start(page);
  // Pick an NPC and rescue it
  const placement = await page.evaluate(() => {
    const e = window.__engine;
    const npc = e.npcs.find((n) => n.state === "panic")!;
    e.player.x = npc.x;
    e.player.z = npc.z + 1;
    e.cameraTarget.set(e.player.x, 0, e.player.z);
    return { id: npc.id, x: npc.x, z: npc.z };
  });

  // Rescue with action key E
  await page.keyboard.press("KeyE");
  await expect.poll(async () => (await savedRun(page))?.npcs?.find((n) => n.id === placement.id)?.state).toBe("walk");

  // Teleport the walking rabbit a short distance from the stairs (e.g. 2.5 units away along its path)
  await page.evaluate((targetId) => {
    const e = window.__engine;
    const npc = e.npcs.find((n) => n.id === targetId)!;
    // Position it at the entrance of the stairs corridor/sector
    const s = e.level.stairs;
    npc.x = s.x - 1.2;
    npc.z = s.z + 1.2;
    npc.lastX = npc.x;
    npc.lastZ = npc.z;
    npc.path = [
      { x: npc.x, z: npc.z },
      { x: s.x - 0.4, z: s.z + 0.4 },
      { x: s.x, z: s.z },
    ];
    npc.pathCursor = 1;
  }, placement.id);

  // Poll until the rabbit successfully arrives at the stairs and becomes "safe"
  await expect.poll(async () => {
    return page.evaluate((targetId) => {
      const e = window.__engine;
      const npc = e.npcs.find((n) => n.id === targetId);
      return npc?.state;
    }, placement.id);
  }, { timeout: 15000 }).toBe("safe");

  // Verify toast/popup indicates they are safe
  await expect(page.getByText(/¡Conejito a salvo en la escalera!/i)).toBeVisible();
});

test("spray only reaches close range and the rescue pad appears solely near a conejito", async ({ page, context }, info) => {
  test.skip(info.project.name !== "portrait", "Touch layout check");
  await start(page);
  await expect(page.getByTestId("rescue")).toHaveCount(0);
  // Sweep every angle around a single fire: the short reach must allow close
  // shots and reject far ones, no matter where the rest of the floor burns.
  const range = await page.evaluate(() => {
    const e = window.__engine;
    const others = e.fires.splice(1);
    const fire = e.fires[0];
    const locks = (dist: number) => {
      for (let i = 0; i < 72; i++) {
        const angle = (i / 72) * Math.PI * 2;
        e.player.x = fire.spawn.x + Math.cos(angle) * dist;
        e.player.z = fire.spawn.z + Math.sin(angle) * dist;
        e.sprayButton = true;
        e.updateCombatForTest(0.016);
        if (e.targetInRange) { e.sprayButton = false; return true; }
      }
      e.sprayButton = false;
      return false;
    };
    const result = { near: locks(2.6), mid: locks(3.2), far: locks(4.4), veryFar: locks(6) };
    e.fires.push(...others);
    return result;
  });
  expect(range.near).toBe(true);
  expect(range.mid).toBe(true);
  expect(range.far).toBe(false);
  expect(range.veryFar).toBe(false);
  await page.evaluate(() => {
    const e = window.__engine;
    const npc = e.npcs.find((n) => n.state === "panic");
    e.player.x = npc.x + 0.9;
    e.player.z = npc.z;
  });
  await expect(page.getByTestId("rescue")).toBeVisible();
  const session = await context.newCDPSession(page);
  const box = (await page.getByTestId("rescue").boundingBox())!;
  const stick = (await page.getByTestId("joystick").boundingBox())!;
  const knob = page.locator(".joystick-knob");
  const centered = await knob.getAttribute("style");
  const point = (id: number, b: { x: number; y: number; width: number; height: number }, dx = 0) => ({
    id, x: b.x + b.width / 2 + dx, y: b.y + b.height / 2, radiusX: 3, radiusY: 3, force: 1,
  });
  const before = (await savedRun(page))!;
  // Two fingers at once: the joystick keeps moving while the pad calms the conejito.
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point(11, stick, 20), point(12, box)] });
  await expect.poll(async () => (await savedRun(page))?.npcs?.some((n) => n.state === "walk")).toBe(true);
  await expect.poll(async () => (await savedRun(page))?.score ?? 0).toBeGreaterThan(before.score);
  await expect(knob).not.toHaveAttribute("style", centered!);
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [point(12, box)] });
  // Nobody left in range: the pad unmounts instead of lingering, movement untouched.
  await expect(page.getByTestId("rescue")).toHaveCount(0);
  await expect(knob).not.toHaveAttribute("style", centered!);
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(knob).toHaveAttribute("style", centered!);
});

test("the spray voice is soft bubbles with no hiss", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("raton-bombero:music:v1", JSON.stringify({ enabled: false, volume: 0 })));
  await start(page);
  // Hold the real spray key, exactly like a player would.
  await page.evaluate(() => {
    const e = window.__engine;
    const fire = e.fires[0];
    e.player.x = fire.spawn.x + 2.6;
    e.player.z = fire.spawn.z;
  });
  await page.keyboard.down("Space");
  const result = await page.evaluate(async () => {
    const { audio } = await import("/src/game/audio.ts");
    audio.init();
    const ctx = audio.ctx as AudioContext;
    let oscillators = 0;
    const original = ctx.createOscillator.bind(ctx);
    (ctx as unknown as { createOscillator: () => OscillatorNode }).createOscillator = () => {
      oscillators += 1;
      return original();
    };
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    (audio as unknown as { master: AudioNode }).master.connect(analyser);
    const spectrum = new Float32Array(analyser.frequencyBinCount);
    const wave = new Float32Array(analyser.fftSize);
    const binHz = ctx.sampleRate / analyser.fftSize;
    let low = 0;
    let high = 0;
    let audibleFrames = 0;
    let activeFrames = 0;
    let energy = 0;
    for (let i = 0; i < 48; i++) {
      await new Promise((resolve) => setTimeout(resolve, 25));
      analyser.getFloatFrequencyData(spectrum);
      for (let b = 0; b < spectrum.length; b++) {
        const v = 10 ** (spectrum[b] / 20);
        if (b * binHz < 2500) low += v;
        else high += v;
      }
      analyser.getFloatTimeDomainData(wave);
      let peak = 0;
      for (const sample of wave) peak = Math.max(peak, Math.abs(sample));
      if (peak > 0.002) audibleFrames += 1;
      if (audio.dropActive) activeFrames += 1;
      energy += wave.reduce((sum, sample) => sum + sample * sample, 0) / wave.length;
    }
    const spraying = activeFrames > 24;
    (ctx as unknown as { createOscillator: () => OscillatorNode }).createOscillator = original;
    (audio as unknown as { master: AudioNode }).master.disconnect(analyser);
    analyser.disconnect();
    return { oscillators, harshness: high / Math.max(low, 1e-9), audibleFrames, energy, spraying };
  });
  await page.keyboard.up("Space");
  expect(result.spraying).toBe(true);
  expect(result.oscillators).toBeGreaterThan(3);
  // Pure lowpassed sine bubbles: almost no energy above 2.5 kHz.
  expect(result.harshness).toBeLessThan(0.12);
  expect(result.energy).toBeGreaterThan(1e-6);
  expect(result.audibleFrames).toBeGreaterThan(0);
});

test("stairs only advance with the interact key, never by walking onto them", async ({ page }, info) => {
  test.skip(info.project.name !== "portrait", "State transitions are device independent");
  await start(page);
  const base = (await savedRun(page))!;
  await seedSave(page, {
    ...base, phase: "floorclear", fires: [], cleared: true, score: 710, extinguished: 3,
    npcs: (base.npcs ?? []).map((n) => ({ ...n, state: "safe" as const })),
    floorClear: { floor: 1, nextFloor: 2, score: 710, bonus: 284, time: 35, extinguished: 3 },
  });
  await page.reload();
  await expect(page.getByRole("button", { name: "Continuar turno" })).toBeEnabled();
  await page.getByRole("button", { name: "Continuar turno" }).click();
  // The saved floor-clear screen comes back exactly as it was left.
  await expect(page.getByText("Planta 01 despejada")).toBeVisible({ timeout: 30000 });
  await page.getByRole("button", { name: "Subir al piso 02" }).click();
  await expect.poll(async () => (await savedRun(page))?.floor).toBe(2);
  // Walk straight onto the stairs: nothing should happen until E is pressed.
  // Clear floor 2 so the stairs unlock, then stand right on top of them.
  await page.evaluate(() => {
    const e = window.__engine;
    e.fires.length = 0;
    e.cleared = true;
    e.player.x = e.level.stairs.x - 1.2;
    e.player.z = e.level.stairs.z;
  });
  await page.waitForTimeout(1200);
  await expect(page.getByRole("button", { name: "Subir al piso 02" })).toHaveCount(0);
  expect((await savedRun(page))?.floor).toBe(2);
  // The SUBIR pad appears on touch and the E key works on desktop.
  await expect(page.getByTestId("rescue")).toBeVisible();
  await page.keyboard.press("KeyE");
  await expect(page.getByText("Planta 02 despejada")).toBeVisible({ timeout: 30000 });
  await page.getByRole("button", { name: "Subir al piso 03" }).click();
  await expect.poll(async () => (await savedRun(page))?.floor).toBe(3);
});

test("rubble blocks a doorway until held interact clears it, and the save remembers", async ({ page }, info) => {
  test.skip(info.project.name !== "portrait", "State transitions are device independent");
  await start(page);
  // Stand on a genuinely free spot beside a pile, so it is the closest one.
  const pile = await page.evaluate(() => {
    const e = window.__engine;
    for (const d of e.debris.filter((x) => !x.cleared)) {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const x = d.x + Math.cos(a) * 1.25;
        const z = d.z + Math.sin(a) * 1.25;
        if (e.blocked(x, z, 0.32)) continue;
        e.player.x = x;
        e.player.z = z;
        e.cameraTarget.set(x, 0, z);
        return { id: d.id, x: d.x, z: d.z };
      }
    }
    return null;
  });
  expect(pile).not.toBeNull();
  await expect(page.getByTestId("rescue")).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__engine.promptKind)).toBe("debris");
  await page.keyboard.down("KeyE");
  await expect.poll(async () => (await savedRun(page))?.debris?.find((d) => d.id === pile!.id)?.cleared, { timeout: 30000 }).toBe(true);
  await page.keyboard.up("KeyE");
  const saved = (await savedRun(page))!;
  expect(saved.debris?.find((d) => d.id === pile!.id)?.cleared).toBe(true);
  expect(saved.score).toBeGreaterThan(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Continuar turno" })).toBeEnabled();
  await page.getByRole("button", { name: "Continuar turno" }).click();
  const restored = await savedRun(page);
  expect(restored?.debris?.find((d) => d.id === pile!.id)?.cleared).toBe(true);
  // The pile is gone from the world too, and the restored run is the same floor.
  const gone = await page.evaluate((id) => {
    const e = window.__engine;
    const d = e.debris.find((x) => x.id === id);
    return { cleared: d?.cleared, inWorld: d ? e.levelGroup.children.includes(d.group) : null, demo: e.demo };
  }, pile!.id);
  expect(gone).toEqual({ cleared: true, inWorld: false, demo: false });
});

test("controls can be remapped and the new binding persists", async ({ page }, info) => {
  test.skip(info.project.name !== "portrait", "Preferences are device independent");
  await start(page);
  await page.getByRole("button", { name: "Pausa", exact: true }).click();
  await page.getByRole("button", { name: "Controles y mando" }).click();
  await page.getByRole("button", { name: "Espacio" }).click();
  await page.keyboard.press("KeyK");
  await page.getByRole("button", { name: "Listo" }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("raton-bombero:controls:v1")!))).toMatchObject({ spray: "KeyK", interact: "KeyE" });
  await page.getByRole("button", { name: "Seguir apagando" }).click();
  await page.evaluate(() => {
    const e = window.__engine;
    const fire = e.fires[0];
    e.player.x = fire.spawn.x + 2.6;
    e.player.z = fire.spawn.z;
  });
  await page.keyboard.down("KeyK");
  await expect.poll(() => page.evaluate(() => window.__engine.spraying)).toBe(true);
  await page.keyboard.up("KeyK");
  await expect.poll(() => page.evaluate(() => window.__engine.spraying)).toBe(false);
  // Space no longer sprays after the remap.
  await page.keyboard.down("Space");
  await page.waitForTimeout(350);
  expect(await page.evaluate(() => window.__engine.spraying)).toBe(false);
  await page.keyboard.up("Space");
  await page.reload();
  await expect(page.getByRole("button", { name: "Continuar turno" })).toBeEnabled();
});

test("menu photos are real renders of the in-game Momo for every fur colour", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Hero card is on the desktop layout");
  await page.goto("/");
  const hero = page.getByTestId("hero-portrait");
  await expect(hero).toBeVisible({ timeout: 20000 });
  const coverage = async (selector: string) =>
    page.evaluate(async (sel) => {
      const img = document.querySelector(sel) as HTMLImageElement;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      const data = g.getImageData(0, 0, c.width, c.height).data;
      let opaque = 0;
      let warm = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] > 40) {
          opaque++;
          if (data[i] > data[i + 2]) warm++;
        }
      }
      return { src: img.src.slice(0, 22), opaque: opaque / (data.length / 4), warm: warm / Math.max(1, opaque) };
    }, selector);
  const first = await coverage('[data-testid="hero-portrait"]');
  expect(first.src).toBe("data:image/png;base64,");
  expect(first.opaque).toBeGreaterThan(0.08);
  expect(first.opaque).toBeLessThan(0.85);
  const picker = page.locator('[aria-label="Bombero Momo"] img');
  await expect(picker).toHaveCount(3);
  const srcs = await picker.evaluateAll((imgs) => imgs.map((i) => (i as HTMLImageElement).src));
  expect(new Set(srcs).size).toBe(3);
  for (const src of srcs) expect(src.startsWith("data:image/png")).toBe(true);
  await page.getByTestId("skin-gray").click();
  await expect.poll(() => hero.getAttribute("src")).toBe(srcs[1]);
});

test("controls and HUD fit on tiny, landscape and very large screens", async ({ browser }, info) => {
  test.skip(info.project.name !== "portrait", "Runs its own viewport matrix");
  const sizes = [
    { name: "tiny", width: 320, height: 568, touch: true },
    { name: "landscape", width: 740, height: 360, touch: true },
    { name: "tablet", width: 820, height: 1180, touch: true },
    { name: "huge", width: 2560, height: 1440, touch: false },
  ];
  for (const size of sizes) {
    const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, hasTouch: size.touch, isMobile: size.touch });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByRole("button", { name: /Iniciar turno|Continuar turno/ })).toBeVisible();
    await page.getByRole("button", { name: /Iniciar turno|Continuar turno/ }).click();
    await expect(page.getByRole("button", { name: "Pausa", exact: true })).toBeVisible();
    const report = await page.evaluate(() => {
      const pick = (sel: string) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, r: r.right, b: r.bottom };
      };
      const boxes: Record<string, ReturnType<typeof pick>> = {
        joystick: pick('[data-testid="joystick"]'),
        spray: pick('[data-testid="spray"]'),
        pause: pick('[aria-label="Pausa"]'),
        minimap: pick('[aria-label="Abrir mapa de rutas"]'),
        hud: pick(".hud-card"),
      };
      const W = innerWidth;
      const H = innerHeight;
      const off = Object.entries(boxes).filter(([, b]) => b && (b.x < -1 || b.y < -1 || b.r > W + 1 || b.b > H + 1)).map(([k]) => k);
      const hit = (a: typeof boxes.joystick, b: typeof boxes.joystick) => !!a && !!b && !(a.r <= b.x || b.r <= a.x || a.b <= b.y || b.b <= a.y);
      return {
        off,
        overlaps: {
          joystickSpray: hit(boxes.joystick, boxes.spray),
          joystickMinimap: hit(boxes.joystick, boxes.minimap),
          sprayMinimap: hit(boxes.spray, boxes.minimap),
          hudPause: hit(boxes.hud, boxes.pause),
        },
        scroll: document.documentElement.scrollWidth > W + 1 || document.documentElement.scrollHeight > H + 1,
      };
    });
    expect(report.off, `${size.name}: elements off screen`).toEqual([]);
    expect(report.overlaps, `${size.name}: overlapping controls`).toEqual({ joystickSpray: false, joystickMinimap: false, sprayMinimap: false, hudPause: false });
    expect(report.scroll, `${size.name}: page scrolls`).toBe(false);
    await context.close();
  }
});

test("mouse skin choices persist and PWA installation metadata is valid", async ({ page }, info) => {
  test.skip(info.project.name !== "portrait", "Preferences and installation checks are device independent");
  await page.goto("/");
  await page.getByTestId("skin-cocoa").click();
  expect(await page.evaluate(() => localStorage.getItem("raton-bombero:skin:v1"))).toBe("cocoa");
  await page.reload();
  await expect(page.getByTestId("skin-cocoa")).toHaveAttribute("aria-pressed", "true");
  const manifest = await page.evaluate(() =>
    fetch((document.querySelector("link[rel='manifest']") as HTMLLinkElement).href).then((response) => (response.ok ? response.json() : null)));
  expect(manifest?.name).toBe("Ratón Bombero: Edificio X");
  expect(manifest?.display).toBe("standalone");
  expect(manifest?.icons?.length).toBeGreaterThanOrEqual(3);
  for (const path of ["./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png", "./sw.js"]) {
    const request = await page.evaluate((p) => fetch(p).then((r) => r.ok), path);
    expect(request).toBe(true);
  }
  await expect.poll(() => page.evaluate(() => "serviceWorker" in navigator ? navigator.serviceWorker.ready.then((r) => !!r.active).catch(() => false) : false)).toBe(true);
});

test("storage denied shows an honest warning and does not prevent play", async ({ page }, info) => {
test.skip(info.project.name !== "portrait", "Storage failure is device independent");
  await page.addInitScript(() => Object.defineProperty(window, "indexedDB", { configurable: true, get: () => undefined }));
  await page.goto("/");
  await expect(page.getByTestId("save-status")).toHaveAttribute("data-status", "error");
  await page.getByRole("button", { name: "Iniciar turno" }).click();
  await expect(page.getByRole("button", { name: /Guardado no disponible/ })).toBeVisible();
  await page.getByRole("button", { name: "Pausa", exact: true }).click();
  await expect(page.getByTestId("save-status")).toHaveAttribute("data-status", "error");
  await page.getByRole("button", { name: "Reintentar guardado" }).click();
  await expect(page.getByTestId("save-status")).toHaveAttribute("data-status", "error");
  await page.getByRole("button", { name: "Salir sin guardar los últimos cambios" }).click();
  await expect(page.getByRole("button", { name: "Iniciar turno" })).toBeVisible();
});