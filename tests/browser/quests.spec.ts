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
/** Responde como quien juega: cuando la respuesta ya se ve. */
const answer = async (page: Page, pick: string) => {
  await expect.poll(() => page.evaluate((id) => { const t = (window as Loose).__engine.talk; if (!t.scenarioDialogue?.options) t.advanceDialogue(); return t.dialogueOptionsAge > 0.25 && !!t.scenarioDialogue?.options?.some((o: Loose) => o.id === id); }, pick), { timeout: 30_000 }).toBe(true);
  await page.evaluate((id) => (window as Loose).__engine.chats.chooseDialogue(id), pick);
};
test.use({ viewport: { width: 390, height: 844 } });

test("partida nueva: el acto 1 se abre de a poco, misión a misión, hasta el Forestal", async ({ page }) => {
  test.slow(); // recorre catorce misiones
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
  await engine(page, (e) => { e.mishaps.update = () => {}; }); // los incidentes salen al azar y esconden la tarjeta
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
  await expect(card(page)).toContainText("Humo en la esquina");
  // El papelero humea; al acercarse se explica la letra y, al aceptar, prende.
  await engine(page, (e) => { Object.assign(e.player, { x: -19.6, z: 7.5 }); });
  await answer(page, "story:smoke");
  await expect.poll(() => engine(page, (e) => e.fires.length)).toBe(1);
  await engine(page, (e) => e.firefight.extinguishFire(e.fires[0]));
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
  await expect(card(page)).toContainText("Mantención");
  await engine(page, (e) => { for (let i = 0; i < 4; i++) e.shops.jot({ kind: "riser" }); });
  await expect(card(page)).toContainText("Caras del barrio");
  await button(page, "Abrir mochila").click({ force: true });
  const bag = page.getByRole("dialog", { name: "Mochila" });
  await expect(bag.getByRole("tab", { name: "Emblemas" })).toHaveCount(0);
  await expect(bag.getByRole("tab", { name: "Colección" })).toHaveCount(0);
  await bag.getByRole("button", { name: /^Cámara Polaroid/ }).click();
  await engine(page, (e) => e.photos.shootCamera());
  await page.keyboard.press("Escape");
  // Un retrato por sector: repetir plaza no suma.
  const face = (x: number, z: number) => page.evaluate(([px, pz]) => { const e = (window as Loose).__engine, n = e.npcs.find((o: Loose) => o.name === "Burbuja"); Object.assign(n, { x: px, z: pz }); e.stage.shot("Burbuja"); }, [x, z]);
  for (const [x, z] of [[0, -4], [1, -5], [-45, -6], [45, -6], [-66, -6]]) await face(x, z);
  await expect(card(page)).toContainText("Caras del barrio");
  await face(66, -6);
  await expect(card(page)).toContainText("Verde que aguanta");
  // Flores, macetas y premios: andando hasta cada punto y usando la acción.
  for (const [id, next] of [["flores", "Las macetas de la 19"], ["macetas", "Premios bajo el cemento"], ["premios", "La Capitana te espera"]]) {
    await expect.poll(() => page.evaluate((q) => (window as Loose).__engine.cares.care.openOf(q).length, id)).toBe(4);
    for (let left = 3; left >= 0; left--) {
      await page.evaluate((q) => { const e = (window as Loose).__engine, p = e.cares.care.openOf(q)[0]; Object.assign(e.player, { x: p.x + 0.7, z: p.z + 0.3, vx: 0, vz: 0 }); e.cares.care.options().find((o: Loose) => o.id.includes(q)).run(); }, id);
      await expect.poll(() => page.evaluate((q) => (window as Loose).__engine.cares.care.openOf(q).length, id), { timeout: 30_000 }).toBe(left);
    }
    await expect(card(page)).toContainText(next);
  }
  await expect(card(page)).toContainText("La Capitana te espera");
  // El Metro sigue cerrado hasta que lo diga ella.
  expect(await engine(page, (e) => e.triumph.allow("forest"))).toBe(false);
  await engine(page, (e) => e.trips.travel("site", null, false, "bomberos19"));
  await expect.poll(() => engine(page, (e) => e.level.wing)).toBe("bomberos19"); await curtainUp(page);
  await engine(page, (e) => { Object.assign(e.player, { x: -8.2, z: 4.2 }); });
  expect(await engine(page, (e) => e.stage.options().map((o: Loose) => o.id))).toEqual(["act-premios"]);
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

test("acto 2: del té de Anya al ataque, el Halo se abre y el bosque se salva", async ({ page }) => {
  test.slow(); // recorre diecisiete
  const before = ["turno", "vecinos", "puertas", "mapa", "limpia", "humo", "juego", "pizarra", "mantencion", "retrato", "flores", "macetas", "premios", "orden", "metro"];
  await seed(page, "libre", { edicion: 2, vistos: ["recluta", "bosque"], hechas: before, cuenta: {}, llaves: [], quitadas: [], abiertas: ["forest"] });
  await page.addInitScript(() => { if (!localStorage.getItem("raton-bombero:zones:v1")) localStorage.setItem("raton-bombero:zones:v1", '["centro","forest"]'); });
  await openMenu(page);
  await button(page, /^Aventura/).click();
  await page.getByRole("dialog", { name: "Elegir lugar" }).getByRole("button", { name: /^Forestal / }).click();
  await button(page, /^¡Vamos!/).click();
  await expect.poll(() => engine(page, (e) => e.scenarioId)).toBe("forest");
  await skipScene(page); await curtainUp(page); await hush(page);
  const done = () => page.evaluate(() => (JSON.parse(localStorage.getItem("patitas-actos:v1")!) as { hechas: string[] }).hechas);
  const jump = async (title: string, ids: string[]) => { await page.evaluate((list) => { const e = (window as Loose).__engine; for (const [kind, id, n] of list) for (let i = 0; i < (n ?? 1); i++) e.course.note({ kind, id }); }, ids.map((s) => s.split(":").map((v, i) => i === 2 ? Number(v) : v)) as Loose); await expect(card(page)).toContainText(title); };
  await expect(card(page)).toContainText("Té y presentaciones");
  expect(await engine(page, (e) => e.trips.passages().length)).toBe(0);
  // Anya, en su casona; Nickolai, afuera.
  await engine(page, (e) => e.trips.travel("cabin")); await expect.poll(() => engine(page, (e) => e.place)).toBe("cabin"); await curtainUp(page);
  await engine(page, (e) => e.chats.talkToScenarioRabbit(e.npcs.find((n: Loose) => n.name === "Anya")));
  await expect(page.locator(".talk-layer")).toContainText("19"); await hush(page);
  await engine(page, (e) => e.trips.travel("camp")); await expect.poll(() => engine(page, (e) => e.place)).toBe("camp"); await curtainUp(page);
  const fox = () => engine(page, (e) => e.chats.talkToScenarioRabbit(e.fox.npc));
  await fox(); await hush(page);
  await expect(card(page)).toContainText("La letra A");
  await jump("Mejora tu equipo", ["wave"]);
  // Subir niveles de verdad: A y uno general.
  await engine(page, (e) => { e.coins.add(60); const n = e.npcs.find((o: Loose) => o.role === "bombero"); e.upgrades.choose("train:A", n); e.upgrades.choose("train:control", n); });
  await hush(page);
  await expect(card(page)).toContainText("Un encargo de la brigada");
  await jump("Manos a la huerta", ["mission"]);
  await jump("Gana un emblema", ["play:grapes", "play:carrots", "play:chop"]);
  await jump("Sal con Lola", ["rank"]);
  await jump("Pájaros, caracoles y abejas", ["mate"]);
  await jump("Clase de Flora", ["play:birds", "play:snails", "play:bees"]);
  await jump("Sin asustar a nadie", ["garden"]);
  // Tres animales de verdad, los que haya en el bosque.
  const kinds = await engine(page, (e) => [...new Set(e.fauna.beasts.map((b: Loose) => b.rig.kind.name as string))]);
  expect(kinds.length).toBeGreaterThanOrEqual(3);
  await page.evaluate((list) => { for (const k of list as string[]) (window as Loose).__engine.stage.shot(k); }, kinds);
  await expect(card(page)).toContainText("Las tallas de los pudús");
  expect(await engine(page, (e) => e.course.goal !== undefined && !!e.course.lessonHud().lead)).toBe(true);
  expect(await engine(page, (e) => e.stage.relics())).toContain("Zumba");
  await expect(card(page)).toContainText("Detrás del Halo");
  // Recién ahora el aro se puede cruzar.
  expect(await engine(page, (e) => e.trips.passages().map((p: Loose) => p.to))).toEqual(["ancient"]);
  await engine(page, (e) => e.trips.travel("ancient")); await expect.poll(() => engine(page, (e) => e.place)).toBe("ancient"); await curtainUp(page);
  await skipScene(page);
  await engine(page, (e) => { e.stage.shot(e.fauna.beasts[0].rig.kind.name); Object.assign(e.player, { x: 4, z: -8.5 }); });
  await expect.poll(() => engine(page, (e) => e.stage.options().map((o: Loose) => o.id))).toEqual(["act-brote"]);
  await engine(page, (e) => e.stage.options()[0].run());
  await hush(page);
  await expect(card(page)).toContainText("Traído del otro lado");
  await engine(page, (e) => e.trips.travel("camp")); await expect.poll(() => engine(page, (e) => e.place)).toBe("camp"); await curtainUp(page);
  await engine(page, (e) => e.chats.talkToScenarioRabbit(e.npcs.find((n: Loose) => n.name === "Lola")));
  await expect(page.locator(".talk-layer")).toContainText("foto"); await hush(page);
  await engine(page, (e) => { const n = { ...e.npcs.find((o: Loose) => o.name === "Lola"), id: "flora", name: "Flora" }; e.chats.talkToScenarioRabbit(n); });
  await hush(page);
  await expect(card(page)).toContainText("Huele raro");
  // El ataque: no se gana, no cuesta nada y termina con los campistas.
  await fox(); await answer(page, "story:raid");
  await expect.poll(() => engine(page, (e) => e.fires.length)).toBeGreaterThan(1);
  const coins = await engine(page, (e) => e.coins.left);
  await engine(page, (e) => { e.stage.raid.time = 54; });
  await expect.poll(() => engine(page, (e) => !e.stage.raid && !e.fires.length && !e.scenarioTimedOut), { timeout: 90_000 }).toBe(true);
  expect(await engine(page, (e) => e.coins.left)).toBeGreaterThanOrEqual(coins);
  expect(await done()).toContain("ataque"); expect(await done()).not.toContain("alta"); // queda la despedida
  await hush(page);
  await fox(); await answer(page, "story:home");
  await expect.poll(() => engine(page, (e) => e.scenarioId), { timeout: 60_000 }).toBe("centro");
  expect(await done()).toContain("alta");
});
