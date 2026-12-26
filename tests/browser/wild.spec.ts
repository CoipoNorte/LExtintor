import type { Page } from "@playwright/test";
import { button, enterMode, expect, openMenu, test } from "./helpers";

type P = { x: number; z: number };
type Npc = P & { name: string; role: string | null };
type Inner = {
  player: P; npcs: Npc[]; place: string; mate: string | null; pal: { kind: string; npc: Npc } | null; helpers: Array<{ kind: string; npc: Npc }>;
  passages(): Array<P & { to: string }>; changePlace(to: string): void; talkToScenarioRabbit(npc: Npc): void; promptKind: string | null; /** Tras una charla, la acción tarda un poco en volver. */ actionCooldown: number; flight: object | null;
  guide: { awe: object | null; caption: { name: string } | null; stopAndLook(name: string): void } | null;
  sky: { climate: { id: string }; clock: () => number } | null; reader: { root: { visible: boolean } } | null;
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
  await expect.poll(() => engine(page, (e) => e.helpers.length)).toBeGreaterThan(1);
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
const talkToLola = (page: Page) => engine(page, (e) => { const { npc } = e.helpers.find((h) => h.kind === "lola")!; e.player.x = npc.x + 1; e.player.z = npc.z; e.talkToScenarioRabbit(npc); });
/** Se pone en el paso y pulsa acción, como en una partida. */
async function cross(page: Page, to: string) {
  await expect.poll(() => engine(page, (e) => { const way = e.passages()[e.passages().length - 1]; e.player.x = way.x; e.player.z = way.z; return e.actionCooldown === 0 && e.promptKind; })).toBe("door");
  await page.keyboard.press("KeyE", { delay: 150 });
  await expect.poll(() => engine(page, (e) => e.place)).toBe(to);
}

test("Lola enseña, acompaña por el sendero hasta el bosque antiguo y vuelve", async ({ page }) => {
  await camp(page);
  await talkToLola(page);
  await expect(talk(page)).toContainText("Lola");
  await answer(page, "Cuéntame algo");
  await answer(page, "El centro de datos");
  await answer(page, "Otro tema");
  await answer(page, "Volver");
  await answer(page, "Acompáñame");
  await closeTalk(page);
  await expect(page.getByLabel("Lola te acompaña")).toBeVisible();
  // A la Pradera se pasa andando: mismo mapa, sin telón, y Lola viene detrás.
  await engine(page, (e) => { e.player.x = 0; e.player.z = 41.4; e.pal!.npc.x = 0.6; e.pal!.npc.z = 40.4; });
  await page.keyboard.down("KeyS"); await page.keyboard.down("KeyA");
  await expect.poll(() => engine(page, (e) => e.player.z)).toBeGreaterThan(47);
  await page.keyboard.up("KeyS"); await page.keyboard.up("KeyA");
  expect(await engine(page, (e) => [e.place, e.pal?.kind, e.npcs.some((n) => n.name === "Alba")])).toEqual(["camp", "lola", true]);
  // Una parada para mirar: sale su texto y se corta al moverse.
  await engine(page, (e) => { e.guide!.stopAndLook("Lola"); });
  await expect(page.locator(".act-caption")).toContainText("Lola");
  await page.waitForTimeout(1300);
  await page.keyboard.down("KeyW");
  await expect.poll(() => engine(page, (e) => e.guide!.awe)).toBeNull();
  await page.keyboard.up("KeyW");
  await cross(page, "ancient");
  await button(page, "Saltar").click();
  await expect.poll(() => engine(page, (e) => e.flight)).toBeNull();
  expect(await engine(page, (e) => [e.pal?.kind, e.npcs.length])).toEqual(["lola", 7]);
  // Cambia el momento de la hora: destello y tiempo nuevo.
  const flash = page.waitForSelector(".engine-fade.flash", { state: "attached" });
  await engine(page, (e) => { const before = e.sky!.climate.id; e.sky!.clock = () => (before === "luciernagas" ? 5 : 45); });
  await flash;
  await expect.poll(() => engine(page, (e) => e.sky!.climate.id)).toMatch(/luciernagas|neblina/);
  await cross(page, "camp");
  expect(await engine(page, (e) => e.player.z)).toBeGreaterThan(60);
  await expect.poll(() => engine(page, (e) => [e.place, e.pal?.kind])).toEqual(["camp", "lola"]);
});

test("Anya se niega a acompañar a Momo", async ({ page }) => {
  await camp(page);
  await engine(page, (e) => e.changePlace("cabin"));
  await engine(page, (e) => { const n = e.npcs[0]; e.player.x = n.x; e.player.z = n.z + 1.2; e.talkToScenarioRabbit(n); });
  await answer(page, "Acompáñame");
  await expect(talk(page)).toContainText("¿Acompañarte?");
  expect(await engine(page, (e) => e.mate)).toBeNull();
});

test("Anya acompaña a Nickolai y vuelve a la casona al despedirse", async ({ page }) => {
  await camp(page, "fox");
  await engine(page, (e) => e.changePlace("cabin"));
  await engine(page, (e) => { const n = e.npcs[0]; e.player.x = n.x; e.player.z = n.z + 1.2; e.talkToScenarioRabbit(n); });
  await answer(page, "Acompáñame");
  await closeTalk(page);
  await engine(page, (e) => e.changePlace("camp"));
  await expect(page.getByLabel("Anya te acompaña")).toBeVisible();
  expect(await engine(page, (e) => e.reader?.root.visible ?? false)).toBe(false);
  await engine(page, (e) => { const { npc } = e.pal!; e.player.x = npc.x + 1; e.player.z = npc.z; e.talkToScenarioRabbit(npc); });
  await answer(page, "Despedir");
  await expect.poll(() => engine(page, (e) => [e.mate, e.helpers.some((h) => h.kind === "anya")])).toEqual([null, false]);
});
