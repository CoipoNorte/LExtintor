import { describe, expect, it } from "vitest";
import { BASE, beside, LEVELS, SEEK, SeekRules, sees, SPOTS, YARD } from "../src/game/arcade/seekRules";
import { seeded } from "../src/game/world/wildPlaces";

/** quieto: nada. novato: pasea al azar y grita a cada rato. habil: revisa escondites, grita solo si ve a alguien y vuelve corriendo. */
function match(mode: string, seed: number) {
  const g = new SeekRules(seeded(seed)), r = seeded(seed + 99), n: Record<string, number> = {}; let t = 0, tour = 0, mx = 0, my = 0, yawv = 0, stuck = 0, last = { x: 0, z: 0 };
  const me: any = g.me; me.side = 1; let quiet = 0, worst = 0;
  while (!g.over && t < 700) {
    const dt = 1 / 30; t += dt;
    if (g.phase === "seek" && mode === "novato") { if (r() < dt) { mx = r() * 2 - 1; my = r() * 1.6 - 0.4; yawv = (r() - 0.5) * 2; } me.yaw += yawv * dt; g.walk(dt, mx, my); if (r() < dt * 0.7) g.shout().forEach((e) => (n[e.kind] = (n[e.kind] ?? 0) + 1)); }
    if (g.phase === "seek" && mode === "habil") {
      const chased = g.kids.some((k) => k.seen && k.state === "dash"), run = g.kids.some((k) => !k.seen && k.state === "dash");
      const laugh = g.kids.find((k) => k.laugh > 0 && k.state === "hide"); if (laugh && laugh.spot >= 0) tour = laugh.spot;
      const s = SPOTS[tour % SPOTS.length], a = Math.atan2(s.z - me.z, s.x - me.x) + 1.1, goal = chased || run ? { x: BASE.x, z: BASE.z - 1.2 } : beside(s, a, 1.1);
      g.listen(); const o = { x: me.x, z: me.z, side: me.side, facing: 0 }; (g as any).step(o, goal, SEEK.speed * dt * (me.blush > 0 ? 0.55 : 1)); me.side = o.side; me.x = o.x; me.z = o.z;
      const look = run ? g.kids.find((k) => !k.seen && k.state === "dash")! : s; if (!chased) { const w = Math.atan2(-(look.x - me.x), -(look.z - me.z)); me.yaw += Math.atan2(Math.sin(w - me.yaw), Math.cos(w - me.yaw)) * Math.min(1, dt * 5); }
      stuck += dt; if (stuck > 3.2 && !chased) { stuck = 0; tour++; }
      if (me.blush === 0 && g.kids.some((k) => !k.seen && k.state !== "caught" && k.state !== "safe" && g.watched(k)) && r() < dt * 5) g.shout().forEach((e) => (n[e.kind] = (n[e.kind] ?? 0) + 1));
    }
    const ev = g.update(dt); ev.forEach((e) => (n[e.kind] = (n[e.kind] ?? 0) + 1)); quiet = ev.length ? 0 : quiet + dt; worst = Math.max(worst, quiet);
    if (g.kids.some((k) => !Number.isFinite(k.x + k.z))) throw new Error("NaN");
  }
  return { mode, seed, t: Math.round(t), ronda: g.round, puntos: g.score, pillados: g.caught, salvados: g.saved, silencio: +worst.toFixed(1), ...n };
}
describe("Escondidas", () => {
  const seeds = [1, 2, 3, 4, 5, 6], all = (mode: string) => seeds.map((s) => match(mode, s)), mean = (list: Array<{ puntos: number }>) => list.reduce((a, m) => a + m.puntos, 0) / list.length;
  it("quien no busca pierde, quien grita al azar no gana medalla y quien busca bien llega lejos", () => {
    const [still, blind, good] = [all("quieto"), all("novato"), all("habil")];
    expect(still.every((m) => m.puntos === 0 && m.t < 240)).toBe(true); expect(mean(blind)).toBeLessThan(15); expect(mean(good)).toBeGreaterThan(45); expect(Math.max(...good.map((m) => m.ronda))).toBe(LEVELS.length);
  });
  it("nunca pasan doce segundos sin que ocurra algo", () => { for (const m of [...all("quieto"), ...all("novato")]) expect(m.silencio, `${m.mode} ${m.seed}`).toBeLessThan(12); });
  it("desde el centro del patio nadie queda a la vista tras su escondite, salvo quien se esconde detrás de un palo", () => {
    for (const s of SPOTS) { const p = beside(s, Math.atan2(s.z, s.x)); expect(Math.abs(p.x) <= YARD.x + 0.4 && Math.abs(p.z) <= YARD.z + 0.4, s.kind).toBe(true); expect(sees({ x: 0, y: 1.02, z: 0.6 }, { ...p, y: 0.5 }), s.kind).toBe(false); }
  });
  it("espiar al contar reinicia la cuenta y gritar a la nada da vergüenza", () => {
    const g = new SeekRules(seeded(3)); for (let k = 0; k < 60; k++) g.update(1 / 30); expect(g.counted).toBeGreaterThan(1); expect(g.cheat()[0].kind).toBe("cheat"); expect(g.counted).toBe(0);
    for (let k = 0; k < 400 && g.phase === "count"; k++) g.update(1 / 30); Object.assign(g.me, { x: 0, z: 7, yaw: Math.PI }); expect(g.shout()[0].kind).toBe("miss"); expect(g.shout()).toEqual([]);
  });
});
