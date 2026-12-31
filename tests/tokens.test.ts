import assert from "node:assert/strict";
import { beforeEach, test, vi } from "vitest";
import { nextWave } from "../src/game/arcade/chop";
import { grade } from "../src/game/arcade/coffee";
import { gust, KITE, nextDrift } from "../src/game/arcade/kite";
import { BrickGame, FlameGame, SnakeGame } from "../src/game/arcade/retroGames";
import { judge, launch, SKIP } from "../src/game/arcade/skip";
import { land, STACK } from "../src/game/arcade/stack";
import { findOffer, GOALS, medal, offersOf, PRICE, Purse, RANKS, TOKEN_IDS, TOKENS, tokensOf } from "../src/game/rules/tokens";

const still = { x: 0, y: 0, fire: false };

beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); }, removeItem: (k: string) => { data.delete(k); } });
});

test("cada emblema tiene quien lo dé y dos cosas que abrir, en monedas", () => {
  for (const id of TOKEN_IDS) {
    assert.ok(TOKENS[id].holders.length, id);
    assert.deepEqual(offersOf(id).map((o) => o.price), [PRICE.treat, PRICE.perk]);
    for (const offer of offersOf(id)) assert.equal(findOffer(offer.id)?.token, id);
  }
  assert.deepEqual(tokensOf("Flora").map((t) => t.id), ["rosa", "cobre"]);
  assert.deepEqual(tokensOf("Nadie"), []);
});

test("las marcas suben de bronce a oro, también cuando gana el menor", () => {
  for (const [game, goal] of Object.entries(GOALS)) assert.deepEqual(goal.marks.map((m) => medal(game, m)), [1, 2, 3], game);
  assert.equal(medal("canoe", 200), 0);
  assert.equal(medal("skip", 0), 0);
  assert.equal(medal("no-existe", 99), 0);
});

test("la confianza solo sube y cada emblema abre lo suyo", () => {
  const purse = Purse.load();
  const [treat, perk] = offersOf("manzana");
  assert.deepEqual([purse.shows(treat), purse.shows(perk)], [false, false]);
  assert.deepEqual(purse.award("skip", 16), { medal: 2, token: "manzana", count: 2, coins: 6, rank: 0 });
  assert.equal(purse.award("skip", 8).rank, 1, "la tercera da el primer emblema");
  assert.deepEqual([purse.shows(treat), purse.shows(perk)], [true, false]);
  assert.equal(purse.earn("manzana", RANKS[1].at), 2);
  assert.ok(purse.shows(perk));
  purse.keep(treat); purse.keep(perk); purse.wear("manzana");
  assert.equal(purse.of("manzana"), 15, "comprar no gasta confianza");
  const again = Purse.load();
  assert.deepEqual([again.of("manzana"), again.pin, again.has("manzana"), again.owned.size], [15, "manzana", true, 1]);
  again.wear("uva");
  assert.equal(again.pin, null, "sin emblema no se lleva puesto");
});

test("lo aprendido paga en monedas, no en confianza", () => {
  const purse = Purse.load();
  purse.keep(offersOf("pesa")[1]);
  assert.deepEqual([purse.award("gym", 75).coins, purse.of("pesa")], [12, 3]);
  purse.keep(offersOf("uva")[1]);
  assert.equal(purse.award("gym", 75).coins, 15);
});

test("un guardado de cuando se pagaba con emblemas no pierde nada", () => {
  localStorage.setItem("raton-bombero:tokens:v1", JSON.stringify({ count: { uva: 1, manzana: 11 }, owned: ["manzana-pin", "manzana-perk", "olla-perk"], pin: "manzana" }));
  const purse = Purse.load();
  assert.deepEqual([purse.of("uva"), purse.of("manzana"), purse.of("olla"), purse.pin], [3, 37, 18, "manzana"]);
  assert.deepEqual([...purse.owned], ["manzana-perk", "olla-perk"]);
  purse.wear("olla");
  assert.equal(Purse.load().of("manzana"), 37, "no se suma dos veces");
});

test("una bolsa dañada no rompe nada", () => {
  localStorage.setItem("raton-bombero:tokens:v1", JSON.stringify({ count: { uva: -4, olla: "mil", rosa: 2.5, cobre: 7, dragon: 9 }, owned: ["falso", 3], pin: "uva" }));
  const purse = Purse.load();
  assert.deepEqual([purse.count, purse.owned.size, purse.pin], [{ cobre: 7 }, 0, null]);
  localStorage.setItem("raton-bombero:tokens:v1", "{");
  assert.equal(Purse.load().of("cobre"), 0);
});

test("la piedra premia el toque a tiempo y el tiro raso", () => {
  assert.deepEqual([judge(0), judge(SKIP.perfect + 0.01), judge(SKIP.good + 0.01), judge(null)], ["perfect", "good", "miss", "miss"]);
  assert.ok(launch(0.6) > launch(0.1) && launch(0.6) > launch(1));
});

test("el volantín siempre tiene cintas a su alcance", () => {
  for (let i = 0; i < 200; i++) {
    const { y, wait } = nextDrift(i % KITE.seconds);
    assert.ok(y >= KITE.low && y <= KITE.high && wait > 0.3);
    assert.ok(Math.abs(gust(i / 3)) <= 1);
  }
});

test("el sándwich se recorta por donde asoma y se cae si no toca", () => {
  const below = { x: 0, w: STACK.width };
  assert.equal(land(below, 0.02, STACK.width)?.perfect, true);
  const cut = land(below, 1, STACK.width)!;
  assert.ok(Math.abs(cut.slab.w - (STACK.width - 1)) < 1e-9 && cut.lost > 0);
  assert.equal(land(below, STACK.width + 0.1, STACK.width), null);
});

test("la tabla de cortar siempre manda algo y el café puntúa de cero a veinte", () => {
  for (let t = 0; t < 50; t++) { const wave = nextWave(t); assert.ok(wave.items.length > 0 && wave.wait > 0); }
  assert.deepEqual([grade(0.65, 0.6, 0.7), grade(0, 0.6, 0.7)], [20, 0]);
  assert.ok(grade(0.55, 0.6, 0.7) > 0 && grade(0.55, 0.6, 0.7) < 20);
});

test("la culebra come, crece y acaba si se muerde", () => {
  const game = new SnakeGame(() => 0);
  for (let i = 0; i < 7; i++) game.step(1, still);
  assert.deepEqual([game.score, game.body.length], [2, 4]);
  game.body = [[5, 5], [5, 6], [6, 6], [6, 5], [6, 4]];
  game.step(1, { x: 0, y: 0, fire: false });
  assert.ok(game.over);
});

test("rompequesos gasta tres bolas y las llamas se apagan a chorros", () => {
  const bricks = new BrickGame();
  bricks.ball.x = 1;
  for (let i = 0; i < 20000 && !bricks.over; i++) { bricks.x = bricks.ball.x > 10 ? 2 : 18; bricks.step(1 / 60, still); }
  assert.ok(bricks.over && bricks.lives === 0);
  const flames = new FlameGame();
  for (let i = 0; i < 600; i++) flames.step(1 / 60, { ...still, fire: true });
  assert.ok(flames.score > 0);
  for (let i = 0; i < 60000 && !flames.over; i++) flames.step(1 / 60, still);
  assert.ok(flames.over, "si nadie dispara, llegan al suelo");
});
