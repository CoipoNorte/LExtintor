import { beforeEach, describe, expect, it } from "vitest";
import { BOTTLE_TOP, BRANCHES, BRANCH_TOP, CRAFT_TOP, Skills, bottlePrice, branchPrice, craftPrice } from "../src/game/rules/skills";
import { ACT_COINS, QUEST_COINS } from "../src/game/rules/quests";
import { TOKEN_IDS, Purse, findOffer } from "../src/game/rules/tokens";
import { TRADE_OF, branchOf, isBranch } from "../src/game/rules/trades";
import { trainingSheet } from "../src/game/rules/trainingSheet";
import { optionKey } from "../src/game/rules/unlocks";

const saved = new Map<string, string>();
beforeEach(() => { saved.clear(); Object.assign(globalThis, { localStorage: { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => saved.set(k, v), removeItem: (k: string) => saved.delete(k) } }); });
const sum = (from: number, to: number, price: (n: number) => number) => Array.from({ length: to - from }, (_, i) => price(from + i)).reduce((a, b) => a + b, 0);

/** Lo que pide el plan al cerrar cada acto. El ABC va por pruebas, no por monedas. */
type Need = Partial<Record<"A" | "B" | "BC" | "D" | "K" | "general", number>>;
const ACTS: Need[] = [{}, { A: 1, general: 1 }, { B: 1, BC: 1, general: 3 }, { K: 1, general: 6 }, { D: 1, general: 9 }, { A: 7, B: 5, BC: 5, K: 3, D: 3, general: 15 }, { general: 20 }];
/**
 * Lo que entra en un acto jugándolo una vez y sin lucirse: ocho misiones, la
 * tarjeta final, diez focos, tres cuidados, cuatro juegos con bronce y un día
 * de agenda a medias. Nada de repetir.
 */
const INCOME = 8 * QUEST_COINS + ACT_COINS + 10 + 3 * 5 + 4 * 3 + 30;
/** Repetir «unas pocas veces»: una pasada corta son tres juegos en plata y cinco focos. */
const LAP = 3 * 6 + 5;

describe("la partida alcanza", () => {
  it("cada acto pide lo que se puede pagar repitiendo poco, y queda algo para gustos", () => {
    let purse = 0, laps = 0;
    const at: Required<Need> = { A: 0, B: 0, BC: 0, D: 0, K: 0, general: 0 }, trail: string[] = [];
    ACTS.forEach((need, i) => {
      purse += INCOME;
      let bill = 0, extra = 0;
      for (const [id, to] of Object.entries(need) as Array<[keyof Need, number]>) {
        // General: vale cualquiera de los dos; se reparten, que es lo más barato.
        if (id === "general") { for (let n = at.general; n < to; n++) bill += craftPrice(Math.floor(n / 2)); } else bill += sum(at[id], to, bottlePrice);
        at[id] = Math.max(at[id], to);
      }
      // Un capricho de vez en cuando: una de cada cinco monedas que entran.
      purse -= Math.round(INCOME / 5);
      while (purse < bill) { purse += LAP; extra++; }
      purse -= bill; laps += extra;
      trail.push(`acto ${i + 1}: pide ${bill}, sobran ${purse}, repasos ${extra}`);
      expect(extra, trail.join("\n")).toBeLessThanOrEqual(6);
    });
    console.info(trail.join("\n"));
    expect(laps).toBeLessThanOrEqual(12);
  });
  it("el final es un reto largo, y ningún precio baja al subir", () => {
    const all = 5 * sum(0, BOTTLE_TOP, bottlePrice) + 2 * sum(0, CRAFT_TOP, craftPrice) + BRANCHES.reduce((n, b) => n + sum(0, BRANCH_TOP[b], (l) => branchPrice(b, l)), 0);
    expect(all).toBeGreaterThan(8000); expect(all).toBeLessThan(20000);
    for (let n = 1; n < CRAFT_TOP; n++) expect(craftPrice(n)).toBeGreaterThan(craftPrice(n - 1));
    for (let n = 1; n < BOTTLE_TOP; n++) expect(bottlePrice(n)).toBeGreaterThan(bottlePrice(n - 1));
  });
});

describe("lo guardado", () => {
  it("los puntos se cambian por monedas una sola vez y ningún nivel baja", () => {
    saved.set("patitas:mejoras:v1", '{"bottles":{"A":10,"B":4},"crafts":{"control":20,"heat":7},"moved":true,"old":true}');
    const s = new Skills();
    expect([s.level("A"), s.level("B"), s.craft("control"), s.craft("heat"), s.branch("calm")]).toEqual([10, 4, 20, 7, 0]);
    expect(s.speed("A")).toBeCloseTo(2 * 2.5); expect(s.reach).toBeCloseTo(1.3); expect(s.limit).toBe(5 + Math.floor(7 * 7 / 20));
    expect(s.cashIn(1201)).toBe(101); expect(s.cashIn(1201)).toBe(0); expect(new Skills().cashIn(5000)).toBe(0);
  });
  it("aguanta puntos y ramas dañados", () => {
    saved.set("patitas:mejoras:v1", '{"branches":{"calm":99,"bag":"x","photo":-3},"moved":true}');
    const s = new Skills(); expect([s.branch("calm"), s.branch("bag"), s.branch("photo")]).toEqual([10, 0, 0]);
    expect(s.cashIn(Number.NaN)).toBe(0);
  });
  it("los oficios ya comprados siguen: cada uno tiene su rama", () => { for (const id of TOKEN_IDS) { expect(TRADE_OF[id], id).toBeTruthy(); expect(findOffer(`${id}-perk`), id).toBeTruthy(); } });
});

describe("«Mi entrenamiento»", () => {
  it("dice nivel, efecto, precio y quién enseña, al empezar y al máximo", () => {
    const s = new Skills(), purse = new Purse();
    for (const g of trainingSheet(s, purse, 0)) for (const r of g.rows) { expect(r.next, r.id).toBeTruthy(); expect(r.who.length, r.who).toBeLessThan(110); expect(r.price === null, r.id).toBe(r.id === "ABC"); }
    for (const id of ["A", "B", "BC", "D", "K", "ABC"] as const) while (s.raise(id)); for (const id of ["control", "heat"] as const) while (s.train(id)); for (const b of BRANCHES) while (s.learn(b));
    for (const g of trainingSheet(s, purse, 99)) for (const r of g.rows) { expect([r.level, r.next, r.price], r.id).toEqual([r.top, null, null]); expect(r.label).toBeTruthy(); }
    expect(s.limit).toBe(16);
  });
  it("cada rama tiene quien la enseñe y la opción pide su llave", () => {
    for (const b of BRANCHES) expect(TOKEN_IDS.some((id) => TRADE_OF[id] === b), b).toBe(true);
    expect(branchOf("Lola")).toEqual({ branch: "photo", token: "caracol" }); expect(branchOf("Nickolai")).toBeNull(); expect(isBranch("fire")).toBe(false);
    expect([optionKey("train:branch"), optionKey("buddy-play"), optionKey("buddy-game:cafe")]).toEqual(["mejoras", "compania", "compania"]);
  });
});

it("jugar con alguien vale el doble con él; con otro, lo de siempre", () => {
  const solo = new Purse().award("cafe", 1e6), both = new Purse().award("cafe", 1e6, null, "grano"), other = new Purse().award("cafe", 1e6, null, "rosa");
  expect([solo.token, both.count, other.count]).toEqual(["grano", solo.count * 2, solo.count]); expect(both.coins).toBe(solo.coins);
});
