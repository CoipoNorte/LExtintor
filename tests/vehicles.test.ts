import { expect, it } from "vitest";
import { Builder } from "../src/game/render/builder";
import { type VehicleKind, VEHICLES, vehicleGeometry } from "../src/game/sites/vehicles";
/** Triángulos de distinto color, misma normal alineada a un eje y mismo plano, que se pisan. */
it("ningún vehículo tiene dos colores en el mismo plano", () => {
  const out: string[] = [];
  for (const kind of Object.keys(VEHICLES) as VehicleKind[]) {
    const g = vehicleGeometry(new Builder(), kind, "#4f8fc0"), p = g.attributes.position, c = g.attributes.color, nn = g.attributes.normal, ix = g.index!;
    const quads: Array<{ k: number; s: number; at: number; lo: number[]; hi: number[]; c: string }> = [];
    for (let i = 0; i < ix.count; i += 3) {
      const v = [0, 1, 2].map((j) => ix.getX(i + j)), n = [nn.getX(v[0]), nn.getY(v[0]), nn.getZ(v[0])], k = n.findIndex((q) => Math.abs(q) > 0.999);
      if (k < 0) continue;
      const pts = v.map((j) => [p.getX(j), p.getY(j), p.getZ(j)]);
      if (pts.some((q) => Math.abs(q[k] - pts[0][k]) > 1e-4)) continue;
      const o = [0, 1, 2].filter((q) => q !== k);
      quads.push({ k, s: Math.sign(n[k]), at: pts[0][k], lo: o.map((q) => Math.min(...pts.map((r) => r[q]))), hi: o.map((q) => Math.max(...pts.map((r) => r[q]))), c: [c.getX(v[0]), c.getY(v[0]), c.getZ(v[0])].map((q) => q.toFixed(2)).join() });
    }
    let hits = 0; const where = new Set<string>();
    quads.forEach((a, i) => { for (let j = i + 1; j < quads.length; j++) { const b = quads[j]; if (a.k !== b.k || a.s !== b.s || a.c === b.c || Math.abs(a.at - b.at) > 0.002) continue; const w = Math.min(a.hi[0], b.hi[0]) - Math.max(a.lo[0], b.lo[0]), h = Math.min(a.hi[1], b.hi[1]) - Math.max(a.lo[1], b.lo[1]); if (w > 0.02 && h > 0.02) { hits++; where.add(`${"xyz"[a.k]}=${a.at.toFixed(3)}`); } } });
    out.push(`${kind}: ${hits} ${[...where].slice(0, 6).join(" ")}`);
  }
  expect(out.filter((line) => !/: 0 $/.test(line))).toEqual([]);
});
