import type { Page } from "@playwright/test";
import { button, enterMode, expect, openMenu, test } from "./helpers";

type P = { x: number; z: number };
type Npc = P & { name: string; role: string | null; rig: { look: { species?: string; cosplay?: string } } };
type Inner = {
  player: P; npcs: Npc[]; place: string; scenarioPoints: number; scenarioWaveActive: boolean; talkFocus: number; actionCooldown: number;
  fox: { ally: { mode: string }; npc: Npc } | null;
  duel: { me: { fires: number; rabbits: number }; them: { fires: number; rabbits: number }; countdown: number } | null;
  cabinDoor(): P; climbY: number; talkToScenarioRabbit(npc: Npc): void; promptKind: string | null;
};
const engine = <T,>(page: Page, run: (e: Inner) => T) => page.evaluate(`(${run.toString()})(window.__engine)`) as Promise<T>;

async function camp(page: Page, hero?: string) {
  if (hero) await page.addInitScript((id) => {
    localStorage.setItem("raton-bombero:heroes:v1", JSON.stringify([id]));
    localStorage.setItem("raton-bombero:skin:v1", id);
  }, hero);
  await openMenu(page);
  await button(page, /^Iniciar turno/).click();
  await enterMode(page, /^Forestal/);
  await expect.poll(() => engine(page, (e) => !!e.fox)).toBe(true);
}
const talk = (page: Page) => page.locator(".talk-layer");
/** Pasa el texto con la tecla de acción hasta que aparecen las respuestas. */
async function toAnswers(page: Page) {
  await expect(async () => {
    if (!await page.getByRole("group", { name: "Respuestas" }).isVisible()) await page.keyboard.press("KeyE");
    await expect(page.getByRole("group", { name: "Respuestas" })).toBeVisible({ timeout: 400 });
  }).toPass();
}
async function answer(page: Page, name: string | RegExp) {
  await page.waitForTimeout(300); // margen contra toques accidentales
  await talk(page).getByRole("button", { name }).click();
}
const talkToFox = (page: Page) => engine(page, (e) => { e.player.x = e.fox!.npc.x + 1; e.player.z = e.fox!.npc.z; e.talkToScenarioRabbit(e.fox!.npc); });

test("Nickolai acompaña si se le pide y se despide; hablar esconde el resto de la interfaz", async ({ page }) => {
  await camp(page);
  await talkToFox(page);
  await expect(talk(page)).toContainText("Nickolai");
  await expect(page.locator(".hud-column")).toHaveCount(0);
  await expect.poll(() => engine(page, (e) => e.talkFocus)).toBeGreaterThan(0.8);
  await toAnswers(page);
  await answer(page, "Acompáñame");
  await expect.poll(() => engine(page, (e) => e.fox!.ally.mode)).toBe("follow");
  await expect(async () => { await page.keyboard.press("KeyE"); await expect(talk(page)).toHaveCount(0, { timeout: 300 }); }).toPass();
  await expect(page.getByLabel("Nickolai te acompaña")).toBeVisible();
  // Se le deja lejos: viene.
  await engine(page, (e) => { e.player.x = 0; e.player.z = 14; });
  await expect.poll(() => engine(page, (e) => Math.hypot(e.fox!.npc.x - e.player.x, e.fox!.npc.z - e.player.z))).toBeLessThan(3);
  await talkToFox(page);
  await toAnswers(page);
  await expect(talk(page).getByRole("button", { name: "Acompáñame" })).toHaveCount(0);
  // Con teclado: abajo hasta «Despedir» y acción.
  await page.waitForTimeout(300);
  for (let i = 0; i < 5 && !(await talk(page).locator('[data-cursor="true"]').innerText()).includes("Despedir"); i++) await page.keyboard.press("ArrowDown");
  await page.keyboard.press("KeyE");
  await expect.poll(() => engine(page, (e) => e.fox!.ally.mode)).toBe("roam");
});

test("se entra en la casona, se gana el desafío y Nickolai queda disponible", async ({ page }) => {
  await camp(page);
  await engine(page, (e) => { const d = e.cabinDoor(); e.npcs = e.npcs.filter((n) => n === e.fox!.npc); e.scenarioPoints = 77; e.fox!.npc.x = 12; e.fox!.npc.z = 10; e.player.x = d.x; e.player.z = d.z; });
  await expect.poll(() => engine(page, (e) => e.promptKind)).toBe("door");
  await page.keyboard.press("KeyE", { delay: 150 });
  await expect.poll(() => engine(page, (e) => e.place)).toBe("cabin");
  await engine(page, (e) => { e.player.x = e.npcs[0].x; e.player.z = e.npcs[0].z + 1.2; });
  await expect.poll(() => engine(page, (e) => e.promptKind)).toBe("talk");
  await page.keyboard.press("KeyE", { delay: 150 });
  await expect(talk(page)).toContainText("Anya");
  await toAnswers(page);
  await answer(page, "El desafío");
  await toAnswers(page);
  await answer(page, /^Fácil/);
  await toAnswers(page);
  await answer(page, "¡Vamos allá!");
  await expect.poll(() => engine(page, (e) => e.place)).toBe("camp");
  expect(await engine(page, (e) => e.scenarioPoints)).toBe(77);
  await expect(page.getByLabel("Marcador del desafío")).toBeVisible();
  await expect.poll(() => engine(page, (e) => e.duel!.countdown)).toBe(0);
  // Con focos completos pero sin conejos todavía no se gana.
  await engine(page, (e) => { e.duel!.me.fires = 10; e.duel!.me.rabbits = 0; });
  await page.waitForTimeout(500);
  expect(await engine(page, (e) => !!e.duel)).toBe(true);
  await engine(page, (e) => { e.duel!.me.rabbits = 3; });
  await expect(page.getByRole("dialog", { name: "Personaje nuevo" })).toContainText("Nickolai");
  await button(page, "Más tarde").click();
  await expect(page.getByRole("dialog", { name: "Resultado del desafío" })).toContainText("¡Le ganaste a Nickolai!");
  await button(page, "Volver al campamento").click();
  await expect(page.locator(".hud-column")).toBeVisible();
  expect(await engine(page, (e) => e.scenarioWaveActive)).toBe(false);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("raton-bombero:heroes:v1")!))).toContain("fox");
});

test("si juegas como Nickolai, en su puesto está Momo disfrazado de él", async ({ page }) => {
  await camp(page, "fox");
  expect(await engine(page, (e) => [e.fox!.npc.name, e.fox!.npc.rig.look.species, e.fox!.npc.rig.look.cosplay])).toEqual(["Momo", "vizcacha", "fox"]);
});

test("un conejo a salvo se para a charlar junto a la escalera", async ({ page }) => {
  await openMenu(page);
  await button(page, /^Iniciar turno/).click();
  await button(page, /^Turno normal/).click();
  await button(page, "Saltar").click();
  await expect(page.getByRole("button", { name: "Pausa", exact: true })).toBeVisible();
  const name = await page.evaluate(() => {
    const e = window.__engine as unknown as { npcs: Array<P & { name: string; state: string }>; level: { stairs: P }; player: P & { facing: number }; reachStairs(n: object): void };
    const n = e.npcs[0];
    n.x = e.level.stairs.x + 1.8; n.z = e.level.stairs.z + 0.4; n.state = "walk";
    e.reachStairs(n);
    e.player.x = n.x + 0.9; e.player.z = n.z; e.player.facing = -Math.PI / 2;
    return n.name;
  });
  await expect.poll(() => page.evaluate(() => window.__engine.promptKind)).toBe("talk");
  await page.keyboard.press("KeyE", { delay: 150 });
  await expect(talk(page)).toContainText(name);
  await toAnswers(page);
  await answer(page, "¡Hasta luego!");
  await expect(talk(page)).toHaveCount(0);
});
