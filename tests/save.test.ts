import "fake-indexeddb/auto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { beforeEach, expect, it, vi } from "vitest";
import { Store } from "../src/game/save/idb";

const bag = new Map<string, string>();
beforeEach(() => {
  bag.clear();
  vi.stubGlobal("localStorage", { getItem: (k: string) => bag.get(k) ?? null, setItem: (k: string, v: string) => { bag.set(k, v); }, removeItem: (k: string) => { bag.delete(k); } });
});

it("si el navegador cierra la conexión sin avisar, se guarda y se lee igual", async () => {
  const opened: IDBDatabase[] = [];
  const real = indexedDB.open.bind(indexedDB);
  const spy = vi.spyOn(indexedDB, "open").mockImplementation((name, version) => { const r = real(name, version); r.addEventListener("success", () => opened.push(r.result)); return r; });
  const store = new Store("prueba-cierre", "cosas");
  await store.write((s) => s.put(1, "a"));
  opened.at(-1)!.close();
  await store.write((s) => s.put(2, "a"));
  opened.at(-1)!.close();
  expect(await store.read((s) => s.get("a"))).toBe(2);
  expect(opened.length).toBe(3);
  spy.mockRestore();
});

it("los puntos de cada modo van por separado y el último guardado manda", async () => {
  const { saveModeProgress, loadModeProgress, loadAllModeProgress } = await import("../src/game/save/modeProgress");
  await Promise.all([1, 2, 3].map((n) => saveModeProgress({ id: "gasolinera", points: n * 10, upgradeLevel: n, updatedAt: n })));
  await saveModeProgress({ id: "cocina", points: 7, upgradeLevel: 0, updatedAt: 1 });
  expect(await loadModeProgress("gasolinera")).toMatchObject({ points: 30, upgradeLevel: 3 });
  expect(await loadModeProgress("forest")).toBeNull();
  expect(await loadAllModeProgress()).toHaveLength(2);
});

it("no poder leer los puntos es un fallo, no una partida nueva", async () => {
  const { loadModeProgress } = await import("../src/game/save/modeProgress");
  const spy = vi.spyOn(IDBObjectStore.prototype, "get").mockImplementation(() => { throw new Error("roto"); });
  await expect(loadModeProgress("gasolinera")).rejects.toThrow("roto");
  spy.mockRestore();
  expect(await loadModeProgress("gasolinera")).toMatchObject({ points: 30 });
});

it("borrar datos quita todo lo ganado y conserva los ajustes", async () => {
  // Cada clave nueva tiene que decidir si es un ajuste o algo que se gana.
  const settings = ["ambience", "audio", "controls", "debug", "foto-auto", "gyro", "hud", "muted", "tilt", "view"].map((k) => `raton-bombero:${k}:v1`);
  const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => statSync(`${dir}/${f}`).isDirectory() ? files(`${dir}/${f}`) : /\.tsx?$/.test(f) ? [`${dir}/${f}`] : []);
  const keys = new Set(files("src").flatMap((f) => readFileSync(f, "utf8").match(/raton-bombero:[a-z-]+:v\d+/g) ?? []));
  for (const k of keys) bag.set(k, "1");
  const { saveModeProgress, loadModeProgress } = await import("../src/game/save/modeProgress");
  const { resetAllData } = await import("../src/game/save/resetData");
  // Si el borrado falla a medias, se sigue guardando.
  let calls = 0;
  const clear = IDBObjectStore.prototype.clear;
  const spy = vi.spyOn(IDBObjectStore.prototype, "clear").mockImplementation(function (this: IDBObjectStore) { if (++calls > 1) throw new Error("roto"); return clear.call(this); });
  await expect(resetAllData()).rejects.toThrow("roto");
  spy.mockRestore();
  await saveModeProgress({ id: "cocina", points: 99, upgradeLevel: 0, updatedAt: 1 });
  expect((await loadModeProgress("cocina"))!.points).toBe(99);
  await resetAllData();
  expect([...bag.keys()].sort()).toEqual([...settings].sort());
  await saveModeProgress({ id: "cocina", points: 5, upgradeLevel: 0, updatedAt: 1 });
  expect(await loadModeProgress("cocina")).toBeNull();
});
