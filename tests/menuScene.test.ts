import { beforeEach, expect, it, vi } from "vitest";
import { MENU_ROOMS, pickMenuScene } from "../src/game/render/menuScene";

const box = new Map<string, string>();
beforeEach(() => { box.clear(); vi.stubGlobal("localStorage", { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { box.set(k, v); } }); });
it("al abrir el juego sale siempre un fondo ligero, y no se repite el de las últimas veces", () => {
  const seen: string[] = [];
  for (let i = 0; i < 60; i++) {
    const { place, wing, fire } = pickMenuScene(Math.random, true), id = `${place}/${wing}/${fire}`;
    expect(place === "office" || !!wing).toBe(true);
    expect(seen.slice(-10)).not.toContain(id); seen.push(id);
  }
  expect(new Set(seen).size).toBe(MENU_ROOMS.length + 2);
});
it("al volver al menú también salen los mapas abiertos", () => {
  const places = new Set<string>(); for (let i = 0; i < 200; i++) { const s = pickMenuScene(); if (!s.wing) places.add(s.place); }
  expect(places.size).toBe(12);
});
