import { expect, it, vi } from "vitest";
import { ANCIENT_FOLK, TRAIL_FOLK } from "../src/game/dialogue/natureLines";
import { LAND_SPOTS } from "../src/game/world/campLands";
import { CAMPER_CAST, OFFICE_CAST } from "../src/game/actors/rabbitCast";
import { CAREFREE_CAST, CORPORATE_CAST, EXECUTIVE_CAST } from "../src/game/tower/towerCast";
import { moreOf } from "../src/game/dialogue/chatter";
import { LORE_TALK } from "../src/game/dialogue/nubeLore";
import { ZONE_SCORES, type Band } from "../src/game/audio/zoneMusic";
import { createHero, HEROES } from "../src/game/actors/hero";
import { createRabbit } from "../src/game/actors/npc";
import * as THREE from "three";

vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => ({ fillRect() {}, clearRect() {}, fillText() {} }) }) });

it("quien cuenta la historia de Nube Oscura existe, y la cuenta", () => {
  const known = new Set([...OFFICE_CAST, ...CORPORATE_CAST, ...EXECUTIVE_CAST, ...CAREFREE_CAST, ...CAMPER_CAST, ...LAND_SPOTS].map((c) => c.name).concat(Object.keys(TRAIL_FOLK), Object.keys(ANCIENT_FOLK), ["Nickolai", "Anya", "Olmo", "Sabina", "Caléndula", "Flora", "Corcho", "Romero", "Laurel", "Pimienta"]));
  for (const [name, lines] of Object.entries(LORE_TALK)) {
    expect(known.has(name), name).toBe(true);
    for (const line of lines) expect(moreOf(name)).toContain(line);
  }
});

it("los temas de zona suenan enteros, con notas audibles y sin amontonar voces", () => {
  for (const [name, score] of Object.entries(ZONE_SCORES)) for (const calm of [false, true]) {
    let count = 0; let peak = 0;
    const band: Band = {
      intensity: 1, calm, hit: () => { count++; },
      tone: (_type, frequency, at, s) => {
        count++;
        expect(frequency > 25 && frequency < 5000 && Number.isFinite(at), `${name} ${frequency}`).toBe(true);
        expect(s.gain > 0 && s.gain < 0.4 && Math.abs(s.pan) <= 1, name).toBe(true);
      },
    };
    let total = 0;
    for (let step = 0; step < 256; step++) { count = 0; score.play(band, step, step * score.step); peak = Math.max(peak, count); total += count; }
    expect(peak, name).toBeLessThan(26);
    expect(total, name).toBeGreaterThan(80);
  }
});

it("el protagonista mide como sus vecinos", () => {
  const tall = (root: THREE.Object3D) => {
    root.updateMatrixWorld(true);
    return new THREE.Box3().setFromObject(root).max.y;
  };
  const folk = [...OFFICE_CAST, ...CAMPER_CAST].map((c) => tall(createRabbit(true, { look: c.look }).root));
  for (const { id } of HEROES) {
    const h = tall(createHero(true, id).root);
    expect(h, id).toBeLessThanOrEqual(Math.max(...folk) + 0.05);
    expect(h, id).toBeGreaterThanOrEqual(Math.min(...folk));
  }
});
