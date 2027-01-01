import type { Page } from "@playwright/test";
import { button, curtainUp, expect, openMenu, pause, pauseButton, skipScene, test } from "./helpers";

type Cut = { from: string; to: string; kind: string; covered: boolean };
type Host = { __cuts: Cut[]; __kinds: string[]; __engine: Loose };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loose = any;
const engine = <T>(page: Page, run: (e: Loose) => T) => page.evaluate(`(${run})(window.__engine)`) as Promise<T>;

/** En cada cambio del documento se mira qué escena hay y si el telón la tapaba. */
async function watch(page: Page) {
  await page.evaluate(() => {
    const host = window as unknown as Host, e = host.__engine;
    host.__cuts = []; host.__kinds = [];
    const scene = () => {
      const stage = document.querySelector(".cine-roof") ? "final" : document.querySelector(".cine-intro") ? "entrada" : document.querySelector(".home") ? "portada" : "partida";
      return `${stage}/${e.demo ? "" : `${e.scenarioId ?? "torre"}:${e.tutorial ? "academia" : e.level.floor}:${e.place}:${e.level.wing ?? ""}`}/${e.arcade?.id ?? ""}`;
    };
    let was = scene(), last = "";
    const look = () => {
      const veil = document.querySelector<HTMLElement>(".scene-veil")!, now = scene(), on = veil.classList.contains("on");
      if (on && last !== veil.dataset.kind) host.__kinds.push(veil.dataset.kind!);
      last = on ? veil.dataset.kind! : "";
      if (now !== was) { host.__cuts.push({ from: was, to: now, kind: veil.dataset.kind!, covered: on }); was = now; }
    };
    new MutationObserver(look).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
    const beat = () => { look(); requestAnimationFrame(beat); };
    beat();
  });
}
const cuts = (page: Page) => page.evaluate(() => (window as unknown as Host).__cuts);
const open = curtainUp;
async function smooth(page: Page, atLeast: number) {
  await open(page);
  const all = await cuts(page);
  expect(all.length).toBeGreaterThanOrEqual(atLeast);
  expect(all.filter((cut) => !cut.covered), "cambios a la vista").toEqual([]);
}
const phone = { viewport: { width: 390, height: 844 } };
test.use(phone);

test("el turno del Edificio X cambia de pantalla siempre tras el telón", async ({ page }) => {
  await openMenu(page); await watch(page);
  await button(page, /^Arcade/).click();
  await button(page, /^Edificio X/).click();
  await skipScene(page);
  await expect(pauseButton(page)).toBeVisible(); await open(page);
  await engine(page, (e) => e.prompts.enterStairs());
  await button(page, /^Subir al piso 02/).click();
  await expect.poll(() => engine(page, (e) => e.floor)).toBe(2); await open(page);
  await engine(page, (e) => { e.floor = 30; e.prompts.enterStairs(); });
  await button(page, /^Subir a la azotea/).click();
  await expect(page.locator(".cine-roof")).toBeVisible(); await open(page);
  await smooth(page, 4);
  expect(await page.evaluate(() => (window as unknown as Host).__kinds)).toEqual(expect.arrayContaining(["fade", "curtain"]));
});

test("zona, local, minijuego y vuelta al menú: cada uno con su transición", async ({ page }) => {
  await openMenu(page); await watch(page);
  await button(page, /^Aventura/).click();
  await page.getByRole("dialog", { name: "Elegir lugar" }).getByRole("button", { name: /^Centro La gran/ }).click();
  await button(page, /^¡Vamos!/).click();
  await skipScene(page); await open(page);
  await engine(page, (e) => e.trips.travel("site", null, false, "bomberos19"));
  await expect.poll(() => engine(page, (e) => e.level.wing)).toBe("bomberos19"); await open(page);
  await engine(page, (e) => e.trips.travel("site"));
  await expect.poll(() => engine(page, (e) => e.level.wing ?? "")).toBe(""); await open(page);
  await engine(page, (e) => e.games.openGame("coffee"));
  await expect.poll(() => engine(page, (e) => e.arcade?.id)).toBe("coffee"); await open(page);
  await engine(page, (e) => e.games.closeArcade());
  await expect.poll(() => engine(page, (e) => e.arcade)).toBeNull(); await open(page);
  await engine(page, (e) => e.trips.metroOut("gasolinera"));
  await expect.poll(() => engine(page, (e) => e.scenarioId)).toBe("gasolinera"); await open(page);
  if (await engine(page, (e) => !!e.talk.inDialogue)) await engine(page, (e) => e.talk.closeScenarioDialogue());
  await pause(page);
  await button(page, "Salir al menú de niveles").click();
  await expect(page.locator(".home")).toBeVisible();
  await smooth(page, 7);
  expect(await page.evaluate(() => (window as unknown as Host).__kinds)).toEqual(expect.arrayContaining(["fade", "curtain", "iris", "wipe"]));
});

test("el Acto 1 se presenta con su tarjeta, una sola vez, y se puede saltar", async ({ page }) => {
  await page.addInitScript(() => { if (sessionStorage.getItem("listo")) return; sessionStorage.setItem("listo", "1"); localStorage.removeItem("raton-bombero:zones:v1"); localStorage.setItem("patitas-historia:v1", "nuevo"); });
  await openMenu(page); await watch(page);
  await button(page, /^Aventura/).click();
  const card = page.locator(".act-card");
  await expect(card).toContainText("Recluta de la 19");
  await expect.poll(() => engine(page, (e) => e.level.wing)).toBe("bomberos19");
  await page.locator(".scene-veil").click({ force: true });
  await expect(page.locator(".talk-layer")).toBeVisible();
  await smooth(page, 1);
  await page.evaluate(() => { localStorage.removeItem("raton-bombero:zones:v1"); localStorage.setItem("patitas-historia:v1", "nuevo"); });
  await page.reload();
  await expect(button(page, /^Arcade/)).toBeEnabled();
  await button(page, /^Aventura/).click();
  await expect(page.locator(".home")).toHaveCount(0);
  await expect(card).toHaveCount(0);
});
