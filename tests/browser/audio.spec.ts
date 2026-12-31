import { expect, startRun, test } from "./helpers";

type Inner = { hearing(x: number, z: number, range: number): number; level: { walls: unknown[] } };

test("los volúmenes de fábrica son los nuevos y respetan lo que ya eligió el jugador", async ({ page }) => {
  const key = "raton-bombero:audio:v1";
  const read = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key);
  await page.goto("./?debug");
  const factory = { music: { enabled: true, volume: 0.4 }, stepVolume: 0.75, fireVolume: 1, voiceVolume: 0.5, humVoices: true };
  await expect.poll(read).toEqual(factory);
  await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ music: { enabled: false, volume: 0.45 }, stepVolume: 0.5, fireVolume: 0.3, voiceVolume: 0.5 })), key);
  await page.reload();
  await expect.poll(read).toEqual({ ...factory, music: { enabled: false, volume: 0.4 } });
  const own = { music: { enabled: true, volume: 0.2 }, stepVolume: 0.1, fireVolume: 0.6, voiceVolume: 0.9, humVoices: true };
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, JSON.stringify(own)]);
  await page.reload();
  await expect.poll(read).toEqual(own);
});

test("la música de la portada arranca sola o con el primer toque, sin entrar en ningún menú", async ({ page }) => {
  await page.addInitScript(() => {
    const Real = window.AudioContext;
    window.AudioContext = class extends Real { constructor() { super(); (window as unknown as { __ctx: AudioContext }).__ctx = this; } };
  });
  await page.goto("./?debug");
  await expect(page.getByRole("button", { name: /^Arcade/ })).toBeEnabled();
  await page.mouse.click(5, 5);
  await expect.poll(() => page.evaluate(() => (window as unknown as { __ctx: AudioContext }).__ctx.state)).toBe("running");
});

test("pasos ajenos y fuego solo se oyen de cerca y sin paredes en medio", async ({ page }) => {
  await startRun(page);
  const heard = await page.evaluate(() => {
    const e = window.__engine as unknown as Inner & { player: { x: number; z: number } };
    const at = (d: number, range: number) => e.hearing(e.player.x + d, e.player.z, range);
    const walls = e.level.walls;
    e.level.walls = [];
    const open = { near: at(0.4, 2.4), mid: at(1.4, 2.4), far: at(2.5, 2.4) };
    e.level.walls = [{ x: e.player.x + 0.5, z: e.player.z, w: 0.2, d: 3 }];
    const behind = at(1, 2.4);
    e.level.walls = walls;
    return { ...open, behind };
  });
  expect(heard.near).toBeGreaterThan(0.7);
  expect(heard.mid).toBeLessThan(0.35);
  expect(heard.far).toBe(0);
  expect(heard.behind).toBe(0);
});
