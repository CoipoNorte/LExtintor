import type { Page } from "@playwright/test";
import { button, expect, startRun, test } from "./helpers";

interface Office {
  fires: unknown[]; cleared: boolean; npcs: Array<{ id: string; state: string; x: number; z: number; busy?: boolean }>;
  level: { stairs: { x: number; z: number } }; player: { x: number; z: number; facing: number };
  office: { playing: boolean; lift: number; spots: Array<{ kind: string; x: number; z: number }>; near(x: number, z: number): Array<{ spot: object }> };
  buu: { npc: { x: number; z: number }; leaving: boolean } | null;
  lingerTime: number; stillTime: number; interactQueued: boolean; promptKind: string | null;
  blocked(x: number, z: number, r: number): boolean; updateStairState(): void; summonBuu(): void;
  finishDialoguePage(): void; chooseDialogue(id: string): void;
}
const engine = "__engine" as const;
type Host = { [engine]: Office };

async function calmFloor(page: Page) {
  await startRun(page);
  await page.evaluate(() => {
    const e = (window as unknown as Host).__engine;
    e.fires.length = 0;
    e.cleared = true;
    e.updateStairState();
    for (const npc of e.npcs) npc.state = "safe";
  });
}

test("con todo apagado, los conejos vuelven a sus puestos", async ({ page }) => {
  await calmFloor(page);
  await expect.poll(() => page.evaluate(() => (window as unknown as Host).__engine.npcs.some((npc) => npc.busy)), { timeout: 60000 }).toBe(true);
});

test("sentarse sube a la silla y andar vuelve a dejar los pies en el suelo", async ({ page }) => {
  await calmFloor(page);
  await page.evaluate(() => {
    const e = (window as unknown as Host).__engine;
    for (const npc of e.npcs) npc.x = 500;
    for (const spot of e.office.spots.filter((s) => s.kind === "chair")) for (let i = 0; i < 32; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = i < 16 ? 0.75 : 1.05;
      const [x, z] = [spot.x + Math.sin(a) * r, spot.z + Math.cos(a) * r];
      if (e.blocked(x, z, 0.3)) continue;
      Object.assign(e.player, { x, z, facing: Math.atan2(spot.x - x, spot.z - z) });
      if (e.office.near(x, z)[0]?.spot === spot) return;
    }
  });
  await expect.poll(() => page.evaluate(() => (window as unknown as Host).__engine.promptKind)).toBe("office");
  await page.keyboard.press("e");
  await expect.poll(() => page.evaluate(() => (window as unknown as Host).__engine.office.lift)).toBeGreaterThan(0.3);
  await page.keyboard.down("w");
  await expect.poll(() => page.evaluate(() => (window as unknown as Host).__engine.office.playing)).toBe(false);
  await page.keyboard.up("w");
  const [lift, stuck] = await page.evaluate(() => {
    const e = (window as unknown as Host).__engine;
    return [e.office.lift, e.blocked(e.player.x, e.player.z, 0.25)];
  });
  expect(lift).toBe(0);
  expect(stuck).toBe(false);
});

test("hacerle caso a Buu lo cuenta, y a la tercera se puede jugar con él", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("raton-bombero:buu:v1", "2"));
  await calmFloor(page);
  await page.evaluate(() => (window as unknown as Host).__engine.summonBuu());
  await page.evaluate(() => {
    const e = (window as unknown as Host).__engine;
    const { x, z } = e.buu!.npc;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      if (e.blocked(x + Math.sin(a) * 1.2, z + Math.cos(a) * 1.2, 0.3)) continue;
      Object.assign(e.player, { x: x + Math.sin(a) * 1.2, z: z + Math.cos(a) * 1.2 });
      return;
    }
  });
  await expect.poll(() => page.evaluate(() => (window as unknown as Host).__engine.promptKind)).toBe("talk");
  await page.keyboard.press("e");
  const box = page.getByRole("dialog", { name: "Conversación con Sabanita" });
  await expect(box).toBeVisible();
  for (const answer of ["¿Hola?", "Te veo los pies", "…Adiós, Sabanita"]) await expect(async () => {
    // Lo que dice va por páginas: se pasa hasta que salen las respuestas.
    const reply = box.getByRole("button", { name: answer });
    if (!await reply.isVisible()) await button(page, "Seguir la conversación").click({ timeout: 700 });
    await expect(reply).toBeVisible({ timeout: 700 });
  }).toPass().then(() => box.getByRole("button", { name: answer }).click());
  // A media partida el premio no interrumpe: sale al hacer una pausa.
  await expect(box).toHaveCount(0);
  // Se gana cuando ya ha atravesado el muro.
  await expect.poll(() => page.evaluate(() => localStorage.getItem("raton-bombero:buu:v1"))).toBe("3");
  await button(page, "Pausa").click();
  const reward = page.getByRole("dialog", { name: "Personaje nuevo" });
  await expect(reward).toContainText("Sabanita");
  await button(page, "Usar ahora").click();
  await expect(reward).toHaveCount(0);
});

test("quedarse quieto en un piso despejado abre un agujero y guarda la partida", async ({ page }) => {
  await calmFloor(page);
  await page.evaluate(() => { (window as unknown as Host).__engine.stillTime = 59; });
  await expect(button(page, /^Arcade Continuar/)).toBeEnabled({ timeout: 60000 });
});
