import type { Page } from "@playwright/test";
import { button, curtainUp, expect, openMenu, pause, skipScene, test } from "./helpers";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loose = any;
const engine = <T>(page: Page, run: (e: Loose) => T) => page.evaluate(`(${run})(window.__engine)`) as Promise<T>;
const card = (page: Page) => page.getByRole("region", { name: "Misión de la historia" });
/** Un guardado a medida, antes de abrir el juego. */
const seed = (page: Page, story: string, acts: object | null) => page.addInitScript(([at, save]) => {
  if (sessionStorage.getItem("listo")) return;
  sessionStorage.setItem("listo", "1");
  localStorage.removeItem("raton-bombero:zones:v1");
  localStorage.setItem("patitas-historia:v1", at as string);
  if (save) localStorage.setItem("patitas-actos:v1", save as string);
}, [story, acts && JSON.stringify(acts)] as const);
const hush = async (page: Page) => { await engine(page, (e) => e.talk.closeScenarioDialogue()); await expect(page.locator(".talk-layer")).toHaveCount(0); };
/** Todo lo que ofrece cada vecino de aquí, hablándole de verdad. */
const offers = (page: Page) => engine(page, (e) => {
  const ids: string[] = [];
  for (const npc of [...e.npcs]) {
    if (npc.state === "panic") continue;
    e.chats.talkToScenarioRabbit(npc);
    ids.push(...(e.talk.dialogueOptions ?? []).map((o: { id: string }) => o.id));
    e.talk.closeScenarioDialogue();
  }
  return ids;
});
test.use({ viewport: { width: 390, height: 844 } });

test("partida nueva: el acto 1 se abre de a poco, misión a misión, hasta el Forestal", async ({ page }) => {
  await seed(page, "vuelta", { vistos: ["recluta"], hechas: [], cuenta: {}, llaves: [], quitadas: [], abiertas: [] });
  await openMenu(page);
  await button(page, /^Aventura/).click();
  const places = page.getByRole("dialog", { name: "Elegir lugar" });
  await expect(places.locator(".place-card")).toHaveCount(1);
  await places.getByRole("button", { name: /^Centro (La gran|Récord)/ }).click();
  await button(page, /^¡Vamos!/).click();
  await expect(page.locator(".talk-layer")).toBeVisible();
  await hush(page); await curtainUp(page);
  // Ni mochila ni agenda ni opciones de más.
  await expect(card(page)).toContainText("Saluda al barrio");
  await expect(button(page, "Abrir mochila")).toHaveCount(0);
  await pause(page);
  for (const name of [/^Agenda/, /^Mochila/]) await expect(page.getByRole("dialog", { name: "Pausa" }).getByRole("button", { name })).toHaveCount(0);
  await button(page, /^Seguir jugando/).click();
  const shut = /^(shop:|deco:|wear:|cabin:|train:|brigada:(ask|gear|trek|suits)|wave-(yes|out)|play:|care:|errand:|juegos:|buddy-go|mate-)/;
  expect((await offers(page)).filter((id) => shut.test(id))).toEqual([]);
  await expect(card(page)).toContainText("Entra en un local");
  await engine(page, (e) => e.trips.travel("site", null, false, "cafeteria"));
  await expect(card(page)).toContainText("Abre el mapa"); await curtainUp(page);
  await engine(page, (e) => e.trips.travel("site")); await curtainUp(page);
  await button(page, "Abrir mapa").click({ force: true }); // brilla y late: nunca está quieto
  await page.getByRole("dialog", { name: /Mapa|Centro/ }).getByRole("button", { name: /^(Cerrar|Volver)/ }).first().click();
  await expect(card(page)).toContainText("Una vuelta limpia");
  await expect(button(page, "Abrir mochila")).toBeVisible();
  expect((await offers(page)).some((id) => id.startsWith("care:"))).toBe(true);
  await engine(page, (e) => { for (let i = 0; i < 3; i++) e.shops.jot({ kind: "care" }); });
  await expect(card(page)).toContainText("Un rato de recreo");
  // Dentro de la Lavandería, solo el juego que toca.
  await engine(page, (e) => e.trips.travel("site", null, false, "lavanderia"));
  await expect.poll(() => engine(page, (e) => e.level.wing)).toBe("lavanderia"); await curtainUp(page);
  const games = (await offers(page)).filter((id) => id.startsWith("play:"));
  expect(games).toContain("play:pairs");
  expect(games.filter((id) => !/:(pairs|cafe|words|sums|hide)$/.test(id))).toEqual([]);
  await engine(page, (e) => e.shops.payRound("pairs", 1e6));
  await expect(card(page)).toContainText("La pizarra del día");
  await engine(page, (e) => e.trips.travel("site")); await curtainUp(page);
  await page.getByRole("button", { name: "Pausa", exact: true }).click({ force: true });
  await button(page, /^Agenda/).click();
  const agenda = page.getByRole("dialog", { name: "Agenda" });
  await expect(agenda.getByRole("tab", { name: "Zonas" })).toHaveCount(0);
  await expect(agenda).not.toContainText(/Forestal|Playa|confianza/);
  await agenda.getByRole("button", { name: "Volver" }).click();
  await button(page, /^Seguir jugando/).click();
  await expect(card(page)).toContainText("Caras del barrio");
  await button(page, "Abrir mochila").click({ force: true });
  const bag = page.getByRole("dialog", { name: "Mochila" });
  await expect(bag.getByRole("tab", { name: "Emblemas" })).toHaveCount(0);
  await expect(bag.getByRole("tab", { name: "Colección" })).toHaveCount(0);
  await bag.getByRole("button", { name: /^Cámara Polaroid/ }).click();
  await engine(page, (e) => e.photos.shootCamera());
  await page.keyboard.press("Escape");
  await expect(card(page)).toContainText("La Capitana te espera");
  // El Metro sigue cerrado hasta que lo diga ella.
  expect(await engine(page, (e) => e.triumph.allow("forest"))).toBe(false);
  await engine(page, (e) => e.trips.travel("site", null, false, "bomberos19"));
  await expect.poll(() => engine(page, (e) => e.level.wing)).toBe("bomberos19"); await curtainUp(page);
  await engine(page, (e) => e.chats.talkToScenarioRabbit(e.npcs.find((n: { name: string }) => n.name === "Capitana Raulí")));
  await expect.poll(async () => {
    await engine(page, (e) => { if (!e.talk.scenarioDialogue?.options) e.talk.advanceDialogue(); });
    return page.getByRole("button", { name: /A la orden, capitana/ }).count();
  }).toBe(1);
  await button(page, /A la orden, capitana/).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("patitas-historia:v1"))).toBe("forestal");
  await expect(page.locator(".talk-layer")).not.toContainText("Por la radio");
  await engine(page, (e) => e.trips.chooseTower("story:forest"));
  await expect.poll(() => engine(page, (e) => e.scenarioId)).toBe("forest");
  await hush(page); await curtainUp(page);
  await expect.poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem("patitas-actos:v1")!) as { hechas: string[] }).hechas)).toContain("metro");
  expect((await offers(page)).filter((id) => /^(shop:|cabin:|deco:|brigada:ask|mate-join|play:)/.test(id))).toEqual([]);
});

test("una partida guardada conserva todo y puede empezar la historia sin perder nada", async ({ page }) => {
  await seed(page, "libre", null);
  await openMenu(page);
  await button(page, /^Aventura/).click();
  const places = page.getByRole("dialog", { name: "Elegir lugar" });
  await expect(places.locator(".place-card")).toHaveCount(11);
  await places.getByRole("button", { name: /^Centro (La gran|Récord)/ }).click();
  await button(page, /^¡Vamos!/).click();
  await skipScene(page); await curtainUp(page); await hush(page);
  await expect(button(page, "Abrir mochila")).toBeVisible();
  await expect(card(page)).toHaveCount(0);
  expect((await offers(page)).some((id) => /^care:/.test(id))).toBe(true);
  await button(page, "Abrir mochila").click();
  await expect(page.getByRole("tab")).toHaveCount(4);
  await page.getByRole("dialog", { name: "Mochila" }).getByRole("button", { name: /^Volver al juego/ }).click();
  await pause(page);
  await expect(button(page, /^Agenda/)).toBeVisible();
  await button(page, "Salir al menú de niveles").click();
  await button(page, /^Empezar la Historia/).click();
  await expect(page.locator(".act-card")).toContainText("Recluta de la 19");
  await expect.poll(() => engine(page, (e) => e.level.wing)).toBe("bomberos19");
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem("patitas-actos:v1")!) as { llaves: string[]; abiertas: string[] });
  expect(save.llaves).toContain("todo"); expect(save.abiertas).toContain("forest");
});

test("lo que se entrena se paga con monedas, lo enseñan los vecinos y se juega acompañado", async ({ page }) => {
  await seed(page, "libre", null);
  await openMenu(page);
  await button(page, /^Aventura/).click();
  await page.getByRole("dialog", { name: "Elegir lugar" }).getByRole("button", { name: /^Centro (La gran|Récord)/ }).click();
  await button(page, /^¡Vamos!/).click();
  await skipScene(page); await curtainUp(page); await hush(page);
  // Canelita invita a un café, sale a pasear y juega con quien la saca.
  await engine(page, (e) => e.trips.travel("site", null, false, "cafeteria"));
  await expect.poll(() => engine(page, (e) => e.level.wing)).toBe("cafeteria"); await curtainUp(page);
  // Como quien juega: se lee hasta el final y se responde cuando la respuesta ya se ve.
  const talk = async (pick: string) => {
    if (pick) {
      await expect.poll(() => engine(page, (e) => { if (!e.talk.scenarioDialogue?.options) e.talk.advanceDialogue(); return e.talk.dialogueOptionsAge > 0.25 && !!e.talk.scenarioDialogue?.options; })).toBe(true);
      await page.evaluate((id) => (window as Loose).__engine.chats.chooseDialogue(id), pick);
    } else await engine(page, (e) => e.chats.talkToScenarioRabbit(e.npcs.find((o: Loose) => o.name === "Canelita")));
    return engine(page, (e) => (e.talk.dialogueOptions ?? []).map((o: Loose) => o.id as string));
  };
  expect(await talk("")).not.toContain("buddy-play");
  await talk("buddy-go");
  expect(await engine(page, (e) => e.company.buddy?.name)).toBe("Canelita");
  await hush(page);
  expect(await talk("")).toContain("buddy-play");
  expect(await talk("buddy-play")).toContain("buddy-game:cafe");
  await hush(page);
  const before = await engine(page, (e) => e.purse.of("grano"));
  await engine(page, (e) => e.shops.payRound("cafe", 1e6));
  expect(await engine(page, (e) => e.purse.of("grano"))).toBe(before + 6);
  await talk(""); await talk("buddy-bye");
  expect(await engine(page, (e) => e.company.buddy)).toBeNull();
  await hush(page);
  // Con emblema de confianza se aprende una rama, y se nota en el acto.
  const learned = await page.evaluate(() => {
    const e = (window as Loose).__engine; e.coins.add(500); e.purse.earn("olla", 3);
    const room = e.larder.room, coins = e.coins.left, n = { ...e.npcs[0], name: "Cazuela" };
    e.upgrades.choose("train:branch", n); e.upgrades.choose("train:branch:learn", n); e.upgrades.choose("train:branch:learn", n); e.upgrades.choose("train:branch:learn", n);
    return { more: e.larder.room - room, paid: coins - e.coins.left, level: e.upgrades.skills.branch("bag") };
  });
  expect(learned).toEqual({ more: 2, paid: 20 + 32, level: 2 });
  await hush(page);
  await page.getByRole("button", { name: "Pausa", exact: true }).click({ force: true });
  await button(page, /^Mejoras/).click();
  const sheet = page.getByRole("dialog", { name: "Mi entrenamiento" });
  await expect(sheet.getByRole("list", { name: "General" })).toContainText("Control de focos0 de 40");
  await sheet.getByRole("tab", { name: "Oficios" }).click();
  await expect(sheet.getByRole("list", { name: "Oficios" })).toContainText("Mochila2 de 6");
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "Pausa" })).toBeVisible();
});
