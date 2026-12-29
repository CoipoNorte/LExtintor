import { describe, expect, it } from "vitest";
import { bossHp, foeHp, foesAt, volley, waveGap } from "../src/game/arcade/falcon";
import { whiskPace, WHISK } from "../src/game/arcade/matcha";
import { PONG, pongDone, pongShot, TABLE } from "../src/game/arcade/pingpong";
import { fly, launch, meet } from "../src/game/arcade/rally";
import { AIMS, COURT, lapseOf, SHOTS, TENNIS, tennisCall, wonGame } from "../src/game/arcade/tennis";
import { generateCabinLevel, TERRARIUM } from "../src/game/world/cabinLevel";
import { MORE_TALK, weave } from "../src/game/dialogue/chatter";
import { beatsOf, feelingOf } from "../src/game/actors/expression";
import { HEROES } from "../src/game/actors/hero";
import { generateLodgeLevel } from "../src/game/world/lodgeLevel";
import { PLAYABLES } from "../src/game/furniture/playables";

describe("juegos de raqueta", () => {
  it("cada golpe de tenis pasa la red y bota donde se apunta", () => {
    for (const { deep, time } of Object.values(SHOTS)) for (const x of [-2.7, 0, 2.7]) for (const y of [0.35, 1, 1.8]) {
      const ball = launch({ x: 0.5, y, z: 5.2 }, { x, z: -deep }, time, COURT);
      let over = 9;
      for (let i = 0; i < 900 && !ball.bounces; i++) { const z = ball.z; fly(ball, 1 / 240, COURT); if (z > 0 && ball.z <= 0) over = ball.y; }
      expect(over).toBeGreaterThan(COURT.net);
      expect(Math.hypot(ball.x - x, ball.z + deep)).toBeLessThan(0.3);
    }
  });
  it("lo que viene se puede alcanzar corriendo", () => {
    const ball = launch({ x: 0, y: 1, z: -5.3 }, { x: 2.7, z: SHOTS.drive.deep }, SHOTS.drive.time, COURT);
    const at = meet(ball, 6, COURT)!;
    expect(at.t * TENNIS.run + TENNIS.reach).toBeGreaterThan(Math.abs(at.x));
  });
  it("cada botón manda la bola a su sitio, cambiar de lado cuesta más de devolver, y el marcador canta como debe", () => {
    expect([AIMS.up.shot, AIMS.left.shot, AIMS.down.shot]).toEqual(["lob", "drive", "soft"]);
    expect([Math.sign(AIMS.left.x), Math.sign(AIMS.right.x)]).toEqual([-1, 1]);
    const deep = { x: 0, z: -5.3 };
    expect(lapseOf("left", "right", -2.5, deep, 2)).toBeGreaterThan(lapseOf("left", "left", -2.5, deep, 2));
    expect(lapseOf("down", null, 0, deep, 2)).toBeGreaterThan(lapseOf("down", null, 0, { x: 0, z: -2.5 }, 2));
    expect([tennisCall(0, 0), tennisCall(1, 2), tennisCall(3, 3), tennisCall(4, 3)]).toEqual(["0 – 0", "15 – 30", "Iguales", "Ventaja"]);
    expect([wonGame(4, 2), wonGame(4, 3), wonGame(5, 3)]).toEqual([true, false, true]);
  });
  it("en la mesa, la paleta manda: de lado va al lado y deprisa sale fuerte", () => {
    expect(pongShot(0, 4, 0).x).toBeGreaterThan(0.5);
    expect(pongShot(0, 6, 3).time).toBeLessThan(pongShot(0, 0, 0).time);
    const at = meet(launch({ x: 0, y: 0.4, z: -PONG.plane }, { x: 0.8, z: 1.6 }, 0.7, TABLE), PONG.plane, TABLE)!;
    expect(at.y).toBeGreaterThan(0.05);
    expect(at.y).toBeLessThan(1.6);
    expect([pongDone(7, 5), pongDone(7, 6), pongDone(9, 7)]).toEqual([true, false, true]);
  });
});

it("Felipito: cada sector aprieta más y las plumas abren el disparo", () => {
  expect(foesAt(1, 0)).toEqual(["drone"]);
  expect(foesAt(1, 30)).toContain("crusher");
  expect(foeHp("spy", 4)).toBeGreaterThan(foeHp("spy", 1));
  expect(bossHp(3)).toBeGreaterThan(bossHp(1));
  expect(waveGap(50)).toBeGreaterThan(1);
  expect([1, 2, 3, 4].map((p) => volley(p).length)).toEqual([2, 3, 5, 7]);
});

it("matcha: batir seguido llega a la franja y parar la pierde", () => {
  let pace = 0;
  for (let i = 0; i < 240; i++) pace = whiskPace(pace, 1 / 60, i % 14 === 0 ? 1 : 0);
  expect(pace).toBeGreaterThan(WHISK.band[0]);
  for (let i = 0; i < 180; i++) pace = whiskPace(pace, 1 / 60, 0);
  expect(pace).toBeLessThan(WHISK.band[0]);
});

it("cada frase tiene su gesto", () => {
  expect(feelingOf("¡Ja, ja, ja!")).toBe("laugh");
  expect(feelingOf("Shh… no se lo digas a nadie.")).toBe("secret");
  expect(feelingOf("¿Vienes?")).toBe("ask");
  expect(feelingOf("¡Uy, casi!")).toBe("surprise");
  expect(feelingOf("El río baja del norte.")).toBe("calm");
  const text = "Hola. ¿Qué tal? ¡Corre, fuego!";
  const beats = beatsOf(text);
  expect(beats.map((b) => b.feeling)).toEqual(["greet", "ask", "alarm"]);
  expect(beats.at(-1)!.end).toBe(text.length);
});

it("las frases nuevas se mezclan sin perder ninguna ni cambiar la primera", () => {
  const mixed = weave("Corcho", ["a", "b"]);
  expect(mixed[0]).toBe("a");
  expect(mixed).toEqual(expect.arrayContaining(["b", ...MORE_TALK.Corcho]));
  expect(weave("nadie", ["a"])).toEqual(["a"]);
});

it("el terrario queda a la derecha de la puerta y los muebles con juego están en su sitio", () => {
  const cabin = generateCabinLevel();
  const terrarium = cabin.furniture.find((f) => f.kind === "terrarium")!;
  expect([terrarium.x, terrarium.z]).toEqual([TERRARIUM.x, TERRARIUM.z]);
  expect(terrarium.x).toBeGreaterThan(0.7);
  // La maqueta del mapa parecía un segundo terrario y estorbaba junto a la cocina.
  expect(cabin.furniture.filter((f) => ["terrarium", "campmap"].includes(f.kind)).length).toBe(1);
  expect(cabin.depth / 2 - terrarium.z).toBeLessThan(2.6);
  expect(generateLodgeLevel(2).furniture.some((f) => PLAYABLES[f.kind]?.game === "falcon")).toBe(true);
  expect(generateLodgeLevel(0).furniture.some((f) => PLAYABLES[f.kind]?.game === "pingpong")).toBe(true);
});

it("todo traje que se gana dice en qué mapa y cómo", () => {
  for (const hero of HEROES.filter((h) => h.unlock)) expect(hero.from?.map && hero.from.how, hero.id).toBeTruthy();
});
