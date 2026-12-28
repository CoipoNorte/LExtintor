import { expect, it } from "vitest";
import { Ladder, tallyOf } from "../src/game/arcade/ladder";

it("celebra cada peldaño una vez y luego la mejor marca", () => {
  const l = new Ladder("chop", 40);
  expect(l.step(10)).toBeNull();
  expect(l.step(15)?.level).toBe(1); expect(l.step(16)).toBeNull();
  expect(l.step(36)?.level).toBe(2); expect(l.step(41)?.text).toContain("mejor marca"); expect(l.step(60)?.level).toBe(3);
  expect(l.hud()).toMatchObject({ now: 1, got: 3 });
});
it("dice lo que falta y no inventa escalera contra el reloj", () => {
  const l = new Ladder("chop", undefined);
  l.step(5); expect(l.hud()!.next).toBe("Bronce: faltan 10");
  expect(l.almost(30)).toBe("¡Casi! Te faltaron 5 para plata."); expect(l.almost(34)).toBe("¡Casi! Te faltó 1 para plata."); expect(l.almost(16)).toBeNull();
  expect(new Ladder("tires", 30).hud()).toBeNull();
});
it("encuentra los puntos de cualquier juego", () => {
  expect(tallyOf({ points: 4 })).toBe(4); expect(tallyOf({ game: { score: 9 } })).toBe(9); expect(tallyOf({ score: () => 3 })).toBeNull();
});
