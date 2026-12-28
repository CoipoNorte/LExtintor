import type { Page } from "@playwright/test";
import { button, expect, openMenu, skipScene, startRun, test } from "./helpers";

type P = { x: number; z: number };
type Npc = P & { id: string; name: string; y: number; seat?: number; state: string; vx: number; vz: number };
type Seats = {
  player: P & { facing: number }; npcs: Npc[]; fires: unknown[]; cleared: boolean; promptOptions: Array<{ id: string; kind: string }>;
  lounge: { seat: number | null; pose: string } | null; scenarioDialogue: object | null; dialogueNpc: Npc | null; interactQueued: boolean; actionCooldown: number;
  level: { furniture: Array<P & { kind: string; w: number; d: number; rot: number }>; wing?: string };
  office: { seated: boolean; spots: Array<P & { kind: string; item: { kind: string; rot: number } }>; start(s: object): void } | null;
  camp: { seated: boolean; phase: string | null; spots: Array<P & { kind: string }>; start(s: object): void } | null;
  siteLounge(pose: string, f: object): boolean; changePlace(place: string, tent: null, wing: string): void; updateStairState(): void; closeScenarioDialogue(): void;
};
const engine = <T,>(page: Page, run: (e: Seats) => T) => page.evaluate(`(${run.toString()})(window.__engine)`) as Promise<T>;
const spot = (page: Page) => engine(page, (e) => ({ x: e.player.x, z: e.player.z }));
/** Entra directo al mapa: aquí no se prueban ni el menú ni el vuelo. */
const enter = (page: Page, id: string) => page.evaluate((id) => { const e = window.__engine as unknown as { startScenario(id: string): void; skipFlight(): void; flight: object | null }; e.startScenario(id); if (e.flight) e.skipFlight(); }, id);
/** Habla con la tecla de siempre y comprueba que nadie se ha movido del asiento. */
async function chatFromSeat(page: Page, seated: (e: Seats) => boolean) {
  const before = await spot(page);
  await expect.poll(() => engine(page, (e) => e.actionCooldown)).toBe(0);
  await page.waitForTimeout(700);
  await page.keyboard.press("KeyE", { delay: 60 });
  await expect.poll(() => engine(page, (e) => !!e.scenarioDialogue && !!e.dialogueNpc)).toBe(true);
  await page.waitForTimeout(500);
  expect(await engine(page, seated)).toBe(true);
  const now = await spot(page);
  expect(Math.hypot(now.x - before.x, now.z - before.z)).toBeLessThan(0.02);
  await engine(page, (e) => e.closeScenarioDialogue());
  await page.waitForTimeout(400);
  expect(await engine(page, seated), "al terminar la charla sigue sentado").toBe(true);
}

test("en un mapa: se sienta al lado, habla sentado y se levanta solo cuando se pide", async ({ page }) => {
  await openMenu(page);
  await enter(page, "gasolinera");
  await expect.poll(() => engine(page, (e) => e.npcs.length > 0)).toBe(true);
  await engine(page, (e) => e.changePlace("site", null, "corchea"));
  await expect.poll(() => engine(page, (e) => e.level.wing === "corchea" && e.npcs.some((n) => n.seat !== undefined))).toBe(true);
  const gap = await engine(page, (e) => {
    e.closeScenarioDialogue();
    const mate = e.npcs.find((n) => n.seat !== undefined && e.level.furniture.some((f) => f.kind === "cineseats" && Math.hypot(f.x - n.x, f.z - n.z) < 1.5))!;
    const f = e.level.furniture.filter((o) => o.kind === "cineseats").sort((a, b) => Math.hypot(a.x - mate.x, a.z - mate.z) - Math.hypot(b.x - mate.x, b.z - mate.z))[0];
    // De pie justo delante de quien ya está sentado: el peor caso.
    e.player.x = mate.x + Math.sin(mate.seat!) * 0.8; e.player.z = mate.z + Math.cos(mate.seat!) * 0.8;
    e.siteLounge("sit", f);
    return Math.min(...e.npcs.map((n) => Math.hypot(n.x - e.player.x, n.z - e.player.z)));
  });
  expect(gap).toBeGreaterThan(0.55);
  await expect.poll(() => engine(page, (e) => e.promptOptions.map((o) => o.kind).join())).toBe("talk,office");
  await chatFromSeat(page, (e) => (e.lounge?.seat ?? null) !== null);
  await page.keyboard.press("KeyQ");
  await page.keyboard.press("KeyE", { delay: 60 });
  await expect.poll(() => engine(page, (e) => e.lounge)).toBeNull();
});

test("en la oficina: el sofá se comparte y se charla sin levantarse", async ({ page }) => {
  await startRun(page);
  await engine(page, (e) => {
    e.fires.length = 0; e.cleared = true; e.updateStairState();
    const sofa = e.office!.spots.find((s) => s.item.kind === "sofa") ?? e.office!.spots.find((s) => s.kind === "chair")!;
    e.npcs.length = 1;
    const npc = e.npcs[0];
    npc.state = "safe";
    // Delante del sofá, mire a donde mire; el vecino, a un lado.
    const [fx, fz] = [Math.sin(sofa.item.rot), Math.cos(sofa.item.rot)];
    const at = { x: sofa.x + fx * 1.1 + fz * 0.9, z: sofa.z + fz * 1.1 - fx * 0.9 };
    setInterval(() => { npc.x = at.x; npc.z = at.z; npc.vx = npc.vz = 0; }, 8);
    e.player.x = sofa.x + fx * 0.8; e.player.z = sofa.z + fz * 0.8;
    e.office!.start(sofa);
  });
  await expect.poll(() => engine(page, (e) => e.office!.seated)).toBe(true);
  await expect.poll(() => engine(page, (e) => e.promptOptions[0]?.kind)).toBe("talk");
  await chatFromSeat(page, (e) => e.office!.seated);
});

test("en el campamento: el botón ofrece hablar y la charla se tiene en el banco", async ({ page }) => {
  await openMenu(page);
  // Por el menú de verdad: aquí se mira el botón de la pantalla.
  await button(page, /^Iniciar turno/).dispatchEvent("click");
  await button(page, /^Forestal/).dispatchEvent("click");
  await skipScene(page);
  await expect(page.locator(".flight")).toHaveCount(0);
  await expect.poll(() => engine(page, (e) => !!e.camp)).toBe(true);
  await engine(page, (e) => {
    const seat = e.camp!.spots.find((s) => s.kind === "sit")!;
    const npc = e.npcs.find((n) => n.name === "Nickolai")!;
    e.npcs = [npc];
    // Nickolai ya ocupa el asiento más cercano.
    setInterval(() => { npc.x = seat.x; npc.z = seat.z + 0.58; npc.y = 0.48; }, 8);
    npc.x = seat.x; npc.z = seat.z + 0.58; npc.y = 0.48;
    e.player.x = seat.x; e.player.z = seat.z + 1.3;
    e.camp!.start(seat);
  });
  await expect.poll(() => engine(page, (e) => e.camp!.phase)).toBe("sit");
  expect(await engine(page, (e) => Math.hypot(e.npcs[0].x - e.player.x, e.npcs[0].z - e.player.z))).toBeGreaterThan(0.55);
  await expect(button(page, /Hablar con Nickolai/)).toBeVisible();
  await chatFromSeat(page, (e) => e.camp!.seated);
  await button(page, "Levantarse").click();
  await expect.poll(() => engine(page, (e) => e.camp!.phase)).toBeNull();
});
