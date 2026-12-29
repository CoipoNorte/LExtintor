import { expect, it } from "vitest";
import { buuPrize, BUU_PRIZES } from "../src/game/actors/buu";
import { moreOf, weave } from "../src/game/dialogue/chatter";
import { HEROES, isUnlocked } from "../src/game/actors/hero";
import { NIMBO_CHAT, NIMBO_STORY } from "../src/game/actors/nimbo";
import { BUU_MIRROR, BUU_TALKS, buuTalk } from "../src/game/dialogue/officeLines";
import { VOICES_MORE } from "../src/game/dialogue/voices";

it("Buu lleva la sábana de entrada, y sus otros trajes se ganan por orden, de charla en charla", () => {
  const owned = new Set<string>();
  const won: Array<[number, string]> = [];
  for (let talks = 1; talks <= 12; talks++) { const prize = buuPrize(talks, owned); if (prize) { owned.add(prize); won.push([talks, prize]); } }
  expect(won).toEqual(BUU_PRIZES.map(([need, id]) => [need, id]));
  const suits = HEROES.filter((h) => h.who === "buu");
  expect([suits[0].id, suits[0].outfit]).toEqual(["buu", "Sábana de fantasma"]);
  expect(suits.map((h) => isUnlocked(h, new Set(["buu"])))).toEqual([true, false, false]);
  expect(suits.map((h) => isUnlocked(h, new Set(["buu", "buu-plumas"])))).toEqual([true, true, false]);
});
it("todo traje clásico se abre con su personaje", () => {
  const classics = HEROES.filter((h) => h.id.endsWith("-clasico"));
  expect(classics.length).toBeGreaterThan(5);
  for (const h of classics) expect([h.id, isUnlocked(h, new Set([h.who]))]).toEqual([h.id, true]);
});
it("las voces no se repiten, no son eternas y llegan a quien toca", () => {
  const lines = [...Object.values(VOICES_MORE).flat(), ...NIMBO_CHAT, ...NIMBO_STORY.flatMap((p) => [p.say, ...p.replies.map((r) => r[1])]), ...[...BUU_TALKS, ...BUU_MIRROR].flatMap((t) => t.lines)];
  expect(new Set(lines).size).toBe(lines.length);
  expect(lines.filter((l) => l.length > 260)).toEqual([]);
  expect(moreOf("Don Cabrales")).toContain(VOICES_MORE["Don Cabrales"][0]);
  expect(weave("Cabra Loca-true", ["a", "b"])).toContain(VOICES_MORE["Cabra Loca"][0]);
  for (let i = 0; i < 40; i++) for (const mirror of [true, false]) expect(buuTalk(i, mirror)?.lines).toHaveLength(3);
});
