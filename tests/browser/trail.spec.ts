import type { Page } from "@playwright/test";
import { button, enterMode, expect, openMenu, test } from "./helpers";

type P = { x: number; z: number };
type Npc = P & { name: string; id: string };
type Spot = P & { kind: string; item: { id: string } };
type Inner = {
  player: P; npcs: Npc[]; place: string; mate: string | null; helpers: Array<{ kind: string }>; level: { furniture: Array<P & { kind: string; variant: number }> };
  camp: { spots: Spot[]; active: boolean; phase: string | null; act: { rally?: number } | null; derby: { left: number } | null; near(x: number, z: number): Array<{ spot: Spot }>; start(s: Spot): void } | null;
  arcade: { id: string; over: boolean; score?: number; targets?: Array<{ kind: string }> } | null;
  quests: {
    save: { statues: Set<number>; garden: number; rains: number; told: number }; busy: boolean; tracker: string | null;
    dig: { shovels: number; mounds: Array<P & { dug: boolean }> } | null; smoke: (P & { phase: string }) | null;
    armed: boolean;
    garden: { phase: string; left: number; beds: Array<number | null>; bee: P; route: P[]; blooms: P[] } | null;
  };
  promptKind: string | null; promptLabel: string | null; guest: Npc | null; night: boolean;
  changePlace(to: string, tent?: object): void; setMate(kind: string): void; talkToScenarioRabbit(npc: Npc): void;
};
const engine = <T, A = undefined>(page: Page, run: (e: Inner, arg: A) => T, arg?: A) => page.evaluate(`(${run.toString()})(window.__engine, ${JSON.stringify(arg) ?? "undefined"})`) as Promise<T>;

async function trail(page: Page, save?: object) {
  if (save) await page.addInitScript((raw) => { if (!sessionStorage.getItem("sown")) { sessionStorage.setItem("sown", "1"); localStorage.setItem("raton-bombero:trail:v1", raw); } }, JSON.stringify(save));
  await openMenu(page);
  await button(page, /^Iniciar turno/).click();
  await enterMode(page, /^Forestal/);
  await expect.poll(() => engine(page, (e) => e.helpers.length)).toBeGreaterThan(1);
  await engine(page, (e) => e.changePlace("trail"));
}
const talk = (page: Page) => page.locator(".talk-layer");
const answers = (page: Page) => page.getByRole("group", { name: "Respuestas" });
async function answer(page: Page, name: string | RegExp) {
  await expect(async () => {
    if (!await answers(page).isVisible()) await page.keyboard.press("KeyE");
    await expect(answers(page)).toBeVisible({ timeout: 400 });
  }).toPass();
  await page.waitForTimeout(300);
  await talk(page).getByRole("button", { name }).click();
}
const closeTalk = (page: Page) => expect(async () => { await page.keyboard.press("KeyE"); await expect(talk(page)).toHaveCount(0, { timeout: 300 }); }).toPass();
const chat = (page: Page, name: string) => engine(page, (e, who) => { const n = e.npcs.find((o) => o.name === who)!; e.player.x = n.x + 1; e.player.z = n.z + 0.5; e.talkToScenarioRabbit(n); }, name);
/** Va a un sitio, comprueba qué se ofrece y pulsa acción como en una partida. */
async function act(page: Page, label: RegExp, x: number, z: number) {
  await expect.poll(() => engine(page, (e, to) => { e.player.x = to.x; e.player.z = to.z; return e.promptLabel; }, { x, z })).toMatch(label);
  await page.keyboard.press("KeyE", { delay: 120 });
}
const spot = (page: Page, kind: string) => engine(page, (e, k) => { const s = e.camp!.spots.find((o) => o.kind === k)!; return { x: s.x, z: s.z }; }, kind);
const tent = (page: Page) => engine(page, (e) => e.changePlace("tent", e.level.furniture.find((f) => f.kind === "tent")!));
const leave = (page: Page, name: string | RegExp) => page.locator(".act-btn", { hasText: name }).click();

test("Flora recibe en su carpa y la búsqueda de tallas llena la mesa", async ({ page }) => {
  await trail(page, { statues: [0, 1], garden: 0, dry: 60, rains: 0, told: 0, best: {} });
  const door = await spot(page, "tent");
  await act(page, /Carpa de Flora/, door.x, door.z + 0.7);
  await expect.poll(() => engine(page, (e) => e.place)).toBe("tent");
  await chat(page, "Flora");
  await answer(page, "¿Qué es el Halo?");
  await answer(page, "Volver");
  await answer(page, "Buscar tallas antiguas");
  await closeTalk(page);
  // Se sale por la lona al sendero, no al campamento.
  await act(page, /Salir/, 0, 2.5);
  await expect.poll(() => engine(page, (e) => e.place)).toBe("trail");
  expect(await engine(page, (e) => e.quests.dig!.mounds.length)).toBe(5);
  // Con mala racha acumulada, la siguiente aparece en pocas paladas.
  await expect(async () => {
    const at = await engine(page, (e) => e.quests.dig?.mounds.find((m) => !m.dug) ?? null);
    if (at) {
      const left = await engine(page, (e) => e.quests.dig!.shovels);
      await act(page, /Cavar/, at.x + 0.7, at.z);
      await expect.poll(() => engine(page, (e) => e.quests.dig?.shovels ?? 0)).toBeLessThan(left);
    }
    expect(await engine(page, (e) => e.quests.save.statues.size)).toBe(3);
  }).toPass({ timeout: 40_000 });
  await tent(page);
  await chat(page, "Flora");
  await expect(talk(page)).toContainText("tres primeras");
  await answer(page, "¡Hasta luego!");
  const table = await spot(page, "altar");
  await act(page, /Ver las tallas/, table.x, table.z + 0.4);
  await expect(page.locator(".act-stats")).toContainText("3/19");
  await expect(page.locator(".act-caption")).toContainText("El Halo");
  await leave(page, "Siguiente");
  await expect(page.locator(".act-caption")).toContainText("La Vigía");
  await leave(page, "Volver");
  await expect.poll(() => engine(page, (e) => e.camp!.active)).toBe(false);
});

test("con las diecinueve tallas, Flora entrega el traje de madera", async ({ page }) => {
  await trail(page, { statues: Array.from({ length: 19 }, (_, i) => i), garden: 0, dry: 0, rains: 0, told: 2, best: {} });
  await tent(page);
  await chat(page, "Flora");
  await answer(page, "¡Gracias, Flora!");
  await expect(page.getByText("¡Traje nuevo!")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Madera del Halo" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("raton-bombero:heroes:v1"))).toContain("wood");
});

test("la última clase del huerto: pala, abeja, flores y Flora desbloqueada", async ({ page }) => {
  await trail(page, { statues: [], garden: 2, dry: 0, rains: 0, told: 0, best: {} });
  await tent(page);
  await chat(page, "Flora");
  await answer(page, "Ayudar en el huerto");
  await answer(page, "¡Vamos!");
  await engine(page, (e) => e.changePlace("trail"));
  expect(await engine(page, (e) => e.npcs.some((n) => n.id === "flora"))).toBe(true);
  // La pala se toma en los tocones y ocupa el sitio del extintor.
  const stand = await engine(page, (e) => { const f = e.level.furniture.find((o) => o.kind === "tools" && o.variant === 1)!; return { x: f.x, z: f.z }; });
  await act(page, /Tomar pala y maceta/, stand.x, stand.z - 0.8);
  await expect.poll(() => engine(page, (e) => e.quests.armed)).toBe(true);
  for (let flower = 1; flower <= 3; flower++) {
    // Se sigue a Zumba de tramo en tramo.
    await expect.poll(() => engine(page, (e) => {
      const g = e.quests.garden!;
      if (g.phase === "follow" && g.route.length) { e.player.x = g.bee.x; e.player.z = g.bee.z; }
      return g.phase;
    }), { timeout: 40_000, intervals: [100] }).toBe("bloom");
    await expect(async () => {
      await engine(page, (e) => { const f = e.quests.garden!.blooms[0]; if (f) { e.player.x = f.x + 0.5; e.player.z = f.z; } });
      await page.keyboard.press("Space", { delay: 120 });
      expect(await engine(page, (e) => e.quests.garden!.phase)).toBe("carry");
    }).toPass();
    expect(await engine(page, (e) => (e as unknown as { spraying: boolean }).spraying)).toBe(false);
    await expect(async () => {
      await engine(page, (e) => {
        const g = e.quests.garden!;
        const plots = e.level.furniture.filter((f) => f.kind === "plot").sort((a, b) => a.variant - b.variant);
        const p = plots[g.beds.indexOf(null)];
        if (g.phase === "carry") { e.player.x = p.x; e.player.z = p.z + 1; }
      });
      await page.keyboard.press("Space", { delay: 120 });
      expect(await engine(page, (e) => e.quests.garden!.phase)).not.toBe("carry");
    }).toPass();
    expect(await engine(page, (e) => e.quests.garden!.left)).toBe(3 - flower);
  }
  await answer(page, "¡Qué ilusión!");
  await expect(page.getByText("¡Personaje nuevo!")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Flora" })).toBeVisible();
  expect(await engine(page, (e) => [e.quests.save.garden, e.quests.armed])).toEqual([3, false]);
});

test("hablar con Flora en el huerto devuelve el extintor", async ({ page }) => {
  await trail(page);
  await tent(page);
  await chat(page, "Flora");
  await answer(page, "Ayudar en el huerto");
  await answer(page, "¡Vamos!");
  await engine(page, (e) => e.changePlace("trail"));
  const stand = await engine(page, (e) => { const f = e.level.furniture.find((o) => o.kind === "tools" && o.variant === 1)!; return { x: f.x, z: f.z }; });
  await act(page, /Tomar pala y maceta/, stand.x, stand.z - 0.8);
  await expect.poll(() => engine(page, (e) => e.quests.armed)).toBe(true);
  await chat(page, "Flora");
  await answer(page, "Dejarlo y recuperar el extintor");
  await expect.poll(() => engine(page, (e) => [e.quests.armed, e.quests.garden])).toEqual([false, null]);
});

test("Encino avisa del humo, llueve solo sobre el foco y él lo encuentra normal", async ({ page }) => {
  await trail(page);
  await chat(page, "Encino");
  await answer(page, "¿Algún foco?");
  await answer(page, "Voy a mirar");
  await expect.poll(() => engine(page, (e) => e.quests.smoke?.phase)).toBe("fire");
  await engine(page, (e) => { const s = e.quests.smoke!; e.player.x = s.x + 2.8; e.player.z = s.z + 1.4; });
  await expect.poll(() => engine(page, (e) => [e.quests.smoke?.phase, e.quests.busy])).toEqual(["rain", true]);
  await expect.poll(() => engine(page, (e) => e.quests.smoke?.phase), { timeout: 20_000 }).toBe("done");
  await chat(page, "Encino");
  await expect(talk(page)).toContainText(/común|lluvia|sendero/i);
  await answer(page, "Qué sitio más raro");
  expect(await engine(page, (e) => [e.quests.smoke, e.quests.save.rains])).toEqual([null, 1]);
});

test("pícnic con invitado, paletas, nubes y competencia de pesca", async ({ page }) => {
  await trail(page);
  const cloth = await spot(page, "picnic");
  await act(page, /pícnic/, cloth.x, cloth.z + 1.2);
  await answer(page, /Invitar a/);
  await expect.poll(() => engine(page, (e) => e.camp!.phase), { timeout: 12_000 }).toBe("act");
  expect(await engine(page, (e) => e.guest?.name)).toBeTruthy();
  for (const bite of ["Probar tarta", "Probar uvas", "Probar sandía", "Brindar", "Recoger"]) await page.locator(".act-btn.is-main", { hasText: bite }).click({ timeout: 8000 });
  await expect.poll(() => engine(page, (e) => [e.camp!.active, e.guest])).toEqual([false, null]);

  const court = await spot(page, "paddles");
  await act(page, /paletas/, court.x - 1.7, court.z);
  await answer(page, /Invitar a/);
  await expect.poll(() => engine(page, (e) => e.camp!.phase), { timeout: 12_000 }).toBe("act");
  // Golpear mirando la barra, como haría cualquiera.
  await page.evaluate(() => {
    const e = (window as unknown as { __engine: { camp: { act: { k: number; toMe: boolean } | null }; activityPress(d: boolean): void } }).__engine;
    const timer = setInterval(() => { const a = e.camp.act; if (!a) { clearInterval(timer); return; } if (a.toMe && a.k > 0.82 && a.k < 1) { e.activityPress(true); e.activityPress(false); } }, 15);
  });
  await expect.poll(() => engine(page, (e) => e.camp!.act?.rally ?? 0), { timeout: 20_000 }).toBeGreaterThan(3);
  await leave(page, "Dejarlo");

  const quilt = await spot(page, "clouds");
  await act(page, /nubes/, quilt.x - 0.4, quilt.z + 1);
  await expect(page.locator(".act-btn.is-main")).toHaveText("¿Qué ves?", { timeout: 12_000 });
  await leave(page, "Levantarse");
  await expect.poll(() => engine(page, (e) => e.camp!.active)).toBe(false);

  const rod = await spot(page, "fishing");
  await act(page, /Pescar/, rod.x + 0.7, rod.z + 0.3);
  await answer(page, /Competir con/);
  await expect(page.locator(".act-stats")).toContainText("Tiempo", { timeout: 12_000 });
  await engine(page, (e) => { e.camp!.derby!.left = 0.5; });
  await expect(page.locator(".act-result")).toContainText("contra");
  await leave(page, "Recoger");
});

test("los minijuegos se abren, se juegan y se cierran; los de bichos piden compañía", async ({ page }) => {
  await trail(page);
  const house = await spot(page, "birds");
  await act(page, /pájaros/, house.x + 0.8, house.z + 0.5);
  await expect(page.locator(".act-caption")).toContainText("Lola o Anya");
  expect(await engine(page, (e) => e.arcade)).toBeNull();

  const counter = await spot(page, "gallery");
  await act(page, /arco/, counter.x, counter.z + 0.2);
  await expect(page.locator(".act-stats")).toContainText("Ronda");
  await page.waitForTimeout(900);
  await page.keyboard.down("KeyE");
  await page.waitForTimeout(700);
  await page.keyboard.up("KeyE");
  await expect(page.locator(".act-stats")).toContainText("Flechas3");
  await leave(page, "Dejarlo");
  await expect.poll(() => engine(page, (e) => e.arcade)).toBeNull();

  const boat = await spot(page, "canoe");
  await act(page, /canoas/, boat.x, boat.z + 1.1);
  await expect.poll(() => page.locator(".act-stats").innerText(), { timeout: 15_000 }).not.toContain("420 m");
  // La pausa congela la carrera y al volver sigue en ella.
  await page.getByRole("button", { name: "Pausa" }).click();
  await button(page, /^Seguir|^Continuar/).click();
  await leave(page, "Dejarlo");

  await engine(page, (e) => { e.changePlace("camp"); e.setMate("lola"); e.changePlace("trail"); });
  await chat(page, "Lola");
  await answer(page, "¿Jugamos?");
  await answer(page, "Vuelo de pájaros");
  await expect.poll(() => engine(page, (e) => e.arcade?.id)).toBe("birds");
  // Un aleteo y al suelo: acaba, y se puede repetir.
  await page.waitForTimeout(700);
  await page.keyboard.press("Space", { delay: 60 });
  await expect(page.locator(".act-btn.is-main")).toHaveText("Otra vez", { timeout: 15_000 });
  await page.waitForTimeout(700);
  await leave(page, "Otra vez");
  await expect.poll(() => engine(page, (e) => e.arcade?.over)).toBe(false);
  await leave(page, "Dejarlo");
  for (const [name, id] of [["Carrera de caracoles", "snails"], ["Salto de abejas", "bees"]]) {
    await chat(page, "Lola");
    await answer(page, "¿Jugamos?");
    await answer(page, name);
    await expect.poll(() => engine(page, (e) => e.arcade?.id)).toBe(id);
    await expect(page.locator(".act-stats")).toBeVisible();
    await leave(page, "Dejarlo");
    await expect.poll(() => engine(page, (e) => e.arcade)).toBeNull();
  }
});
