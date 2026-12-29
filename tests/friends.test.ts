import { beforeEach, expect, it, vi } from "vitest";
const saved = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v), removeItem: (k: string) => void saved.delete(k) });
import * as THREE from "three";
import { Builder } from "../src/game/render/builder";
import { FRIEND_GIFTS, FriendBook, FRIENDS, FRIENDS_KEY, keepsakeId, TALKS } from "../src/game/rules/friends";
import { buildFurniture } from "../src/game/furniture/furniture";
import { createHero, HEROES, isUnlocked } from "../src/game/actors/hero";
import { DECOR, findDecor, soldBy } from "../src/game/rules/home";
import { KEEPSAKE_COUNT, TRINKET_COUNT } from "../src/game/furniture/keepsakeFurniture";
import { findSuit } from "../src/game/actors/wardrobe";

beforeEach(() => saved.clear());

it("la amistad crece una vez por día, regala una sola vez y se recuerda", () => {
  const book = new FriendBook();
  expect(book.greet("Nadie", 1)).toBeNull();
  expect(book.greet("Flora", 1)).toEqual({ kind: "new", talks: 1 });
  expect(book.greet("Flora", 1)).toBeNull();
  book.greet("Flora", 2);
  const again = new FriendBook();
  expect(again.of("Flora")).toBe(2);
  expect(again.greet("Flora", 5)).toMatchObject({ kind: "gift", count: 1 });
  expect([again.greet("Flora", 9), again.of("Flora"), again.keepsakes.length]).toEqual([null, TALKS, 1]);
  saved.set(FRIENDS_KEY, '{"Flora":{"n":"x"},"Lola":null}');
  expect(new FriendBook().of("Flora")).toBe(0);
  saved.set(FRIENDS_KEY, "roto");
  expect(new FriendBook().keepsakes).toEqual([]);
});

it("cada vecino tiene su recuerdo propio, no se vende y los premios existen", () => {
  expect([KEEPSAKE_COUNT, TRINKET_COUNT]).toEqual([FRIENDS.length, DECOR.filter((d) => d.kind === "trinket").length]);
  for (const f of FRIENDS) { const d = findDecor(keepsakeId(f.name))!; expect(d.label).toBe(f.keepsake); expect(soldBy(DECOR, [], f.name)).not.toContain(d); }
  for (const g of FRIEND_GIFTS) {
    expect(g.at).toBeLessThanOrEqual(FRIENDS.length);
    if (g.suit) expect(findSuit(g.suit)?.rack).toBe("amistad");
    if (g.hero) { const h = HEROES.find((x) => x.id === g.hero)!; expect([isUnlocked(h, new Set()), isUnlocked(h, new Set([g.hero]))]).toEqual([false, true]); expect(h.unlock).toContain(` ${g.at} `); createHero(true, g.hero).dispose(); }
  }
});

it("recuerdos y adornos se construyen dentro de su sitio", () => {
  const b = new Builder(true), bad: string[] = [];
  for (const d of DECOR.filter((x) => x.kind === "keepsake" || x.kind === "trinket")) {
    const g = new THREE.Group();
    buildFurniture(b, g, { id: d.id, kind: d.kind, x: 0, z: 0, w: d.w, d: d.d, h: d.h, rot: 0, room: 0, burnable: false, variant: d.variant ?? 0 }, 1);
    const box = new THREE.Box3().setFromObject(g, true), size = box.getSize(new THREE.Vector3());
    if (size.y < 0.4 || size.x > d.w + 0.12 || size.z > d.d + 0.12 || size.y > d.h + 0.15 || box.min.y < -0.05) bad.push(`${d.id} ${size.toArray().map((n) => n.toFixed(2))} en ${[d.w, d.h, d.d]}`);
  }
  expect(bad).toEqual([]);
});
