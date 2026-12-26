import { describe, expect, it } from "vitest";
import { CRY, falconSpeed, inCry, waveGap, wavesAt } from "../src/game/arcade/falcon";
import { whiskPace, WHISK } from "../src/game/arcade/matcha";
import { PONG, pongDone, pongShot, TABLE } from "../src/game/arcade/pingpong";
import { fly, launch, meet } from "../src/game/arcade/rally";
import { COURT, SHOTS, shotOf, TENNIS, tennisCall, wonGame } from "../src/game/arcade/tennis";
import { generateCabinLevel, TERRARIUM } from "../src/game/cabinLevel";
import { MORE_TALK, weave } from "../src/game/chatter";
import { beatsOf, feelingOf } from "../src/game/expression";
import { HEROES } from "../src/game/hero";
import { generateLodgeLevel } from "../src/game/lodgeLevel";
import { PLAYABLES } from "../src/game/playables";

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
  it("arriba es globo, abajo suave, y el marcador canta como debe", () => {
    expect([shotOf(0.9), shotOf(0), shotOf(-0.9)]).toEqual(["lob", "drive", "soft"]);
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

it("Felipito: el grito limpia un cono por delante y nunca por detrás", () => {
  expect(inCry(0, 0, 10)).toBe(true);
  expect(inCry(3, 0, 1)).toBe(false);
  expect(inCry(3, 0, 20)).toBe(true);
  expect(inCry(0, 0, -5)).toBe(false);
  expect(inCry(0, 0, CRY.reach + 1)).toBe(false);
  expect(falconSpeed(1000)).toBeGreaterThan(falconSpeed(0));
  expect(waveGap(5000)).toBeGreaterThan(0.9);
  expect(wavesAt(0)).not.toContain("wall");
  expect(wavesAt(500)).toContain("wall");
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
