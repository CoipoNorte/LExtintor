import { beforeEach, describe, expect, it, vi } from "vitest";
const saved = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v), removeItem: (k: string) => void saved.delete(k) });
import { readdirSync, readFileSync, statSync } from "node:fs";
import { chapter, reach, resetStory } from "../src/game/dialogue/story";
import { takeAct } from "../src/game/dialogue/acts";
import { TapWalk } from "../src/game/input/tapWalk";
import { agenda, dailyJobs, weeklyJobs } from "../src/game/rules/agenda";
import { found, isOpen, nextMove, nextStep, openZones, unveiled } from "../src/game/rules/journey";
import { QUESTS, quests, type Quest } from "../src/game/rules/quests";
import { ALL_KEYS, giverOf, has, heldKeys, optionKey, optionOpen, setKey, worldWide } from "../src/game/rules/unlocks";
import { LATER, rereadActs } from "../src/game/save/actsSave";
import { markZone } from "../src/game/save/storage";

const fresh = () => { resetStory(); rereadActs(); agenda.load(); };
const boxes = (old: Record<string, string>) => { saved.clear(); for (const [k, v] of Object.entries(old)) saved.set(k, v); fresh(); };
beforeEach(() => boxes({}));
const keys = { move: "MOVER", spray: "APAGAR", act: "ACCIÓN", swap: "CAMBIAR", map: "MAPA" };
const fulfil = (q: Quest) => Array.from({ length: q.goal }, (_, i) => quests.note({ kind: q.event, id: q.want?.[q.distinct ? i : 0] ?? `x${i}` })).flat();

describe("misiones", () => {
  it("van en orden, se guardan al instante y terminan", () => {
    for (const q of QUESTS) {
      expect(quests.current?.id).toBe(q.id);
      expect(fulfil(q).map((d) => d.id)).toEqual([q.id]);
      rereadActs();
      expect(fulfil(q)).toEqual([]);
    }
    expect(quests.current).toBeNull();
  });
  it("cada una da sus llaves al llegar a ella, y ni una antes", () => {
    for (const q of QUESTS) { for (const key of q.opens) expect(has(key), `${key} antes de ${q.id}`).toBe(QUESTS.indexOf(q) === quests.index); quests.jump(QUESTS.indexOf(q) + 1); }
    for (const q of [...QUESTS].reverse()) { quests.jump(QUESTS.indexOf(q)); expect(quests.current?.id).toBe(q.id); expect(chapter() === q.chapter || q.id === "turno", q.id).toBe(true); for (const key of q.opens) expect(has(key)).toBe(true); }
    for (const key of ALL_KEYS) expect(giverOf(key), key).toBeTruthy();
  });
  it("hacer algo antes de tiempo cuenta, pero no abre nada por adelantado", () => {
    quests.jump(1);
    fulfil(QUESTS.find((q) => q.id === "limpia")!);
    expect(has("encargos")).toBe(false);
    fulfil(QUESTS[1]); fulfil(QUESTS[2]); fulfil(QUESTS[3]);
    expect(quests.current?.id).toBe("humo");
    expect(has("encargos")).toBe(true);
  });
  it("sentarse en la reunión no es visitar un local, y repetir vecino no suma", () => {
    expect(quests.note({ kind: "venue", id: "bomberos19" })).toEqual([]);
    for (let i = 0; i < 5; i++) quests.note({ kind: "talk", id: "Ana" });
    expect(quests.got(QUESTS[1])).toBe(1);
  });
  it("caben en la tarjeta y dicen algo al terminar", () => { for (const q of QUESTS) { expect(q.how(keys).length, q.id).toBeLessThan(125); expect(q.title.length, q.id).toBeLessThan(28); expect(q.done && q.brief).toBeTruthy(); expect(!!q.ride || !!q.how(keys)).toBe(true); } });
});

describe("partida nueva", () => {
  it("enseña solo el acto 1", () => {
    expect(worldWide()).toBe(false);
    expect(openZones()).toEqual(["centro"]);
    expect(heldKeys()).toEqual([]);
    reach("barrio"); quests.jump(QUESTS.findIndex((q) => q.id === "orden"));
    expect(heldKeys().sort()).toEqual(["agenda", "camara", "encargos", "juegos-barrio", "mochila"]);
    expect(openZones()).toEqual(["centro"]);
    expect(unveiled("playa")).toBe(false);
    expect(nextMove()).toMatchObject({ to: "centro" });
    for (const id of ["shop:uva", "play:kart", "cabin:ask", "train:control", "wave-yes", "mate-join", "brigada:ask", "drills", "way-home:mirador", "play-gym-3"]) expect(optionOpen(id), id).toBe(false);
    for (const id of ["close", "play:cafe", "care:ct-reciclaje", "wild-more", "story:orders", "tower:alarm", "way-cafeteria"]) expect(optionOpen(id), id).toBe(true);
  });
  it("la ciudad se abre por partes: dos zonas en el acto 3, una en el 4 y el resto al final", () => {
    const to = (id: string) => quests.jump(QUESTS.findIndex((q) => q.id === id)), shut = ["cocina", "fundidora", "laboratorio", "playa", "represa", "basural", "reserva"] as const;
    to("metro"); expect(openZones().sort()).toEqual(["centro", "forest"]);
    markZone("forest"); to("torre"); expect(openZones().sort()).toEqual(["centro", "forest"]); expect(nextMove().to).toBe("centro");
    markZone("forest"); to("mundo"); expect(openZones().sort()).toEqual(["centro", "forest", "gasolinera", "servidores"]); expect(nextMove().to).toBe("gasolinera");
    for (const id of shut) expect(unveiled(id), id).toBe(false);
    expect(has("bus")).toBe(false); expect(has("casas")).toBe(false);
    markZone("forest"); markZone("servidores"); to("general3"); expect(nextMove()).toMatchObject({ to: null });
    markZone("forest"); to("restaurante"); expect(isOpen("cocina")).toBe(true); expect(isOpen("fundidora")).toBe(false); expect(nextMove().to).toBe("cocina");
    markZone("forest"); quests.jump(QUESTS.length - 1);
    expect(openZones()).toEqual(expect.arrayContaining(["gasolinera", "cocina", "servidores", "fundidora", "playa", "represa", "basural"]));
    expect(heldKeys()).toEqual(ALL_KEYS);
  });
  it("las dos zonas del acto 3 se hacen en cualquier orden, sin saltarse nada", () => {
    for (const order of [["gasolinera", "servidores"], ["servidores", "gasolinera"]] as const) {
      quests.jump(QUESTS.findIndex((q) => q.id === "gas-hola"));
      const seen: string[] = [];
      for (const zone of order) { quests.here = zone; while (quests.current?.zone === zone && quests.current.branch) { seen.push(quests.current.id); expect(fulfil(quests.current)).toHaveLength(1); } }
      expect(seen).toHaveLength(QUESTS.filter((q) => q.branch).length); expect(has("pruebas")).toBe(true); expect(quests.current?.id).toBe("general3");
    }
    // A media rama, cambiar de zona cambia de misión y no pierde lo hecho ni sus llaves.
    quests.jump(QUESTS.findIndex((q) => q.id === "gas-hola")); quests.here = "servidores";
    while (quests.current?.zone === "servidores") fulfil(quests.current);
    expect(quests.current?.id).toBe("gas-hola"); expect(has("pruebas")).toBe(true); expect(has("casas")).toBe(false);
    quests.here = null;
  });
  it("la agenda solo encarga lo que ya se sabe hacer", () => {
    quests.jump(QUESTS.findIndex((q) => q.id === "pizarra"));
    const known = heldKeys();
    for (let day = 20000; day < 20120; day++) {
      const jobs = dailyJobs(day, ["centro"], known);
      expect(new Set(jobs.map((j) => j.id)).size).toBe(6);
      for (const j of jobs) { expect(["token", "zone", "chore"], j.text).not.toContain(j.kind); expect(j.zone ?? "centro").toBe("centro"); if (j.kind === "play") expect(["cafe", "pairs", "words", "sums", "hide"]).toContain(j.want); }
    }
    for (let week = 2800; week < 2830; week++) { const jobs = weeklyJobs(week, ["centro"], known); expect(new Set(jobs.map((j) => j.id)).size).toBe(5); expect(jobs.some((j) => j.kind === "play")).toBe(false); }
    expect(agenda.daily).toHaveLength(6);
  });
  it("antes de conocer la agenda no se apunta nada en ella", () => { expect(agenda.note({ kind: "talk", id: "Ana" })).toEqual([]); expect(saved.has("raton-bombero:agenda:v1")).toBe(false); });
});

describe("guardados de la segunda edición", () => {
  const SECOND = QUESTS.filter((q) => q.act < 3).map((q) => q.id), WORLD = ["tiendas", "casas", "picnic", "hallazgos", "desafios", "pruebas", "bus", "zona:fundidora", "zona:cocina", "zona:playa", "zona:reserva"];
  const two = (hechas: string[], more: object = {}) => boxes({ "patitas-historia:v1": "libre", "patitas-actos:v1": JSON.stringify({ edicion: 2, hechas, cuenta: {}, llaves: [], quitadas: [], abiertas: [], ...more }) });
  it("quien la terminó sigue con el acto 3 y conserva la ciudad abierta", () => {
    two([...SECOND, "mundo"]);
    expect(quests.current?.id).toBe("gas-hola"); for (const key of [...WORLD, "calma"]) expect(has(key as never), key).toBe(true);
    const held = heldKeys(); rereadActs(); expect(heldKeys()).toEqual(held);
  });
  it("quien iba por la última conserva lo que ya le había abierto", () => { two(SECOND); expect(quests.current?.id).toBe("mundo"); for (const key of WORLD) expect(has(key as never), key).toBe(true); });
  it("quien iba a medio bosque sigue ahí, sin nada de más", () => { two(SECOND.slice(0, SECOND.indexOf("paseo"))); expect(quests.current?.id).toBe("paseo"); expect(has("calma")).toBe(true); expect(has("casas")).toBe(false); });
  it("con el mundo abierto de siempre no aparecen misiones; si volvió a empezar la historia, sigue", () => {
    two([...SECOND, "mundo"], { llaves: ["todo"] }); expect(quests.current).toBeNull();
    two([...SECOND, "mundo"], { llaves: ["todo"], abiertas: ["forest"] }); expect(quests.current?.id).toBe("gas-hola");
  });
  it("toda misión posterior a las de la segunda está apuntada en la migración", () => {
    expect([...LATER].sort()).toEqual(QUESTS.filter((q) => !SECOND.includes(q.id) && !["informe", "torre", "mundo"].includes(q.id)).map((q) => q.id).sort());
  });
});

describe("guardados de la primera edición", () => {
  const FIRST = ["turno", "vecinos", "puertas", "mapa", "limpia", "juego", "pizarra", "retrato", "orden", "metro", "practica", "mejora", "brigada", "emblema", "lola", "mundo"];
  const OPENS: Record<string, string[]> = { limpia: ["encargos", "mochila"], juego: ["juegos-barrio"], pizarra: ["agenda"], retrato: ["camara"], metro: ["metro", "zona:forest", "halo"], practica: ["oleadas"], mejora: ["mejoras"], brigada: ["brigada"], emblema: ["juegos", "salidas", "emblemas", "coleccion"], lola: ["compania"], mundo: ["tiendas", "casas", "bus", "zona:playa"] };
  it.each(FIRST.map((id, i) => [id, i] as const))("quien iba por «%s» sigue ahí y conserva sus llaves", (id, i) => {
    boxes({ "patitas-historia:v1": QUESTS.find((q) => q.id === id)!.chapter, "patitas-actos:v1": JSON.stringify({ vistos: [], hechas: FIRST.slice(0, i), cuenta: {}, llaves: [], quitadas: [], abiertas: [] }) });
    expect(quests.current?.id).toBe(id);
    for (const key of FIRST.slice(0, i + 1).flatMap((q) => OPENS[q] ?? [])) expect(has(key as never), key).toBe(true);
    expect(worldWide()).toBe(false);
    const held = heldKeys(); rereadActs(); expect(heldKeys()).toEqual(held); expect(quests.current?.id).toBe(id);
  });
  it("quien la terminó no vuelve atrás", () => { boxes({ "patitas-historia:v1": "libre", "patitas-actos:v1": JSON.stringify({ hechas: FIRST }) }); expect(quests.current?.id).toBe("gas-hola"); expect(heldKeys()).toEqual(ALL_KEYS); });
  it("un retrato a medias no estorba al contar sectores", () => { boxes({ "patitas-historia:v1": "barrio", "patitas-actos:v1": JSON.stringify({ hechas: FIRST.slice(0, 7), cuenta: { retrato: 1 } }) }); quests.note({ kind: "portrait", id: "Plaza de la Fuente" }); expect(quests.got(quests.current!)).toBe(1); });
});

describe("escenas", () => {
  it("solo cuentan cuando les toca", () => {
    quests.jump(0);
    for (const q of QUESTS.filter((o) => o.strict)) expect(fulfil(q).filter((d) => d.strict), q.id).toEqual([]);
    expect(quests.current?.id).toBe("turno");
  });
  it("lo que ponen en la calle queda a mano, y cada conjunto es de su misión", async () => {
    const { ACT_SPOTS, SECTORS, SMOKE } = await import("../src/game/sites/acts/act1"), { generateScenarioLevel } = await import("../src/game/world/scenarioLevel"), { levelColliders } = await import("../src/game/world/level");
    const { blocksPoint } = await import("../src/game/world/geometry"), { wildReach } = await import("../src/game/world/wildPlaces"), { siteOf } = await import("../src/game/sites");
    const level = generateScenarioLevel("centro"), solids = levelColliders(level), reach = wildReach(level), marks = siteOf("centro")!.out!.marks!;
    for (const [x, z] of [...ACT_SPOTS.flatMap((s) => s.spots), [SMOKE.x, SMOKE.z] as [number, number]]) { expect(blocksPoint(solids, x, z, 0.4), `${x}, ${z}`).toBe(false); expect(reach(x, z), `${x}, ${z}`).toBe(true); }
    for (const s of ACT_SPOTS) for (const [x, z] of s.spots) for (const c of siteOf("centro")!.out!.care) for (const [a, b] of c.spots) expect(Math.hypot(a - x, b - z), `${s.id} y ${c.id}`).toBeGreaterThan(1.7);
    for (const s of ACT_SPOTS) { const q = QUESTS.find((o) => o.id === s.quest)!; expect([q.goal, q.want]).toEqual([s.spots.length, [s.quest]]); }
    const { SPROUT } = await import("../src/game/sites/acts/act2"), { generateAncientLevel } = await import("../src/game/world/wildPlaces"), old = generateAncientLevel();
    expect(blocksPoint(levelColliders(old), SPROUT.x, SPROUT.z, 0.5)).toBe(false); expect(wildReach(old)(SPROUT.x, SPROUT.z)).toBe(true);
    for (const s of SECTORS) expect(marks.find((m) => m.name === s.name), s.name).toMatchObject({ x: s.x, z: s.z });
  });
});

describe("actos 3 y 4", () => {
  it("lo que ponen en el mapa queda a mano y es de su misión", async () => {
    const { STORY_SPOTS } = await import("../src/game/sites/acts/spots"), { HEAPS, GUEST_SPOTS } = await import("../src/game/sites/acts/act4"), { generateScenarioLevel } = await import("../src/game/world/scenarioLevel"), { levelColliders } = await import("../src/game/world/level");
    const { blocksPoint } = await import("../src/game/world/geometry"), { wildReach } = await import("../src/game/world/wildPlaces"), { siteOf } = await import("../src/game/sites");
    for (const s of STORY_SPOTS) {
      const q = QUESTS.find((o) => o.id === s.quest)!, level = generateScenarioLevel(q.zone!), solids = levelColliders(level), reach = wildReach(level), road = siteOf(q.zone!)!.traffic?.road;
      expect([q.goal, q.want]).toEqual([s.spots.length, [s.quest]]); if (s.finds) expect(s.finds).toHaveLength(s.spots.length);
      for (const [x, z] of s.spots) {
        expect(blocksPoint(solids, x, z, 0.5), `${s.id} ${x}, ${z}`).toBe(false); expect(reach(x, z), `${s.id} ${x}, ${z}`).toBe(true);
        if (road) expect(z > road.z0 - 0.5 && z < road.z1 + 0.5, `${s.id} ${x}, ${z} en la calle`).toBe(false);
        for (const c of siteOf(q.zone!)!.out!.care) for (const [a, b] of c.spots) expect(Math.hypot(a - x, b - z), `${s.id} y ${c.id}`).toBeGreaterThan(1.7);
      }
    }
    const level = generateScenarioLevel("centro"), solids = levelColliders(level);
    for (const [x, z] of [...HEAPS, ...GUEST_SPOTS.map((g) => [g.x, g.z] as const)]) expect(blocksPoint(solids, x, z, 0.5), `${x}, ${z}`).toBe(false);
  });
  it("cada escena tiene quien la diga, y cada juego y cada animal están en su zona", async () => {
    const { SCENES } = await import("../src/game/dialogue/scenes"), { siteOf } = await import("../src/game/sites"), { SITE_OFFERS } = await import("../src/game/engine/constants"), { PLAYS } = await import("../src/game/rules/agenda");
    const { HABITATS } = await import("../src/game/actors/faunaLife"), { faunaKind } = await import("../src/game/actors/chileFauna"), { GUEST_SPOTS } = await import("../src/game/sites/acts/act4");
    for (const q of QUESTS.filter((o) => o.act > 2)) {
      const site = q.zone ? siteOf(q.zone)! : null, people = site ? [...site.folk, ...(site.out?.folk ?? []), ...Object.values(site.wings ?? {}).flatMap((w) => w.folk)].map((f) => f.name) : [];
      const here = q.id === "porquien" ? GUEST_SPOTS.map((g) => g.name as string) : people;
      if (q.go === "host") for (const name of q.who ?? q.want!) expect(here, `${q.id}: ${name}`).toContain(name);
      if (q.event === "talk") for (const name of q.want!) expect(SCENES[q.id]?.[name], `${q.id}: ${name}`).toBeTruthy();
      if (q.event === "play" && q.zone) for (const game of q.want!) expect(people.some((n) => (SITE_OFFERS[n] as readonly string[] | undefined)?.includes(game)) || PLAYS.some(([g, z]) => g === game && z === q.zone), `${q.id}: ${game}`).toBe(true);
      if (q.event === "wildshot") { const kinds = HABITATS[q.zone as "cocina"].map((id) => faunaKind(id).name); for (const name of q.want!) expect(kinds).toContain(name); }
    }
  });
});

describe("partidas guardadas", () => {
  it.each([["libre", null], ["forestal", "metro"], ["vuelta", "vecinos"], ["edificio", "turno"]] as const)("con la historia en «%s» no se cierra nada", (at, next) => {
    boxes({ "patitas-historia:v1": at, "raton-bombero:zones:v1": '["centro"]' });
    expect(heldKeys()).toEqual(ALL_KEYS);
    expect(openZones()).toEqual(expect.arrayContaining(["centro", "playa", "represa", "basural"]));
    expect(isOpen("forest")).toBe(at === "libre" || at === "forestal");
    expect(quests.current?.id ?? null).toBe(next);
    expect(nextStep()).toBeTruthy();
  });
  it("quien solo había paseado, sin historia, también conserva todo", () => { boxes({ "raton-bombero:zones:v1": '["playa"]' }); expect(worldWide()).toBe(true); });
  it("las tarjetas vistas en la 0.146 no bastan para ser partida antigua, pero se respetan", () => { boxes({ "patitas-actos:v1": '{"vistos":["recluta"]}' }); expect(worldWide()).toBe(false); expect(takeAct("recluta")).toBeNull(); });
  it("el curso a medias sigue donde iba", () => {
    boxes({ "patitas-historia:v1": "libre", "patitas-primeros-pasos:v1": '{"on":true,"at":["walk","talk","enter","map"]}' });
    expect(quests.current?.id).toBe("limpia");
    quests.skip(); expect(quests.current).toBeNull(); expect(has("tiendas")).toBe(true);
  });
  it("repetir la historia no cierra lugares ni quita llaves", () => {
    boxes({ "patitas-historia:v1": "libre" });
    const before = openZones();
    expect(before).toContain("forest"); expect(found("forest")).toBe(false);
    quests.replay(before); rereadActs(); resetStory();
    expect(chapter()).toBe("nuevo"); expect(quests.current?.id).toBe("turno");
    expect(openZones()).toEqual(expect.arrayContaining(before)); expect(heldKeys()).toEqual(ALL_KEYS);
  });
  it("aguanta un guardado dañado", () => { for (const bad of ["{mal", "[]", '{"hechas":3,"cuenta":7}', "null"]) { boxes({ "patitas-actos:v1": bad }); expect(quests.current?.id, bad).toBe("turno"); } });
  it("el panel da y quita llaves, también la maestra", () => {
    setKey("tiendas", true); expect(has("tiendas")).toBe(true); setKey("tiendas", false); expect(has("tiendas")).toBe(false);
    setKey(null, true); expect(has("bus")).toBe(true); setKey("bus", false); expect(has("bus")).toBe(false); setKey("bus", true); expect(has("bus")).toBe(true);
  });
});

it("toda opción de diálogo del juego declara su llave", () => {
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => statSync(`${dir}/${f}`).isDirectory() ? walk(`${dir}/${f}`) : f.endsWith(".ts") ? [`${dir}/${f}`] : []);
  const lost = new Set<string>();
  let seen = 0;
  for (const dir of ["engine", "dialogue"]) for (const file of walk(`src/game/${dir}`)) if (!/debug/.test(file)) for (const m of readFileSync(file, "utf8").matchAll(/\{ id: (["`])([^"`]+)\1, label: [^{}]*?(?:\$\{[^}]*\}[^{}]*?)*\}/g)) {
    // Las acciones del mapa llevan `run` o `name`: se miran aparte.
    if (/\b(run|name|kind)\b:/.test(m[0]) || m[2].startsWith("${")) continue;
    seen++;
    if (optionKey(m[2].replace(/\$\{[^}]*\}/g, "x")) === undefined) lost.add(`${file}: ${m[2]}`);
  }
  expect(seen).toBeGreaterThan(150);
  expect([...lost]).toEqual([]);
});

describe("tocar para ir", () => {
  it("si algo estorba, avisa y conserva el destino para buscar otra ruta", () => {
    const walk = new TapWalk<"act">((_, to) => [to]);
    walk.go({ x: 0, z: 0 }, { x: 5, z: 0 }, "act");
    let out = walk.steer({ x: 0, z: 0 }, 0.1);
    for (let i = 0; i < 20 && !out.lost; i++) out = walk.steer({ x: 0, z: 0 }, 0.1);
    expect(out.lost).toBe(true);
    expect(walk.last).toEqual({ goal: { x: 5, z: 0 }, aim: "act" });
  });
});
it("cada propiedad está en un local de su zona, y tras esa puerta está la de la casa", async () => {
  const { ESTATES } = await import("../src/game/rules/estate"), { siteOf } = await import("../src/game/sites"), { getScenario } = await import("../src/game/world/scenarios");
  for (const e of ESTATES) {
    const wing = siteOf(e.zone)!.wings![e.wing];
    expect(wing, e.id).toBeTruthy();
    expect(wing.generate(getScenario(e.zone)!).doors?.some((d) => d.to === `home:${e.id}`), e.id).toBe(true);
  }
});
