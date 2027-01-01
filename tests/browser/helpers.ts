import { test as base, expect, type Page } from "@playwright/test";
import type { RunSave } from "../../src/game/save/progress";

export { expect };

type Point = { x: number; z: number };
/** Parte del motor que usan las pruebas; el juego lo expone al abrirlo con ?debug. */
export interface TestEngine {
  player: Point;
  fires: Array<{ id: string; hp: number; age: number; fireType: string; spawn: Point }>;
  npcs: Array<Point & { id: string; state: string }>;
  debris: Array<Point & { id: string; cleared: boolean; group: object }>;
  level: { spawns: Array<Point & { furnitureId: string }>; stairs: Point; extinguisherStations: Point[] };
  levelGroup: { children: object[] };
  cleared: boolean;
  promptKind: string | null;
  spraying: boolean;
  sprayButton: boolean;
  targetInRange: boolean;
  addFire(spawn: object, age?: number): void;
  blocked(x: number, z: number, r: number): boolean;
  updateCombatForTest(dt: number): void;
}
declare global {
  interface Window { __engine: TestEngine }
}

/**
 * `dibujar: false` (por defecto) anula solo las llamadas de dibujo WebGL: la
 * lógica del juego corre igual y las pruebas no dependen de la velocidad gráfica.
 */
export const test = base.extend<{ dibujar: boolean; vigilar: void }>({
  dibujar: [false, { option: true }],
  vigilar: [async ({ page, dibujar }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
    if (!dibujar) {
      await page.addInitScript(() => {
        const proto = WebGL2RenderingContext.prototype as unknown as Record<string, unknown>;
        for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) proto[name] = () => {};
      });
    }
    await use();
    expect(errors, "errores de JavaScript en la página").toEqual([]);
  }, { auto: true }],
});

export const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
export const pauseButton = (page: Page) => page.getByRole("button", { name: "Pausa", exact: true });

export async function openMenu(page: Page) {
  await page.goto("./?debug");
  await expect(button(page, /^Arcade/)).toBeEnabled();
}

/** El telón ya se abrió del todo: antes, ni se ve ni se toca la escena nueva. */
export const curtainUp = (page: Page) => expect(page.locator(".scene-veil")).toBeHidden();

/** Salta la escena de entrada; en un equipo lento puede acabar sola antes del clic. */
export async function skipScene(page: Page) {
  const skip = button(page, "Saltar");
  await expect(skip.or(pauseButton(page)).first()).toBeVisible();
  await expect(async () => {
    if (await skip.count()) await skip.click({ timeout: 4000 });
    await expect(skip).toHaveCount(0, { timeout: 2000 });
  }).toPass({ timeout: 60000 });
}

/** Desde el menú sin partida guardada hasta estar jugando el piso 1. */
export async function startRun(page: Page) {
  await openMenu(page);
  await button(page, /^Arcade/).click();
  await button(page, /^Edificio X/).click();
  await skipScene(page);
  await expect(pauseButton(page)).toBeVisible();
  await expect.poll(async () => !!await savedRun(page)).toBe(true);
  await curtainUp(page);
}

/** Desde el menú con partida guardada. */
export async function continueRun(page: Page) {
  await button(page, /^Arcade Continuar/).click();
  await page.getByRole("dialog", { name: "Arcade" }).getByRole("button", { name: /^Continuar turno/ }).click();
  await expect(page.locator(".home")).toHaveCount(0);
  await curtainUp(page);
}

export async function reloadAndContinue(page: Page) {
  await page.reload();
  await expect(button(page, /^Arcade Continuar/)).toBeEnabled();
  await continueRun(page);
}

export async function pause(page: Page) {
  await pauseButton(page).click();
  await expect(page.getByRole("dialog", { name: "Pausa" })).toBeVisible();
}

export async function saveAndExit(page: Page) {
  await pause(page);
  await button(page, /^Guardar y salir/).click();
  await expect(button(page, /^Arcade Continuar/)).toBeVisible();
}

/** Lee la partida directamente de IndexedDB, no del estado de React. */
export function savedRun(page: Page): Promise<RunSave | null> {
  return page.evaluate(() => new Promise<RunSave | null>((resolve, reject) => {
    const request = indexedDB.open("raton-bombero-progress", 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("checkpoints", "readonly");
      const get = tx.objectStore("checkpoints").get("active");
      tx.oncomplete = () => { db.close(); resolve(get.result ?? null); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }));
}

export function seedSave(page: Page, save: RunSave): Promise<void> {
  return page.evaluate((value) => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("raton-bombero-progress", 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("checkpoints", "readwrite");
      tx.objectStore("checkpoints").put(value, "active");
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }), save);
}

/** Coloca a Momo junto a un conejo asustado, en un sitio libre, y devuelve su id. */
export function standByScaredRabbit(page: Page): Promise<string> {
  return page.evaluate(() => {
    const e = window.__engine;
    for (const npc of e.npcs.filter((n) => n.state === "panic")) {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const x = npc.x + Math.cos(a);
        const z = npc.z + Math.sin(a);
        if (e.blocked(x, z, 0.32)) continue;
        e.player.x = x;
        e.player.z = z;
        return npc.id;
      }
    }
    throw new Error("no hay conejos asustados accesibles");
  });
}

/** Del menú a una zona ya descubierta: Aventura, su tarjeta, «¡Vamos!», y se salta la llegada. */
export async function enterZone(page: Page, zone: RegExp) {
  await button(page, /^Aventura/).click();
  await page.getByRole("dialog", { name: "Elegir lugar" }).getByRole("button", { name: zone }).click();
  await enterMode(page, /^¡Vamos!/);
}

/** Elige un modo con vuelo de entrada (Forestal o tutorial) y se salta el vuelo. */
export async function enterMode(page: Page, mode: RegExp) {
  await button(page, mode).click();
  await skipScene(page);
  await expect(page.locator(".flight")).toHaveCount(0);
  await curtainUp(page);
}
