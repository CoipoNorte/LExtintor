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

/** Entra a la Aventura con las misiones hechas hasta `next`, en la zona dada. */
const startAt = async (page: Page, hechas: string[], zones: string[], place: RegExp, id: string) => {
  await seed(page, "libre", { edicion: 4, vistos: ["recluta", "bosque"], hechas, cuenta: {}, llaves: [], quitadas: [], abiertas: [] });
  await page.addInitScript((list) => { localStorage.setItem("raton-bombero:zones:v1", localStorage.getItem("raton-bombero:zones:v1") ?? JSON.stringify(list)); }, zones);
  await openMenu(page);
  await button(page, /^Aventura/).click();
  await page.getByRole("dialog", { name: "Elegir lugar" }).getByRole("button", { name: place }).click();
  await button(page, /^¡Vamos!/).click();
  await expect.poll(() => engine(page, (e) => e.scenarioId)).toBe(id);
  await skipScene(page); await curtainUp(page); await hush(page);
};
const BEFORE_3 = ["turno", "vecinos", "puertas", "mapa", "limpia", "humo", "juego", "pizarra", "mantencion", "retrato", "flores", "macetas", "premios", "orden", "metro", "bienvenida", "practica", "mejora", "brigada", "huerta", "emblema", "lola", "paseo", "flora", "animales", "pudu", "halo", "regalos", "ataque", "alta"];
const ACT_3 = ["informe", "torre", "mundo", "gas-hola", "gas-turno", "gas-derrame", "gas-b", "gas-ola", "gas-campo", "gas-fotos", "datos-hola", "datos-sala", "datos-fila", "datos-c", "datos-ola", "datos-campo", "datos-fotos", "datos-pruebas", "general3", "techo"];
const ACT_4 = ["calor", "refuerzos", "ola33", "bolsas", "restaurante", "coc-hola", "coc-turno", "coc-equipo", "coc-k", "coc-ola", "coc-campo", "coc-fotos", "voluntad", "cuerpo", "recorrido", "porquien", "general6", "fuerza"];
const ACT_5A = ["aviso", "fundidora", "fun-hola", "fun-turno", "fun-equipo", "fun-d", "fun-ola", "fun-seco", "fun-huyen", "laboratorio", "lab-hola", "lab-abc", "lab-ola", "lab-huyen", "pared", "piezas", "cobre", "remendar"];
const ACT_5B = ["ayuda", "fun-hongos", "fun-animo", "fun-fotos", "lab-hongos", "lab-animo", "lab-fotos", "oficina", "fun-curar", "lab-curar"];
const note = (page: Page, list: Array<[string, string?]>) => page.evaluate((all) => { for (const [kind, id] of all) (window as Loose).__engine.course.note({ kind, id }); }, list);
const meet = (page: Page, name: string) => page.evaluate((who) => { const e = (window as Loose).__engine; e.chats.talkToScenarioRabbit(e.npcs.find((n: Loose) => n.name === who)); }, name);
const done = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem("patitas-actos:v1")!) as { hechas: string[] }).hechas);
const enter = async (page: Page, wing: string | null) => { await page.evaluate((w) => { const e = (window as Loose).__engine; e.trips.travel("site", null, false, w); }, wing); await expect.poll(() => engine(page, (e) => e.level.wing ?? null)).toBe(wing); await curtainUp(page); await skipScene(page); await hush(page); };
/** Hace todos los puntos de la misión en curso, uno a uno y con su acción. */
const dig = async (page: Page, quest: string, n: number) => {
  for (let i = 0; i < n; i++) {
    await page.evaluate((q) => { const e = (window as Loose).__engine, p = e.cares.care.openOf(q)[0]; Object.assign(e.player, { x: p.x, z: p.z + 0.9 }); e.cares.care.options().find((o: Loose) => o.id.startsWith("care-")).run(); }, quest);
    await expect.poll(() => engine(page, (e) => e.cares.care.busy), { timeout: 30_000 }).toBe(false);
  }
};

test("acto 3: la torre, y la Gasolinera y el Centro de datos en cualquier orden", async ({ page }) => {
  test.slow();
  await startAt(page, [...BEFORE_3, "informe", "torre"], ["centro", "forest", "servidores"], /^Centro de datos/, "servidores");
  // Se llegó primero a los datos: manda su rama.
  await expect(card(page)).toContainText("La nube ocupa sitio");
  await expect.poll(() => engine(page, (e) => e.course.lessonHud()?.lead)).toBe(true);
  expect((await offers(page)).some((id) => /^(cabin|proofs|way-home)/.test(id))).toBe(false);
  await enter(page, "sala"); await meet(page, "Tronco");
  await expect(page.locator(".talk-layer")).toContainText("parpadee"); await hush(page);
  await expect(card(page)).toContainText("Cables y aire");
  await note(page, [["play", "wires"], ["play", "air"], ["play", "breakers"], ["play", "thermal"], ["play", "maze"]]);
  await expect(card(page)).toContainText("La letra C");
  await enter(page, null);
  await engine(page, (e) => { e.coins.add(200); e.upgrades.choose("train:BC", e.npcs.find((o: Loose) => o.role === "bombero")); }); await hush(page);
  await expect(card(page)).toContainText("Corto circuito");
  await note(page, [["wave", "servidores"]]);
  await expect(card(page)).toContainText("Verde con poca agua");
  await expect.poll(() => engine(page, (e) => e.cares.care.openOf("datos-campo").length)).toBe(4);
  await dig(page, "datos-campo", 4);
  await expect(card(page)).toContainText("Sin señal, con garras");
  await page.evaluate(() => { const e = (window as Loose).__engine; for (const k of new Set(e.fauna.beasts.map((b: Loose) => b.rig.kind.name))) e.stage.shot(k); });
  await expect(card(page)).toContainText("Cinco pruebas");
  await engine(page, (e) => { for (const id of ["plano", "correo", "informe", "contrato", "maqueta"]) e.proofs.add(id); });
  await expect.poll(() => done(page)).toContain("datos-pruebas");
  // Lo que queda está en la Gasolinera, y la guía lo dice.
  await expect.poll(() => engine(page, (e) => e.signpost.card()?.title ?? "")).toBe("Huele a gasolina");
  await engine(page, (e) => e.trips.metroOut("gasolinera"));
  await expect.poll(() => engine(page, (e) => e.scenarioId), { timeout: 60_000 }).toBe("gasolinera"); await skipScene(page); await curtainUp(page); await hush(page);
  await expect(card(page)).toContainText("Huele a gasolina");
  await meet(page, "Bidón"); await expect(page.locator(".talk-layer")).toContainText("bienvenida doble"); await hush(page);
  await note(page, [["play", "fuel"], ["play", "wash"], ["play", "tires"], ["play", "spill"], ["play", "unload"], ["play", "stream"], ["train", "B"], ["wave", "gasolinera"]]);
  await expect(card(page)).toContainText("Cactus con vista");
  await expect.poll(() => engine(page, (e) => e.cares.care.openOf("gas-campo").length)).toBe(4);
  await dig(page, "gas-campo", 4);
  await note(page, [["wildshot", "Coipo"], ["wildshot", "Gato colocolo"]]);
  await expect(card(page)).toContainText("Más oficio");
  await engine(page, (e) => { const n = e.npcs.find((o: Loose) => o.role === "bombero"); for (let i = 0; i < 3; i++) e.upgrades.choose("train:control", n); }); await hush(page);
  await expect(card(page)).toContainText("Un techo con llave");
  expect((await offers(page)).filter((id) => id.startsWith("cabin:estate"))).toEqual(["cabin:estate:almacen"]);
  await page.evaluate(() => { const e = (window as Loose).__engine, n = e.npcs.find((o: Loose) => o.name === "Bidón"); e.chats.talkToScenarioRabbit(n); });
  await answer(page, "cabin:estate:almacen"); await hush(page);
  await expect.poll(() => done(page)).toContain("techo");
});

test("acto 4: la vereda con la 33, la cocina, las visitas y la prueba de fuerza", async ({ page }) => {
  test.slow();
  await startAt(page, [...BEFORE_3, ...ACT_3], ["centro", "forest", "servidores", "gasolinera", "cocina"], /^Centro(?! de)/, "centro");
  await expect(card(page)).toContainText("Ola de basura");
  await enter(page, "bomberos19"); await meet(page, "Capitana Raulí"); await expect(page.locator(".talk-layer")).toContainText("entra el calor"); await hush(page);
  await enter(page, null); await enter(page, "bomberos33"); await meet(page, "Capitán Arrayán"); await expect(page.locator(".talk-layer")).toContainText("Raulí pidió ayuda"); await hush(page);
  await enter(page, null);
  await expect(card(page)).toContainText("Vereda caliente");
  // Al acercarse, avisan por radio; al aceptar, prende un montón tras otro y la 33 cubre.
  await engine(page, (e) => Object.assign(e.player, { x: 33, z: 19.5 }));
  await answer(page, "story:heat");
  await expect.poll(() => engine(page, (e) => e.fires.length)).toBeGreaterThan(0);
  await expect.poll(() => engine(page, (e) => e.scenarioHelpers.length), { timeout: 60_000 }).toBeGreaterThan(0);
  await expect.poll(() => done(page), { timeout: 150_000 }).toContain("ola33");
  await hush(page);
  await expect.poll(() => engine(page, (e) => e.cares.care.openOf("bolsas").length)).toBe(6);
  await dig(page, "bolsas", 6);
  await engine(page, (e) => e.trips.metroOut("cocina"));
  await expect.poll(() => engine(page, (e) => e.scenarioId), { timeout: 60_000 }).toBe("cocina"); await skipScene(page); await curtainUp(page); await hush(page);
  await expect(card(page)).toContainText("La carta arruinada");
  await meet(page, "Juan Chonguito"); await hush(page); await enter(page, "cocina"); await meet(page, "Bruno Osorio"); await expect(page.locator(".talk-layer")).toContainText("soufflé"); await hush(page); await enter(page, null);
  await note(page, [["play", "pizza"], ["play", "tray"], ["play", "sort"], ["play", "frenzy"], ["play", "rush"], ["play", "pans"], ["play", "hood"], ["train", "K"], ["wave", "cocina"]]);
  await expect(card(page)).toContainText("Hierbas para la carta");
  await expect.poll(() => engine(page, (e) => e.cares.care.openOf("coc-campo").length)).toBe(4);
  await dig(page, "coc-campo", 4);
  await note(page, [["wildshot", "Chingue"], ["wildshot", "Zorro culpeo"]]);
  await engine(page, (e) => e.trips.metroOut("centro"));
  await expect.poll(() => engine(page, (e) => e.scenarioId), { timeout: 60_000 }).toBe("centro"); await skipScene(page); await curtainUp(page); await hush(page);
  await enter(page, "bomberos33"); await meet(page, "Capitán Arrayán"); await expect(page.locator(".talk-layer")).toContainText("no hay manguera"); await hush(page); await enter(page, null);
  await note(page, [["play", "gym"], ["play", "swim"], ["play", "flag"], ["play", "a"], ["play", "b"], ["play", "c"], ["play", "d"], ["play", "e"], ["play", "f"]]);
  await expect(card(page)).toContainText("¿Por quién lo haces?");
  for (const who of ["Lola", "Bidón", "Tronco", "Juan Chonguito"]) { await expect.poll(() => page.evaluate((w) => (window as Loose).__engine.npcs.some((n: Loose) => n.name === w), who)).toBe(true); await meet(page, who); await expect(page.locator(".talk-layer")).toContainText(who); await hush(page); }
  await expect(card(page)).toContainText("Más fuerte por dentro");
  await note(page, [["train", "G6"], ["tower", "floor"], ["tower", "floor"], ["tower", "floor"]]);
  await expect.poll(() => done(page)).toContain("fuerza");
  expect(await engine(page, (e) => e.signpost.card()?.title ?? "")).not.toBe("");
});

/** Pasa a otra zona sin pagar el viaje. */
const ride = async (page: Page, zone: string) => { await page.evaluate((z) => (window as Loose).__engine.trips.metroOut(z), zone); await expect.poll(() => engine(page, (e) => e.scenarioId), { timeout: 60_000 }).toBe(zone); await skipScene(page); await curtainUp(page); await hush(page); };
/** Se acerca a cada animal que pide la misión y, si hace falta, espera a que confíe. */
const approach = async (page: Page, mode: "flee" | "heal", n: number) => {
  for (let i = 0; i < n; i++) {
    const at = await page.evaluate(() => { const e = (window as Loose).__engine, t = e.course.target(e.course.quest); Object.assign(e.player, { x: t.x + 4, z: t.z + 2, vx: 0, vz: 0 }); return t.rig.kind.name as string; });
    if (mode === "heal") {
      await expect.poll(() => page.evaluate((k) => (window as Loose).__engine.fauna.beasts.find((b: Loose) => b.rig.kind.name === k).trust, at), { timeout: 30_000 }).toBe(true);
      await expect.poll(() => page.evaluate((k) => { const e = (window as Loose).__engine, b = e.fauna.beasts.find((o: Loose) => o.rig.kind.name === k); Object.assign(e.player, { x: b.x + 0.9, z: b.z + 0.9 }); const o = e.fauna.options()[0]; if (!o?.label.startsWith("Curar")) return false; o.run(); return true; }, at), { timeout: 20_000 }).toBe(true);
    } else await expect.poll(() => page.evaluate((k) => (window as Loose).__engine.fauna.beasts.find((b: Loose) => b.rig.kind.name === k).gone > 0, at), { timeout: 20_000 }).toBe(true);
  }
};
/** Mira cada pieza y responde: una vez mal, y luego bien. */
const judge = async (page: Page, n: number) => {
  for (let i = 0; i < n; i++) {
    const [bad, good] = await page.evaluate(() => {
      const e = (window as Loose).__engine, t = e.stage.ash.bench.next();
      Object.assign(e.player, { x: t.x, z: t.z + 1 });
      e.stage.options().find((o: Loose) => o.id === `act-pieza-${t.i}`).run();
      return [t.i, e.talk.dialogueOptions.length] as number[];
    });
    const before = await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("patitas-actos:v1")!)));
    for (let k = 0; k < good; k++) {
      await page.evaluate((id) => (window as Loose).__engine.stage.choose(id), `pieza-${bad}-${k}`);
      if (await page.evaluate((old) => localStorage.getItem("patitas-actos:v1") !== old, before)) break;
      await page.evaluate((id) => (window as Loose).__engine.stage.choose(id), `pieza-${bad}-otra`);
    }
    await hush(page);
  }
};

test("acto 5: animales que huyen, la sala secreta y el metal herido", async ({ page }) => {
  test.slow();
  await startAt(page, [...BEFORE_3, ...ACT_3, ...ACT_4], ["centro", "forest", "servidores", "gasolinera", "cocina"], /^Centro(?! de)/, "centro");
  await expect(card(page)).toContainText("Donde no crece nada");
  await enter(page, "bomberos19"); await meet(page, "Capitana Raulí"); await expect(page.locator(".talk-layer")).toContainText("manchas grises"); await hush(page); await enter(page, null);
  await ride(page, "fundidora");
  await expect(card(page)).toContainText("El metal no lee carteles");
  await meet(page, "Felipe"); await expect(page.locator(".talk-layer")).toContainText("Casco, bien"); await hush(page);
  await enter(page, "nave"); await meet(page, "Fragua"); await expect(page.locator(".talk-layer")).toContainText("transpirar"); await hush(page); await enter(page, null);
  await note(page, [["play", "dress"], ["play", "belt"], ["play", "forge"], ["play", "cast"], ["play", "crane"], ["play", "powder"], ["train", "D"], ["wave", "fundidora"]]);
  await expect(card(page)).toContainText("Aquí no brota nada");
  await expect.poll(() => engine(page, (e) => e.cares.care.openOf("fun-seco").length)).toBe(3);
  await dig(page, "fun-seco", 3);
  await expect(card(page)).toContainText("Huyen de cualquiera");
  await approach(page, "flee", 2);
  await expect.poll(() => done(page)).toContain("fun-huyen");
  await ride(page, "laboratorio");
  await expect(card(page)).toContainText("Batas y secretos");
  await meet(page, "Bigotes"); await hush(page); await enter(page, "atrio"); await meet(page, "Doctora Nébula"); await expect(page.locator(".talk-layer")).toContainText("Viniste por el ABC"); await hush(page); await enter(page, null);
  await note(page, [["train", "ABC"], ["wave", "laboratorio"]]);
  await expect(card(page)).toContainText("Huelen la bata");
  await approach(page, "flee", 2);
  await expect(card(page)).toContainText("La pared que se mueve");
  // La pared se abre de verdad y lleva a la sala; las seis piezas se responden, fallando primero.
  await enter(page, "atrio");
  await expect.poll(() => page.evaluate(() => { const e = (window as Loose).__engine; Object.assign(e.player, { x: -3, z: -5.8 }); const o = e.stage.options().find((v: Loose) => v.id === "act-pared"); o?.run(); return !!o; })).toBe(true);
  await expect.poll(() => engine(page, (e) => e.level.wing), { timeout: 30_000 }).toBe("pudoo"); await curtainUp(page);
  await meet(page, "Juan Pudoo"); await expect(page.locator(".talk-layer")).toContainText("que se enfría"); await hush(page);
  await judge(page, 6);
  await expect.poll(() => done(page)).toContain("piezas");
  await enter(page, "atrio"); await enter(page, null);
  await ride(page, "fundidora");
  await expect.poll(() => engine(page, (e) => e.cares.care.openOf("cobre").length)).toBe(4);
  await dig(page, "cobre", 4);
  await enter(page, "nave"); await meet(page, "Fragua"); await expect(page.locator(".talk-layer")).toContainText("Déjame ver"); await hush(page);
  await judge(page, 4);
  await expect.poll(() => done(page)).toContain("remendar");
});

test("acto 5, segunda vuelta: los hongos y las carpas", async ({ page }) => {
  test.slow();
  await startAt(page, [...BEFORE_3, ...ACT_3, ...ACT_4, ...ACT_5A], ["centro", "forest", "servidores", "gasolinera", "cocina", "fundidora", "laboratorio"], /^Forestal/, "forest");
  await meet(page, "Lola"); await expect(page.locator(".talk-layer")).toContainText("elefante marino"); await hush(page);
  // Flora atiende en su carpa: se le habla de verdad, porque su escena no se puede dar por hecha.
  await engine(page, (e) => { const n = { ...e.npcs.find((o: Loose) => o.name === "Lola"), id: "flora", name: "Flora" }; e.chats.talkToScenarioRabbit(n); });
  await expect(page.locator(".talk-layer")).toContainText("Me lo imaginé"); await hush(page);
  await expect.poll(() => done(page)).toContain("ayuda");
  // Segunda vuelta, empezando por el Laboratorio.
  await ride(page, "laboratorio");
  await expect.poll(() => engine(page, (e) => e.cares.care.openOf("lab-hongos").length)).toBe(4);
  await dig(page, "lab-hongos", 4); await meet(page, "Doctora Eco"); await expect(page.locator(".talk-layer")).toContainText("Cuatro mil"); await hush(page);
  await note(page, [["wildshot", "Choroy"], ["wildshot", "Lagartija esbelta"]]);
  await ride(page, "fundidora");
  await expect.poll(() => engine(page, (e) => e.cares.care.openOf("fun-hongos").length)).toBe(4);
  await dig(page, "fun-hongos", 4); await meet(page, "Pizarra"); await expect(page.locator(".talk-layer")).toContainText("mirando el suelo"); await hush(page);
  await note(page, [["wildshot", "Lobo marino"], ["wildshot", "Chungungo"]]);
  await expect.poll(() => done(page)).toContain("fun-fotos");
  await ride(page, "centro"); await enter(page, "bomberos33"); await meet(page, "Capitán Arrayán"); await hush(page); await enter(page, null);
  await ride(page, "fundidora");
  await expect.poll(() => engine(page, (e) => e.npcs.some((n: Loose) => n.name === "Doctora Boldo"))).toBe(true);
  await approach(page, "heal", 3); await expect.poll(() => done(page)).toContain("fun-curar");
  await ride(page, "laboratorio"); await approach(page, "heal", 2); await expect.poll(() => done(page)).toContain("lab-curar");
});

test("acto 5, cierre: el parte a la capitana y la ronda con Lola", async ({ page }) => {
  test.slow();
  await startAt(page, [...BEFORE_3, ...ACT_3, ...ACT_4, ...ACT_5A, ...ACT_5B], ["centro", "forest", "servidores", "gasolinera", "cocina", "fundidora", "laboratorio"], /^Centro(?! de)/, "centro");
  await enter(page, "bomberos19"); await meet(page, "Capitana Raulí"); await hush(page); await enter(page, null);
  for (const zone of ["centro", "forest", "cocina", "gasolinera", "servidores"]) {
    if (zone !== "centro") await ride(page, zone);
    await expect.poll(() => engine(page, (e) => e.npcs.some((n: Loose) => n.name === "Lola"))).toBe(true);
    await meet(page, "Lola"); await hush(page);
  }
  await expect.poll(() => done(page)).toContain("ronda");
  await note(page, [["train", "G9"]]);
  await expect.poll(() => done(page)).toContain("general9");
  await expect.poll(() => engine(page, (e) => e.signpost.card()?.title ?? "")).toBe("Más allá del barrio");
});

const ACT_5 = [...ACT_5A, ...ACT_5B, "parte", "ronda", "general9", "horizonte"];
const RES = ["res-hola", "res-calma", "res-fotos", "res-fuego", "res-plantar", "res-adios"], REP = ["represa", "rep-hola", "rep-campo", "rep-plantas", "rep-hongos", "rep-fotos", "rep-doble"];
const CITY = ["centro", "forest", "servidores", "gasolinera", "cocina", "fundidora", "laboratorio"];
const OLD = [...BEFORE_3, ...ACT_3, ...ACT_4, ...ACT_5];
const says = async (page: Page, who: string, text: string) => { await meet(page, who); await expect(page.locator(".talk-layer")).toContainText(text); await hush(page); };
/** Deja la oleada en su último foco y lo apaga. */
const sweep = (page: Page) => page.evaluate(() => { const g = (window as Loose).__engine; g.scenarioRemaining = 0; for (const f of g.fires) f.dying = 0.5; g.dyingFires.push(...g.fires); g.fires = []; });

test("acto 6: la Reserva, sin sacar nada, y el fuego que solo se contiene", async ({ page }) => {
  test.slow();
  await startAt(page, OLD, [...CITY, "reserva"], /^Reserva/, "reserva");
  await expect(card(page)).toContainText("Aquí no se saca nada");
  await says(page, "Pehuén", "Bolsillos");
  await expect(card(page)).toContainText("Respirar");
  // Tres claros, quieto de verdad.
  await expect.poll(() => engine(page, (e) => e.stage.roots.rings)).toBe(true);
  for (const [x, z] of [[3, 6], [-25.5, 27], [15, 30]]) { const before = await engine(page, (e) => e.course.lessonHud()?.got); await page.evaluate(([a, b]) => { Object.assign((window as Loose).__engine.player, { x: a, z: b, vx: 0, vz: 0 }); }, [x, z]); await expect.poll(() => engine(page, (e) => e.course.lessonHud()?.got), { timeout: 40_000 }).not.toBe(before); }
  await expect(card(page)).toContainText("Solo se mira");
  await note(page, [["wildshot", "Pudú"], ["wildshot", "Huemul"], ["wildshot", "Puma"]]);
  await expect(card(page)).toContainText("Humo entre los mil años");
  await meet(page, "Humedal"); await expect(page.locator(".talk-layer")).toContainText("neblina"); await answer(page, "story:wildfire");
  await expect.poll(() => engine(page, (e) => e.stage.raid?.kind)).toBe("wildfire");
  await expect.poll(() => engine(page, (e) => e.fires.length), { timeout: 40_000 }).toBeGreaterThan(1);
  await engine(page, (e) => { e.stage.raid.time = 54.5; });
  await expect(page.locator(".talk-layer")).toContainText("Se contuvo", { timeout: 60_000 }); await hush(page);
  await expect(card(page)).toContainText("Lo que se llevó el fuego");
  await expect.poll(() => engine(page, (e) => e.cares.care.openOf("res-plantar").length)).toBe(4);
  await dig(page, "res-plantar", 4);
  await expect(card(page)).toContainText("Revisión de bolsillos");
  await says(page, "Pehuén", "Migas");
  await expect.poll(() => done(page)).toContain("res-adios");
});

test("acto 6: la Represa, el valle que quedó debajo", async ({ page }) => {
  test.slow();
  await startAt(page, [...OLD, ...RES, "represa"], [...CITY, "reserva", "represa"], /^Represa/, "represa");
  await expect(card(page)).toContainText("El espejo oscuro");
  await says(page, "Don Canelo", "Tiene mi edad"); await says(page, "Nevada", "Cuarenta centímetros");
  for (const [id, title] of [["rep-campo", "La ciudad bajo el agua"], ["rep-plantas", "Orillas con raíces"], ["rep-hongos", "Los que aguantan"]] as const) { await expect(card(page)).toContainText(title); await expect.poll(() => page.evaluate((q) => (window as Loose).__engine.cares.care.openOf(q).length, id)).toBe(4); await dig(page, id, 4); }
  await expect(card(page)).toContainText("Vecinos de altura");
  await note(page, [["wildshot", "Guanaco"], ["wildshot", "Vizcacha"], ["wildshot", "Garza cuca"]]);
  await expect(card(page)).toContainText("Encargo doble");
  await expect.poll(() => engine(page, (e) => e.course.lessonHud()?.lead)).toBe(true);
  await note(page, [["mission", "represa"], ["mission", "represa"]]);
  await expect.poll(() => done(page)).toContain("rep-doble");
});

test("acto 6: aprendices de a uno, el equipo completo y el walkie-talkie", async ({ page }) => {
  test.slow();
  await startAt(page, [...OLD, ...RES, ...REP], [...CITY, "reserva", "represa"], /^Centro(?! de)/, "centro");
  await expect(card(page)).toContainText("Tres cascos nuevos");
  await enter(page, "bomberos19"); await says(page, "Capitana Raulí", "Tres cascos"); await enter(page, null);
  await expect(card(page)).toContainText("De a uno por vez");
  const wave = () => page.evaluate(() => { const e = (window as Loose).__engine; e.waveOut = e.level.spawns.some((s: Loose) => s.out); e.waves.beginScenarioWave({ ...e.siteDef, startTime: 200 }, 10); });
  for (const [i, who] of ["Yesca", "Mecha", "Ohmio"].entries()) {
    await expect.poll(() => page.evaluate((n) => (window as Loose).__engine.npcs.some((o: Loose) => o.name === n), who)).toBe(true);
    await meet(page, who); await answer(page, `story:crew-${who}`);
    await expect.poll(() => engine(page, (e) => e.stage.roots.mate)).toBe(who);
    await wave();
    // Sale de verdad, con su extintor, a un foco.
    if (!i) await expect.poll(() => engine(page, (e) => e.scenarioHelpers.length), { timeout: 40_000 }).toBeGreaterThan(0);
    await expect.poll(async () => { await sweep(page); return engine(page, (e) => e.scenarioWaveActive); }).toBe(false);
    await hush(page);
  }
  await expect.poll(() => done(page)).toContain("aprendices");
  // Los niveles altos no se dan por el primero.
  await engine(page, (e) => { for (let n = 0; n < 4; n++) e.upgrades.skills.raise("A"); });
  await expect(card(page)).toContainText("Enseñar obliga a aprender");
  await page.waitForTimeout(1500); expect(await done(page)).not.toContain("letras7");
  await engine(page, (e) => { const s = e.upgrades.skills; for (let n = 0; n < 7; n++) s.raise("A"); for (let n = 0; n < 5; n++) { s.raise("B"); s.raise("BC"); } });
  await expect.poll(() => done(page)).toContain("letras7");
  await enter(page, "bomberos33"); await says(page, "Capitán Arrayán", "¿Prestarla?"); await enter(page, null);
  await ride(page, "laboratorio"); await expect(card(page)).toContainText("Tres letras, tres personas");
  await wave(); await expect.poll(() => engine(page, (e) => e.scenarioHelpers.length), { timeout: 40_000 }).toBeGreaterThan(0);
  await expect.poll(async () => { await sweep(page); return engine(page, (e) => e.scenarioWaveActive); }).toBe(false); await hush(page);
  await expect.poll(() => done(page)).toContain("abc");
  await engine(page, (e) => { const s = e.upgrades.skills; for (let n = 0; n < 3; n++) { s.raise("K"); s.raise("D"); } for (let n = 0; n < 15; n++) s.train("control"); });
  await expect.poll(() => done(page)).toContain("general15");
  await expect(page.locator(".hud-radio")).toHaveCount(0);
  await ride(page, "centro"); await enter(page, "bomberos19"); await says(page, "Capitana Raulí", "mordisco"); await enter(page, null);
  await wave(); const call = page.getByRole("button", { name: "Llamar a tu equipo" }); await expect(call).toBeVisible();
  await call.click(); await expect(page.locator(".hud-radio")).toContainText("Equipo aquí");
  await expect.poll(() => done(page)).toContain("pedir");
  await expect.poll(() => engine(page, (e) => e.scenarioHelpers.length), { timeout: 40_000 }).toBeGreaterThan(0);
  await engine(page, (e) => { e.stage.roots.stay = 0.1; }); await expect(page.locator(".hud-radio")).toContainText("Descansan");
  await ride(page, "basural"); await expect.poll(() => done(page)).toContain("costa");
});
