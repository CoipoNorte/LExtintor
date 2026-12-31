import type { Page } from "@playwright/test";
import { button, enterZone, expect, openMenu, test } from "./helpers";

type P = { x: number; z: number };
type Npc = P & { name: string; id: string };
type Spot = P & { kind: string; item: { id: string; variant: number } };
type Inner = {
  player: P; npcs: Npc[]; place: string; mate: string | null; helpers: Array<{ kind: string }>; level: { furniture: Array<P & { kind: string; variant: number }> };
  camp: { spots: Spot[]; active: boolean; phase: string | null; act: { rally?: number; aim?: number; toMe?: boolean } | null; fishing: { derby: { left: number } | null }; near(x: number, z: number): Array<{ spot: Spot }>; start(s: Spot): void } | null;
  arcade: { id: string; over: boolean; score?: number; targets?: Array<{ kind: string }> } | null;
  quests: {
    save: { statues: Set<number>; garden: number; rains: number; told: number }; busy: boolean; tracker: string | null;
    relic: { phase: string; bee: P; route: P[]; mounds: Array<P & { dug: boolean }>; box: number } | null; smoke: (P & { phase: string }) | null;
    armed: boolean;
    garden: { phase: string; left: number; beds: Array<number | null>; bee: P; route: P[]; blooms: P[] } | null;
  };
  actionCooldown: number; promptKind: string | null; promptLabel: string | null; guest: Npc | null; night: boolean;
  changePlace(to: string, tent?: object): void; debugTravel(to: string): void; setMate(kind: string): void; talkToScenarioRabbit(npc: Npc): void;
};
const engine = <T, A = undefined>(page: Page, run: (e: Inner, arg: A) => T, arg?: A) => page.evaluate(`(${run.toString()})(window.__engine, ${JSON.stringify(arg) ?? "undefined"})`) as Promise<T>;

async function trail(page: Page, save?: object) {
  if (save) await page.addInitScript((raw) => { if (!sessionStorage.getItem("sown")) { sessionStorage.setItem("sown", "1"); localStorage.setItem("raton-bombero:trail:v1", raw); } }, JSON.stringify(save));
  await openMenu(page);
  await enterZone(page, /^Forestal/);
  await expect.poll(() => engine(page, (e) => e.helpers.length)).toBeGreaterThan(1);
  await engine(page, (e) => e.debugTravel("meadow"));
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
  type Option = { id: string; label: string | null; actions?: Array<{ label: string | null }> };
  let asks = false;
  await expect.poll(async () => {
    const [current, actions] = await engine(page, (e, to) => {
      e.player.x = to.x; e.player.z = to.z;
      const { promptOptions, promptLabel } = e as unknown as { promptOptions: Option[]; promptLabel: string | null };
      return e.actionCooldown === 0 ? [promptLabel ?? "", (promptOptions.find((o) => o.label === promptLabel)?.actions ?? []).map((a) => a.label ?? "")] as const : ["", []] as const;
    }, { x, z });
    // Un objeto con varias acciones enseña su nombre y las ofrece en el diálogo.
    asks = !label.test(current) && actions.some((a) => label.test(a));
    return asks || label.test(current);
  }, { message: String(label) }).toBe(true);
  await page.keyboard.press("KeyE", { delay: 120 });
  if (asks) await talk(page).getByRole("button", { name: label }).click();
}
const spot = (page: Page, kind: string) => engine(page, (e, k) => { const s = e.camp!.spots.find((o) => o.kind === k && (e.place !== "camp" || o.z > 45) && (k !== "tent" || o.item.variant === 5))!; return { x: s.x, z: s.z }; }, kind);
const tent = (page: Page) => engine(page, (e) => e.changePlace("tent", e.level.furniture.find((f) => f.kind === "tent" && f.variant === 5)!));
const leave = (page: Page, name: string | RegExp) => page.locator(".act-btn, .act-exit").and(page.getByRole("button", { name })).click();

/** Toma lo de los tocones del huerto. */
async function gearUp(page: Page, variant: number, label: RegExp) {
  const stand = await engine(page, (e, v) => { const f = e.level.furniture.find((o) => o.kind === "tools" && o.variant === v)!; return { x: f.x, z: f.z }; }, variant);
  await act(page, label, stand.x, stand.z - 0.8);
  await expect.poll(() => engine(page, (e) => e.quests.armed)).toBe(true);
}
/** Sigue a quien guía hasta el último tramo. `whole`: la ruta entera, sin atajos. */
const follow = (page: Page, which: "garden" | "relic", whole = true) => expect.poll(() => engine(page, (e, to) => {
  const g = e.quests[to.which]!;
  if (!to.whole && g.route.length > 2) g.route.splice(1, g.route.length - 2);
  if (g.phase === "follow" && g.route.length) { e.player.x = g.bee.x; e.player.z = g.bee.z; }
  return g.phase;
}, { which, whole }), { timeout: 90_000, intervals: [100] }).toBe("bloom");

test("Flora recibe en su carpa y habla del Halo", async ({ page }) => {
  await trail(page);
  const door = await spot(page, "tent");
  await act(page, /Carpa de Flora/, door.x, door.z + 0.7);
  await expect.poll(() => engine(page, (e) => e.place)).toBe("tent");
  await chat(page, "Flora");
  await answer(page, "¿Qué es el Halo?");
  await answer(page, "Volver");
  await answer(page, "Buscar estatuillas");
  await answer(page, "¡Vamos!");
  // Se sale por la lona a la Pradera, delante de la carpa, y Flora ya espera en el huerto.
  await act(page, /Salir/, 0, 2.5);
  await expect.poll(() => engine(page, (e) => e.place)).toBe("camp");
  expect(await engine(page, (e) => [e.quests.relic?.phase, e.npcs.some((n) => n.id === "flora")])).toEqual(["tools", true]);
  expect(await engine(page, (e) => e.player.z)).toBeGreaterThan(48);
});

test("arqueología: se sigue a la luciérnaga, se cava, Flora limpia y la mesa se llena", async ({ page }) => {
  // Con mala racha acumulada, la que falta sale casi seguro en tres piezas.
  await trail(page, { statues: [0, 1], garden: 0, dry: 60, rains: 0, told: 0, best: {} });
  await tent(page);
  await chat(page, "Flora");
  await answer(page, "Buscar estatuillas");
  await answer(page, "¡Vamos!");
  await engine(page, (e) => e.debugTravel("meadow"));
  await gearUp(page, 3, /Tomar pala y caja/);
  await expect(page.locator(".act-caption")).toContainText("¡Hey, look!");
  await follow(page, "relic");
  await expect(async () => {
    await engine(page, (e) => { const m = e.quests.relic!.mounds.find((o) => !o.dug); if (m && !e.quests.busy) { e.player.x = m.x + 0.5; e.player.z = m.z; } });
    await page.keyboard.press("Space", { delay: 120 });
    expect(await engine(page, (e) => e.quests.relic!.phase)).toBe("carry");
  }).toPass({ timeout: 25_000 });
  await chat(page, "Flora");
  await answer(page, "¡A limpiar!");
  await expect.poll(() => engine(page, (e) => e.quests.busy)).toBe(true);
  await expect.poll(() => engine(page, (e) => e.quests.relic!.phase), { timeout: 25_000 }).toBe("done");
  expect(await engine(page, (e) => e.quests.save.statues.size)).toBeGreaterThanOrEqual(3);
  await expect(talk(page)).toContainText("tres primeras");
  await answer(page, "Recuperar el extintor");
  await expect.poll(() => engine(page, (e) => [e.quests.armed, e.quests.relic])).toEqual([false, null]);
  await closeTalk(page);
  await tent(page);
  const table = await spot(page, "altar");
  await act(page, /Ver las tallas/, table.x, table.z + 0.4);
  await expect(page.locator(".act-stats")).toContainText("/19");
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
  // A media partida el premio espera a la pausa.
  await page.getByRole("button", { name: "Pausa" }).click();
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
  await engine(page, (e) => e.debugTravel("meadow"));
  expect(await engine(page, (e) => e.npcs.some((n) => n.id === "flora"))).toBe(true);
  // La pala se toma en los tocones y ocupa el sitio del extintor.
  await gearUp(page, 1, /Tomar pala y maceta/);
  for (let flower = 1; flower <= 3; flower++) {
    // Se sigue a Zumba de tramo en tramo.
    await follow(page, "garden", flower === 1);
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
  await page.getByRole("button", { name: "Pausa" }).click();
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
  await engine(page, (e) => e.debugTravel("meadow"));
  await gearUp(page, 1, /Tomar pala y maceta/);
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

test("pícnic con invitado, tenis, nubes y competencia de pesca", async ({ page }) => {
  await trail(page);
  const cloth = await spot(page, "picnic");
  await act(page, /pícnic/, cloth.x, cloth.z + 1.2);
  await answer(page, /Invitar a/);
  await expect.poll(() => engine(page, (e) => e.camp!.phase), { timeout: 12_000 }).toBe("act");
  expect(await engine(page, (e) => e.guest?.name)).toBeTruthy();
  for (const bite of ["Probar tarta", "Probar uvas", "Probar sandía", "Brindar", "Recoger"]) await page.locator(".act-btn.is-main", { hasText: bite }).click();
  await expect.poll(() => engine(page, (e) => [e.camp!.active, e.guest])).toEqual([false, null]);

  const court = await spot(page, "paddles");
  await act(page, /tenis/, court.x - 1.7, court.z);
  await expect.poll(() => engine(page, (e) => (e.arcade as { id?: string } | null)?.id), { timeout: 12_000 }).toBe("tennis");
  await expect(page.locator(".act-stats")).toContainText("Juegos");
  await leave(page, "Dejarlo");
  await expect.poll(() => engine(page, (e) => !e.arcade)).toBe(true);

  const quilt = await spot(page, "clouds");
  await act(page, /nubes/, quilt.x - 0.4, quilt.z + 1);
  await expect(page.locator(".act-btn.is-main")).toContainText("¿Qué ves?", { timeout: 12_000 });
  await leave(page, "Levantarse");
  await expect.poll(() => engine(page, (e) => e.camp!.active)).toBe(false);

  const rod = await spot(page, "fishing");
  await act(page, /Pescar/, rod.x + 0.7, rod.z + 0.3);
  await answer(page, /Competir con/);
  await expect(page.locator(".act-stats")).toContainText("Tiempo", { timeout: 12_000 });
  await engine(page, (e) => { e.camp!.fishing.derby!.left = 0.5; });
  await expect(page.locator(".act-result")).toContainText("contra");
  await leave(page, "Recoger");
});

test("el arco y las canoas se abren, se juegan y se cierran", async ({ page }) => {
  await trail(page);
  const counter = await spot(page, "gallery");
  await act(page, /arco/, counter.x, counter.z + 0.2);
  await expect(page.locator(".act-stats")).toContainText("Ronda");
  await page.waitForTimeout(900);
  await page.keyboard.down("KeyE");
  await page.waitForTimeout(700);
  await page.keyboard.up("KeyE");
  await expect(page.locator(".act-stats")).toContainText("Flechas4");
  await leave(page, "Dejarlo");
  await expect.poll(() => engine(page, (e) => !e.arcade)).toBe(true);

  const boat = await spot(page, "canoe");
  await act(page, /canoas/, boat.x, boat.z + 1.1);
  await expect.poll(() => page.locator(".act-stats").innerText(), { timeout: 15_000 }).not.toContain("420 m");
  // La pausa congela la carrera y al volver sigue en ella.
  await page.getByRole("button", { name: "Pausa" }).click();
  await button(page, /^Seguir|^Continuar/).click();
  await leave(page, "Dejarlo");

});

test("los juegos de bichos piden compañía y se juegan con Lola", async ({ page }) => {
  await trail(page);
  const house = await spot(page, "birds");
  await act(page, /pájaros/, house.x + 0.8, house.z + 0.5);
  await expect(page.locator(".act-caption")).toContainText("Lola o Anya");
  await expect.poll(() => engine(page, (e) => !e.arcade)).toBe(true);

  await engine(page, (e) => { e.setMate("lola"); e.debugTravel("cabin"); });
  await expect.poll(() => engine(page, (e) => e.place)).toBe("cabin");
  await engine(page, (e) => { e.debugTravel("meadow"); });
  await chat(page, "Lola");
  await answer(page, "¿Jugamos?");
  await answer(page, "Vuelo de pájaros");
  await expect.poll(() => engine(page, (e) => e.arcade?.id)).toBe("birds");
  // Un aleteo y al suelo: acaba, y se puede repetir.
  await page.waitForTimeout(700);
  await page.keyboard.press("Space", { delay: 60 });
  await expect(page.locator(".act-btn.is-main")).toContainText("Otra vez", { timeout: 15_000 });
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
    await expect.poll(() => engine(page, (e) => !e.arcade)).toBe(true);
  }
});
