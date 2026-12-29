import { beforeEach, expect, it, vi } from "vitest";
const saved = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v), removeItem: (k: string) => void saved.delete(k) });
import { ChoreBook, CHORES, CHORES_PAID } from "../src/game/rules/homeChores";
import { DECOR, findDecor, HOME_CELLAR, HOME_FLOORS, HOME_MAIN, HOME_UPPER, HomeBook, PAPERS, PARTS, REP_GOAL, type Placed } from "../src/game/rules/home";
import { fits, generateHomeLevel, HOME_PLANS } from "../src/game/world/homeLevel";
import { levelColliders } from "../src/game/world/level";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { TOKEN_IDS, TOKENS } from "../src/game/rules/tokens";
import { NavGrid } from "../src/game/world/navgrid";

const blocksPoint = (list: ReturnType<typeof levelColliders>, x: number, z: number, r: number) => list.some((c) => Math.abs(c.x - x) < c.w / 2 + r && Math.abs(c.z - z) < c.d / 2 + r);

beforeEach(() => saved.clear());

it("la reputación solo cuenta lo que se gana, una vez, y abre la misión al llegar", () => {
  const book = new HomeBook();
  expect(book.track(300)).toBe(false);
  book.track(100); // gastó 200
  expect(book.rep).toBe(300);
  expect(new HomeBook().track(100)).toBe(false); // al volver no se cuenta otra vez
  expect(book.track(100 + REP_GOAL - 300)).toBe(true);
  expect(book.stage).toBe("call");
});

it("el progreso se guarda entero y un guardado dañado no rompe nada", () => {
  const book = new HomeBook();
  book.asked = book.fixed = true;
  for (const p of PARTS) book.parts.add(p.id);
  book.gain("sofa"); book.gain("sofa");
  book.placed.push({ piece: "sofa", floor: HOME_MAIN, x: 4, z: 0, r: 1 });
  book.windows.set("living", 2);
  book.store();
  const again = new HomeBook();
  expect([again.stage, again.missing.length, again.spare("sofa"), again.placed.length, again.windows.get("living")]).toEqual(["home", 0, 1, 1, 2]);
  saved.set("raton-bombero:home:v1", JSON.stringify({ parts: 3, owned: { nada: 2, sofa: -1 }, placed: [{ piece: "sofa", floor: 3, x: 0, z: 0, r: 0 }, null], windows: { a: 99 } }));
  expect([new HomeBook().placed.length, new HomeBook().owned.size]).toEqual([0, 0]);
});

it("cada material y cada mueble lo vende alguien, y cabe en alguna planta", () => {
  for (const p of [...PARTS, ...DECOR, ...PAPERS]) if (p.token) expect(TOKENS[p.token].holders.length, p.id).toBeGreaterThan(0); else expect("seller" in p && p.seller, p.id).toBeTruthy();
  // Cada emblema se canjea por algo para la casa.
  for (const id of TOKEN_IDS) expect(DECOR.some((d) => d.token === id), id).toBe(true);
  expect(new Set(DECOR.map((d) => d.id)).size).toBe(DECOR.length);
  for (const d of DECOR) {
    const free = HOME_FLOORS.some((floor) => {
      const { w, d: deep } = HOME_PLANS[floor];
      for (let x = -w / 2; x < w / 2; x += 0.4) for (let z = -deep / 2; z < deep / 2; z += 0.4) if (fits({ piece: d.id, floor, x, z, r: 0 }, [])) return true;
      return false;
    });
    expect(free, d.id).toBe(true);
  }
});

it("por dentro hay cuatro habitaciones, dos arriba y subterráneo; ventanas donde toca y todo alcanzable", () => {
  expect(HOME_PLANS[HOME_MAIN].rooms.map((r) => r.name).sort()).toEqual(["Baño", "Cocina", "Entrada", "Living"]);
  expect([HOME_PLANS[HOME_UPPER].rooms.length, HOME_PLANS[HOME_CELLAR].windows.length]).toEqual([2, 0]);
  for (const floor of HOME_FLOORS) {
    const plan = HOME_PLANS[floor];
    for (const room of plan.rooms) {
      const windows = plan.windows.filter((w) => w.x >= room.x0 && w.x <= room.x1 && w.z >= room.z0 && w.z <= room.z1);
      expect(windows.length > 0, room.name).toBe(!["Entrada", "Subterráneo", "Bodega"].includes(room.name) && !(floor > HOME_CELLAR && room.name === "Baño"));
    }
    const level = generateHomeLevel(floor, new HomeBook());
    expect(level.furniture.every((f) => f.kind === "homefit")).toBe(true); // empieza vacía
    const colliders = levelColliders(level);
    const nav = new NavGrid(level.width, level.depth, colliders);
    const goals = [...plan.rooms.map((r) => ({ x: (r.x0 + r.x1) / 2, z: r.z1 - 1.4 })), ...plan.stairs.map((s) => s.stand)];
    expect(blocksPoint(colliders, level.playerStart.x, level.playerStart.z, 0.3)).toBe(false);
    for (const goal of goals) expect(nav.path(level.playerStart, goal), `${floor} ${goal.x},${goal.z}`).toBeTruthy();
  }
});

it("no se puede tapar una puerta ni poner un mueble encima de otro", () => {
  const at = (piece: string, x: number, z: number, floor: Placed["floor"] = HOME_MAIN): Placed => ({ piece, floor, x, z, r: 0 });
  const sofa = at("sofa", 4, 0);
  expect(fits(sofa, [])).toBe(true);
  expect(fits(at("mesa", 4.5, 0), [sofa])).toBe(false);
  expect(fits(at("alfombra", 4, 0.4), [sofa])).toBe(true);
  expect(fits(at("mesa", 0, 3.6), [])).toBe(false);
  expect(fits(at("mesa", 1.6, 1.45), [])).toBe(false);
  expect(fits(at("sofa", 6.4, 0), [])).toBe(false);
  expect(findDecor("sofa")!.price).toBeGreaterThan(0);
});

it("la cabaña está en el Centro y se llega a su puerta", () => {
  const level = generateScenarioLevel("forest");
  const house = level.furniture.find((f) => f.id === "forest-home")!;
  expect(Math.hypot(house.x, house.z)).toBeLessThan(9);
  expect(blocksPoint(levelColliders(level), house.x, house.z + house.d / 2 + 0.6, 0.3)).toBe(false);
});

it("el papel mural se guarda por planta y solo si se compró", () => {
  const book = new HomeBook();
  book.rolls.add("menta"); book.papers.set(HOME_MAIN, "menta"); book.papers.set(HOME_UPPER, "telon");
  book.store();
  const again = new HomeBook();
  expect([again.papers.get(HOME_MAIN), again.papers.get(HOME_UPPER)]).toEqual(["menta", undefined]);
  expect(generateHomeLevel(HOME_MAIN, again).palette.wall).toBe(PAPERS.find((p) => p.id === "menta")!.wall);
});

it("cada labor de casa tiene un mueble que se puede comprar, se hace una vez al día y se paga con tope", () => {
  for (const c of CHORES) expect(DECOR.some((d) => c.kinds.includes(d.kind)), c.label).toBe(true);
  let day = 20000; const book = new ChoreBook(() => day), all = () => CHORES.map((c) => book.finish(c.id));
  expect(book.of("plant")?.id).toBe("regar"); expect(all().filter(Boolean).length).toBe(CHORES_PAID);
  expect(book.of("plant")).toBeNull(); expect(all().some(Boolean)).toBe(false);
  day++; expect(book.of("plant")?.id).toBe("regar"); expect(book.count).toBe(0);
});
