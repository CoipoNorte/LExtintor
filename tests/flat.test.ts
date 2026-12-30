import { beforeEach, describe, expect, it, vi } from "vitest";
import { FLAT, FLAT_IDS } from "../src/game/arcade/flat";
import type { Flat, FlatInput, Pen } from "../src/game/arcade/flat/base";
import { Beat, Pantry, Serve } from "../src/game/arcade/flat/busy";
import { Blocks, Pairs, Quiz, Sweets, Words } from "../src/game/arcade/flat/puzzle";
import { Pet } from "../src/game/arcade/flat/pet";
import { BerryRain, LogRun } from "../src/game/arcade/flat/petGames";
import { ALBUM, DAY, FORMS, GOODS, HEARTS, Life, LIFE, PET_KEY, readPet, type PetSave } from "../src/game/arcade/flat/petLife";
import { Side } from "../src/game/arcade/flat/run";
import { TALKS, talkOfWeek } from "../src/game/arcade/flat/talks";
import { seeded } from "../src/game/world/wildPlaces";
import { GOALS, medal, TOKENS } from "../src/game/rules/tokens";

beforeEach(() => { const data = new Map<string, string>(); vi.stubGlobal("localStorage", { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }); });
const pen = new Proxy({}, { get: (_, k) => (k === "measureText" ? (t: string) => ({ width: t.length * 9 }) : k === "createLinearGradient" ? () => ({ addColorStop() {} }) : () => {}), set: () => true }) as unknown as Pen;
const idle: FlatInput = { x: 0, y: 0, held: false, tap: false, px: 0, py: 0 };
/** Juega hasta el final y devuelve los puntos. */
const run = (game: Flat, hand: (t: number) => Partial<FlatInput>, seconds = 260) => { let t = 0; while (!game.over && t < seconds) { game.step(1 / 60, { ...idle, ...hand(t) }); if (Math.round(t * 60) % 90 === 0) game.draw(pen); t += 1 / 60; } game.draw(pen); return game.score; };

describe("juegos de pantalla plana", () => {
  it.each(FLAT_IDS)("%s se juega al azar sin romperse, y termina o avanza", (id) => {
    const rng = seeded(FLAT_IDS.indexOf(id) + 5), game = FLAT[id].make();
    const score = run(game, () => ({ x: rng() * 2 - 1, y: rng() * 2 - 1, held: rng() < 0.5, tap: rng() < 0.12, px: rng() * 480, py: rng() * 300 }), 200);
    expect(Number.isFinite(score) && score >= 0).toBe(true);
    expect(TOKENS[GOALS[id].token!]).toBeTruthy();
    const [bronze, silver, gold] = FLAT[id].marks; expect(bronze < silver && silver < gold).toBe(true);
  });
  it("sin tocar nada no hay medalla de oro en ninguno", () => { for (const id of FLAT_IDS) expect(medal(id, run(FLAT[id].make(), () => ({}), 130)), id).toBeLessThan(1); });
  it("con buena mano, los de puntería y memoria llegan al oro", () => {
    const beat = new Beat("gym", seeded(1)); expect(medal("gym", run(beat, () => ({ tap: Math.abs(beat.mark - beat.zone) < 0.03 })))).toBe(3);
    const serve = new Serve("cafe", seeded(2)); expect(medal("cafe", run(serve, (t) => ({ tap: Math.round(t * 60) % 40 === 0, px: 50 + serve.order[serve.made.length] * 76, py: 260 })))).toBe(3);
    const pantry = new Pantry(seeded(3)); const shelf = [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3];
    expect(medal("pantry", run(pantry, (t) => ({ tap: Math.round(t * 60) % 50 === 0 && !!pantry.belt[0], px: 60 + shelf[pantry.belt[0]?.good ?? 0] * 116, py: 100 })))).toBeGreaterThanOrEqual(2);
    const pairs = new Pairs(seeded(5)); let k = 0; expect(medal("pairs", run(pairs, (t) => { if (Math.round(t * 60) % 40) return {}; const a = pairs.shown.length === 1 ? pairs.cards.findIndex((v, i) => i !== pairs.shown[0] && v === pairs.cards[pairs.shown[0]]) : (k = pairs.cards.findIndex((_, i) => !pairs.done.has(i))); return { tap: true, px: 90 + (a % 6) * 60, py: 71 + Math.floor(a / 6) * 62 }; }))).toBe(3); expect(k).toBeGreaterThanOrEqual(0);
  });
  it("las sopas traen seis palabras que se encuentran y las gemas siempre tienen jugada", () => {
    for (let s = 1; s < 25; s++) {
      const words = new Words(seeded(s)); expect(words.words.length).toBe(6);
      for (const w of words.words) { expect(w.cells.map((c) => words.grid[c]).join("")).toBe(w.word); for (const c of [w.cells[0], w.cells[w.cells.length - 1]]) words.step(0.01, { ...idle, tap: true, px: 36 + (c % 11) * 24, py: 32 + Math.floor(c / 11) * 24 }); }
      expect(words.over).toBe(true);
      const sweets = new Sweets(seeded(s)); expect(sweets.hint()).toBeTruthy(); expect(sweets.matches().size).toBe(0);
    }
  });
  it("los muebles caen, las filas llenas se van y las piezas no se pisan", () => {
    const blocks = new Blocks(seeded(7)); for (let x = 0; x < 10; x++) if (x !== 4) blocks.grid[14][x] = "#fff"; blocks.piece = { kind: 0, x: 4, y: 10, cells: [[0, 0], [0, 1], [0, 2], [0, 3]] };
    for (let i = 0; i < 300 && !blocks.cleared; i++) blocks.step(1 / 30, { ...idle, y: -1 }); expect([blocks.cleared, blocks.score]).toEqual([1, 10]);
  });
  it("los cuatro mundos de plataformas se pueden terminar: ningún hueco es más ancho que un salto", () => {
    for (const world of ["jumper", "sonic", "castle", "slug"] as const) for (let s = 1; s < 12; s++) {
      const game = new Side(world, seeded(s)); game.foes = [];
      run(game, () => { const g = game.ground.filter((o) => o.x1 - o.x0 > 150 && game.x >= o.x0 - 8 && game.x <= o.x1 + 8 && Math.abs(o.y - game.y) < 90)[0]; const jump = !g || g.x1 - game.x < 26 || !game.grounded; const over = !game.grounded && !!g && game.x > g.x0 + 40 && game.x < g.x1 - 30; return { x: over ? 0 : 1, y: jump && game.world !== "jumper" ? 1 : 0, tap: jump, held: true }; }, 90);
      expect([world, s, game.x > game.long, game.lives]).toEqual([world, s, true, 3]);
    }
  });
  it("cada charla enseña, pregunta y explica; la de la semana es de su compañía", () => {
    for (const t of TALKS) { expect(t.slides.length).toBeGreaterThan(1); for (const a of t.asks) { expect(new Set([a.right, ...a.wrong]).size).toBe(4); expect(a.note).toBeTruthy(); } }
    expect(talkOfWeek("33", 20000).id).not.toBe(talkOfWeek("33", 20007).id); expect(talkOfWeek("nube").id).toBe("malas");
    const quiz = FLAT.talk19.make() as Quiz; const top = run(quiz, (t) => { const n = quiz.options.indexOf(quiz.ask.right); return { tap: Math.round(t * 60) % 20 === 0, px: 100 + (n % 2) * 205, py: 190 + Math.floor(n / 2) * 56 }; }); expect(medal("talk19", top)).toBe(3);
  });
  it("el pudú antiguo sigue siendo el mismo, y lo ilegible empieza de nuevo", () => {
    localStorage.setItem(PET_KEY, JSON.stringify({ food: 0.9, fun: 0.9, clean: 0.9, rest: 0.9, age: 4, seen: Date.now() })); const pet = new Pet();
    expect([pet.pet.age, pet.pet.form]).toEqual([4, "astita"]); expect(pet.pet.food).toBeCloseTo(0.9, 3); expect(pet.pet.album).toContain("motita");
    localStorage.setItem(PET_KEY, "{"); expect(new Pet().pet.form).toBe("egg");
    localStorage.setItem(PET_KEY, JSON.stringify({ ...pet.pet, seen: Date.now() - 9e9 })); const back = readPet(seeded(2)); expect(back.save.lived).toBeGreaterThan(5 * DAY); expect(FORMS[back.save.form].stage).not.toBe("egg");
  });
  /** Una vida entera con quien atiende todo, o con quien no mira nunca. */
  const raise = (care: boolean, days: number, seed = 3) => {
    const life = new Life(null, seeded(seed)), seen = new Set<string>(), news = new Set<string>();
    for (let m = 0; m < days * DAY; m += 2) {
      for (const n of life.pass(2)) news.add(n); seen.add(life.save.form); if (news.has("leave")) break; if (!care) continue;
      const s = life.save; if (s.asleep) { life.light(true); continue; } if (s.tantrum) life.scold(); if (s.sick) life.cure(); life.wash(); if (s.food <= 0.75) life.meal(); if (s.fun <= 0.75) life.played(true);
    }
    return { life, seen, news };
  };
  it("nace, crece por edades y quien la cuida bien llega a Guardabosques y al secreto", () => {
    const { life, seen, news } = raise(true, 11);
    expect([...seen]).toEqual(["egg", "pelusa", "motita", "astita", "guarda", "huemul"]); expect(life.save.slips).toBe(0); expect(news).not.toContain("leave"); expect(ALBUM).toContain(life.save.form);
  });
  it("sin cuidados enferma y vuelve al bosque dejando un huevo; a solas nunca se marcha", () => {
    const { life, news } = raise(false, 9); expect(news).toContain("leave"); life.heir(); expect([life.save.form, life.save.generation]).toEqual(["egg", 2]); expect(life.save.album.length).toBeGreaterThan(0);
    const alone = new Life(null, seeded(4)); expect(alone.pass(30 * DAY, true)).not.toContain("leave");
  });
  it("cada cuidado sirve para lo suyo", () => {
    const life = new Life(null, () => 0.9); life.pass(LIFE.hatch + 1); const s: PetSave = life.save;
    s.food = 0; expect(life.need).toBe("food"); for (let k = 0; k < HEARTS; k++) expect(life.meal()).toBe(true); expect(life.meal()).toBe(false); expect(life.need).toBeNull();
    s.sick = 1; expect(life.need).toBe("sick"); expect(life.sweet()).toBe(false); expect(life.cure()).toBe(true); s.poops = 2; expect(life.need).toBe("clean"); expect(life.wash()).toBe(true);
    s.tantrum = 20; expect(life.calling).toBe(true); expect(life.meal()).toBe(false); expect(life.scold()).toBe(true); expect(s.discipline).toBe(0.25); expect(life.scold()).toBe(false);
  });
  it("los dos juegos movidos se ganan con buena mano y se pierden sin manos", () => {
    for (let s = 1; s < 12; s++) {
      const logs = new LogRun(seeded(s)); for (let t = 0; t < 90 && !logs.done; t += 1 / 60) logs.step(1 / 60, logs.logs.some((l) => l.x > 8 && l.x < 13 + logs.speed * 0.12));
      expect(logs.count, `troncos ${s}`).toBeGreaterThanOrEqual(logs.goal);
      const rain = new BerryRain(seeded(s)); for (let t = 0; t < 30 && !rain.done; t += 1 / 60) { const next = rain.drops.find((d) => !d.bad); const off = next ? next.x + 1.5 - rain.x - 6 : 0; rain.step(1 / 60, false, Math.abs(off) > 1.5 ? Math.sign(off) : 0); }
      expect(rain.count, `bayas ${s}`).toBeGreaterThanOrEqual(rain.goal);
    }
    const still = new LogRun(seeded(1)); for (let t = 0; t < 20; t += 1 / 60) still.step(1 / 60, false); expect([still.done, still.count]).toEqual([true, 0]);
  });
  it("las bayas compran, los gorros se ponen y se quitan, y la cría lo hereda", () => {
    const life = new Life(null, () => 0.9); life.pass(LIFE.hatch + 1); const { save } = life;
    expect(life.buy("gorro")).toBe("poor"); save.berries = 60; save.food = 0;
    expect([life.buy("sopaipilla"), save.food, save.berries]).toEqual(["bought", 0.5, 57]);
    expect([life.buy("gorro"), life.save.hat, life.buy("gorro"), life.save.hat, life.buy("gorro")]).toEqual(["bought", "gorro", "off", "", "worn"]);
    expect([life.buy("lampara"), life.buy("lampara")]).toEqual(["bought", "owned"]);
    life.store(); const back = readPet(() => 0.9); expect([back.save.hat, back.save.goods, back.save.berries]).toEqual(["gorro", ["gorro", "lampara"], 31]);
    back.heir(); expect([back.save.generation, back.save.hat, back.save.berries]).toEqual([2, "gorro", 31]);
    expect(new Set(GOODS.map((g) => g.id)).size).toBe(GOODS.length);
  });
  it("en la mochila no se acaba nunca y no pierde lo cuidado al guardarla", () => {
    const pet = new Pet(seeded(2), true); for (let t = 0; t < 400; t += 0.1) { pet.step(0.1, idle); } expect(pet.over).toBe(false); expect(pet.facts).toEqual([]); pet.narrow = true; expect(pet.facts?.length).toBe(2);
    pet.close(); expect(readPet(seeded(2)).save.form).toBe(pet.pet.form);
  });
});
