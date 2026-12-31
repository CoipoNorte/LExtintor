import * as THREE from "three";
import { expect, it } from "vitest";
import { ARCADE_NAMES } from "../src/game/arcade";
import { everyCue } from "../src/game/audio/musicPlan";
import { catalogOf, MODEL_CLASSES, type ModelClass } from "../src/game/render/modelCatalog";
import { musicAtlas, trackCard } from "../src/game/sites/musicAtlas";

it("el atlas musical enseña todo lo que el juego puede tocar, con su ficha", () => {
  const listed = new Set(musicAtlas().flatMap((s) => s.spots.flatMap((p) => p.songs)));
  for (const cue of everyCue()) if (!cue.scene.startsWith("dentro:") && cue.scene !== "bosque-antiguo") for (const key of cue.program.songs) expect(listed.has(key), `${cue.scene}: ${key}`).toBe(true);
  for (const key of listed) { const card = trackCard(key); expect(card.title && card.by && card.mood && card.voices, key).toBeTruthy(); expect(card.places.length, key).toBeGreaterThan(0); expect(card.seconds).toBeGreaterThan(5); }
  const games = musicAtlas().find((s) => s.id === "juegos")!.spots.map((s) => s.note).join(" ");
  for (const [id, name] of Object.entries(ARCADE_NAMES)) if (id !== "metro") expect(games).toContain(name);
});
it("cada clase del inspector tiene colecciones, sin repetir identificadores", () => {
  for (const { id } of MODEL_CLASSES) {
    const groups = catalogOf(id); expect(groups[0].items().length, `${id}: se abre con algo que mirar`).toBeGreaterThan(0);
    for (const g of id === "scenes" || id === "furniture" ? groups.filter((g) => !g.id.endsWith("-dentro")) : groups.slice(0, 6)) { const ids = g.items().map((i) => i.id); expect(new Set(ids).size, `${id}/${g.id}`).toBe(ids.length); }
  }
  expect(catalogOf("furniture").find((g) => g.id === "centro")!.items().length).toBeGreaterThan(20);
  expect(catalogOf("scenes").find((g) => g.id === "centro")!.items().length).toBeGreaterThan(10);
}, 60000);
it.each(["buildings", "furniture", "scenes", "people", "animals"] as ModelClass[])("%s: lo del Centro se arma y se ve", (kind) => {
  const groups = catalogOf(kind), group = groups.find((g) => g.id === "centro") ?? groups[0];
  for (const item of group.items().slice(0, 12)) {
    const model = item.build(true, (item.looks ?? 1) - 1); model.update("idle", 0, 0.05);
    expect(new THREE.Box3().setFromObject(model.object).isEmpty(), item.name).toBe(false); model.dispose();
  }
}, 60000);
